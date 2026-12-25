'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const chrono=244013196, token=240299293, target=900009641, counter=900009642, observer=900009643, disruptor=900009644;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const disruption=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${target})
  if tc then Duel.ChangePosition(tc,POS_FACEDOWN_DEFENSE) end
 end)
 c:RegisterEffect(e)
end`;
const monitor=fixStats=>`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
 e:SetRange(LOCATION_SZONE)
 e:SetCode(EVENT_ADJUST)
 e:SetOperation(function()
  if c:GetFlagEffect(id)>0 then return end
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,0,LOCATION_MZONE,nil,${target})
  local gc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_GRAVE,0,nil,${counter})
  if not (tc and gc) then return end
  c:RegisterFlagEffect(id,0,0,1)
  tc:SetTurnCounter(2)
  gc:SetTurnCounter(4)
 end)
 c:RegisterEffect(e)
 local e2=e:Clone()
 e2:SetCode(EVENT_CHAIN_END)
 e2:SetOperation(function()
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,0,LOCATION_MZONE,nil,${target})
  local gc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_GRAVE,0,nil,${counter})
  Debug.Message(string.format("audit:%s:%d:%d:%d",tostring(tc:IsDisabled()),tc:GetTurnCounter(),gc:GetTurnCounter(),c:GetTurnCounter()))
 end)
 c:RegisterEffect(e2)
 ${fixStats?`
 for _,code in ipairs({EFFECT_SET_ATTACK_FINAL,EFFECT_SET_DEFENSE_FINAL}) do
  local lock=Effect.CreateEffect(c)
  lock:SetType(EFFECT_TYPE_FIELD)
  lock:SetCode(code)
  lock:SetRange(LOCATION_SZONE)
  lock:SetTargetRange(LOCATION_MZONE,0)
  lock:SetTarget(function(e,tc) return tc:IsCode(${chrono}) end)
  lock:SetValue(0)
  c:RegisterEffect(lock)
 end`:''}
end`;

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const control=process.argv[2];
 const results=[];
 const scenarios=[
  {name:'Negate, gain and advance',legal:true},
  {name:'Zero ATK and DEF still negates',legal:true,atk:0,def:0},
  {name:'Only ATK gains',legal:true,def:0},
  {name:'Only DEF gains',legal:true,atk:0},
  {name:'Stat gain blocked',legal:true,fixStats:true},
  {name:'Target flipped face-down in chain',legal:true,interrupted:true},
  {name:'Wrong Token',wrong:true},
  {name:'Shared limit across two copies and reset',legal:true,shared:true},
 ];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1700,defense:900,lscale:0,rscale:0,link_marker:0};
  const paid=scenario.wrong?counter:token;
  const fixtures=new Map([[chrono,candidateCard(chrono)],[token,candidateCard(token)],
   [disruptor,{...base,code:disruptor,type:0x10002}],[counter,{...base,code:counter}],[observer,{...base,code:observer,type:0x20002}],
   [target,{...base,code:target,attack:scenario.atk??base.attack,defense:scenario.def??base.defense}]]);
  const reader=name=>{
   if(name===`c${disruptor}.lua`)return disruption;
   if(name===`c${observer}.lua`)return monitor(scenario.fixStats);
   if(name==='c0.lua')return '';
   if([token,target,counter].some(code=>name===`c${code}.lua`))return inert;
   const file=[name===`c${chrono}.lua`&&process.env.CCG_CHRONO_QUICK_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(name===`c${chrono}.lua`&&control==='--no-counter-step')return lua.replace('cc:GetTurnCounter()+1','cc:GetTurnCounter()');
   if(name===`c${chrono}.lua`&&control==='--per-copy-limit')return lua.replace('e4:SetCountLimit(1,id)','e4:SetCountLimit(1)');
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,
   seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:code=>fixtures.get(code),
   scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let uses=0,turn=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
   add(chrono,L.MZONE,0,0);
   add(paid,L.MZONE,0,1);
   add(target,L.MZONE,1,0);
   add(counter,L.GRAVE,0);
   add(observer,L.SZONE,0);
   if(scenario.shared){add(chrono,L.MZONE,0,2);add(token,L.MZONE,0,3);}
   if(scenario.interrupted)core.duelNewCard(duel,{team:1,duelist:0,code:disruptor,controller:1,location:L.SZONE,sequence:0,position:P.FACEDOWN_DEFENSE});
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<140&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     const index=p.activates.findIndex(c=>c.code===chrono);
     if(!uses){
      assert.equal(index>=0,Boolean(scenario.legal),'Chrono requires the named Token');
      if(index<0){done=true;continue;}
      if(scenario.shared)assert.equal(p.activates.filter(c=>c.code===chrono).length,2);
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(scenario.shared&&uses===1){
      if(turn===1){
       assert.equal(index,-1,'Second copy must share the named limit');
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      assert(index>=0,'Quick Effect resets by the next own turn');
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     assert.equal(index,-1,'Second copy must share the named limit');
     assert(trace.some(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE),'Named Token paid as cost');
     const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE}).filter(Boolean);
     const [atk,def]=(scenario.fixStats||scenario.interrupted)?[0,0]:[scenario.atk??base.attack,scenario.def??base.defense];
     const totals=field.filter(c=>c.code===chrono).reduce(([a,d],c)=>[a+c.attack,d+c.defense],[0,0]);
     assert.deepEqual(totals,[atk*uses,def*uses],'Chrono receives both expected stats');
     if(scenario.shared)assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE).length,2);
     const status=scenario.shared?'audit:true:4:6:0':scenario.interrupted?'audit:false:2:4:0':atk>0||def>0?'audit:true:3:5:0':'audit:true:2:4:0';
     if(scenario.interrupted)assert(trace.some(m=>m.type===M.POS_CHANGE&&m.code===target&&m.position===P.FACEDOWN_DEFENSE),'Target position changed in chain');
     assert(logs.some(x=>x.message===status),JSON.stringify(logs));
     done=true;
    }else if(p.type===M.SELECT_CARD){
     const targetIndex=p.selects.findIndex(c=>c.code===target);
     const index=targetIndex>=0?targetIndex:p.selects.findIndex(c=>c.code===token||c.code===chrono);
     assert(index>=0,'Named Token or opposing monster selectable');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_CHAIN){
     const index=scenario.interrupted&&uses?p.selects.findIndex(c=>c.code===disruptor):-1;
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/chrono-quick'+(process.env.CCG_CHRONO_QUICK_OVERLAY?'-'+path.basename(process.env.CCG_CHRONO_QUICK_OVERLAY):'')+(control||'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
