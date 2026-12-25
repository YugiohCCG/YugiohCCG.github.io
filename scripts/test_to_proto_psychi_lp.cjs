'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const psychi=217332244, token=240299293, wrong=900009655, modifier=900009656;
const inert='local s,id=GetID() function s.initial_effect(c) end';

function costModifier(divisor){
 return `local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_FIELD)
 e:SetCode(EFFECT_LPCOST_CHANGE)
 e:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
 e:SetRange(LOCATION_SZONE)
 e:SetTargetRange(1,0)
 e:SetValue(function(e,re,rp,val) return ${divisor?'math.floor(val/'+divisor+')':'0'} end)
 c:RegisterEffect(e)
end`;
}
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const perCopy=process.argv.includes('--per-copy-battle-limit');
 const perCopyQuick=process.argv.includes('--per-copy-quick-limit');
 const results=[];
 const scenarios=[
  {name:'Arbitrary LP payment',lp:8000,pay:137},
  {name:'Maximum surviving payment',lp:1001,pay:1000},
  {name:'Two LP can pay one',lp:2,pay:1},
  {name:'One LP disallows payment',lp:1},
  {name:'Wrong tribute',lp:8000,wrong:true},
  {name:'Two copies share the Quick Effect limit and reset',lp:8000,pay:137,quickShared:true},
  {name:'Halved cost gives only paid stats',lp:8000,pay:138,modifier:2,actual:69},
  {name:'Zero cost gives no stats',lp:8000,pay:138,modifier:0,actual:0},
  {name:'Battle damage recovery is mandatory',lp:8000,battle:true},
  {name:'Two copies share battle recovery limit and reset',lp:8000,battle:true,shared:true},
 ];
 for(const scenario of scenarios){
  const trace=[],logs=[];
  const base=candidateCard(psychi);
  const fixtures=new Map([[psychi,scenario.battle?{...base,attack:700}:base],[token,candidateCard(token)],[wrong,{...base,code:wrong,type:33}],[modifier,{...base,code:modifier,type:0x20002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${modifier}.lua`)return costModifier(scenario.modifier);
   if([token,wrong].some(code=>name===`c${code}.lua`))return inert;
   const file=[name===`c${psychi}.lua`&&process.env.CCG_PSYCHI_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(perCopyQuick&&name===`c${psychi}.lua`)return lua.replace('e5:SetCountLimit(1,id)','e5:SetCountLimit(1)');
   return perCopy&&name===`c${psychi}.lua`?lua.replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1)'):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.ATTACK_FIRST_TURN,
   seed:[1n,2n,3n,4n],team1:{...team,startingLP:scenario.lp},team2:team,
   cardReader:code=>fixtures.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let uses=0,attacks=0,turn=0,done=false,failure;
  const paymentDigits=()=>String(scenario.pay??0).padStart(String(scenario.lp-1).length,'0').split('').map(Number);
  let digits=paymentDigits();
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,sequence)=>core.duelNewCard(duel,{team:0,duelist:0,code,controller:0,location:L.MZONE,sequence,position:P.FACEUP_ATTACK});
   add(psychi,0);
   if(scenario.shared)add(psychi,1);
   if(!scenario.battle)add(scenario.wrong?wrong:token,1);
   if(scenario.quickShared){add(psychi,2);add(token,3);}
   if(scenario.modifier!==undefined)core.duelNewCard(duel,{team:0,duelist:0,code:modifier,controller:0,location:L.SZONE,sequence:0,position:P.FACEUP_ATTACK});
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
     if(scenario.battle){respond(R.SELECT_IDLECMD,{action:p.player===0?A.TO_BP:A.TO_EP});continue;}
     if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     const index=p.activates.findIndex(c=>c.code===psychi);
     if(scenario.quickShared&&uses===1&&turn===1){
      assert.equal(index,-1,'Quick Effect is shared across copies');
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     if(!uses||(scenario.quickShared&&uses===1)){
      if(scenario.quickShared&&!uses)assert.equal(p.activates.filter(c=>c.code===psychi).length,2);
      digits=paymentDigits();
      assert.equal(index>=0,Boolean(scenario.pay),'Payment eligibility');
      if(index<0){done=true;continue;}
      uses++;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     const expected=scenario.actual??scenario.pay;
     const paid=trace.filter(m=>m.type===M.PAY_LPCOST&&m.player===0);
     assert.equal(paid.reduce((sum,m)=>sum+m.amount,0),expected*uses,'Actual LP cost');
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE).length,uses,'Actual Token Tribute');
     const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE}).filter(c=>c?.code===psychi);
     assert.deepEqual(field.reduce(([atk,def],c)=>[atk+c.attack,def+c.defense],[0,0]),[expected*uses,expected*uses],'Gain must match the actual LP paid');
     done=true;
    }else if(p.type===M.ANNOUNCE_NUMBER){
     const digit=digits.shift();
     const index=p.options.findIndex(o=>Number(o)===digit);
     assert(index>=0,'Chosen digit must be accepted');
     respond(R.ANNOUNCE_NUMBER,{value:index});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===token);
     assert(index>=0);
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_BATTLECMD){
     if((scenario.shared&&attacks>=2)||(!scenario.shared&&attacks===1)){
      assert.equal(trace.filter(m=>m.type===M.DAMAGE&&m.player===1&&m.amount===700).length,attacks,'Actual battle damage from each attack');
      const expected=attacks===3?2:1;
      assert.equal(trace.filter(m=>m.type===M.RECOVER&&m.player===0&&m.amount===700).length,expected,'Matching mandatory LP recovery with shared cap');
      if(scenario.shared&&attacks===2&&turn===1){
       respond(R.SELECT_BATTLECMD,{action:B.TO_EP});continue;
      }
      if(!scenario.shared||attacks===3){done=true;continue;}
     }
     const index=p.attacks.findIndex(c=>c.code===psychi);
     assert(index>=0);
     attacks++;
     respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
    }else if(p.type===M.SELECT_EFFECTYN){
     assert(!scenario.battle,'Battle recovery must not offer a decline');
     respond(R.SELECT_EFFECTYN,{yes:false});
    }else if(p.type===M.SELECT_CHAIN){
     const index=p.selects.findIndex(c=>c.code===psychi);
     if(scenario.battle&&index>=0)assert(p.forced,'Battle recovery must be mandatory');
     respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/psychi-lp'+(process.env.CCG_PSYCHI_OVERLAY?'-candidate':'')+(perCopy?'-per-copy':perCopyQuick?'-per-copy-quick':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
