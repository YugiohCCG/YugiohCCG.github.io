'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const ataxia=process.argv.includes('--ataxia'), polemistis=process.argv.includes('--polemistis');
const ektelestis=process.argv.includes('--ektelestis');
const taxis=ektelestis?212684822:polemistis?254065048:ataxia?224225695:246380598, target=900009651, support=900009652, ally=900009653, booster=900009659, clearAura=900009660;
const inert='local s,id=GetID() function s.initial_effect(c) end';
function aura(atk,def,both){
 return `local s,id=GetID()
function s.initial_effect(c)
 for code,value in pairs({[EFFECT_UPDATE_ATTACK]=${atk},[EFFECT_UPDATE_DEFENSE]=${def}}) do
  local e=Effect.CreateEffect(c)
  e:SetType(EFFECT_TYPE_FIELD)
  e:SetCode(code)
  e:SetRange(LOCATION_SZONE)
  e:SetTargetRange(LOCATION_MZONE,LOCATION_MZONE)
  e:SetTarget(function(e,tc) return tc:IsCode(${target}${both?','+ally:''}) end)
  e:SetValue(value)
  c:RegisterEffect(e)
 end
end`;
}
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const scenarios=polemistis?[
  {name:'No stat losses',gain:[0,0]},
  {name:'Opponent loses both stats',atk:-500,def:-300,gain:[500,300]},
  {name:'Own monster loses DEF',def:-250,own:true,gain:[0,250]},
  {name:'ATK loss does not offset a DEF gain',atk:-300,def:100,gain:[300,0]},
  {name:'Losses from both players stack',atk:-200,def:-100,bothSides:true,gain:[400,200]},
  {name:'Face-down monster excluded',atk:-500,def:-300,hidden:true,gain:[0,0]},
  {name:'Net stats remain above original after reduction',atk:-300,def:-100,boost:true,gain:[0,0]},
  {name:'Gain expires when the loss source leaves',atk:-500,def:-300,expires:true,gain:[500,300]},
  {name:'Attack two different monsters',battle:true,attackAll:true},
  {name:'Surviving monster can only be attacked once',battle:true,attackAll:true,survivor:true},
 ]:ataxia?[
  {name:'Positive stats'},
  {name:'ATK modified to zero',atk:-1000,disabled:true},
  {name:'DEF modified to zero',def:-800,disabled:true},
  {name:'Both printed stats zero',zero:true},
  {name:'Own monster modified to zero',def:-800,own:true,disabled:true},
  {name:'Face-down monster',def:-800,hidden:true},
 ]:[
  {name:'Exactly double',atk:1000,def:800},
  {name:'ATK over double',atk:1001,disabled:true},
  {name:'DEF over double',def:801,disabled:true},
  {name:'Own monster over double',atk:1001,own:true,disabled:true},
  {name:'Face-down monster',def:801,hidden:true},
  {name:'Taxis attacks stronger monster',battle:true},
  {name:'Stronger monster attacks Taxis',battle:true,opponent:true},
  {name:'Direct attack with Taxis',battle:true,direct:true},
  {name:'Taxis wins battle',battle:true,winning:true},
  {name:'Unrelated battle',battle:true,unrelated:true},
  {name:'Taxis attacks into higher DEF',battle:true,targetDefense:true,expected:[0,400]},
  {name:'Taxis defends without piercing',battle:true,opponent:true,defend:true,expected:[0,0]},
  {name:'Taxis defends against piercing',battle:true,opponent:true,defend:true,pierce:true,expected:[0,500]},
  {name:'Odd reflected damage',battle:true,odd:true,expected:[0,500]},
  {name:'Also damage both players',battle:true,both:true,expected:[0,1500]},
  {name:'Opponent avoids battle damage',battle:true,avoid:true,expected:[0,0]},
  {name:'Both players when Taxis wins battle',battle:true,both:true,winning:true,expected:[0,900]},
  {name:'Odd damage to both players',battle:true,both:true,odd:true,expected:[0,1501]},
  {name:'Competing reflection on Taxis turn',battle:true,both:true,reflect:true,expected:[0,1500]},
  {name:'Competing reflection on opponent turn',battle:true,both:true,reflect:true,opponent:true,expected:[2000,0]},
 ];
 const control=process.argv.slice(2).find(arg=>!['--ataxia','--polemistis','--ektelestis'].includes(arg));
 const results=[];
 for(const scenario of scenarios.filter(s=>!ektelestis||s.battle)){
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:800,lscale:0,rscale:0,link_marker:0};
  const taxisCard=candidateCard(taxis);
  const fixtures=new Map([[taxis,scenario.direct||scenario.winning||scenario.attackAll?{...taxisCard,attack:scenario.attackAll?2000:scenario.winning?1600:600}:taxisCard],[target,{...base,code:target,attack:scenario.zero?0:scenario.odd?1001:base.attack,defense:scenario.zero?0:base.defense}],
   [ally,{...base,code:ally,attack:500}],[support,{...base,code:support,type:0x20002}],[booster,{...base,code:booster,type:0x20002}],[clearAura,{...base,code:clearAura,type:2}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${booster}.lua`)return aura(600,400,false);
   if(name===`c${clearAura}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_ACTIVATE)
     e:SetCode(EVENT_FREE_CHAIN)
     e:SetOperation(function(e,tp)
      local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_SZONE,0,nil,${support})
      assert(tc and Duel.Destroy(tc,REASON_EFFECT)==1)
     end)
     c:RegisterEffect(e)
    end`;
   if(name===`c${target}.lua`&&scenario.survivor)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_SINGLE)
     e:SetCode(EFFECT_INDESTRUCTABLE_BATTLE)
     e:SetValue(1)
     c:RegisterEffect(e)
    end`;
   if(name===`c${target}.lua`&&(scenario.pierce||scenario.both||scenario.avoid))return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_SINGLE)
     e:SetCode(${scenario.pierce?'EFFECT_PIERCE':scenario.both?'EFFECT_BOTH_BATTLE_DAMAGE':'EFFECT_AVOID_BATTLE_DAMAGE'})
     e:SetValue(1)
     c:RegisterEffect(e)
     ${scenario.reflect?`local reflection=e:Clone()
     reflection:SetCode(EFFECT_REFLECT_BATTLE_DAMAGE)
     c:RegisterEffect(reflection)`:''}
    end`;
   if(name===`c${target}.lua`||name===`c${ally}.lua`)return inert;
   if(name===`c${support}.lua`)return aura(scenario.atk??0,scenario.def??0,scenario.bothSides);
   const file=[name===`c${taxis}.lua`&&process.env.CCG_PASSIVE_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(polemistis&&name===`c${taxis}.lua`&&control==='--no-attack-all')return lua.replace(/^\s*c:RegisterEffect\(e4\)/m,'');
   if(ataxia&&name===`c${taxis}.lua`&&control==='--include-printed-zero')return lua.replace('function s.zerochanged(c)',`function s.zerochanged(c)\n if c:IsCode(${target}) then return c:GetAttack()==0 or c:GetDefense()==0 end`);
   if(name===`c${taxis}.lua`&&control==='--inclusive')return lua.replace('return (atk>oatk*2) or (def>odef*2)',
    'if c:IsCode(${target}) then return atk>=oatk*2 or def>=odef*2 end\n return (atk>oatk*2) or (def>odef*2)'.replace('${target}',String(target)));
   if(name===`c${taxis}.lua`&&control==='--halve-recipient')return lua.replace('e7:SetTargetRange(1,0)','e7:SetTargetRange(0,1)');
   if(name===`c${taxis}.lua`&&control==='--single-half')return lua
    .replace('e7:SetType(EFFECT_TYPE_FIELD)','e7:SetType(EFFECT_TYPE_SINGLE)')
    .replace(/^\s*e7:Set(?:Property|Range|TargetRange)\([^\n]*\)/gm,'')
    .replace('e7:SetValue(HALF_DAMAGE)','e7:SetValue(aux.ChangeBattleDamage(1,HALF_DAMAGE))');
   if(name===`c${taxis}.lua`&&control==='--involving-half')return lua
    .replace('e7:SetType(EFFECT_TYPE_FIELD)','e7:SetType(EFFECT_TYPE_SINGLE)')
    .replace('e7:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE)','e7:SetCode(EFFECT_CHANGE_INVOLVING_BATTLE_DAMAGE)')
    .replace(/^\s*e7:Set(?:Property|Range|TargetRange|Condition)\([^\n]*\)/gm,'')
    .replace('e7:SetValue(HALF_DAMAGE)',`e7:SetValue(function(e,p)
     local c=e:GetHandler()
     local tc=c:GetBattleTarget()
     if not tc or p==c:GetControler() then return -1 end
     if Duel.GetAttacker()==c then
      if c:GetAttack()<(tc:IsAttackPos() and tc:GetAttack() or tc:GetDefense()) then return HALF_DAMAGE end
     elseif (c:IsAttackPos() and c:GetAttack() or c:GetDefense())<tc:GetAttack() then
      return HALF_DAMAGE
     end
     return -1
    end)`);
   if(name===`c${taxis}.lua`&&['--pre-battle-half','--pre-battle-components'].includes(control))return lua
    .replace('e7:SetType(EFFECT_TYPE_FIELD)','e7:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)')
    .replace('e7:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE)','e7:SetCode(EVENT_PRE_BATTLE_DAMAGE)')
    .replace(/^\s*e7:Set(?:Property|TargetRange|Condition)\([^\n]*\)/gm,'')
    .replace('e7:SetValue(HALF_DAMAGE)',`e7:SetOperation(function(e,tp,eg,ep,ev)
     local c=e:GetHandler()
     local tc=c:GetBattleTarget()
     if not tc or ep==tp then return end
     ${control==='--pre-battle-components'?`
     local both=c:IsHasEffect(EFFECT_BOTH_BATTLE_DAMAGE) or tc:IsHasEffect(EFFECT_BOTH_BATTLE_DAMAGE)
     if not both and not eg:IsContains(tc) then return end
     Duel.ChangeBattleDamage(ep,math.floor(ev*(both and 0.75 or 0.5)))`:`
     if not eg:IsContains(tc) then return end
     Duel.ChangeBattleDamage(ep,math.floor(ev/2))`}

    end)`);
   if(name===`c${taxis}.lua`&&control==='--redistribute')return lua
    .replace(/^\s*c:RegisterEffect\(e6\)/m,'')
    .replace('e7:SetType(EFFECT_TYPE_FIELD)','e7:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)')
    .replace('e7:SetCode(EFFECT_CHANGE_BATTLE_DAMAGE)','e7:SetCode(EVENT_PRE_BATTLE_DAMAGE)')
    .replace(/^\s*e7:Set(?:Property|TargetRange|Condition)\([^\n]*\)/gm,'')
    .replace('e7:SetValue(HALF_DAMAGE)',`e7:SetOperation(function(e,tp,eg,ep)
     if ep~=tp or not e:GetHandler():GetBattleTarget() then return end
     local amount=Duel.GetBattleDamage(tp)
     Duel.ChangeBattleDamage(tp,0)
     Duel.ChangeBattleDamage(1-tp,Duel.GetBattleDamage(1-tp)+math.floor(amount/2),false)
    end)`);
   if(name===`c${taxis}.lua`&&control==='--no-damage-effects')return lua.replace(/^\s*c:RegisterEffect\(e[67]\)/gm,'');
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.ATTACK_FIRST_TURN,
   seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:code=>fixtures.get(code),
   scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attacks=0,expiryStarted=false,done=false,failure,damage;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team=0,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(taxis,L.MZONE,0,0,scenario.defend?P.FACEUP_DEFENSE:P.FACEUP_ATTACK);
   if(!scenario.direct)add(target,L.MZONE,scenario.own?0:1,scenario.own?1:0,scenario.hidden?P.FACEDOWN_DEFENSE:scenario.targetDefense?P.FACEUP_DEFENSE:P.FACEUP_ATTACK);
   if(!scenario.battle)add(support,L.SZONE);
   if(scenario.boost)add(booster,L.SZONE,0,1);
   if(scenario.expires)add(clearAura,L.HAND);
   if(scenario.unrelated||scenario.bothSides)add(ally,L.MZONE,0,1);
   if(scenario.attackAll)add(ally,L.MZONE,1,1);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   const attacker=scenario.opponent?target:scenario.unrelated?ally:taxis;
   for(let i=0;i<180&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(polemistis&&scenario.gain){
      const own=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE}).find(c=>c?.code===taxis);
      const gain=expiryStarted?[0,0]:scenario.gain;
      assert.deepEqual([own.attack,own.defense],[taxisCard.attack+gain[0],taxisCard.defense+gain[1]]);
      if(scenario.expires&&!expiryStarted){
       const index=p.activates.findIndex(c=>c.code===clearAura);
       assert(index>=0,'Loss source can be destroyed');
       expiryStarted=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      done=true;continue;
     }
     if(!scenario.battle){
      const c=core.duelQueryLocation(duel,{flags:Q.CODE|Q.STATUS|Q.ATTACK|Q.DEFENSE,controller:scenario.own?0:1,location:L.MZONE}).find(c=>c?.code===target);
      assert(c,'Target is on board');
      assert.equal(Boolean(c.status&1),Boolean(scenario.disabled),'Expected STATUS_DISABLED bit, query='+JSON.stringify(c));
      done=true;continue;
     }
     respond(R.SELECT_IDLECMD,{action:p.player===Number(Boolean(scenario.opponent))?A.TO_BP:A.TO_EP});
    }else if(p.type===M.SELECT_BATTLECMD){
     if(attacks===(scenario.attackAll?2:1)){
      assert(trace.some(m=>m.type===M.BATTLE),'Battle reached damage calculation');
      damage=[0,1].map(player=>trace.filter(m=>m.type===M.DAMAGE&&m.player===player).reduce((sum,m)=>sum+m.amount,0));
      const expected=scenario.attackAll?[0,2500]:scenario.expected??(scenario.direct||scenario.winning?[0,600]:scenario.unrelated?[500,0]:[0,500]);
      assert.deepEqual(damage,expected,'Damage by player');
      if(scenario.attackAll){
       assert(!p.attacks.some(c=>c.code===taxis),'No third battle with the same monster');
       assert.equal(trace.filter(m=>m.type===M.MOVE&&[target,ally].includes(m.card)&&m.to.location===L.GRAVE).length,scenario.survivor?1:2);
      }
      done=true;continue;
     }
     const index=p.attacks.findIndex(c=>c.code===attacker);
     assert(index>=0,'Chosen attacker available');
     attacks++;
     respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
    }else if(p.type===M.SELECT_CARD){
     if(scenario.survivor&&attacks===2)assert(!p.selects.some(c=>c.code===target),'Surviving target is no longer selectable');
     const first=scenario.survivor&&attacks===1?p.selects.findIndex(c=>c.code===target):0;
     assert(first>=0);
     respond(R.SELECT_CARD,{indicies:[first]});
    }
    else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
    }
    else if(p.type===M.SELECT_CHAIN)respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,damage,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}${damage?' '+JSON.stringify(damage):''}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/'+(ektelestis?'ektelestis-passive':polemistis?'polemistis-passive':ataxia?'ataxia-passive':'taxis-passive')+(process.env.CCG_PASSIVE_OVERLAY?'-candidate':'')+(control||'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
