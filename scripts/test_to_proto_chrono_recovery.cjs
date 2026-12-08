'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const chrono=Number(process.env.CCG_RECOVERY_CARD||244013196), recipient=900009645, source=900009646, response=900009648;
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
 const perCopy=process.argv.includes('--per-copy-limit');
 const scenarios=[
  {name:'Field banishment recovers to Hand',offer:true},
  {name:'Optional recovery declined',offer:true,decline:true},
  {name:'Hand banishment',hand:true},
  {name:'Different archetype',wrong:true},
  {name:'Face-down banished recipient',hidden:true},
  {name:'Opponent recipient',opposing:true},
  {name:'Same name',same:true},
  {name:'Shared recovery limit and reset',offer:true,shared:true},
 ];
 if(process.argv.includes('--edges'))scenarios.splice(1,scenarios.length-1,
  {name:'Hand return redirected to GY',offer:true,redirect:true},
  {name:'Target moved to GY by chained response',offer:true,interrupt:true});
 const results=[];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[chrono,candidateCard(chrono)],
   [recipient,{...base,code:recipient,setcodes:scenario.wrong?[]:[0xe80d]}],
   [source,{...base,code:source,type:2}],[response,{...base,code:response,type:0x10002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${source}.lua`)return banishSpell(scenario.hand?'LOCATION_HAND':'LOCATION_MZONE');
   if(name===`c${recipient}.lua`)return scenario.redirect?`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_SINGLE)
 e:SetCode(EFFECT_TO_HAND_REDIRECT)
 e:SetValue(LOCATION_GRAVE)
 c:RegisterEffect(e)
end`:inert;
   if(name===`c${response}.lua`)return `local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,1-tp,LOCATION_REMOVED,0,nil,${recipient})
  assert(tc and Duel.SendtoGrave(tc,REASON_EFFECT)==1)
 end)
 c:RegisterEffect(e)
end`;
   const file=[process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   return perCopy&&name===`c${chrono}.lua`?lua.replace(/(e\d+:SetCountLimit\(1),id\+100\)/,'$1)'):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attempts=0,offers=0,turn=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const origin=scenario.hand?L.HAND:L.MZONE;
   const add=(code,location,team=0,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(chrono,origin);
   add(scenario.same?chrono:recipient,L.REMOVED,scenario.opposing?1:0,0,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   add(source,L.HAND);
   if(scenario.interrupt)add(response,L.SZONE,1,0,P.FACEDOWN_DEFENSE);
   if(scenario.shared){
    for(let i=1;i<=2;i++){add(chrono,L.MZONE,0,i);add(source,L.HAND);add(recipient,L.REMOVED);}
   }
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<220&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(attempts){
      const moves=trace.filter(m=>m.type===M.MOVE&&m.card===recipient&&m.from.location===L.REMOVED&&m.to.location===L.HAND);
      const expected=scenario.shared?(attempts===3?2:1):scenario.offer&&!scenario.decline&&!scenario.redirect&&!scenario.interrupt?1:0;
      assert.equal(moves.length,expected,'Actual Hand receipt count');
      if(scenario.redirect||scenario.interrupt)assert(trace.some(m=>m.type===M.MOVE&&m.card===recipient&&m.from.location===L.REMOVED&&m.to.location===L.GRAVE),'Actual move to GY');
      if(scenario.interrupt)assert(trace.some(m=>m.type===M.CHAINING&&m.code===response),'Actual chained response');
      const reveals=trace.filter(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===recipient));
      assert.equal(reveals.length,expected,'Hand receipt is revealed once');
      const banishes=trace.filter(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===origin&&m.to.location===L.REMOVED);
      assert.equal(banishes.length,attempts,'Chrono was banished from the intended location');
      if(scenario.shared&&attempts===2&&turn===1){
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      if(!scenario.shared||attempts===3){
       assert.equal(offers,scenario.shared?2:scenario.offer?1:0,'Recovery offer count');
       done=true;continue;
      }
     }
     const index=p.activates.findIndex(c=>c.code===source);
     assert(index>=0,'Banishment fixture available');
     attempts++;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
    }else if(p.type===M.SELECT_EFFECTYN){
     assert(scenario.offer&&attempts!==2,'Unexpected recovery offer');
     offers++;
     respond(R.SELECT_EFFECTYN,{yes:!scenario.decline});
    }else if(p.type===M.SELECT_CHAIN){
     const responseIndex=scenario.interrupt&&offers>0?p.selects.findIndex(c=>c.code===response):-1;
     if(responseIndex>=0){respond(R.SELECT_CHAIN,{index:responseIndex});continue;}
     const index=p.selects.findIndex(c=>c.code===chrono);
     if(index>=0){assert(scenario.offer&&attempts!==2,'Unexpected recovery offer');offers++;}
     respond(R.SELECT_CHAIN,{index:index>=0&&!scenario.decline?index:p.forced?0:null});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===recipient);
     assert(index>=0,'Eligible recipient is selectable');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/chrono-recovery'+(perCopy?'-per-copy':'')+(process.argv.includes('--edges')?'-edges'+(chrono===244013196?'':'-'+chrono):'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
