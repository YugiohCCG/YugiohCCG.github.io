'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

async function main(){
 const {default:createCore,OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,
  OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q,OcgDuelMode}=await loadCorrectedTransport();
 const core=await createCore({sync:true});
 const nifalDestroy=process.argv[2]?.startsWith('nifal-destroy');
 const nifalColumn=process.argv[2]==='nifal-destroy-empty-edge'?4:process.argv[2]==='nifal-destroy-left-edge'?0:2;
 const nifalSpellZone=process.argv[2]==='nifal-destroy-spell-zone';
 const nifalPartial=process.argv[2]==='nifal-destroy-partial';
 const nifalReset=process.argv[2]==='nifal-destroy-reset';
 const nifalFixed=process.argv[2]==='nifal-destroy-fixed';
 const ratsachSearch=process.argv[2]?.startsWith('ratsach-search');
 const ratsachReset=process.argv[2]==='ratsach-search-reset';
 const ratsachPartial=process.argv[2]==='ratsach-search-partial';
 const ratsachFixed=process.argv[2]==='ratsach-search-fixed';
 const ratsachRedirect=process.argv[2]==='ratsach-search-redirect';
 const ratsachEligible=ratsachReset||ratsachPartial||ratsachFixed||ratsachRedirect||process.argv[2]==='ratsach-search';
 const peerGain=/^(ratsach|nifal)-gain(-negated)?$/.exec(process.argv[2]);
 const negatedPeer=Boolean(peerGain?.[2]);
 const crawlerNegated=process.argv[2]==='crawler-gain-negated';
 const crawler=Boolean(peerGain)||crawlerNegated||process.argv[2]==='crawler-gain';
 const battleBoost=process.argv[2]?.startsWith('wyvern-boost-damage');
 const duringCalc=process.argv[2]==='wyvern-boost-damage-calc';
 const flipProbe=process.argv[2]==='wyvern-boost-face-down';
 const boostPool=flipProbe||process.argv[2]==='wyvern-boost-pool';
 const boostReset=process.argv[2]==='wyvern-boost-reset';
 const wyvernSummon=process.argv[2]?.startsWith('wyvern-summon');
 const wyvern=wyvernSummon||process.argv[2]?.startsWith('wyvern-boost');
 const wyvernSendReset=process.argv[2]==='wyvern-summon-send-reset';
 const wyvernSendCap=wyvernSendReset||process.argv[2]==='wyvern-summon-send-cap';
 const wyvernHandReset=process.argv[2]==='wyvern-summon-reset';
 const wyvernHandCap=wyvernHandReset||process.argv[2]==='wyvern-summon-cap';
 const independentWyvern=wyvernHandCap||process.argv[2]==='wyvern-summon-independent';
 const earlyWyvern=process.argv[2]==='wyvern-summon-early';
 const fullWyvern=process.argv[2]==='wyvern-summon-full', fillWyvern=process.argv[2]==='wyvern-summon-fill';
 const movedWyvern=process.argv[2]==='wyvern-summon-removed';
 const battleCards={qerets:259086544,ratsach:242838495,nifal:254894701,ganan:259459462};
 const battleCase=/^(qerets|ratsach|nifal|ganan)-attack(-defender)?$/.exec(process.argv[2]);
 const qeretsDefender=Boolean(battleCase?.[2]);
 const qeretsBattle=Boolean(battleCase);
 const qeretsNegated=process.argv[2]==='qerets-gain-negated';
 const qeretsGain=qeretsNegated||process.argv[2]==='qerets-gain';
 const qerets=process.argv[2]?.startsWith('qerets-loss');
 const qeretsMixed=process.argv[2]==='qerets-loss-mixed';
 const qeretsWrongRace=process.argv[2]==='qerets-loss-wrong-race';
 const qeretsUntargeted=process.argv[2]==='qerets-loss-untargeted';
 const qeretsOwn=process.argv[2]==='qerets-loss-own';
 const qeretsExcluded=qeretsOwn||qeretsWrongRace||qeretsUntargeted;
 const qeretsPartial=process.argv[2]==='qerets-loss-partial';
 const qeretsFixed=process.argv[2]==='qerets-loss-fixed';
 const boss=nifalDestroy?254894701:ratsachSearch?242838495:peerGain?battleCards[peerGain[1]]:battleCase?battleCards[battleCase[1]]:qeretsGain||qerets?259086544:wyvern?259531370:crawler?213611313:239179363,starter=900009681,reply=900009682,lock=900009683,victim=900009684, ally=900009685, grave=900009686, banished=900009687, hidden=900009688;
 const mode=process.argv[2], ownEffect=mode==='immune-own-effect', immunity=ownEffect||mode==='immune-three'||mode==='immune-two', reset=nifalReset||ratsachReset||mode==='reset', recoveryReset=mode==='recovery-reset', recoveryCap=recoveryReset||mode==='recovery-cap', opening=mode==='recovery-opening', singleRecovery=opening||recoveryCap||mode==='recovery-one', opponentRecovery=mode==='recovery-opponent', interrupted=mode==='recovery-interrupted', recovery=singleRecovery||opponentRecovery||interrupted||mode==='recovery', threshold=qerets||ratsachSearch||nifalDestroy?2:earlyWyvern?2:wyvern?(mode==='wyvern-boost-five'?5:mode==='wyvern-boost-two'?2:3):opponentRecovery?2:recovery?3:reset?2:mode==='link4'?4:5, fixed=mode==='fixed'||mode==='mixed', destroy=mode==='legal'||mode==='mixed';
 const neutral={...candidateCard(boss),alias:0,setcodes:[],attribute:32,attack:1000,defense:1000};
 const cards=new Map([[boss,candidateCard(boss)],[starter,{...neutral,code:starter,type:2}],
  [reply,{...neutral,code:reply,type:0x10002}],[lock,{...neutral,code:lock,type:0x20002}],
  [victim,{...neutral,code:victim,type:17}],[ally,{...neutral,code:ally,type:17,setcodes:[0x52f8]}]]);
 for(const code of [grave,banished,hidden])cards.set(code,{...neutral,code,type:17,setcodes:[0x52f8]});
 if(battleBoost)cards.set(starter,{...neutral,code:starter,type:33});
 if(ratsachSearch){
  cards.set(grave,{...neutral,code:grave,type:4,setcodes:ratsachEligible?[0x52f8]:[]});
  cards.set(banished,{...neutral,code:banished,type:2,setcodes:[0x52f8]});
 }
 if(qeretsMixed)cards.set(victim,{...cards.get(victim),race:1n});
 if(qerets)cards.set(ally,{...cards.get(ally),race:qeretsWrongRace?1n:0x80000000n});
 const activate='local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function() end) c:RegisterEffect(e) end';
 const reader=name=>{
  if(ratsachRedirect&&name===`c${grave}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_TO_HAND_REDIRECT) e:SetValue(LOCATION_GRAVE) c:RegisterEffect(e) end';
  if(ratsachSearch&&[grave,banished].some(code=>name===`c${code}.lua`))return 'local s,id=GetID() function s.initial_effect(c) end';
  if(name==='c0.lua'||[victim,ally,grave,banished,hidden].some(code=>name===`c${code}.lua`))return '';
  if(interrupted&&name===`c${reply}.lua`)return activate.replace('function() end','function(e,tp) if Duel.GetCurrentChain()==4 then local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_GRAVE,nil,'+grave+') assert(tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==1) end end');
  if(ownEffect&&name===`c${reply}.lua`)return activate.replace('function() end','function(e,tp) if tp==1 then local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,'+boss+') assert(tc and Duel.Destroy(tc,REASON_EFFECT)==1) end end');
  if(immunity&&!ownEffect&&name===`c${starter}.lua`)return activate.replace('function() end','function(e,tp) local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_MZONE,nil,'+boss+') assert(tc) Duel.Destroy(tc,REASON_EFFECT) end');
  if((crawlerNegated||qeretsNegated||negatedPeer)&&name===`c${reply}.lua`)return activate.replace('function() end','function(e,tp) if tp==0 then assert(Duel.NegateActivation(2)) end end');
  if(qeretsUntargeted&&name===`c${starter}.lua`)return activate.replace('function() end',
   'function(e,tp) local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_MZONE,nil,'+ally+') assert(tc) Duel.Destroy(tc,REASON_EFFECT) end');
  if(qerets&&name===`c${starter}.lua`)return `local s,id=GetID() function s.initial_effect(c)
   local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
   e:SetProperty(EFFECT_FLAG_CARD_TARGET)
   e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
    if chk==0 then return Duel.IsExistingTarget(Card.IsCode,tp,${qeretsOwn?"LOCATION_MZONE,0":"0,LOCATION_MZONE"},1,nil,${ally}) end
    local count=${qeretsMixed?2:1}
    Duel.SelectTarget(tp,function(tc) return tc:IsCode(${ally}) or (${qeretsMixed} and tc:IsCode(${victim})) end,tp,${qeretsOwn?"LOCATION_MZONE,0":"0,LOCATION_MZONE"},count,count,nil)
   end)
   e:SetOperation(function(e) local g=Duel.GetChainInfo(0,CHAININFO_TARGET_CARDS) if g then Duel.Destroy(g:Filter(Card.IsRelateToEffect,nil,e),REASON_EFFECT) end end)
   c:RegisterEffect(e) end`;
  if(battleBoost&&name===`c${starter}.lua`)return `local s,id=GetID() function s.initial_effect(c)
   local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F) e:SetRange(LOCATION_MZONE)
   e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_F)
   e:SetCode(${duringCalc?'EVENT_PRE_DAMAGE_CALCULATE':'EVENT_BATTLE_CONFIRM'})
   e:SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL)
   e:SetCondition(function() assert(Duel.GetCurrentPhase()==${duringCalc?'PHASE_DAMAGE_CAL':'PHASE_DAMAGE'},"Actual battle timing") return true end) e:SetOperation(function() end) c:RegisterEffect(e)
  end`;
  if(battleBoost&&name===`c${reply}.lua`)return activate.replace('e:SetCode(EVENT_FREE_CHAIN)','e:SetCode(EVENT_CHAINING) e:SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL) e:SetCondition(function(e,tp,eg,ep,ev,re) return re:GetHandler():IsCode('+starter+') end)');
  if(boostPool&&name===`c${reply}.lua`)return activate.replace('function() end',
   'function(e,tp) if Duel.GetCurrentChain()==4 then local old=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_MZONE,nil,'+ally+') local new=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_DECK,nil,'+grave+') assert(old and Duel.ChangePosition(old,POS_FACEDOWN_DEFENSE)==1) assert(new and Duel.SpecialSummon(new,0,tp,1-tp,false,false,POS_FACEUP_ATTACK)==1) end end');
  if(fillWyvern&&name===`c${reply}.lua`)return activate.replace('function() end',
   'function(e,tp) if Duel.GetCurrentChain()==4 then local tc=Duel.GetFirstMatchingCard(Card.IsCode,1-tp,LOCATION_DECK,0,nil,'+victim+') assert(tc and Duel.SpecialSummon(tc,0,tp,1-tp,false,false,POS_FACEUP_ATTACK)==1) end end');
  if(movedWyvern&&name===`c${reply}.lua`)return activate.replace('function() end',
   'function(e,tp) if Duel.GetCurrentChain()==4 then local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_HAND,nil,'+boss+') assert(tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==1) end end');
  if([starter,reply].some(code=>name===`c${code}.lua`))return activate;
  if(name===`c${lock}.lua`)return `local s,id=GetID() function s.initial_effect(c)
   local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_FIELD) e:SetCode(${(nifalDestroy&&!nifalFixed&&!nifalPartial||ratsachSearch&&!ratsachFixed&&!ratsachPartial||qerets&&!qeretsFixed&&!qeretsPartial)?'EFFECT_UPDATE_ATTACK':'EFFECT_SET_ATTACK_FINAL'})
   e:SetRange(LOCATION_SZONE) e:SetTargetRange(LOCATION_MZONE,0) e:SetTarget(function(e,tc) return tc:IsCode(${boss}) end) e:SetValue(${qeretsPartial||ratsachPartial||nifalPartial?'function(e,tc) return tc:IsHasEffect(EFFECT_UPDATE_ATTACK) and 2000 or 3500 end':(ratsachReset||nifalReset)?6500:qerets||ratsachSearch||nifalDestroy?3500:3000}) c:RegisterEffect(e)
  end`;
  const file=[process.env.CCG_KAISER_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,'tmp/omega_scripts']
   .filter(Boolean).map(dir=>path.resolve(dir,name)).find(fs.existsSync);
  assert(file,name);
  const lua=fs.readFileSync(file,'utf8');
  if(nifalPartial&&name===`c${boss}.lua`&&process.argv.includes('--any-nifal-loss'))
   return lua.replace('atk-c:GetAttack()~=3000','atk-c:GetAttack()<=0');
  if((ratsachReset||nifalReset)&&name===`c${boss}.lua`&&process.argv.includes('--no-chain-cap'))
   return lua.replace('return c:GetFlagEffect(id)==0','return true');
  if(ratsachSearch&&name===`c${boss}.lua`&&process.argv.includes('--ignore-search-guard')){
   if(ratsachPartial)return lua.replace('atk-c:GetAttack()~=3000','atk-c:GetAttack()<=0');
   if(ratsachFixed)return lua.replace('if atk-c:GetAttack()~=3000 then return end','');
   if(ratsachRedirect)return lua.replace(' and tc:IsLocation(LOCATION_HAND) and tc:IsControler(tp)','');
  }
  if(qeretsBattle&&name===`c${boss}.lua`&&process.argv.includes('--no-attack-protection'))
   return lua.replace('c:RegisterEffect(e1)','');
  if(qeretsGain&&name===`c${boss}.lua`&&process.argv.includes('--gain-on-chain-end'))
   return lua.replace('e2:SetCode(EVENT_CHAIN_SOLVED)','e2:SetCode(EVENT_CHAIN_END)');
  if(qeretsExcluded&&name===`c${boss}.lua`&&process.argv.includes('--ignore-target-scope')){
   if(qeretsOwn)return lua.replace('if rp==tp or not re','if not re');
   if(qeretsWrongRace)return lua.replace(' and c:IsRace(RACE_GALAXY)','');
   return lua.replace(' or not re:IsHasProperty(EFFECT_FLAG_CARD_TARGET)','')
    .replace('return g and g:IsExists(s.galaxy_target,1,nil,tp)','return true');
  }
  if(qeretsPartial&&name===`c${boss}.lua`&&process.argv.includes('--any-loss'))
   return lua.replace('previousAttack-c:GetAttack()~=3000','previousAttack-c:GetAttack()<=0');
  if(flipProbe&&name===`c${boss}.lua`&&process.argv.includes('--ignore-face-down'))
   return lua.replace('return c:IsFaceup() and c:IsSetCard(SET_SCARSTECH)','return c:IsSetCard(SET_SCARSTECH)');
  if(boostReset&&name===`c${boss}.lua`&&process.argv.includes('--per-copy-boost'))
   return lua.replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1)');
  if(wyvernSendCap&&name===`c${boss}.lua`&&process.argv.includes('--per-copy-send'))
   return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)');
  if(wyvernHandCap&&name===`c${boss}.lua`&&process.argv.includes('--per-copy-wyvern'))
   return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
  if(independentWyvern&&name===`c${boss}.lua`&&process.argv.includes('--shared-wyvern-cap'))
   return lua.replaceAll('id+100','id').replaceAll('id+200','id');
  if(earlyWyvern&&name===`c${boss}.lua`&&process.argv.includes('--low-hand-summon'))
   return lua.replace('return Duel.GetCurrentChain()>=2','return Duel.GetCurrentChain()>=1');
  if(wyvern&&mode==='wyvern-boost-two'&&name===`c${boss}.lua`&&process.argv.includes('--low-boost'))
   return lua.replace('function s.boostcon(e,tp,eg,ep,ev,re,r,rp)'+'\n\treturn Duel.GetCurrentChain()>=2','function s.boostcon(e,tp,eg,ep,ev,re,r,rp)'+'\n\treturn Duel.GetCurrentChain()>=1');
  if(crawler&&name===`c${boss}.lua`&&process.argv.includes('--gain-on-chain-end'))
   return lua.replace(peerGain?'e3:SetCode(EVENT_CHAIN_SOLVED)':'e1:SetCode(EVENT_CHAIN_SOLVED)',peerGain?'e3:SetCode(EVENT_CHAIN_END)':'e1:SetCode(EVENT_CHAIN_END)');
  if(opening&&name===`c${boss}.lua`&&process.argv.includes('--no-opening-guard'))
   return lua.replaceAll('Duel.GetCurrentChain()>0','true');
  if(recoveryCap&&name===`c${boss}.lua`&&process.argv.includes('--no-recovery-cap'))
   return lua.replace('e4:SetCountLimit(1,id)','');
  return reset&&name===`c${boss}.lua`&&process.argv.includes('--no-chain-cap')
   ?lua.replace('return c:GetFlagEffect(id+100)==0','return true'):lua;
 };
 const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0}, trace=[],errors=[];
 const duel=core.createDuel({flags:OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
  cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>{if(type===0)errors.push(message);}});
 let attempts=0,link=0,offered=0,done=false,capChecks=0,turn=0,flipped=false,attacked=false;
 try{
  for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
  if(qerets)assert(core.loadScript(duel,'qerets-target-compat.lua','CHAININFO_TARGET_CARDS=8'));
  if(recovery)assert(core.loadScript(duel,'kaiser-recovery-compat.lua',
   'CHAININFO_TARGET_CARDS=8 if not Card.IsFaceupEx then function Card.IsFaceupEx(c) return not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup() end end'));
  const add=(code,location,team=0,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
  const own=!qeretsOwn&&(immunity||threshold%2===0)?1:0;
  add(boss,wyvernSummon?L.HAND:L.MZONE,own);add(victim,L.MZONE,1-own);if(!qeretsBattle)add(starter,battleBoost?L.MZONE:L.HAND,0,4);
  if(wyvernHandCap||wyvernSendCap)add(boss,L.HAND,own);
  if(wyvernHandReset)add(starter,L.HAND);
  if(boostReset){add(starter,L.HAND);add(starter,L.HAND);add(boss,L.MZONE,own,3);}
  if(wyvernSendReset)add(boss,L.HAND,own);
  if(reset||recoveryCap||mode==='immune-three'||independentWyvern)add(starter,L.HAND);
  if(recoveryReset)add(starter,L.HAND);
  if(recovery){
   add(grave,L.GRAVE);add(banished,L.REMOVED);
   add(hidden,L.REMOVED,0,0,P.FACEDOWN_DEFENSE);
   add(ally,L.GRAVE,1);add(victim,L.GRAVE);
  }
  if(nifalDestroy){
   for(const sequence of [1,2,3])add(victim,L.MZONE,1-own,sequence);
   add(ally,L.MZONE,own,2);
   for(const sequence of [2,3])add(reply,L.SZONE,1-own,sequence,P.FACEDOWN_DEFENSE);
  }
  if(ratsachSearch){add(grave,L.DECK,own);if(ratsachReset)add(grave,L.DECK,own);add(banished,L.DECK,own);}
  if(qeretsDefender)add(ally,L.MZONE,own,1);
  if(qeretsGain)add(victim,L.MZONE,own,2);
  if(qeretsMixed)add(victim,L.MZONE,own,2);
  if(fixed||qerets||ratsachSearch||nifalDestroy)add(lock,L.SZONE,own,4);
  if(mode==='mixed'||wyvern||qerets||qeretsGain||peerGain)add(ally,L.MZONE,own,1);
  if(wyvern&&!wyvernSummon)add(victim,L.MZONE,own,2);
  if(boostPool)add(grave,L.DECK,own);
  if(wyvernSummon){
   if(mode!=='wyvern-summon-no-pool')add(ally,L.DECK,own);
   if(wyvernSendCap)add(ally,L.DECK,own);
   add(victim,L.DECK,own);
   if(fullWyvern||fillWyvern)for(let i=0;i<(fullWyvern?5:4);i++)if(i!==1)add(victim,L.MZONE,own,i);
   cards.set(lock,{...cards.get(lock),setcodes:[0x52f8]});
   add(lock,L.DECK,own);
  }
  for(const player of [0,1])for(let i=0;i<(recoveryReset||wyvernHandReset||boostReset?3:2);i++)add(reply,L.SZONE,player,i,P.FACEDOWN_DEFENSE);
  core.startDuel(duel);
  const respond=(type,opts)=>core.duelSetResponse(duel,{type,...opts});
  for(let i=0;i<300&&!done;i++){
   const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);
   for(const m of messages)if(m.type===M.NEW_TURN)turn++;else if(m.type===M.CHAINING)link=m.chain_size;else if(m.type===M.CHAIN_END)link=0;
   assert.deepEqual(errors,[]);assert.notEqual(state,S.END);
   if(state!==S.WAITING)continue;
   const p=messages.at(-1);
   if(p.type===M.SELECT_IDLECMD){
    if(recoveryReset&&attempts===2&&turn<3){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
    if(battleBoost||qeretsBattle){
     if(!attacked){respond(R.SELECT_IDLECMD,{action:turn>1&&p.player===1&&p.to_bp?A.TO_BP:A.TO_EP});continue;}
    }
    if(nifalReset&&attempts===2){
     assert.equal(turn,1);
     assert(capChecks>=2,'Observed both within-chain response windows');
     assert.deepEqual(trace.filter(m=>m.type===M.CHAINING&&m.code===boss).map(m=>m.chain_size),[2,2]);
     assert.equal(offered,2,'Zone choice resolves once in each chain');
     done=true;continue;
    }
    if(nifalDestroy&&!nifalReset&&attempts){
     if(nifalPartial)assert.equal(core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:own,location:L.MZONE}).find(c=>c?.code===boss)?.attack,2000,'Partial loss fixture clamps ATK at 2000');
     assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,2);
     assert.equal(offered,(nifalFixed||nifalPartial)?0:1,'Zone choice only after exact ATK loss');
     const destroyed=trace.filter(m=>m.type===M.MOVE&&m.card===victim&&m.from.location===L.MZONE&&m.to.location===L.GRAVE);
     assert.deepEqual(destroyed.map(m=>m.from.sequence).sort(),(nifalFixed||nifalPartial)?[]:nifalColumn===4?[3]:nifalColumn===0?[0,1]:[1,2,3]);
     const spells=trace.filter(m=>m.type===M.MOVE&&m.card===reply&&m.from.controller===1-own&&m.from.location===L.SZONE&&m.to.location===L.GRAVE);
     assert.deepEqual(spells.map(m=>m.from.sequence).sort(),(nifalFixed||nifalPartial)?[]:nifalColumn===4?[3]:nifalColumn===0?[0,1]:[1,2,3],'Adjacent Spell/Trap cards destroyed too');
     assert(!trace.some(m=>m.type===M.MOVE&&m.card===ally&&m.to.location===L.GRAVE),'Own monster excluded');
     done=true;continue;
    }
    if(ratsachReset&&attempts===2){
     assert(capChecks>=4,'Observed both openings and both within-chain response windows');
     assert.deepEqual(trace.filter(m=>m.type===M.CHAINING&&m.code===boss).map(m=>m.chain_size),[2,2]);
     assert.equal(turn,1);
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.DECK&&m.to.location===L.HAND).length,2);
     assert.equal(trace.filter(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===grave)).length,2);
     done=true;continue;
    }
    if(ratsachSearch&&attempts&&!ratsachReset){
     assert(capChecks>0,'Observed response window');
     if(ratsachRedirect)assert(trace.some(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.DECK&&m.to.location===L.GRAVE),'Actual redirected receipt');
     if(ratsachPartial)assert.equal(core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:own,location:L.MZONE}).find(c=>c?.code===boss)?.attack,2000,'Partial loss fixture clamps ATK at 2000');
     if(ratsachFixed||ratsachPartial)assert(!trace.some(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.DECK),'Insufficient ATK loss leaves Trap in Deck');
     assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,ratsachEligible?2:undefined);
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.DECK&&m.to.location===L.HAND),ratsachEligible&&!ratsachFixed&&!ratsachPartial&&!ratsachRedirect,'Actual Trap receipt');
     assert.equal(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===grave)),ratsachEligible&&!ratsachFixed&&!ratsachPartial&&!ratsachRedirect,'Trap receipt revealed');
     done=true;continue;
    }
    if(qerets&&attempts){
     if(qeretsMixed)assert(!trace.some(m=>m.type===M.MOVE&&m.card===victim&&m.to.location===L.GRAVE),'Non-Galaxy target survives the negated activation');
     if(qeretsExcluded)assert(capChecks>0,'Observed defender response window');
     assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,qeretsExcluded?undefined:2,'Actual activation attempt');
     if(qeretsPartial)assert.equal(core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:own,location:L.MZONE}).find(c=>c?.code===boss)?.attack,2000,'Partial loss fixture clamps ATK at 2000');
     assert.equal(trace.some(m=>m.type===M.CHAIN_NEGATED&&m.chain_size===1),!qeretsExcluded&&!qeretsFixed&&!qeretsPartial,'Negate only after actual ATK loss');
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===ally&&m.to.location===L.GRAVE),qeretsExcluded||qeretsFixed||qeretsPartial,'Actual target result');
     done=true;continue;
    }
    if(wyvernSummon){
     if(wyvernSendCap&&attempts===1){
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===ally&&m.from.location===L.DECK&&m.to.location===L.GRAVE).length,1);
      const index=p.summons.findIndex(c=>c.code===boss);assert(index>=0,'Second Wyvern can be Normal Summoned');
      attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_SUMMON,index});continue;
     }
     if(wyvernSendCap&&attempts===2){
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,2);
      assert.equal(trace.filter(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===133531370*16+1).length,1,'Second copy Deck send blocked');
      assert.equal(core.duelQueryLocation(duel,{flags:Q.CODE,controller:own,location:L.DECK}).filter(c=>c?.code===ally).length,1,'Eligible Deck resource remains');
      if(wyvernSendReset){
       if(turn<3){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
       const index=p.summons.findIndex(c=>c.code===boss);assert(index>=0);
       attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_SUMMON,index});continue;
      }
      done=true;continue;
     }
     if(wyvernSendReset&&attempts===3){
      assert.equal(turn,3);
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,3);
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===ally&&m.from.location===L.DECK&&m.to.location===L.GRAVE).length,2,'Next own turn Deck send renewed');
      done=true;continue;
     }
     if(independentWyvern&&attempts===1){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===ally&&m.from.location===L.DECK&&m.to.location===L.GRAVE),'Deck send works after Hand summon on the same turn');
      const index=p.activates.findIndex(c=>c.code===starter);assert(index>=0);
      attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(wyvernHandReset&&attempts===3){
      assert.equal(turn,3);
      const summons=trace.filter(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===133531370*16);
      assert.deepEqual(summons.map(m=>m.chain_size),[3,3]);
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,2);
      done=true;continue;
     }
     if(independentWyvern&&attempts===2){
      if(wyvernHandCap){
       assert(capChecks>0,'Observed second otherwise eligible chain');
       const hand=core.duelQueryLocation(duel,{flags:Q.CODE,controller:own,location:L.HAND});
       assert.equal(hand.filter(c=>c?.code===boss).length,1,'Second Wyvern still in hand');
      }
      const activations=trace.filter(m=>m.type===M.CHAINING&&m.code===boss);
      assert.deepEqual(activations.map(m=>[Number(m.description)-133531370*16,m.chain_size]),[[0,3],[1,1],[2,3]],'All three actual distinct effects in one turn');
      if(!wyvernHandReset)assert.equal(turn,1);
      const wyvernCard=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:own,location:L.MZONE}).find(c=>c?.code===boss);
      assert.deepEqual([wyvernCard.attack,wyvernCard.defense],[cards.get(boss).attack+300,cards.get(boss).defense+300]);
      if(wyvernHandReset){
       if(turn<3){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
       const index=p.activates.findIndex(c=>c.code===starter);assert(index>=0);
       attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      done=true;continue;
     }
     if(attempts&&(fullWyvern||fillWyvern)){
      const activations=trace.filter(m=>m.type===M.CHAINING);
      assert.deepEqual(activations.map(m=>m.chain_size),fullWyvern?[1,2]:[1,2,3,4]);
      assert.equal(activations.some(m=>m.code===boss),fillWyvern,'Wyvern activation with initial space');
      assert.equal(capChecks,Number(fullWyvern),'Observed full-zone response window');
      if(fillWyvern)assert(trace.some(m=>m.type===M.MOVE&&m.card===victim&&m.from.location===L.DECK&&m.to.location===L.MZONE&&m.to.controller===own),'Response filled the last zone');
      assert(!trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.MZONE),'Wyvern cannot enter a full field');
      done=true;continue;
     }
     if(attempts&&earlyWyvern){
      assert(capChecks>0,'Observed opponent opening chain response window');
      assert(!trace.some(m=>m.type===M.CHAINING&&m.code===boss),'No early hand summon');
      done=true;continue;
     }
     if(attempts&&movedWyvern){
      assert.deepEqual(trace.filter(m=>m.type===M.CHAINING).map(m=>m.chain_size),[1,2,3,4]);
      assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.REMOVED),'Actual hand banishment');
      assert(!trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.MZONE),'Removed Wyvern did not summon');
      done=true;continue;
     }
     if(!attempts&&mode==='wyvern-summon-normal'){
      const index=p.summons.findIndex(c=>c.code===boss);assert(index>=0,'Native Normal Summon offered');
      attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_SUMMON,index});continue;
     }
     if(attempts){
      const normal=mode==='wyvern-summon-normal', send=mode!=='wyvern-summon-no-pool';
      assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Wyvern actually entered field');
      if(!normal){
       assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,3,'Actual Hand summon activation at CL3');

      }
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===ally&&m.from.location===L.DECK&&m.to.location===L.GRAVE).length,send?1:0,'Actual Deck send');
      assert.equal(trace.filter(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===133531370*16+1).length,Number(send),'Deck send trigger count');
      done=true;continue;
     }
    }
    if(boostReset){
     if(attempts===2&&turn<3){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(attempts===3){
      assert.equal(turn,3);
      assert(capChecks>0,'Observed same-turn response window after first boost');
      const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:own,location:L.MZONE});
      const copies=field.filter(c=>c?.code===boss);
      assert.equal(copies.length,2);
      for(const c of copies)assert.deepEqual([c.attack,c.defense],[cards.get(boss).attack+600,cards.get(boss).defense+600]);
      let observedTurn=0;const boosts=[];
      for(const m of trace){
       if(m.type===M.NEW_TURN)observedTurn++;
       if(m.type===M.CHAINING&&m.code===boss)boosts.push([observedTurn,m.chain_size]);
      }
      assert.deepEqual(boosts,[[1,3],[3,3]],'Actual boosts on separate own turns');
      done=true;continue;
     }
     const index=p.activates.findIndex(c=>c.code===starter);assert(index>=0);
     attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
    }
    if(wyvern&&attempts){
     assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,threshold===2||duringCalc?undefined:threshold,'Actual Wyvern boost link');
     if(threshold===2)assert.equal(capChecks,1,'Observed response window after CL1');
     const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE|Q.POSITION,controller:own,location:L.MZONE});
     if(battleBoost)assert(capChecks>0,'Actual CL2 response window');
     const gain=threshold===2||duringCalc?0:100*threshold;
     if(boostPool){
      assert(trace.some(m=>m.type===M.CHAINING&&m.code===reply&&m.chain_size===4),'Actual CL4 changes field');
      assert(trace.some(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.DECK&&m.to.location===L.MZONE),'New Scarstech enters before resolution');
      const prior=field.find(c=>c?.code===ally);
      if(!flipped)assert.equal(prior?.position,P.FACEDOWN_DEFENSE,'Prior ally was flipped face down');
      if(flipProbe&&!flipped){
       const index=p.pos_changes.findIndex(c=>c.code===ally);assert(index>=0,'Native flip summon available');
       flipped=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_POS_CHANGE,index});continue;
      }
      if(flipProbe){
       assert.equal(prior.position,P.FACEUP_ATTACK,'Previously hidden card is revealed');
       assert.deepEqual([prior.attack,prior.defense],[cards.get(ally).attack,cards.get(ally).defense],'Face-down card did not receive boost');
      }
     }
     for(const code of boostPool?[boss,grave,victim]:[boss,ally,victim]){
      const card=field.find(c=>c?.code===code),original=cards.get(code), delta=code===victim?0:gain;
      assert.deepEqual([card.attack,card.defense],[original.attack+delta,original.defense+delta],'Actual ATK/DEF for '+code);
     }
     done=true;continue;
    }
    if((crawler||qeretsGain)&&attempts){
     assert.deepEqual(trace.filter(m=>m.type===M.CHAIN_SOLVED).map(m=>m.chain_size),[3,2,1],'Actual resolved links');
     if(crawlerNegated||qeretsNegated||negatedPeer)assert(trace.some(m=>m.type===M.CHAIN_NEGATED&&m.chain_size===2),'Actual activation negation at CL2');
     const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:own,location:L.MZONE});
     assert.equal(field.find(c=>c?.code===boss)?.attack,cards.get(boss).attack+(crawlerNegated||qeretsNegated||negatedPeer?600:900),'300 ATK for each resolved link');
     if(peerGain)assert.equal(field.find(c=>c?.code===ally)?.attack,1000,'Other Scarstech does not gain ATK');
     if(qeretsGain){
      assert.equal(field.find(c=>c?.code===ally)?.attack,qeretsNegated?1600:1900,'Scarstech ally gains 300 ATK per resolution');
      assert.equal(field.find(c=>c?.code===victim)?.attack,1000,'Other ally unchanged');
     }
     done=true;continue;
    }
    if(opening&&attempts===0){
     assert(!p.activates.some(c=>c.code===boss),'Kaiser offered in the open Main Phase');
    }
    if(immunity&&attempts){
     const moves=trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.GRAVE);
     const chains=trace.filter(m=>m.type===M.CHAINING).map(m=>m.chain_size);
     if(mode==='immune-three'&&attempts===1){
      assert.deepEqual(chains,[1,2,3]);
      assert.equal(moves.length,0,'Kaiser survives the opposing effect in a CL3 chain');
     }else{
      assert.deepEqual(chains,ownEffect?[1,2,3]:mode==='immune-three'?[1,2,3,1]:[1,2]);
      assert.equal(moves.length,1,'Destruction works outside the scope of immunity');
      done=true;continue;
     }
    }
    if(attempts<(mode==='immune-three'?2:recoveryReset?3:(reset||recoveryCap)?2:1)){const index=p.activates.findIndex(c=>c.code===starter);assert(index>=0);attempts++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;}
    if(opponentRecovery){
     assert.equal(capChecks,1,'Checked Kaiser on the opponent turn with eligible targets');
     assert(!trace.some(m=>m.type===M.CHAINING&&m.code===boss),'Recovery not activated on opponent turn');
     done=true;continue;
    }
    assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss)?.chain_size,threshold,'Actual Kaiser chain link');
    if(recovery){
     if(recoveryReset){
      let observedTurn=0;
      const activations=[];
      for(const m of trace){
       if(m.type===M.NEW_TURN)observedTurn++;
       if(m.type===M.CHAINING&&m.code===boss)activations.push([observedTurn,m.chain_size]);
      }
      assert.deepEqual(activations,[[1,3],[3,3]],'Actual recovery on both own turns at CL3');
     }
     if(recoveryCap)assert.equal(capChecks,1,'Second same-turn chain presented a response window');
     if(interrupted)assert(trace.some(m=>m.type===M.MOVE&&m.card===grave&&m.from.location===L.GRAVE&&m.to.location===L.REMOVED),'Actual chained target banishment');
     const received=trace.filter(m=>m.type===M.MOVE&&[grave,banished,hidden,ally,victim].includes(m.card)&&m.to.location===L.HAND).map(m=>m.card);
     assert.deepEqual(received.sort(),interrupted?[banished]:singleRecovery&&!recoveryReset?[grave]:[grave,banished],'Exactly the selected Scarstech cards reached hand');
     const reveals=trace.flatMap(m=>m.type===M.CONFIRM_CARDS?m.cards.map(c=>c.code):[]).filter(code=>[grave,banished].includes(code));
     assert.deepEqual(reveals.sort(),interrupted?[banished]:singleRecovery&&!recoveryReset?[grave]:[grave,banished],'Only recovered cards were revealed');
     done=true;continue;
    }
    const field=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:own,location:L.MZONE});
    assert.equal(field.find(c=>c?.code===boss)?.attack,fixed?3000:reset?3400:3200,'Actual Kaiser ATK');
    if(mode==='mixed')assert.equal(field.find(c=>c?.code===ally)?.attack,1200,'Ally gained ATK');
    if(reset){
     assert.equal(capChecks,2,'Checked the Kaiser player on both CL3 windows');
     assert.deepEqual(trace.filter(m=>m.type===M.CHAINING&&m.code===boss).map(m=>m.chain_size),[2,2],'One Kaiser activation per chain with a reset');
    }
    assert.equal(offered,destroy?1:0,'Optional destruction offer');
    assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===victim&&m.to.location===L.GRAVE),destroy,'Actual victim destruction');
    done=true;
   }else if((battleBoost||qeretsBattle)&&p.type===M.SELECT_BATTLECMD){
    if(!attacked){
     const index=p.attacks.findIndex(c=>c.code===victim);assert(index>=0);
     attacked=true;attempts++;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});continue;
    }
    if(qeretsBattle){
     const attack=trace.find(m=>m.type===M.ATTACK);
     if(qeretsDefender){
      assert.equal(attack?.target?.sequence,1,'Attack selects the other defender');
      assert(!trace.some(m=>m.type===M.DAMAGE&&m.player===own),'No direct damage with other defender');
     }else{
      assert(attack&&attack.target===null,'Attack must be direct when Qerets is the sole defender');
      assert(trace.some(m=>m.type===M.DAMAGE&&m.player===own&&m.amount===1000),'Direct battle damage occurred');
     }
     assert(!trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.GRAVE),'Qerets survived');
     done=true;continue;
    }
    respond(R.SELECT_BATTLECMD,{action:B.TO_M2});continue;
   }else if(p.type===M.SELECT_CHAIN){
    if(reset&&link===3&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'Repeat activation in the same chain');
     capChecks++;
    }
    if(recoveryCap&&attempts===2&&link===2&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss&&Number(c.description)===133179363*16+1),'Repeat same-turn recovery offered');
     capChecks++;
    }
    if(opponentRecovery&&link===1&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss&&Number(c.description)===133179363*16+1),'Recovery offered on opponent turn');
     capChecks++;
    }
    if(opening&&link===2&&p.player===own){
     const offers=p.selects.filter(c=>c.code===boss).map(c=>Number(c.description)).sort();
     assert.deepEqual(offers,[133179363*16,133179363*16+1],'Both Quick Effects available in the live chain');
    }
    if(wyvernSummon&&link===1&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'Hand summon unavailable before CL2 exists');
     capChecks++;
    }
    if(wyvern&&threshold===2&&link===1&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'Boost unavailable as CL2 after CL1');
     capChecks++;
    }
    if(fullWyvern&&link===2&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'No hand summon with full zones');
     capChecks++;
    }
    if(wyvernHandCap&&attempts===2&&link===2&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss&&Number(c.description)===133531370*16),'Second copy Hand summon blocked');
     capChecks++;
    }
    if(boostReset&&attempts===2&&turn===1&&link===2&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'Second face-up copy cannot repeat boost');
     capChecks++;
    }
    if(battleBoost&&link===2&&p.player===own){
     capChecks++;
     assert.equal(p.selects.some(c=>c.code===boss),!duringCalc,'Wyvern boost timing');
    }
    if(qeretsExcluded&&link===1&&p.player===own){
     assert(!p.selects.some(c=>c.code===boss),'Invalid target scope excludes Qerets');
     capChecks++;
    }
    if(ratsachSearch&&link===1&&p.player===own){
     assert.equal(p.selects.some(c=>c.code===boss),ratsachEligible,'Only eligible Deck pool enables search');
     capChecks++;
    }
    const wanted=qeretsExcluded?null:battleBoost?(link===1?reply:link===2&&!duringCalc?boss:null):boostPool&&link===3&&p.player!==own?reply:boostReset&&attempts===2&&link>=2?null:wyvernHandReset&&attempts===3?(link===1?reply:link===2?boss:null):independentWyvern&&attempts===2?(link===1?reply:link===2?boss:null):fullWyvern&&link>=2?null:earlyWyvern?null:(movedWyvern||fillWyvern)&&link===3&&p.player!==own?reply:wyvernSummon&&link===0?boss:wyvernSummon&&trace.some(m=>m.type===M.CHAINING&&m.code===boss)?null:wyvern&&threshold===2?(link===1?reply:null):(crawler||qeretsGain)?(link>0&&link<3?reply:null):immunity?(attempts===1&&link>0&&link<(mode==='immune-two'?2:3)?reply:null):opponentRecovery||recoveryCap&&attempts===2&&link>=2?null:interrupted&&link===3&&p.player!==own?reply:reset&&link===2&&p.player!==own?reply:link===0||link>=threshold?null:link===threshold-1?boss:reply;
    const index=p.selects.findIndex(c=>c.code===wanted&&(!wyvernSummon||wanted!==boss||Number(c.description)===133531370*16+(independentWyvern&&attempts===2?2:link===0?1:0))&&(!recovery||wanted!==boss||Number(c.description)===133179363*16+1));
    respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
   }else if(wyvernSummon&&p.type===M.SELECT_EFFECTYN){
    assert.equal(p.code,boss);respond(R.SELECT_EFFECTYN,{yes:true});
   }else if(p.type===M.SELECT_YESNO){offered++;respond(R.SELECT_YESNO,{yes:true});}
   else if(p.type===M.SELECT_CARD&&wyvernSummon){
    assert.deepEqual(p.selects.map(c=>c.code),wyvernSendCap&&attempts===1?[ally,ally]:[ally],'Only Scarstech monster is selectable from Deck');
    respond(R.SELECT_CARD,{indicies:[0]});
   }
   else if(p.type===M.SELECT_CARD&&recovery){
    if(recoveryReset&&attempts===3){
     assert.deepEqual(p.selects.map(c=>c.code),[banished],'Remaining target offered next own turn');
     respond(R.SELECT_CARD,{indicies:[0]});continue;
    }
    assert.equal(p.min,1);assert.equal(p.max,2);
    assert.deepEqual(p.selects.map(c=>c.code).sort(),[grave,banished],'Only eligible own cards shown');
    respond(R.SELECT_CARD,{indicies:singleRecovery?[p.selects.findIndex(c=>c.code===grave)]:[0,1]});
   }
   else if(p.type===M.SELECT_CARD&&ratsachSearch){
    assert.deepEqual(p.selects.map(c=>c.code),ratsachReset&&attempts===1?[grave,grave]:[grave],'Only the eligible Trap is offered');
    respond(R.SELECT_CARD,{indicies:[0]});
   }
   else if(p.type===M.SELECT_CARD&&qeretsMixed){
    assert.equal(p.min,2);assert.deepEqual(p.selects.map(c=>c.code).sort(),[victim,ally]);
    respond(R.SELECT_CARD,{indicies:[0,1]});
   }
   else if(p.type===M.SELECT_CARD&&qerets){
    const index=p.selects.findIndex(c=>c.code===ally);assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});
   }
   else if(p.type===M.SELECT_CARD&&(battleBoost||qeretsBattle)){
    const index=p.selects.findIndex(c=>c.code===(qeretsDefender?ally:boss));if(qeretsDefender)assert(!p.selects.some(c=>c.code===boss));assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});
   }
   else if(p.type===M.SELECT_CARD){const index=p.selects.findIndex(c=>c.code===victim);assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});}
   else if(nifalDestroy&&p.type===M.SELECT_DISFIELD){
    assert.equal(p.player,own);assert.equal(p.field_mask&(1<<(16+nifalColumn+(nifalSpellZone?8:0))),0,'Opponent column selectable');
    offered++;respond(R.SELECT_DISFIELD,{places:[{player:1-own,location:nifalSpellZone?L.SZONE:L.MZONE,sequence:nifalColumn}]});
   }
   else if(p.type===M.SELECT_PLACE){
    const places=[];
    for(let side=0;side<2;side++)for(const [location,offset] of [[L.MZONE,0],[L.SZONE,8]])
     for(let sequence=0;sequence<5;sequence++)if((p.field_mask&(1<<(16*side+offset+sequence)))===0)
      places.push({player:side?1-p.player:p.player,location,sequence});
    assert(places.length);respond(R.SELECT_PLACE,{places:places.slice(0,p.count)});
   }
   else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
   else throw Error('Unhandled '+p.type);
  }
  assert(done,'Step limit');console.log('PASS',mode);
 }finally{
  core.destroyDuel(duel);
  fs.writeFileSync(path.join('output/fresh-ccg-september/kaiser-gain-dependency-batch',(process.env.CCG_KAISER_LABEL||'installed')+'-'+mode+'.json'),JSON.stringify({trace,errors},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
