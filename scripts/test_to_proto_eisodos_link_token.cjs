'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const nifal=process.argv.includes('--nifal');
const ratsach=process.argv.includes('--ratsach');
const mixedRatings=process.argv.includes('--mixed-ratings');
const qerets=mixedRatings||process.argv.includes('--qerets');
const crawler=process.argv.includes('--crawler');
const chrono=nifal?254894701:ratsach?242838495:qerets?259086544:crawler?213611313:241543138, recipient=900009645, source=900009646, second=900009648, token=240299293, limiter=900009649;
const inert='local s,id=GetID() function s.initial_effect(c) end';

function banishSpell(origin){
 return `local s,id=GetID()
local function chrono(tp)
 return Duel.GetFirstMatchingCard(Card.IsCode,tp,${origin},0,nil,${chrono})
end
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
  if chk==0 then return chrono(tp)~=nil end
 end)
 e:SetOperation(function(e,tp)
  local tc=chrono(tp)
  if tc then Duel.Remove(tc,POS_FACEUP,REASON_EFFECT) end
 end)
 c:RegisterEffect(e)
end`;
}
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const sequential=process.argv.includes('--sequential-tokens');
 const perCopy=process.argv.includes('--per-copy-limit');
 const scenarios=[
  {name:'Distinct Effect Monsters Link Summon',link:true,legal:true},
  {name:'Same-name materials',link:true,same:true},
  {name:'Normal Monster material',link:true,normal:true},
  {name:'Face-down material',link:true,hidden:true},
  {name:'Exactly two open zones',slots:2,legal:true},
  {name:'Only one open zone',slots:1},
  {name:'Optional Token trigger declined',slots:2,legal:true,decline:true},
  {name:'Banished from GY',slots:2,grave:true},
  {name:'One monster at a time',slots:2,limit:true},
  {name:'Shared Token limit and reset',slots:2,legal:true,shared:true},
 ];
 if(crawler)scenarios.splice(0,scenarios.length,
  {name:'Two own Scarstech materials',link:true,legal:true},
  {name:'Two same-name Scarstech materials',link:true,same:true,legal:true},
  {name:'Scarstech Normal Monster material',link:true,normal:true,legal:true},
  {name:'Wrong series material',link:true,wrong:true},
  {name:'Face-down Scarstech material',link:true,hidden:true},
  {name:'Own Crawler blocks second copy',link:true,ownCopy:true},
  {name:'Opponent Crawler permits summon',link:true,opponentCopy:true,legal:true});
 if(qerets)scenarios.splice(0,scenarios.length,
  {name:'Five DARK materials',link:true,legal:true},
  {name:'Four non-Link DARK materials',link:true,short:true},
  {name:'LIGHT material cannot complete Link rating',link:true,wrong:true},
  {name:'Face-down material cannot complete Link rating',link:true,hidden:true},
  {name:'Own Qerets blocks second copy',link:true,ownCopy:true},
  {name:'Opponent Qerets permits summon',link:true,opponentCopy:true,legal:true});
 if(mixedRatings)scenarios.splice(0,scenarios.length,
  {name:'DARK Link-3 plus two DARK monsters',link:true,rating:3,legal:true},
  {name:'DARK Link-4 plus one DARK monster is below minimum',link:true,rating:4});
 if(ratsach)scenarios.splice(0,scenarios.length,
  {name:'Three Galaxy monsters',link:true,legal:true},
  {name:'Galaxy Link-2 plus one Galaxy monster',link:true,rating:2,legal:true},
  {name:'Two ordinary monsters lack Link rating',link:true,short:true},
  {name:'One non-Galaxy monster',link:true,wrong:true},
  {name:'One face-down monster',link:true,hidden:true},
  {name:'Own Ratsach blocks second copy',link:true,ownCopy:true},
  {name:'Opponent Ratsach permits summon',link:true,opponentCopy:true,legal:true});
 if(nifal)scenarios.splice(0,scenarios.length,
  {name:'Four monsters including one Scarstech Normal Monster',link:true,normal:true,legal:true},
  {name:'Scarstech Link-3 and one ordinary monster',link:true,rating:3,legal:true},
  {name:'Three ordinary materials lack Link rating',link:true,count:3},
  {name:'A single Scarstech Link-4 is below the material minimum',link:true,rating:4,count:1},
  {name:'Four non-Scarstech materials',link:true,wrong:true},
  {name:'Only Scarstech is face-down',link:true,hidden:true},
  {name:'Own Nifal blocks second copy',link:true,ownCopy:true},
  {name:'Opponent Nifal permits summon',link:true,opponentCopy:true,legal:true});
 const results=[];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const base={alias:0,setcodes:crawler?[0x52f8]:[],type:33,level:2,attribute:qerets?32:1,race:ratsach?0x80000000n:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[chrono,candidateCard(chrono)],[token,candidateCard(token)],
   [recipient,{...base,code:recipient}],[second,{...base,code:second,race:ratsach&&scenario.wrong?1n:base.race,attribute:qerets&&scenario.wrong?16:base.attribute,setcodes:scenario.wrong?[]:nifal?[0x52f8]:base.setcodes,type:scenario.rating?0x4000021:scenario.normal?17:33,level:scenario.rating||base.level,link_marker:scenario.rating===3?42:scenario.rating===4?170:scenario.rating===2?40:0}],
   [source,{...base,code:source,type:2}],[limiter,{...base,code:limiter,type:0x20002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${limiter}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_FIELD)
     e:SetCode(59822133)
     e:SetRange(LOCATION_SZONE)
     e:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
     e:SetTargetRange(1,1)
     c:RegisterEffect(e)
    end`;
   if(name===`c${source}.lua`)return banishSpell(scenario.grave?'LOCATION_GRAVE':'LOCATION_MZONE');
   if([token,recipient,second].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(mixedRatings&&process.argv.includes('--min-two')&&name===`c${chrono}.lua`)
    return lua.replace('Card.IsLinkAttribute,ATTRIBUTE_DARK),3)','Card.IsLinkAttribute,ATTRIBUTE_DARK),2)');
   if((qerets||crawler||ratsach||nifal)&&process.argv.includes('--no-unique')&&name===`c${chrono}.lua`)return lua.replace('c:SetUniqueOnField(1,0,id)','');
   if(perCopy&&name===`c${chrono}.lua`)return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   return sequential&&name===`c${chrono}.lua`?lua.replace(/Duel.SpecialSummonStep/g,'Duel.SpecialSummon').replace('Duel.SpecialSummonComplete()',''):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let uses=0,offers=0,turn=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   assert(core.loadScript(duel,'eisodos-link-compat.lua',
    'if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Card.IsLinkType then Card.IsLinkType=Card.IsType end'));
   if(qerets)assert(core.loadScript(duel,'qerets-link-attribute-compat.lua',
    'if not Card.IsLinkAttribute then Card.IsLinkAttribute=Card.IsAttribute end'));
   const add=(code,location,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team:0,duelist:0,code,controller:0,location,sequence,position});
   const origin=scenario.grave?L.GRAVE:L.MZONE;
   if(scenario.link){
    add(chrono,L.EXTRA);
    if(scenario.ownCopy||scenario.opponentCopy){
     const player=scenario.opponentCopy?1:0;
     core.duelNewCard(duel,{team:player,duelist:0,code:chrono,controller:player,location:L.MZONE,sequence:qerets||ratsach||nifal?5:3,position:P.FACEUP_ATTACK});
    }
    if(!nifal||scenario.count!==1)add(recipient,L.MZONE);
    add(scenario.same?recipient:second,L.MZONE,1,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
    if(nifal&&!scenario.rating)for(let seq=2;seq<(scenario.count??4);seq++)add(recipient,L.MZONE,seq);
    if(ratsach&&!scenario.short&&!scenario.rating)add(recipient,L.MZONE,2);
    if(qerets)for(let seq=2;seq<(scenario.rating?(scenario.rating===3?3:2):scenario.short?4:5);seq++)add(recipient,L.MZONE,seq);
   }else if(scenario.shared){
    for(let sequence=0;sequence<3;sequence++){add(chrono,origin,sequence);add(source,L.HAND);}
   }else{
    add(chrono,origin,5);
    add(source,L.HAND);
    for(let i=0;i<5-scenario.slots;i++)add(recipient,L.MZONE,i);
   }
   if(scenario.limit)add(limiter,L.SZONE);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<150&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(scenario.shared&&uses){
      const expected=uses===3?2:1;
      assert.equal(trace.filter(m=>m.type===M.SPSUMMONED).length,expected,'Token trigger completion count');
      assert.equal(offers,expected,'Token trigger offer count');
      if(uses===3){done=true;continue;}
      if(uses===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     }
     if(uses&&!scenario.shared){
      if(scenario.link){
       assert(trace.some(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===L.EXTRA&&m.to.location===L.MZONE),'Link monster enters from Extra Deck');
       assert.equal(trace.filter(m=>m.type===M.MOVE&&[recipient,second].includes(m.card)&&m.to.location===L.GRAVE).length,nifal?(scenario.rating?2:4):ratsach?(scenario.rating?2:3):scenario.rating?3:qerets?5:2);
      }else{
       assert(trace.some(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===origin&&m.to.location===L.REMOVED),'Actual banishment');
       assert.equal(Boolean(offers),Boolean(scenario.legal),'Token trigger availability');
       const expected=scenario.legal&&!scenario.decline?2:0;
       const Q=mod.OcgQueryFlags;
       const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.LEVEL|Q.ATTRIBUTE|Q.RACE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE});
       const tokens=field.filter(c=>c?.code===token);
       assert.equal(tokens.length,expected,'Actual Token count');
       for(const c of tokens)assert.deepEqual([c.level,c.attribute,BigInt(c.race),c.attack,c.defense],[1,16,0x80000000n,0,0]);
       assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===token).length,expected,'Both Token summons begin');
       assert.equal(trace.filter(m=>m.type===M.SPSUMMONED).length,expected?1:0,'Both Tokens share one completion event');
      }
      done=true;continue;
     }
     if(scenario.link){
      const index=p.special_summons.findIndex(c=>c.code===chrono);
      assert.equal(index>=0,Boolean(scenario.legal),'Link material eligibility');
      if(index<0){done=true;continue;}
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_SPECIAL_SUMMON,index});
     }else{
      const index=p.activates.findIndex(c=>c.code===source);
      assert(index>=0,'Banishment fixture available');
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
     }
    }else if(p.type===M.SELECT_EFFECTYN){
     offers++;
     respond(R.SELECT_EFFECTYN,{yes:!scenario.decline});
    }else if(p.type===M.SELECT_CHAIN){
     const index=!scenario.link?p.selects.findIndex(c=>c.code===chrono):-1;
     if(index>=0)offers++;
     respond(R.SELECT_CHAIN,{index:index>=0&&!scenario.decline?index:p.forced?0:null});
    }else if(p.type===M.SELECT_UNSELECT_CARD){
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:0});
    }else if(p.type===M.SELECT_CARD){
     respond(R.SELECT_CARD,{indicies:p.selects.slice(0,p.min).map((_,i)=>i)});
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
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/eisodos-link-token'+(sequential?'-sequential':perCopy?'-per-copy':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
