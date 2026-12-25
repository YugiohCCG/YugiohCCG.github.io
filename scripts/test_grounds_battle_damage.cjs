'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),ivy=250829750,defender=900000531,attacker=900000532,trap=900000533,filler=900000534;
 const db=new DatabaseSync(path.join(ROOT,'output/fresh-ccg-september/candidate-CCG_v1.db'),{readOnly:true}),r=db.prepare('select * from datas where id=?').get(ivy);db.close();
 const base={alias:0,setcodes:[],type:33,level:4,attribute:2,race:0x400n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
 const activationLock=process.argv.includes('--activation-lock'); const control=process.argv.includes('--no-prevention')?'no-prevention':null;const results=[];
 for(const scenario of activationLock?['ownDefender','ownAttacker','opponentOnly','ownBystander']:['accept','decline','blocked','opponentDamage']){const terrarumian=scenario==='ownDefender'||scenario==='ownAttacker',ownAttack=['opponentDamage','ownAttacker'].includes(scenario);
  const trace=[],logs=[],cards=new Map([[ivy,{...base,code:ivy,setcodes:[0xA122],type:Number(r.type),level:Number(r.level)&255,lscale:(Number(r.level)>>>24)&255,rscale:(Number(r.level)>>>16)&255,attribute:Number(r.attribute),race:BigInt(r.race),attack:Number(r.atk),defense:Number(r.def)}],[defender,{...base,code:defender,setcodes:scenario==='ownDefender'?[0x9c9]:[]}],[attacker,{...base,code:attacker,setcodes:['ownAttacker','opponentOnly'].includes(scenario)?[0x9c9]:[],attack:1500}],[trap,{...base,code:trap,type:4,level:0,attribute:0,race:0n,attack:0,defense:0}],[filler,{...base,code:filler,setcodes:[0x9c9]}]]);
  const reader=name=>{if(name===`c${trap}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL) e:SetOperation(function(e,tp) Duel.Damage(1-tp,1000,REASON_EFFECT) end) c:RegisterEffect(e) end';if([`c${defender}.lua`,`c${attacker}.lua`,`c${filler}.lua`].includes(name))return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c0.lua')return '';const file=[path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(OMEGA,name)].find(f=>fs.existsSync(f));if(!file)throw Error('Missing '+name);const lua=fs.readFileSync(file,'utf8');if(name===`c${ivy}.lua`&&process.argv.includes('--no-activation-lock'))return lua.replace('e2:SetCondition(s.actcon) e2:SetValue(1) c:RegisterEffect(e2)','e2:SetCondition(s.actcon) e2:SetValue(1)');return lua.replace(control==='no-prevention'?'Duel.ChangeBattleDamage(tp,0)':'__NO_CONTROL__','do end')};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>{if(!cards.has(code))throw Error('Missing card '+code);return code===ivy?require('./fresh_installed_card.cjs').candidateCard(code):cards.get(code)},scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let turn=0,offered=false;let failure=null,placed=false,attacked=false,availableBefore=false,availableDuring=false,availableInDamageStep=false,availableAfter=false,done=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])if(!core.loadScript(duel,name,reader(name)))throw Error('Support '+name);
   const add=(code,location,player=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence:0,position});
   add(ivy,L.HAND);add(defender,L.MZONE,ownAttack?1:0);add(attacker,L.MZONE,ownAttack?0:1);if(scenario==='ownBystander')core.duelNewCard(duel,{team:0,duelist:0,code:filler,controller:0,location:L.MZONE,sequence:1,position:P.FACEUP_ATTACK});add(trap,L.SZONE,1,P.FACEDOWN);for(const player of [1])for(let i=0;i<5;i++)add(filler,L.DECK,player);
   if(scenario==='blocked'&&!process.argv.includes('--no-block')){
     if(!core.loadScript(duel,'grounds-banish-lock.lua',`local lock=Effect.GlobalEffect()
       lock:SetType(EFFECT_TYPE_FIELD)
       lock:SetCode(EFFECT_CANNOT_REMOVE)
       lock:SetTargetRange(LOCATION_SZONE,0)
       lock:SetTarget(function(e,c) return c:IsCode(250829750) end)
       Duel.RegisterEffect(lock,0)`))throw Error('Failed to load banishment restriction');
   }
   core.startDuel(duel);
   for(let step=0;step<170&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    if(logs.some(l=>l.type===0))throw Error(logs.filter(l=>l.type===0).map(l=>l.message).join('; '));
    if(state===S.END)throw Error('Duel ended');if(state!==S.WAITING)continue;
    const p=messages.at(-1);if(!p)throw Error('Missing prompt');
    if(p.type===M.SELECT_IDLECMD){if(!placed){const index=p.activates.findIndex(c=>c.code===ivy&&c.location===L.HAND);if(index<0)throw Error('Cannot place Ivy');placed=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});}else if(p.player===(ownAttack?0:1)&&turn>1){availableBefore=ownAttack?trace.some(m=>m.type===M.SELECT_IDLECMD&&m.player===1&&m.activates.some(c=>c.code===trap)):p.activates.some(c=>c.code===trap);if(!p.to_bp)throw Error('Opponent cannot enter battle');core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_BP});}else core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});}
    else if(p.type===M.SELECT_BATTLECMD){if(!attacked){const index=p.attacks.findIndex(c=>c.code===attacker);if(index<0)throw Error('Attack unavailable');attacked=true;core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index});}else{if(activationLock){const end=trace.findLastIndex(m=>m.type===M.DAMAGE_STEP_END);availableAfter=end>=0&&(p.player===1&&p.chains.some(c=>c.code===trap)||trace.slice(end+1).some(m=>m.type===M.SELECT_CHAIN&&m.player===1&&m.selects.some(c=>c.code===trap)));const expectedLock=['ownDefender','ownAttacker'].includes(scenario);if(!availableBefore||availableDuring===expectedLock||availableInDamageStep===expectedLock||end<0||(!ownAttack&&!availableAfter))throw Error('Activation lock mismatch '+JSON.stringify({availableBefore,availableDuring,availableInDamageStep,availableAfter,expectedLock}));done=true;continue;}const damage=trace.filter(m=>m.type===M.DAMAGE&&m.player===0).reduce((sum,m)=>sum+m.amount,0);const expected=['decline','blocked'].includes(scenario)?500:0;
const removed=core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:L.REMOVED}).some(c=>c?.code===ivy);
if(damage!==expected||removed!==(scenario==='accept')||offered!==(!['blocked','opponentDamage'].includes(scenario)))throw Error('Damage/replacement mismatch '+JSON.stringify({damage,removed,offered}));
if(ownAttack&&!trace.some(m=>m.type===M.DAMAGE&&m.player===1&&m.amount===500))throw Error('Opponent did not take battle damage');
done=true;}}
    else if(p.type===M.SELECT_CARD){const index=p.selects.findIndex(c=>c.code===defender);if(index<0)throw Error('Defender unavailable');core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[index]});}
    else if(p.type===M.SELECT_CHAIN){const index=attacked&&p.player===1?p.selects.findIndex(c=>c.code===trap):-1;if(index>=0){const boundary=trace.findLast(m=>[M.DAMAGE_STEP_START,M.DAMAGE_STEP_END,M.NEW_TURN].includes(m.type));if(boundary?.type===M.DAMAGE_STEP_START)availableInDamageStep=true;else if(boundary?.type!==M.DAMAGE_STEP_END)availableDuring=true;}core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:null});}
    else if(p.type===M.SELECT_PLACE){const seq=[0,4,1,2,3,5].find(i=>(p.field_mask&(1<<(8+i)))===0);if(seq===undefined)throw Error('No Pendulum zone');core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:0,location:L.SZONE,sequence:seq}]});}
    else if(p.type===M.SELECT_EFFECTYN&&p.code===ivy){offered=true;core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:scenario==='accept'});}
    else if(p.type===M.SELECT_YESNO)core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:false});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   if(!done)throw Error('Step limit');
  }catch(error){failure=error.message}finally{core.destroyDuel(duel)}
  results.push({scenario,terrarumian,status:failure?'FAIL':'PASS',failure,availableBefore,availableDuring,availableInDamageStep,availableAfter,attacked,trace,logs});console.log(`${failure?'FAIL':'PASS'} ${scenario}${failure?': '+failure:''}`);
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/grounds-battle-damage'+(activationLock?(process.argv.includes('--no-activation-lock')?'-activation-lock-control':'-activation-lock'):process.argv.includes('--no-block')?'-no-block':control?'-'+control:'')+'.json'),JSON.stringify({engine:'public OCGCore with Omega Lua; not native Omega',results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});


