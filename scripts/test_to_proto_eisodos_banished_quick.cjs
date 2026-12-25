'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const eisodos=241543138, first=900009645, second=900009648, field=900009650, deck=900009657, spell=900009646, flip=900009658;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const banish=full=>`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${eisodos})
  assert(tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)>0)
  ${full?`
  local g=Duel.GetMatchingGroup(function(c) return c:IsCode(${first},${second}) end,tp,LOCATION_GRAVE,0,nil)
  assert(Duel.SpecialSummon(g,0,tp,tp,false,false,POS_FACEUP_ATTACK)==2)`:''}
 end)
 c:RegisterEffect(e)
end`;

const flipSpell=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_MZONE,nil,${field})
  assert(tc and Duel.ChangePosition(tc,POS_FACEDOWN_DEFENSE)>0)
 end)
 c:RegisterEffect(e)
end`;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const scenarios=[
  {name:'Proper Link revives',proper:true,available:true,revive:true},
  {name:'Field banishment frees only zone for revival',proper:true,available:true,revive:true,full:true},
  {name:'Chained flip interrupts both banishments',available:true,interrupted:true},
  {name:'Proper Link can return to Extra Deck',proper:true,available:true},
  {name:'Improper Link only returns to Extra Deck',available:true},
  {name:'Wrong Deck archetype',wrongDeck:true},
  {name:'Normal Monster on field',normal:true},
  {name:'Face-down banished Eisodos',hidden:true},
  {name:'Shared banished Quick Effect limit and reset',available:true,shared:true},
 ];
 const perCopy=process.argv.includes('--per-copy-limit');
 const results=[];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[eisodos,candidateCard(eisodos)],[first,{...base,code:first}],[second,{...base,code:second}],
   [field,{...base,code:field,type:scenario.normal?17:33}],
   [deck,{...base,code:deck,setcodes:scenario.wrongDeck?[]:[0xe80d]}],[spell,{...base,code:spell,type:2}],[flip,{...base,code:flip,type:0x10002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${spell}.lua`)return banish(scenario.full);
   if(name===`c${flip}.lua`)return flipSpell;
   if([first,second,field,deck].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   return perCopy&&name===`c${eisodos}.lua`?lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)'):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let linked=false,banished=!scenario.proper,uses=0,done=false,failure;
  let turn=0,optionOffered=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   assert(core.loadScript(duel,'eisodos-link-compat.lua',
    'if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Card.IsLinkType then Card.IsLinkType=Card.IsType end'));
   const add=(code,location,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team:0,duelist:0,code,controller:0,location,sequence,position});
   if(scenario.proper){
    add(eisodos,L.EXTRA);
    add(first,L.MZONE);
    add(second,L.MZONE,1);
    add(spell,L.HAND);
   }else add(eisodos,L.REMOVED,0,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   add(field,L.MZONE,2);
   add(deck,L.DECK);
   if(scenario.shared){add(eisodos,L.REMOVED);add(field,L.MZONE,1);add(deck,L.DECK);}
   if(scenario.full){add(first,L.MZONE,3);add(first,L.MZONE,4);}
   if(scenario.interrupted)core.duelNewCard(duel,{team:1,duelist:0,code:flip,controller:1,location:L.HAND,sequence:0,position:P.FACEUP_ATTACK});
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<250&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(turn===1){
      assert(!p.activates.some(c=>c.code===eisodos),'Banished effect unavailable on own turn');
      if(!linked&&scenario.proper){
       const index=p.special_summons.findIndex(c=>c.code===eisodos);
       assert(index>=0,'Proper Link Summon available');
       linked=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_SPECIAL_SUMMON,index});continue;
      }
      if(!banished){
       const index=p.activates.findIndex(c=>c.code===spell);
       assert(index>=0,'Fixture can banish the properly summoned Link');
       banished=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     if(scenario.shared){
      if(turn===2)assert.equal(uses,1,'First opponent turn uses one copy');
      if(uses===2){
       const count=(code,from,to)=>trace.filter(m=>m.type===M.MOVE&&m.card===code&&m.from.location===from&&m.to.location===to).length;
       assert.equal(count(field,L.MZONE,L.REMOVED),2);
       assert.equal(count(deck,L.DECK,L.REMOVED),2);
       assert.equal(count(eisodos,L.REMOVED,L.EXTRA),2);
       done=true;continue;
      }
      assert(turn<5,'Next opponent turn must allow another use');
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     if(uses||turn>=3){
      assert.equal(Boolean(uses),Boolean(scenario.available),'Opponent-turn availability');
      if(uses){
       const fieldMove=trace.find(m=>m.type===M.MOVE&&m.card===field&&m.from.location===L.MZONE&&m.to.location===L.REMOVED);
       const deckMove=trace.find(m=>m.type===M.MOVE&&m.card===deck&&m.from.location===L.DECK&&m.to.location===L.REMOVED);
       const follow=trace.find(m=>m.type===M.MOVE&&m.card===eisodos&&m.from.location===L.REMOVED&&m.to.location===(scenario.revive?L.MZONE:L.EXTRA));
       if(scenario.interrupted){
        assert(trace.some(m=>m.type===M.POS_CHANGE&&m.code===field&&m.position===P.FACEDOWN_DEFENSE),'Chained flip resolves');
        assert(!fieldMove&&!deckMove&&!follow,'Interrupted effect does not banish or move Eisodos');
        done=true;continue;
       }
       assert(fieldMove&&deckMove&&follow,'Both banishments and the chosen destination occur');
       assert(Math.max(trace.indexOf(fieldMove),trace.indexOf(deckMove))<trace.indexOf(follow),'Both banishments precede destination');
       assert.equal(optionOffered,Boolean(scenario.proper),'Only properly summoned Eisodos offers both outcomes');
      }
      done=true;continue;
     }
     respond(R.SELECT_IDLECMD,{action:A.TO_EP});
    }else if(p.type===M.SELECT_CHAIN){
     const flipIndex=uses&&scenario.interrupted?p.selects.findIndex(c=>c.code===flip):-1;
     if(flipIndex>=0){respond(R.SELECT_CHAIN,{index:flipIndex});continue;}
     const index=turn===2||(scenario.shared&&turn===4)?p.selects.findIndex(c=>c.code===eisodos):-1;
     if(index>=0){
      if(scenario.shared)assert.equal(uses,turn===2?0:1,'Second copy shares the named limit');
      uses++;
     }
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(p.type===M.SELECT_EFFECTYN)respond(R.SELECT_EFFECTYN,{yes:false});
    else if(p.type===M.SELECT_UNSELECT_CARD){
     const index=p.select_cards.findIndex(c=>[first,second].includes(c.code)&&c.sequence<2);
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:index});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===field||c.code===deck);
     respond(R.SELECT_CARD,{indicies:index>=0&&uses?[index]:p.selects.slice(0,p.min).map((_,i)=>i)});
    }else if(p.type===M.SELECT_OPTION){
     optionOffered=true;
     respond(R.SELECT_OPTION,{index:scenario.revive?0:1});
    }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else if(p.type===M.SELECT_PLACE){
     const monster=(p.field_mask&0x7f)!==0x7f;
     const sequence=(monster?[5,6,0,1,2,3,4]:[0,1,2,3,4]).find(i=>(p.field_mask&(1<<((monster?0:8)+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:monster?L.MZONE:L.SZONE,sequence}]});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/eisodos-banished-quick'+(perCopy?'-per-copy':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
