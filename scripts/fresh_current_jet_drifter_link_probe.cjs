'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_current_card.cjs');
const dasher=process.argv.includes('--dasher');
const drifter=process.argv.includes('--drifter');
const machine=process.argv.includes('--g2-x38');
const r2=process.argv.includes('--r2-d30');
const fusionSearch=machine||r2;
const installed=dasher||drifter||fusionSearch;
const ROOT=path.resolve(__dirname,'..');
async function main(){
 const mod=installed?await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport():await import(pathToFileURL(path.join(path.dirname(require.resolve('@n1xx1/ocgcore-wasm')),'dist/index.js')).href);
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),boss=r2?236473882:machine?253520299:dasher?256005703:212837324,lab=900001191,filler=900001192,spellCost=fusionSearch?245395343:900001193,recipient=900001194,opposing=900001195,helper=900001196,results=[];
 const control=process.argv.includes('--no-material-filter')?'no-material-filter':process.argv.includes('--no-battle-protection')?'no-battle-protection':process.argv.includes('--per-copy-limit')?'per-copy-limit':process.argv.includes('--no-turn-reset')?'no-turn-reset':process.argv.includes('--no-damage-trigger')?'no-damage-trigger':process.argv.includes('--no-destroy-trigger')?'no-destroy-trigger':process.argv.includes('--no-set-turn')?'no-set-turn':process.argv.includes('--no-battle-limit')?'no-battle-limit':process.argv.includes('--no-battle-reset')?'no-battle-reset':process.argv.includes('--shared-effect-limit')?'shared-effect-limit':process.argv.includes('--unguarded-reveal')?'unguarded-reveal':null;
 for(const test of [{},{wrongSet:true},...(r2?[]:[{wrongLevel:true}]),{oneMaterial:true},...(r2?[{normalMaterial:true},{twoMaterials:true},{twoMaterials:true,linkMaterial:true},{wrongLevel:true},{search:'grave'},{search:'none'},{search:'redirect'},{search:'redirect',fromGrave:true},{shared:true},{shared:true,reset:true},{decline:true},{follow:'direct'},{follow:'destroy'},{follow:'both'},{follow:'wrongRecipient'},{follow:'wrongRating'},{follow:'direct',sameTurn:true},{follow:'sharedBattle'},{follow:'sharedBattle',battleReset:true}]:machine?[{normalMaterial:true},{search:'grave'},{search:'none'},{search:'redirect'},{search:'redirect',fromGrave:true},{shared:true},{decline:true},{follow:'direct'},{follow:'destroy'},{follow:'both'},{follow:'wrongRecipient'},{follow:'sharedBattle'},{follow:'sharedBattle',battleReset:true}]:installed?[{wrongTarget:true},{faceDownTarget:true},{decline:true},{battle:true},{shared:true},{shared:true,reset:true},{follow:'direct'},{follow:'destroy'},{follow:'both'},{follow:'wrongRecipient'},{follow:'wrongRating'},...(dasher?[{follow:'sameName'}]:[{setTurn:'trap'},{setTurn:'quick'},{follow:'grave'}])]:[])]){
  const recruit=drifter||machine?900001197:test.follow==='sameName'?boss:212837324;
  const logs=[],trace=[],base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:100,defense:100,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[boss,(installed?require('./fresh_installed_card.cjs').candidateCard:candidateCard)(boss)],[lab,{...base,code:lab,type:fusionSearch?33:17,level:test.wrongLevel?3:2,setcodes:test.wrongSet?[]:[0x9c9]}],[filler,{...base,code:filler,type:r2?33:17}],[spellCost,{...base,code:spellCost,type:fusionSearch?2:test.setTurn==='quick'?0x10002:4,setcodes:test.wrongTarget?[]:[0x9c9]}],[recipient,{...base,code:recipient,level:4,type:r2&&test.linkMaterial?0x4000021:fusionSearch&&!test.normalMaterial?33:17,...(r2&&test.linkMaterial?{level:2,link_marker:5}:null)}],[opposing,{...base,code:opposing,attack:test.battle?4000:100}],[helper,{...base,code:helper}]]);
  if(test.follow&&(drifter||machine))cards.set(recruit,{...base,code:recruit,level:test.follow==='wrongRating'?3:2,setcodes:test.follow==='wrongRecipient'?[]:[0x9c9]});
  if(test.follow&&(dasher||r2)&&recruit!==boss)cards.set(recruit,{...require('./fresh_installed_card.cjs').candidateCard(recruit),...(test.follow==='wrongRecipient'?{setcodes:[]}:test.follow==='wrongRating'?{level:3}:null)});
  const reader=name=>{
   if(test.follow==='sharedBattle'&&name==='c'+helper+'.lua')return `local s,id=GetID() function s.initial_effect(c)
    local e=Effect.CreateEffect(c)
    e:SetType(EFFECT_TYPE_IGNITION)
    e:SetRange(LOCATION_MZONE)
    e:SetOperation(function(e,tp)
     local copy=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_EXTRA,0,nil,${boss})
     assert(copy and Duel.SpecialSummon(copy,0,tp,tp,true,false,POS_FACEUP_ATTACK)>0)
    end)
    c:RegisterEffect(e)
   end`;
   if(drifter&&test.follow&&name==='c'+helper+'.lua')return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_IGNITION) e:SetRange(LOCATION_MZONE) e:SetOperation(function(e,tp) local material=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${lab}) assert(material and Duel.Remove(material,POS_FACEUP,REASON_EFFECT)>0) end) c:RegisterEffect(e) end`;
   if(name==='c'+helper+'.lua')return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_IGNITION) e:SetRange(LOCATION_MZONE) e:SetOperation(function(e,tp) local boss=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${boss}) assert(boss and Duel.SendtoGrave(boss,REASON_EFFECT)>0) for _,code in ipairs({${lab},${recipient}${r2?', '+filler:''}}) do local material=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,code) assert(material and Duel.SpecialSummon(material,0,tp,tp,false,false,POS_FACEUP)>0) end end) c:RegisterEffect(e) end`;
   if(test.search==='redirect'&&name==='c'+spellCost+'.lua')return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_TO_HAND_REDIRECT) e:SetValue(LOCATION_REMOVED) c:RegisterEffect(e) end';
   if(test.setTurn&&name==='c'+spellCost+'.lua')return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) c:RegisterEffect(e) end';
   if([lab,filler,spellCost,recipient,opposing,...(drifter||machine?[recruit]:[])].some(c=>name==='c'+c+'.lua'))return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c0.lua')return '';
   const file=[(installed?process.env.CCG_OMEGA_SCRIPTS:path.join(ROOT,'public/CCG Downloads/CCG_Scripts'))&&path.join(installed?process.env.CCG_OMEGA_SCRIPTS:path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),name),path.join(ROOT,'tmp/omega_scripts',name)].filter(Boolean).find(f=>fs.existsSync(f));if(!file)throw Error('Missing '+name);let lua=fs.readFileSync(file,'utf8');if(control==='no-material-filter'&&name==='c'+boss+'.lua')lua=lua.replace('2,2,s.lcheck','2,2');if(control==='no-battle-protection'&&name==='c'+boss+'.lua')lua=lua.replace('c:RegisterEffect(e0)','');if(control==='per-copy-limit'&&name==='c'+boss+'.lua')lua=lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');if(control==='no-turn-reset'&&name==='c'+boss+'.lua')lua=lua.replace('if chk==0 then return Duel.IsExistingMatchingCard(s.setfilter','if chk==0 then return Duel.GetFlagEffect(tp,id)==0 and Duel.IsExistingMatchingCard(s.setfilter').replace('function s.setop(e,tp) ','function s.setop(e,tp) Duel.RegisterFlagEffect(tp,id,0,0,1) ');if(name==='c'+boss+'.lua'&&control==='no-damage-trigger')lua=lua.replace('c:RegisterEffect(e3)','');if(name==='c'+boss+'.lua'&&control==='no-destroy-trigger')lua=lua.replace('c:RegisterEffect(e2)','');if(control==='no-set-turn'&&name==='c'+boss+'.lua')lua=lua.replace('tc:RegisterEffect(te)','');if(control==='no-battle-limit'&&name==='c'+boss+'.lua')lua=lua.replace(/e2:SetCountLimit\(1,id(?:\+100)?\)/,'');if(control==='unguarded-reveal'&&name==='c'+boss+'.lua')lua=lua.replace(' and tc:IsLocation(LOCATION_HAND) and tc:IsControler(tp)','');if(control==='no-battle-reset'&&name==='c'+boss+'.lua')lua=lua.replace('if chk==0 then return (e:GetHandler():IsAbleToDeck()','if chk==0 then return Duel.GetFlagEffect(tp,id)==0 and (e:GetHandler():IsAbleToDeck()').replace(r2?'function s.spop(e,tp) ':'function s.rmop(e,tp) ',r2?'function s.spop(e,tp) Duel.RegisterFlagEffect(tp,id,0,0,1) ':'function s.rmop(e,tp) Duel.RegisterFlagEffect(tp,id,0,0,1) ');if(control==='shared-effect-limit'&&name==='c'+boss+'.lua')lua=lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1,id)');return lua;
  };
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let failure=null,activated=false,done=false,turn=0,secondary=false,placementStarted=false,placementFinished=false, offered=false,attacked=false,followOffers=0,battleAttacks=0,setActivated=false,refilled=false,summons=0,offers=0;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
   if(installed)assert(core.loadScript(duel,'jet-dasher-link-compat.lua','assert(Duel.GetMustMaterial==nil) Duel.GetMustMaterial=function(tp,code) assert(code==EFFECT_MUST_BE_LMATERIAL) return Group.CreateGroup() end assert(Card.IsLinkType==nil) Card.IsLinkType=Card.IsType'));
   if(test.setTurn==='quick')assert(core.loadScript(duel,'jet-drifter-quickplay-compat.lua','EFFECT_QP_ACT_IN_SET_TURN=19'));
   const add=(code,location,player=0,position=P.FACEDOWN_DEFENSE,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
   add(boss,L.EXTRA);if(test.battle||['destroy','both'].includes(test.follow))add(opposing,L.MZONE,1,test.follow==='destroy'?P.FACEUP_DEFENSE:P.FACEUP_ATTACK);if(test.follow)add(recruit,drifter||machine?(test.follow==='grave'?L.GRAVE:L.DECK):L.EXTRA);if(fusionSearch&&test.search!=='none')add(spellCost,test.search==='grave'||test.fromGrave?L.GRAVE:L.DECK);if(installed&&!fusionSearch)add(spellCost,L.REMOVED,0,test.faceDownTarget?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);add(lab,L.MZONE,0,P.FACEUP_ATTACK,0);if(!test.oneMaterial)add(recipient,L.MZONE,0,P.FACEUP_ATTACK,1);if(r2&&!test.twoMaterials&&!test.oneMaterial)add(filler,L.MZONE,0,P.FACEUP_ATTACK,3);if(test.follow==='sharedBattle'){add(boss,L.EXTRA);add(recruit,r2?L.EXTRA:L.DECK);}if(drifter&&test.follow||test.follow==='sharedBattle')add(helper,L.MZONE,0,P.FACEUP_ATTACK,2);if(test.shared){add(boss,L.EXTRA);add(spellCost,fusionSearch?L.DECK:L.REMOVED,0,P.FACEUP_ATTACK,1);add(helper,L.MZONE,0,P.FACEUP_ATTACK,2);}for(const player of [0,1])for(let i=0;i<8;i++)add(filler,L.DECK,player);core.startDuel(duel);
   const query=location=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.REASON,controller:0,location}).filter(Boolean);
   for(let step=0;step<260&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);for(const m of messages)if(m.type===M.NEW_TURN)turn++;if(logs.some(x=>x.type===0))throw Error(logs.map(x=>x.message).join('; '));assert(state!==S.END);if(state!==S.WAITING)continue;const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){const index=p.special_summons.findIndex(c=>c.code===boss);if(test.sameTurn&&!activated&&turn<3){core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}if(test.follow&&activated&&turn>1&&(!test.sameTurn||secondary)){if((drifter||test.follow==='sharedBattle')&&p.player===0&&!refilled){const index=p.activates.findIndex(c=>c.code===helper);assert(index>=0,'Can clear other eligible recruit');refilled=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:p.player===0||!p.to_ep?A.TO_BP:A.TO_EP});continue;}if(test.battle&&turn===2){assert(p.to_bp);core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_BP});continue;}if(!activated){assert.equal(index>=0,!test.wrongSet&&(!test.wrongLevel||r2)&&!test.oneMaterial&&!test.normalMaterial&&(!r2||!test.twoMaterials||Boolean(test.linkMaterial)),'Printed Link procedure eligibility');if(index<0){done=true;continue;}activated=true;summons++;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_SPECIAL_SUMMON,index});continue;}if(test.shared&&summons===1){
     if(!refilled){
      assert.equal(query(fusionSearch?L.HAND:L.SZONE).filter(c=>c.code===spellCost).length,1,'First copy resolves its Link Summon effect');
      const helperIndex=p.activates.findIndex(c=>c.code===helper);
      assert(helperIndex>=0,'Material refill available');
      refilled=true;
      core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index:helperIndex});
     }else{
      if(test.reset&&turn<3){
       core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:p.to_ep?A.TO_EP:A.TO_BP});
       continue;
      }
      assert(index>=0,'Second Link Summon available');
      summons++;
      core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_SPECIAL_SUMMON,index});
     }
     continue;
    }
    if(test.shared){
     assert.equal(offers,test.reset||machine?2:1,'Link Summon effect respects its same-turn and next-turn limits');
     if(!fusionSearch)assert.equal(query(L.REMOVED).filter(c=>c.code===spellCost).length,test.reset?0:1,'Second eligible Trap is Set only after reset');
    }
    assert(query(L.MZONE).some(c=>c.code===boss),'Actual native full Link summon');assert.equal(query(L.GRAVE).filter(c=>c.code===lab).length,1,'Actual Level2 Galactica material sent GY');assert.equal(query(L.GRAVE).filter(c=>c.code===recipient).length,1,'Actual second monster sent GY');assert(trace.some(m=>m.type===M.SPSUMMONED));if(fusionSearch){const eligible=test.search!=='none';assert.equal(offered,eligible,'Link Summon search offer');const received=eligible&&!test.decline&&test.search!=='redirect';
     const expectedReceipts=received?(test.shared&&(!r2||test.reset)?2:1):0;
     assert.equal(query(L.HAND).filter(c=>c.code===spellCost).length,expectedReceipts,'Fusion Intergalactica added to hand');
     const reveals=trace.filter(m=>m.type===M.CONFIRM_CARDS&&m.player===1&&m.cards.some(c=>c.code===spellCost));
     assert.equal(reveals.length,expectedReceipts,'Opponent sees exactly the cards received');
     assert(reveals.every(m=>m.cards.some(c=>c.code===spellCost&&c.location===L.HAND&&c.controller===0)),'Reveal identifies own hand receipt');
     if(test.search==='redirect')assert(query(L.REMOVED).some(c=>c.code===spellCost),'Redirected search card was banished');}else if(installed&&!setActivated){const eligible=!test.wrongTarget&&!test.faceDownTarget;assert.equal(offered,eligible,'Link Summon Set offer');assert.equal(query(L.SZONE).some(c=>c.code===spellCost),eligible&&!test.decline,'Banished Trap Set to field');}if(test.setTurn){
     if(!setActivated){
      const setIndex=p.activates.findIndex(c=>c.code===spellCost);
      assert(setIndex>=0,'Set card can activate this turn');
      setActivated=true;
      core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index:setIndex});
      continue;
     }
     assert.equal(turn,1,'Set card activated on the Link Summon turn');
     done=true;continue;
    }
    if(test.battle||test.follow){secondary=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:test.sameTurn?A.TO_BP:A.TO_EP});continue;}done=true;}
    else if(p.type===M.SELECT_BATTLECMD&&test.follow){
     if(p.player===1){core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.TO_EP});continue;}
     if(!attacked||test.follow==='sharedBattle'&&battleAttacks===1&&(!test.battleReset||turn>=5)){
      const index=p.attacks.findIndex(c=>c.code===boss);
      assert(index>=0,'Audited Link monster can attack');
      battleAttacks++;
      attacked=true;
      core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index});
     }else{
      if(test.battleReset&&turn===3){assert.equal(followOffers,1,'First turn used battle effect');core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.TO_EP});continue;}
      const eligible=['direct','both','destroy','grave','sharedBattle'].includes(test.follow);
      if(test.sameTurn)assert.equal(turn,3,'Both distinct effects were used on the Link Summon turn');
      assert.equal(trace.some(m=>m.type===M.DAMAGE&&m.player===1&&m.amount>0),test.follow!=='destroy','Expected battle damage');
      assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===opposing&&m.to.location===L.GRAVE),['destroy','both'].includes(test.follow),'Expected battle destruction');
      if(test.follow==='sharedBattle')assert.equal(trace.filter(m=>m.type===M.DAMAGE&&m.player===1&&m.amount>0).length,2,'Both copies inflicted battle damage');
      assert.equal(followOffers,test.battleReset?2:Number(eligible),'Exactly one battle follow-up offer when eligible');
      assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===recruit&&m.from.location===(drifter||machine?(test.follow==='grave'?L.GRAVE:L.DECK):L.EXTRA)&&m.to.location===(machine?L.REMOVED:L.MZONE)).length,test.battleReset?2:eligible||recruit===boss?1:0,'Only eligible recruit is summoned');
      if(eligible&&drifter)assert(core.duelQueryLocation(duel,{flags:Q.CODE|Q.POSITION,controller:0,location:L.MZONE}).some(c=>c?.code===recruit&&c.position===P.FACEUP_ATTACK),'Drifter recruits in Attack Position');
      if(eligible)assert(query(test.follow==='destroy'?L.REMOVED:L.EXTRA).some(c=>c.code===boss),'Dasher reached selected destination');
      done=true;
     }
    }
    else if(p.type===M.SELECT_BATTLECMD&&test.reset)core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.TO_EP});
    else if(p.type===M.SELECT_BATTLECMD&&test.battle){
     if(!attacked){
      const index=p.attacks.findIndex(c=>c.code===opposing);
      assert(index>=0,'Opponent can attack');
      attacked=true;
      core.duelSetResponse(duel,{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index});
     }else{
      assert(query(L.GRAVE).some(c=>c.code===boss),'Jet Dasher was destroyed in battle');
      assert(!trace.some(m=>m.type===M.DAMAGE&&m.player===0&&m.amount>0),'Jet Dasher prevented battle damage');
      done=true;
     }
    }
    else if(p.type===M.SELECT_UNSELECT_CARD)core.duelSetResponse(duel,{type:R.SELECT_UNSELECT_CARD,index:p.can_finish?null:0});
    else if(p.type===M.SELECT_CARD)core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[0,1].slice(0,p.min)});
    else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});
    else if(p.type===M.SELECT_PLACE){const spellZone=installed&&[0,1,2,3,4].some(i=>(p.field_mask&(1<<(8+i)))===0);const sequence=[5,6,0,1,2,3,4].find(i=>(!spellZone||i<5)&&(p.field_mask&(1<<((spellZone?8:0)+i)))===0);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:0,location:spellZone?L.SZONE:L.MZONE,sequence}]});}
    else if(p.type===M.SELECT_OPTION&&test.follow)core.duelSetResponse(duel,{type:R.SELECT_OPTION,index:test.follow==='destroy'?1:0});
    else if(p.type===M.SELECT_EFFECTYN&&test.follow&&attacked){assert.equal(p.code,boss);followOffers++;core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:true});}
    else if(p.type===M.SELECT_EFFECTYN&&installed){assert.equal(p.code,boss);offered=true;offers++;core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:!test.decline});}
    else if(p.type===M.SELECT_CHAIN){const index=test.follow&&attacked?p.selects.findIndex(c=>c.code===boss):-1;if(index>=0)followOffers++;core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0?index:p.forced?0:null});}
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }assert(done,'Step limit');
  }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}results.push({test,failure,trace,logs});console.log((failure?'FAIL':'PASS')+' '+JSON.stringify(test)+(failure?': '+failure:''));
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/current-jet-'+(r2?'r2-d30':machine?'g2-x38':dasher?'dasher':'drifter')+'-link-probe'+(drifter?'-installed':'')+(control?'-'+control:'')+'.json'),JSON.stringify({adapter:installed?'Empty forced-material group and legacy Link type alias for neutral fixture':null,engine:installed?'Installed Jet Link monster with corrected public transport and a real Link Summon':'Diagnostic unchanged full current Jet Drifter native Link procedure, Level2 Galactica plus second monster and material exclusions. No adapters; public-engine API compatibility probe, not certified summon/effects.',control,results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');if(results.some(c=>c.failure))process.exitCode=1;
}main().catch(e=>{console.error(e);process.exitCode=1;});
