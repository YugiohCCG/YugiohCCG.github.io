'use strict';
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),{DatabaseSync}=require('node:sqlite');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),ivy=259307285,defender=900000531,attacker=900000532,trap=900000533,filler=900000534;
 const db=new DatabaseSync(path.join(ROOT,'output/fresh-ccg-september/candidate-CCG_v1.db'),{readOnly:true}),r=db.prepare('select * from datas where id=?').get(ivy);db.close();
 const base={alias:0,setcodes:[],type:33,level:4,attribute:2,race:0x400n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
 const control=process.argv.includes('--no-prevention')?'no-prevention':null;const results=[];
 for(const scenario of ['accept','decline','occupied','set-occupied','chain','chain-protected','chain-hand','chain-main','chain-own','protected']){const terrarumian=scenario==='ownDefender'||scenario==='ownAttacker',ownAttack=scenario==='opponentDamage';
  const trace=[],logs=[],cards=new Map([[ivy,{...base,code:ivy,setcodes:[0xA122],type:Number(r.type),level:Number(r.level)&255,lscale:(Number(r.level)>>>24)&255,rscale:(Number(r.level)>>>16)&255,attribute:Number(r.attribute),race:BigInt(r.race),attack:Number(r.atk),defense:Number(r.def)}],[defender,{...base,code:defender,setcodes:scenario==='ownDefender'?[0xA122]:[]}],[attacker,{...base,code:attacker,setcodes:['ownAttacker','opponentOnly'].includes(scenario)?[0xa122]:[],attack:1500}],[trap,{...base,code:trap,type:4,level:0,attribute:0,race:0n,attack:0,defense:0}],[filler,{...base,code:filler,setcodes:[0xa122]}]]);
  const reader=name=>{if(name===`c${attacker}.lua`&&scenario==='protected'&&!process.argv.includes('--no-protection'))return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_INDESTRUCTABLE_EFFECT) e:SetValue(1) c:RegisterEffect(e) end';if(name===`c${trap}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp) Duel.Recover(tp,1000,REASON_EFFECT) end) c:RegisterEffect(e) '+(scenario==='chain-protected'&&!process.argv.includes('--no-protection')?'local z=Effect.CreateEffect(c) z:SetType(EFFECT_TYPE_SINGLE) z:SetCode(EFFECT_INDESTRUCTABLE_EFFECT) z:SetValue(1) c:RegisterEffect(z) ':'')+'end';if([`c${defender}.lua`,`c${attacker}.lua`,`c${filler}.lua`].includes(name))return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c0.lua')return '';const file=[path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(OMEGA,name)].find(f=>fs.existsSync(f));if(!file)throw Error('Missing '+name);return fs.readFileSync(file,'utf8').replace(control==='no-prevention'?'Duel.ChangeBattleDamage(tp,0)':'__NO_CONTROL__','do end').replace(process.argv.includes('--allow-hand-chain')?'return not e:GetHandler():IsLocation(LOCATION_HAND) and Duel.IsBattlePhase()':'__NO_HAND_CONTROL__','return Duel.IsBattlePhase()').replace(process.argv.includes('--ignore-controller')?'-ignore-controller':process.argv.includes('--ignore-phase')?'and Duel.IsBattlePhase() and rp==1-tp':'__NO_PHASE_CONTROL__','and rp==1-tp').replace(process.argv.includes('--ignore-controller')?'and rp==1-tp and Duel.IsChainNegatable(ev)':'__NO_CONTROLLER_CONTROL__','and Duel.IsChainNegatable(ev)')};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>{if(!cards.has(code))throw Error('Missing card '+code);return code===ivy?require('./fresh_installed_card.cjs').candidateCard(code):cards.get(code)},scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let turn=0,offered=false,activated=false,finished=false;let failure=null,placed=false,attacked=false,availableBefore=false,availableDuring=false,done=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])if(!core.loadScript(duel,name,reader(name)))throw Error('Support '+name);
   const add=(code,location,player=0,position=P.FACEUP_ATTACK,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
   add(ivy,['set-occupied','chain','chain-protected','chain-main','chain-own'].includes(scenario)?L.SZONE:L.HAND,0,['set-occupied','chain','chain-protected','chain-main','chain-own'].includes(scenario)?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);add(attacker,L.MZONE,scenario==='chain-own'?0:1);if(scenario.startsWith('chain'))add(trap,L.SZONE,scenario==='chain-own'?0:1,P.FACEDOWN_DEFENSE,1);
   if(['occupied','set-occupied'].includes(scenario))add(defender,L.MZONE);else add(defender,L.HAND);
   core.startDuel(duel);
   for(let step=0;step<170&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    if(logs.some(l=>l.type===0))throw Error(logs.filter(l=>l.type===0).map(l=>l.message).join('; '));
    if(state===S.END)throw Error('Duel ended');if(state!==S.WAITING)continue;
    const p=messages.at(-1);if(!p)throw Error('Missing prompt');
    if(p.type===M.SELECT_IDLECMD){
      if(scenario==='chain-main'&&p.player===1){
        const index=p.activates.findIndex(c=>c.code===trap);
        if(!finished){if(index<0)throw Error('Main Phase Trap unavailable');finished=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});}
        else{if(activated||!trace.some(m=>m.type===M.RECOVER&&m.player===1))throw Error('Gravity interfered with Main Phase activation');done=true;}
      }else if(finished){
        const moved=(code,from,to)=>trace.findIndex(m=>m.type===M.MOVE&&m.card===code&&m.from.location===from&&m.to.location===to);
        const destroyed=scenario.startsWith('chain')?moved(trap,L.SZONE,L.GRAVE):moved(attacker,L.MZONE,L.GRAVE);
        if(['chain','chain-protected'].includes(scenario)&&!trace.some(m=>m.type===M.CHAIN_NEGATED&&m.chain_size===1))throw Error('Opponent activation was not negated');
        const summoned=moved(defender,L.HAND,L.MZONE);
        const returned=moved(defender,L.MZONE,L.HAND);
        if(scenario==='occupied'){
          if(activated||trace.some(m=>m.type===M.CHAINING&&m.code===ivy))throw Error('Hand Trap bypassed occupied field');
        }else if(scenario==='chain-own'){
          if(activated||!trace.some(m=>m.type===M.RECOVER&&m.player===0))throw Error('Gravity interfered with own activation');
        }else if(scenario==='chain-hand'){
          if(!trace.some(m=>m.type===M.RECOVER&&m.player===1)||trace.some(m=>m.type===M.CHAIN_NEGATED)||activated||!trace.some(m=>m.type===M.DAMAGE&&m.player===0&&m.amount===1500))throw Error('Hand Gravity improperly responded to the opposing chain');
        }else if(scenario==='chain-protected'){
          if(!activated||offered||summoned>=0||trace.some(m=>m.type===M.RECOVER&&m.player===1))throw Error('Protected chain source boundary mismatch');
        }else if(scenario==='protected'){
          if(!activated||destroyed>=0||offered||summoned>=0||trace.some(m=>m.type===M.DAMAGE&&m.player===0))throw Error('Protected attacker boundary mismatch');
        }else{
          if(!activated||destroyed<0)throw Error('Attack Trap did not destroy attacker');
          if(offered!==(scenario!=='set-occupied')||(['accept','chain'].includes(scenario)?!(summoned>destroyed&&returned>summoned):summoned>=0))throw Error('Summon and return sequence mismatch');
          if(scenario!=='chain'&&trace.some(m=>m.type===M.DAMAGE&&m.player===0))throw Error('Attack still inflicted damage');
        }
        done=true;
      }else core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:p.player===(scenario==='chain-own'?0:1)&&p.to_bp?A.TO_BP:A.TO_EP});
    }
    else if(p.type===M.SELECT_BATTLECMD){
      if(!attacked){const index=p.attacks.findIndex(c=>c.code===attacker);if(index<0)throw Error('Attack unavailable');attacked=true;core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index});}
      else{finished=true;core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.TO_M2});}
    }
    else if(p.type===M.SELECT_CHAIN){const ownTrap=scenario==='chain-own'&&attacked&&p.player===0&&!trace.some(m=>m.type===M.CHAINING&&m.code===trap)?p.selects.findIndex(c=>c.code===trap):-1;if(ownTrap>=0){core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:ownTrap});continue;}const index=!activated&&(attacked||(scenario==='chain-main'&&finished))&&p.player===0?p.selects.findLastIndex(c=>c.code===ivy):scenario.startsWith('chain')&&attacked&&p.player===1?p.selects.findIndex(c=>c.code===trap):-1;if(index>=0&&p.player===0)activated=true;core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0?index:null});}
    else if(p.type===M.SELECT_YESNO){const summon=String(p.description)===String(133307285*16+1);if(summon)offered=true;core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:summon&&['accept','chain'].includes(scenario)});}
    else if(p.type===M.SELECT_CARD)core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[p.selects.findIndex(c=>c.code===defender)]});
    else if(p.type===M.SELECT_PLACE){const shift=(p.field_mask&31)===31?8:0;const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(shift+i)))===0);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:p.player,location:shift?L.SZONE:L.MZONE,sequence}]});}
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   if(!done)throw Error('Step limit');
  }catch(error){failure=error.message}finally{core.destroyDuel(duel)}
  results.push({scenario,terrarumian,status:failure?'FAIL':'PASS',failure,availableBefore,availableDuring,attacked,trace,logs});console.log(`${failure?'FAIL':'PASS'} ${scenario}${failure?': '+failure:''}`);
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/gravity-attack-path'+(process.argv.includes('--ignore-controller')?'-ignore-controller':process.argv.includes('--ignore-phase')?'-ignore-phase':process.argv.includes('--allow-hand-chain')?'-allow-hand-chain':process.argv.includes('--no-protection')?'-no-protection':process.argv.includes('--no-block')?'-no-block':control?'-'+control:'')+'.json'),JSON.stringify({engine:'public OCGCore with Omega Lua; not native Omega',results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1});


