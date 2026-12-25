'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const cycle=232706629, body=900009631, filler=900009632, spell=900009633;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const cost=900009634, removal=900009635;
const activation=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 c:RegisterEffect(e)
end`;
const removalActivation=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_SZONE,nil,${cycle})
  if tc then Duel.Destroy(tc,REASON_EFFECT) end
 end)
 c:RegisterEffect(e)
end`;
const restricted=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_SINGLE)
 e:SetCode(EFFECT_SPSUMMON_CONDITION)
 e:SetValue(aux.FALSE)
 c:RegisterEffect(e)
end`;
const graveLock=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_SINGLE)
 e:SetCode(EFFECT_NECRO_VALLEY)
 e:SetRange(LOCATION_GRAVE)
 e:SetProperty(EFFECT_FLAG_SINGLE_RANGE)
 c:RegisterEffect(e)
end`;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const enforceConditions=process.argv.includes('--enforce-summoning-conditions');
 const perCopy=process.argv.includes('--per-copy-limit');
 const ignoreDeparture=process.argv.includes('--ignore-departure');
 const results=[];
 const scenarios=[
  {name:'Hand',allowed:true},
  {name:'GY',grave:true,allowed:true},
  {name:'Necrovalley-protected GY',grave:true,graveLock:true},
  {name:'Summoning condition',restricted:true,allowed:true},
  {name:'Full field',full:true,allowed:true},
  {name:'Normal Monster cost',normal:true},
  {name:'Face-down cost',hidden:true},
  {name:'Wrong archetype',wrong:true},
  {name:'Own activation',own:true},
  {name:'Astral Cycle destroyed before resolution',remove:true,allowed:true},
  {name:'Shared limit and reset',shared:true,allowed:true},
 ];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const player=scenario.own?0:1;
  const base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[cycle,candidateCard(cycle)],
   [body,{...base,code:body,type:33,setcodes:scenario.wrong?[]:[0xe80d]}],
   [cost,{...base,code:cost,type:scenario.normal?17:33}],
   [filler,{...base,code:filler}],[spell,{...base,code:spell,type:2}],[removal,{...base,code:removal,type:0x10002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${spell}.lua`)return activation;
   if(name===`c${removal}.lua`)return removalActivation;
   if(name===`c${body}.lua`)return scenario.restricted?restricted:scenario.graveLock?graveLock:inert;
   if([cost,filler].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,process.env.CCG_BASE_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const source=fs.readFileSync(file,'utf8');
   if(ignoreDeparture&&name===`c${cycle}.lua`)return source.replace(
    'function s.spop(e,tp,eg,ep,ev,re,r,rp)\n\tif not e:GetHandler():IsRelateToEffect(e) or ',
    'function s.spop(e,tp,eg,ep,ev,re,r,rp)\n\tif ');
   if(perCopy&&name===`c${cycle}.lua`)return source.replace('SetCountLimit(1,id+100)','SetCountLimit(1)');
   if(enforceConditions&&name===`c${cycle}.lua`)return source.replace('e,0,tp,true,false','e,0,tp,false,false');
   return source;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attempts=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   const origin=scenario.grave?L.GRAVE:L.HAND;
   add(cycle,L.SZONE,0,1);
   add(cost,L.MZONE,0,0,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   add(body,origin,0);
   add(spell,L.HAND,player);
   if(scenario.full)for(let i=1;i<5;i++)add(filler,L.MZONE,0,i);
   if(scenario.remove)add(removal,L.HAND,player);
   if(scenario.shared){
    add(cycle,L.SZONE,0,4);
    add(cost,L.MZONE,0,2);
    add(body,L.HAND,0);
    add(body,L.HAND,0);
    add(spell,L.HAND,player);
    add(spell,L.HAND,player);
   }
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<150&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==player){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(scenario.shared&&attempts){
      const summons=trace.filter(m=>m.type===M.MOVE&&m.card===body&&m.to.location===L.MZONE);
      assert.equal(summons.length,attempts===3?2:1,'Expected cumulative summons after opponent activation '+attempts);
     }
     if(scenario.shared&&attempts===2&&trace.filter(m=>m.type===M.NEW_TURN).length===2){
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     if(scenario.shared&&attempts===3){
      done=true;continue;
     }
     if(!scenario.shared&&attempts){
      const payment=trace.find(m=>m.type===M.MOVE&&m.card===cost&&m.to.location===L.REMOVED);
      const summon=trace.find(m=>m.type===M.MOVE&&m.card===body&&m.to.location===L.MZONE);
      assert.equal(Boolean(payment),Boolean(scenario.allowed),'Cost payment');
      if(scenario.remove){
       const destroyed=trace.find(m=>m.type===M.MOVE&&m.card===cycle&&m.to.location===L.GRAVE);
       assert(destroyed&&trace.indexOf(payment)<trace.indexOf(destroyed),'Removal must resolve after cost payment');
      }
      assert.equal(Boolean(summon),Boolean(scenario.allowed&&!scenario.remove),'Recipient summon');
      if(summon){
       assert.equal(summon.from.location,origin);
       if(scenario.full)assert.equal(summon.to.sequence,0);
      }
      done=true;continue;
     }
     const index=p.activates.findIndex(c=>c.code===spell);
     assert(index>=0,'Test Spell must be available');
     attempts++;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
    }else if(p.type===M.SELECT_PLACE){
     const monster=(p.field_mask&0x1f)!==0x1f;
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((monster?0:8)+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:monster?L.MZONE:L.SZONE,sequence}]});
    }else if(p.type===M.SELECT_CHAIN){
     const removalIndex=scenario.remove&&trace.some(m=>m.type===M.CHAINING&&m.code===cycle)
      ?p.selects.findIndex(c=>c.code===removal):-1;
     if(removalIndex>=0){respond(R.SELECT_CHAIN,{index:removalIndex});continue;}
     const choices=p.selects.filter(c=>c.code===cycle);
     if(scenario.shared){
      assert(attempts!==2||choices.length===0,'Second opponent activation offered another copy on the same turn');
      if(attempts===1&&choices.length)assert.equal(choices.length,2,'Both copies are initially eligible');
     }
     const index=p.selects.findIndex(c=>c.code===cycle);
     if(index>=0)assert(scenario.allowed,'Astral Cycle offered an illegal response');
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(p.type===M.SELECT_CARD)respond(R.SELECT_CARD,{indicies:[0]});
    else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/astral-cycle-response'+(enforceConditions?'-enforce-conditions':perCopy?'-per-copy':ignoreDeparture?'-ignore-departure':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
