const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');
const spell=245395343,fixture=900009701;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),results=[];
 for(const scenario of ['main','battle','battle-decline','shared','reverse','redirect','battle-redirect']){
  const trace=[],logs=[];
  const mainRecovery=['main','redirect'].includes(scenario);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${fixture}.lua`)return `local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_QUICK_O)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetRange(LOCATION_MZONE)
 e:SetCountLimit(1)
 e:SetCondition(function() return Duel.IsBattlePhase() end)
 e:SetOperation(function(e,tp)
  local target=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${spell})
  if target then Duel.Remove(target,POS_FACEUP,REASON_EFFECT) end
 end)
 c:RegisterEffect(e)
end`;
   const installed=path.join(process.env.CCG_OMEGA_SCRIPTS,name); const lua=fs.readFileSync(fs.existsSync(installed)?installed:path.join('tmp/omega_scripts',name),'utf8');return name===`c${spell}.lua`&&process.argv.includes('--separate')?lua.replace('e3:SetCode(EVENT_REMOVE)','e3:SetCountLimit(1,id+100) e3:SetCode(EVENT_REMOVE)'):process.argv.includes('--unguarded')&&name===`c${spell}.lua`?lua.replace(' and c:IsLocation(LOCATION_HAND) and c:IsControler(tp)',''):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:team,team2:team,scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message}),cardReader:code=>code===spell?candidateCard(code):{code,alias:0,setcodes:[],type:33,level:4,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0}});
  let afterBattle=false,resetUsed=false,usedMain=false,done=false,started=false,offered=false,turn=0,failure=null;
  try{
   for(const n of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,n,reader(n)));
   const add=(code,location,team=0,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
   add(spell,mainRecovery?L.REMOVED:L.GRAVE);
   if(['shared','reverse'].includes(scenario))add(spell,L.REMOVED);
   add(fixture,L.MZONE);
   for(let t=0;t<2;t++)for(let i=0;i<5;i++)add(fixture,L.DECK,t,i);
   if(scenario.endsWith('redirect'))assert(core.loadScript(duel,'recovery-redirect.lua',`local e=Effect.GlobalEffect()
e:SetType(EFFECT_TYPE_FIELD)
e:SetCode(EFFECT_TO_HAND_REDIRECT)
e:SetTargetRange(LOCATION_REMOVED,0)
e:SetTarget(function(e,c) return c:IsCode(245395343) end)
e:SetValue(LOCATION_DECK)
Duel.RegisterEffect(e,0)`));
   core.startDuel(duel);
   for(let i=0;i<200&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));assert.notEqual(state,S.END);
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(scenario==='reverse'&&afterBattle&&p.type===M.SELECT_IDLECMD){
     const index=p.activates.findIndex(x=>x.code===spell&&x.location===L.REMOVED);
     if(turn===3)assert(index<0,'Battle recovery did not block Main Phase 2');
     if(turn>=5&&p.player===0){
      if(resetUsed){
       const returns=trace.filter(m=>m.type===M.MOVE&&m.card===spell&&m.from.location===L.REMOVED&&m.to.location===L.HAND);
       assert.equal(returns.length,2,'Second copy did not recover after reset');done=true;
      }else{
       assert(index>=0,'Limit did not reset');resetUsed=true;
       core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});
      }
     }else core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});
    }else if((mainRecovery&&p.type===M.SELECT_IDLECMD&&started)||(!mainRecovery&&p.type===M.SELECT_BATTLECMD&&started)){
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===spell&&m.from.location===L.REMOVED&&m.to.location===L.HAND).length,['battle-decline','redirect','battle-redirect'].includes(scenario)?0:1);
     if(scenario.endsWith('redirect')){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===spell&&m.to.location===L.DECK),'Redirect did not move the Spell into Deck');
      assert(!trace.some(m=>m.type===M.CONFIRM_CARDS),'Redirected Spell was revealed');
     }
     if(!mainRecovery)assert.equal(offered,scenario!=='shared','Battle recovery availability mismatch');
     if(scenario==='reverse'){afterBattle=true;core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.TO_M2});}else done=true;
    }else if(p.type===M.SELECT_IDLECMD){
     if(scenario==='shared'&&!usedMain&&turn===3&&p.player===0){
      const index=p.activates.findIndex(x=>x.code===spell);assert(index>=0);usedMain=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});
     }else if(mainRecovery){
      const index=p.activates.findIndex(x=>x.code===spell);assert(index>=0,'Main Phase recovery unavailable');
      started=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});
     }else core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:p.player===0&&turn>1&&p.to_bp?A.TO_BP:A.TO_EP});
    }else if(p.type===M.SELECT_BATTLECMD){
     const index=p.chains.findIndex(x=>x.code===fixture);assert(index>=0,'Battle banishing effect unavailable');
     started=true;core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.SELECT_ACTIVATE,index});
    }else if(p.type===M.SELECT_EFFECTYN&&p.code===spell){
     offered=true;core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:scenario!=='battle-decline'});
    }else if(p.type===M.SELECT_CHAIN){
     const index=p.selects.findIndex(x=>x.code===spell);if(index>=0)offered=true;
     core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0&&scenario!=='battle-decline'?index:p.forced?0:null});
    }else throw Error('Unhandled '+JSON.stringify(p));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}
  results.push({scenario,failure,trace,logs});console.log(failure?'FAIL '+scenario+': '+failure:'PASS '+scenario);
 }
 fs.writeFileSync('output/fresh-ccg-september/fusion-intergalactica-recovery'+(process.argv.includes('--unguarded')?'-unguarded':process.argv.includes('--separate')?'-separate':'')+'.json',JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2));
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
