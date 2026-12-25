'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const chrono=Number(process.env.CCG_PROCEDURE_CARD||244013196), material=900009631, filler=900009632, summonSpell=900009636, burialSpell=900009637;
const inert='local s,id=GetID() function s.initial_effect(c) end';

const cannotBanish=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_SINGLE)
 e:SetCode(EFFECT_CANNOT_REMOVE)
 c:RegisterEffect(e)
end`;
function testSpell(scenario,burial){
 const location=burial?'LOCATION_MZONE':scenario.grave||scenario.revive?'LOCATION_GRAVE':'LOCATION_HAND';
 const ignore=scenario.ignore?'true':'false';
 const action=burial?'Duel.SendtoGrave(tc,REASON_EFFECT)':`Duel.SpecialSummon(tc,0,tp,tp,${ignore},false,POS_FACEUP_ATTACK)`;
 return `local s,id=GetID()
local function chrono(tp)
 return Duel.GetFirstMatchingCard(Card.IsCode,tp,${location},0,nil,${chrono})
end
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
  local tc=chrono(tp)
  if chk==0 then return tc and (${burial?'true':`tc:IsCanBeSpecialSummoned(e,0,tp,${ignore},false)`}) end
 end)
 e:SetOperation(function(e,tp)
  local tc=chrono(tp)
  if tc then ${action} end
 end)
 c:RegisterEffect(e)
end`;
}
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const allowNormal=process.argv.includes('--allow-normal');
 const scenarios=[
  {name:'Face-up To Proto',legal:true},
  {name:'Only zone freed by cost',legal:true,full:true},
  {name:'Wrong archetype',wrong:true},
  {name:'Face-down material',hidden:true},
  {name:'Opponent material',opposing:true},
  {name:'Chrono in GY',grave:true},
  {name:'Ordinary effect from Hand before procedure',effect:true,wrong:true},
  {name:'Ignore conditions from Hand',effect:true,wrong:true,ignore:true,effectLegal:true},
  {name:'Ordinary revival before procedure',effect:true,grave:true},
  {name:'Ignore conditions in GY before procedure',effect:true,grave:true,ignore:true},
  {name:'Ordinary revival after procedure',effect:true,legal:true,revive:true,effectLegal:true},

  {name:'Material cannot be banished',protected:true},
  {name:'Normal Summon and Set script control',normalControl:true,wrong:true},
 ];
 const results=[];
 for(const scenario of scenarios){
  const logs=[],trace=[];
  const base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const installedCard=candidateCard(chrono);
  const card=scenario.normalControl?{...installedCard,type:33,level:4}:installedCard;
  const cards=new Map([[chrono,card],[material,{...base,code:material,type:33,setcodes:scenario.wrong?[]:[0xe80d]}],
   [filler,{...base,code:filler}],[summonSpell,{...base,code:summonSpell,type:2}],
   [burialSpell,{...base,code:burialSpell,type:2}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${summonSpell}.lua`)return testSpell(scenario,false);
   if(name===`c${burialSpell}.lua`)return testSpell(scenario,true);
   if(name===`c${material}.lua`)return scenario.protected?cannotBanish:inert;
   if(name===`c${filler}.lua`)return inert;
   const file=[name===`c${chrono}.lua`&&process.env.CCG_PROCEDURE_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,process.env.CCG_BASE_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   let source=fs.readFileSync(file,'utf8');
   if(name!==`c${chrono}.lua`||!scenario.normalControl)return source;
   source=source.replace(/^\s*c:(?:EnableReviveLimit\(\)|RegisterEffect\(e0\))/gm,'');
   return allowNormal?source.replace(/^\s*c:RegisterEffect\(e[12]\)/gm,''):source;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attempted=false,buried=false,effectAttempted=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(chrono,scenario.grave?L.GRAVE:L.HAND,0);
   add(material,L.MZONE,scenario.opposing?1:0,0,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   if(scenario.full)for(let i=1;i<5;i++)add(filler,L.MZONE,0,i);
   if(scenario.effect)add(summonSpell,L.HAND,0);
   if(scenario.revive)add(burialSpell,L.HAND,0);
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
     assert.equal(p.player,0);
     if(scenario.effect&&(!scenario.revive||attempted)){
      if(scenario.revive&&!buried){
       const index=p.activates.findIndex(c=>c.code===burialSpell);
       assert(index>=0,'Properly summoned Chrono is on the field');
       buried=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(effectAttempted){
       const origin=scenario.grave||scenario.revive?L.GRAVE:L.HAND;
       assert(trace.some(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===origin&&m.to.location===L.MZONE),
        'Spell actually Special Summons Chrono');
       done=true;continue;
      }
      if(scenario.revive)assert(trace.some(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===L.MZONE&&m.to.location===L.GRAVE));
      const index=p.activates.findIndex(c=>c.code===summonSpell);
      assert.equal(index>=0,Boolean(scenario.effectLegal),'Effect Special Summon availability');
      if(index<0){done=true;continue;}
      effectAttempted=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(attempted){
      const payment=trace.find(m=>m.type===M.MOVE&&m.card===material&&m.to.location===L.REMOVED);
      const summon=trace.find(m=>m.type===M.MOVE&&m.card===chrono&&m.from.location===L.HAND&&m.to.location===L.MZONE);
      assert(payment&&summon&&trace.indexOf(payment)<trace.indexOf(summon),'Banish material before summoning Chrono');
      if(scenario.full)assert.equal(summon.to.sequence,0);
      done=true;continue;
     }
     const normalOptions=[p.summons,p.monster_sets].map(entries=>entries.some(c=>c.code===chrono));
     assert.deepEqual(normalOptions,[false,false],'Chrono Normal Summon and Set availability');
     const index=p.special_summons.findIndex(c=>c.code===chrono);
     assert.equal(index>=0,Boolean(scenario.legal),'Chrono procedure availability');
     if(index<0){done=true;continue;}
     attempted=true;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_SPECIAL_SUMMON,index});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===material);
     assert(index>=0,'Eligible material is selectable');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_PLACE){
     const monster=(p.field_mask&0x1f)!==0x1f;
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((monster?0:8)+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:monster?L.MZONE:L.SZONE,sequence}]});
    }else if(p.type===M.SELECT_CHAIN)respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/chrono-procedure'+(chrono===244013196?'':'-'+chrono)+(process.env.CCG_PROCEDURE_OVERLAY?'-'+path.basename(process.env.CCG_PROCEDURE_OVERLAY):'')+(allowNormal?'-allow-normal':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
