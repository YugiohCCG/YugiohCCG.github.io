'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const card=Number(process.env.CCG_TO_PROTO_QUICK_CARD||246380598);
const token=240299293, first=900009641, second=900009642, disruptor=900009644, statLock=900009647;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const disruption=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${first})
  if tc then Duel.ChangePosition(tc,POS_FACEDOWN_DEFENSE) end
 end)
 c:RegisterEffect(e)
end`;

const lockStats=(partial,self)=>`local s,id=GetID()
function s.initial_effect(c)
 for code,value in pairs(${self?'{[EFFECT_UPDATE_ATTACK]=500,[EFFECT_UPDATE_DEFENSE]=300}':partial?'{[EFFECT_SET_ATTACK_FINAL]=0}':'{[EFFECT_SET_ATTACK_FINAL]=0,[EFFECT_SET_DEFENSE_FINAL]=0}'}) do
  local e=Effect.CreateEffect(c)
  e:SetType(EFFECT_TYPE_FIELD)
  e:SetCode(code)
  e:SetRange(LOCATION_SZONE)
  e:SetTargetRange(LOCATION_MZONE,0)
  e:SetTarget(function(e,tc) return tc:IsCode(${card}) end)
  e:SetValue(value)
  c:RegisterEffect(e)
 end
end`;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const perCopy=process.argv.includes('--per-copy-limit');
 const modes=card===244013196?['ordinary','interrupted']:['ordinary','interrupted','shared'];
 if(process.argv.includes('--blocked-gain'))modes.push('blocked','partial','self');
 const results=[];
 for(const mode of modes){
  const interrupted=mode==='interrupted', shared=mode==='shared', blocked=mode==='blocked', partial=mode==='partial', self=mode==='self';
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1700,defense:900,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[card,candidateCard(card)],[token,candidateCard(token)],
   [first,{...base,code:first}],[second,{...base,code:second,attack:1100,defense:700}],
   [disruptor,{...base,code:disruptor,type:0x10002}],[statLock,{...base,code:statLock,type:0x20002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${statLock}.lua`)return lockStats(partial,self);
   if(name===`c${disruptor}.lua`)return disruption;
   if([token,first,second].some(code=>name===`c${code}.lua`))return inert;
   const file=[name===`c${card}.lua`&&process.env.CCG_TO_PROTO_QUICK_OVERLAY,
    process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   return perCopy&&name===`c${card}.lua`?lua.replace(/(e[68]:SetCountLimit\(1),id\)/,'$1)'):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,
   seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:code=>cards.get(code),
   scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let uses=0,turn=0,selection,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(card,L.MZONE,0);
   add(token,L.MZONE,0,1);
   add(first,L.MZONE,1);
   add(second,L.MZONE,1,1);
   if(interrupted)add(disruptor,L.SZONE,1,0,P.FACEDOWN_DEFENSE);
   if(blocked||partial||self)add(statLock,L.SZONE,0);
   if(shared){add(card,L.MZONE,0,2);add(token,L.MZONE,0,3);}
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
     const index=p.activates.findIndex(c=>c.code===card);
     if(shared&&uses===1&&turn===1){
      assert.equal(index,-1,'Second copy shares the named turn limit');
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     if(!uses||(shared&&uses===1)){
      if(shared&&!uses)assert.equal(p.activates.filter(c=>c.code===card).length,2,'Both copies initially eligible');
      assert(index>=0,'Token Quick Effect is available');
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     const flags=Q.CODE|Q.ATTACK|Q.DEFENSE|Q.STATUS;
     const foe=core.duelQueryLocation(duel,{flags,controller:1,location:L.MZONE}).filter(Boolean);
     const own=core.duelQueryLocation(duel,{flags,controller:0,location:L.MZONE}).find(c=>c?.code===card);
     if(interrupted)assert(trace.some(m=>m.type===M.POS_CHANGE&&m.code===first),'Chained flip resolved');
     assert(trace.some(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE),'Token paid');
     const useSecond=interrupted||shared;
     const recipient=self?own:foe.find(c=>c.code===(useSecond?second:first));
     const expected=useSecond?[1100,700]:[1700,900];
     if(shared)assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE).length,2);
     assert.equal(selection?.resolving,true,'Monster must be chosen at resolution '+JSON.stringify({selection,recipient,own}));
     assert.equal(selection.code,recipient.code);
     if(card===246380598)assert.deepEqual([recipient.attack,recipient.defense],expected.map(x=>x*2),'Recipient stats double');
     else if(card===244013196){
      assert.deepEqual([own.attack,own.defense],expected,'Chrono gains recipient stats');
      assert(recipient.status&1,'Chrono negates the selected monster');
     }else{
      const recipients=core.duelQueryLocation(duel,{flags,controller:0,location:L.MZONE}).filter(c=>c?.code===card);
      const sum=recipients.reduce(([atk,def],c)=>[atk+c.attack,def+c.defense],[0,0]);
      assert.deepEqual(sum,blocked||self?[0,0]:partial?[0,900]:shared?[2800,1600]:expected,'Ataxia gains recipient stats when the gain can apply');
      assert.deepEqual([recipient.attack,recipient.defense],blocked?expected:[0,0],'Recipient loses stats only after Ataxia gains stats');
      if(shared)assert.equal(foe.find(c=>c.code===first).attack,0);
     }
     done=true;
    }else if(p.type===M.SELECT_CARD){
     const resolving=trace.some(m=>m.type===M.CHAIN_SOLVING)&&(!interrupted||trace.some(m=>m.type===M.POS_CHANGE&&m.code===first));
     const choice=p.selects.findIndex(c=>c.code===(resolving&&self?card:resolving&&(interrupted||uses===2)?second:first));
     if(choice>=0)selection={resolving,code:p.selects[choice].code};
     const index=choice>=0?choice:p.selects.findIndex(c=>c.code===token);
     assert(index>=0,'Named Token or recipient available');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_CHAIN){
     const index=uses&&interrupted?p.selects.findIndex(c=>c.code===disruptor):-1;
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  const scenario=self?'Ataxia chooses itself with boosted stats':partial?'Only Ataxia DEF can increase':blocked?'Blocked Ataxia stat gain':shared?'Shared Quick Effect limit and reset':interrupted?'Chained flip changes eligibility':'Ordinary resolution choice';
  results.push({scenario,failure,selection,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 const suffix=(process.argv.includes('--blocked-gain')?'-blocked-gain':'')+(perCopy?'-per-copy':process.env.CCG_TO_PROTO_QUICK_OVERLAY?'-candidate':'-installed');
 fs.writeFileSync(path.resolve(__dirname,`../output/fresh-ccg-september/to-proto-stat-choice-${card}${suffix}.json`),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
