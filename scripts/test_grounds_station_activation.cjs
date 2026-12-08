'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),ivy=250829750,station=258934904,defender=900000531,attacker=900000532,trap=900000533,filler=900000534;
 const db=new DatabaseSync(path.join(ROOT,'output/fresh-ccg-september/candidate-CCG_v1.db'),{readOnly:true}),r=db.prepare('select * from datas where id=?').get(ivy);db.close();
 const base={alias:0,setcodes:[],type:33,level:4,attribute:2,race:0x400n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
 const control=process.argv.includes('--no-event')?'no-event':null;const results=[];
 for(const scenario of ['deck','grave','removed','replace','interrupted','blocked','facedown','decline','decline-replace','none']){const terrarumian=scenario==='ownDefender'||scenario==='ownAttacker',ownAttack=scenario==='opponentDamage';
  const trace=[],logs=[],cards=new Map([[ivy,{...base,code:ivy,setcodes:[0xA122],type:Number(r.type),level:Number(r.level)&255,lscale:(Number(r.level)>>>24)&255,rscale:(Number(r.level)>>>16)&255,attribute:Number(r.attribute),race:BigInt(r.race),attack:Number(r.atk),defense:Number(r.def)}],[defender,{...base,code:defender,setcodes:scenario==='ownDefender'?[0xA122]:[]}],[attacker,{...base,code:attacker,setcodes:['ownAttacker','opponentOnly'].includes(scenario)?[0xa122]:[],attack:1500}],[trap,{...base,code:trap,type:4,level:0,attribute:0,race:0n,attack:0,defense:0}],[filler,{...base,code:filler,setcodes:[0xa122]}]]);
  const reader=name=>{if(name==="c900000536.lua")return "local s,id=GetID() function s.initial_effect(c) end";if(name===`c${trap}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp) local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_SZONE,nil,250829750) if tc then Duel.Destroy(tc,REASON_EFFECT) end end) c:RegisterEffect(e) end';if([`c${defender}.lua`,`c${attacker}.lua`,`c${filler}.lua`].includes(name))return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c0.lua')return '';const file=[path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(OMEGA,name)].find(f=>fs.existsSync(f));if(!file)throw Error('Missing '+name);return fs.readFileSync(file,'utf8').replace(control==='no-event'?'Duel.RaiseEvent(tc,4179255,te,0,tp,tp,Duel.GetCurrentChain())':'__NO_CONTROL__','do end').replace(process.argv.includes('--no-block')?'-no-block':process.argv.includes('--ignore-relation')?'if not e:GetHandler():IsRelateToEffect(e) then return end':'__NO_RELATION_CONTROL__','do end')};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>{if(code===4179255)return {...base,code,type:0x2021};if(code===900000536)return {...base,code};if(code===filler)return {...base,code:filler,type:0x80002};if(code===station)return require("./fresh_installed_card.cjs").candidateCard(code);if(!cards.has(code))throw Error('Missing card '+code);return code===ivy?require('./fresh_installed_card.cjs').candidateCard(code):cards.get(code)},scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let turn=0,offered=false;let failure=null,placed=false,attacked=false,availableBefore=false,availableDuring=false,done=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])if(!core.loadScript(duel,name,reader(name)))throw Error('Support '+name);
   const add=(code,location,player=0,position=P.FACEUP_ATTACK,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
   core.loadScript(duel,'faceup-adapter.lua','Card.IsFaceupEx=Card.IsFaceupEx or function(c) return not c:IsLocation(LOCATION_ONFIELD+LOCATION_REMOVED+LOCATION_EXTRA) or c:IsFaceup() end')
   core.loadScript(duel,'chaininfo-adapter.lua','CHAININFO_TARGET_PLAYER=9 CHAININFO_TARGET_PARAM=10')
   add(ivy,L.HAND);
   if(scenario!=='none')add(station,['deck','decline','replace','interrupted','blocked','decline-replace'].includes(scenario)?L.DECK:scenario==='grave'?L.GRAVE:L.REMOVED,0,scenario==='facedown'?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   if(['replace','decline-replace'].includes(scenario))add(filler,L.SZONE,0,P.FACEUP_ATTACK,5);
   core.loadScript(duel,'station-event-observer.lua', "local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(4179255) e:SetOperation(function(e,tp,eg,ep,ev,re) if eg:IsExists(Card.IsCode,1,nil,258934904) and re and re:GetHandler():IsCode(258934904) then Duel.Hint(HINT_MESSAGE,0,900000535) end end) Duel.RegisterEffect(e,0)")
   add(4179255,L.MZONE);
   add(900000536,L.DECK);
   if(scenario==='interrupted')add(trap,L.SZONE,1,P.FACEDOWN);
   if(scenario==='blocked'&&!process.argv.includes('--no-block')){
     if(!core.loadScript(duel,'station-activation-lock.lua',`local lock=Effect.GlobalEffect()
       lock:SetType(EFFECT_TYPE_FIELD)
       lock:SetCode(EFFECT_CANNOT_ACTIVATE)
       lock:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
       lock:SetTargetRange(1,0)
       lock:SetValue(function(e,re) return re:GetHandler():IsCode(258934904) end)
       Duel.RegisterEffect(lock,0)`))throw Error('Could not load Station activation lock');
   }
   core.startDuel(duel);
   for(let step=0;step<170&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    if(logs.some(l=>l.type===0))throw Error(logs.filter(l=>l.type===0).map(l=>l.message).join('; '));
    if(state===S.END)throw Error('Duel ended');if(state!==S.WAITING)continue;
    const p=messages.at(-1);if(!p)throw Error('Missing prompt');
    if(p.type===M.SELECT_IDLECMD){if(!placed){const index=p.activates.findIndex(c=>c.code===ivy&&c.location===L.HAND);if(index<0)throw Error('Cannot place Ivy');placed=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});}else{
      const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.POSITION,controller:0,location:L.SZONE});
      const placedStation=trace.some(m=>m.type===M.MOVE&&m.card===station&&m.to.controller===0&&m.to.location===L.SZONE&&m.to.sequence===5&&[1,4,5].includes(m.to.position));
      if(placedStation!==['deck','grave','removed','replace'].includes(scenario)||offered!==!['none','facedown','interrupted','blocked'].includes(scenario))throw Error(JSON.stringify({placedStation,offered}));
      if(trace.some(m=>m.type===M.HINT&&String(m.hint)==='900000535')!==placedStation)throw Error('Station activation notification mismatch');
      if(scenario==='replace'&&!trace.some(m=>m.type===M.MOVE&&m.card===filler&&m.from.sequence===5&&m.to.location===L.GRAVE))throw Error('Previous Field Spell was not sent to GY');
      const draws=trace.filter(m=>m.type===M.DRAW&&m.player===0);
      if(draws.length!==Number(placedStation)||draws.some(m=>m.drawn.length!==1||m.drawn[0].code!==900000536))throw Error('Ancient Fairy Dragon draw mismatch');
      if(scenario==='interrupted'&&!trace.some(m=>m.type===M.MOVE&&m.card===ivy&&m.from.location===L.SZONE&&m.to.location===L.GRAVE))throw Error('Grounds was not destroyed');
      if(scenario==='decline-replace'&&trace.some(m=>m.type===M.MOVE&&m.card===filler&&m.from.sequence===5))throw Error('Current Field Spell moved after declining Station');
      done=true;
    }}
    else if(p.type===M.SELECT_CARD){
      const index=p.selects.findIndex(c=>c.code===station);
      if(index<0)throw Error('Missing Station');
      core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[index]});
    }
    else if(p.type===M.SELECT_CHAIN){
      const index=placed&&scenario==='interrupted'&&p.player===1?p.selects.findIndex(c=>c.code===trap):-1;
      core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0?index:p.forced?0:null});
    }
    else if(p.type===M.SELECT_PLACE){const seq=[0,4,1,2,3,5].find(i=>(p.field_mask&(1<<(8+i)))===0);if(seq===undefined)throw Error('No Pendulum zone');core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:0,location:L.SZONE,sequence:seq}]});}
    else if(p.type===M.SELECT_EFFECTYN&&p.code===ivy){offered=true;core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:scenario==='accept'});}
    else if(p.type===M.SELECT_YESNO)core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:(offered=true,!['decline','decline-replace'].includes(scenario))});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   if(!done)throw Error('Step limit');
  }catch(error){failure=error.message}finally{core.destroyDuel(duel)}
  results.push({scenario,terrarumian,status:failure?'FAIL':'PASS',failure,availableBefore,availableDuring,attacked,trace,logs});console.log(`${failure?'FAIL':'PASS'} ${scenario}${failure?': '+failure:''}`);
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/grounds-station-activation'+(process.argv.includes('--no-block')?'-no-block':process.argv.includes('--ignore-relation')?'-ignore-relation':control?'-'+control:'')+'.json'),JSON.stringify({engine:'public OCGCore with Omega Lua; not native Omega',results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});



