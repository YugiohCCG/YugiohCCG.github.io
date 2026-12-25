'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const beginning=234729347, token=240299293, body=900009621, attacker=900009622, spell=900009623;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const targetSpell=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetProperty(EFFECT_FLAG_CARD_TARGET)
 e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
  if chk==0 then return Duel.IsExistingTarget(Card.IsCode,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil,${body}) end
  Duel.SelectTarget(tp,Card.IsCode,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil,${body})
 end)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstTarget()
  assert(tc and tc:IsRelateToEffect(e))
  Duel.Recover(tp,200,REASON_EFFECT)
 end)
 c:RegisterEffect(e)
end`;

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const control=process.argv[2];
 const results=[];
 for(const scenario of ['own-token','no-token','opponent-token','own-targeting','normal-with-token']){
  const ownToken=['own-token','own-targeting','normal-with-token'].includes(scenario);
  const ownTargeting=scenario==='own-targeting';
  const replaceBody=scenario==='normal-with-token';
  const blocksBattle=ownToken&&!replaceBody;
  const blocksTargeting=blocksBattle&&!ownTargeting;
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[beginning,candidateCard(beginning)],[token,candidateCard(token)],
   [body,{...base,code:body,type:replaceBody?17:33}],[attacker,{...base,code:attacker,attack:1500}],
   [spell,{...base,code:spell,type:2}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${spell}.lua`)return targetSpell;
   if([body,attacker,token].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   let lua=fs.readFileSync(file,'utf8');
   if(name===`c${beginning}.lua`){
    if(control==='--no-battle-lock')lua=lua.replace('c:RegisterEffect(e2)','');
    if(control==='--no-target-lock')lua=lua.replace('c:RegisterEffect(e3)','');
   }
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let turn=0,checkedTargeting=false,attacked=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team=0,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
   add(beginning,L.SZONE,0,5);
   add(body,L.MZONE);
   add(attacker,L.MZONE,1);
   if(ownToken||scenario==='opponent-token')add(token,L.MZONE,ownToken?0:1,1);
   add(spell,L.HAND,ownTargeting?0:1);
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
     if(!checkedTargeting&&p.player===Number(!ownTargeting)){
      const index=p.activates.findIndex(c=>c.code===spell);
      assert.equal(index>=0,!blocksTargeting,'Effect targeting follows keeper, token and Effect Monster requirements');
      checkedTargeting=true;
      if(index>=0){respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;}
     }
     respond(R.SELECT_IDLECMD,{action:turn===2?A.TO_BP:A.TO_EP});
    }else if(p.type===M.SELECT_BATTLECMD){
     if(attacked){
      assert(checkedTargeting);
      assert.equal(trace.some(m=>m.type===M.RECOVER&&m.amount===200),!blocksTargeting,'Legal targeting effect actually resolved');
      const attack=trace.find(m=>m.type===M.ATTACK);
      assert(attack,'Attack was declared');
      assert.equal(attack.target?.sequence,blocksBattle?1:0,'Attack reached the proper legal defender');
      done=true;continue;
     }
     const index=p.attacks.findIndex(c=>c.code===attacker);
     assert(index>=0,'Opponent has a legal attack');
     attacked=true;
     respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
    }else if(p.type===M.SELECT_CARD){
     if(attacked)assert.equal(p.selects.some(c=>c.code===body),!blocksBattle,'Battle target legality');
     const i=p.selects.findIndex(c=>c.code===(attacked&&blocksBattle?token:body));
     assert(i>=0,'Expected target selectable');
     respond(R.SELECT_CARD,{indicies:[i]});
    }else if(p.type===M.SELECT_CHAIN)respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario,failure,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/beginning-protection'+(control?'-'+control.slice(2):'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
