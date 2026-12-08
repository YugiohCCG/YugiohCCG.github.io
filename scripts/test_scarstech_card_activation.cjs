'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const deploySpell=900009730,deployTrap=900009731;
const phantasm=219047593;
const pray=259924331,bob=259722826,umi=22702055;
const blastFist=259296151;
const melville=234599395,material=900009728,crew=900009729;
const basket=224800873,hallo=230749983,ween=250262550;
const invasionCost3=900009723,invasionCost4=900009724,invasionLevel1=900009725,invasionLevel2=900009726,invasionLevel4=900009727;
const octantis=235051048;
const robin=259568843;
const stagger=253934904,staggerRecipient=900009722;
const sniper=233502817,sniperTarget=900009719,triggerTarget=900009720;
const swarmer=248884592,deckMonster=900009717,highMonster=900009718;
const dragon=240768497,beacon=245837578,circuit=248891593;
const crawler=213611313,deployment=224235021,blaster=243488958,invasion=244009988;
const galaxyLink=900009721;
const scarLink=900009713,actor=900009710,quickplay=900009711,trap=900009712,blocker=900009714,handRemoval=900009715,searchSpell=900009716;
const inert='local s,id=GetID() function s.initial_effect(c) end';

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true});
 const cases=[
  {name:'Dragon responds to a card at CL2',boss:dragon,threshold:2,card:true,eligible:true},
  {name:'Dragon excludes non-Scarstech effect at CL2',boss:dragon,threshold:2},
  {name:'Dragon responds to a Scarstech effect at CL1',boss:dragon,threshold:1,series:true,eligible:true},
  {name:'Dragon excludes a non-Scarstech card at CL1',boss:dragon,threshold:1,card:true},
  {name:'Beacon responds to a card at CL3 from Hand',boss:beacon,threshold:3,card:true,eligible:true},
  {name:'Beacon excludes monster effect at CL3 from Hand',boss:beacon,threshold:3},
  {name:'Beacon responds to a card at CL3 from GY',boss:beacon,threshold:3,card:true,grave:true,eligible:true},
  {name:'Beacon excludes monster effect at CL3 from GY',boss:beacon,threshold:3,grave:true},
  {name:'Circuit wins on card activation at CL20',boss:circuit,threshold:20,card:true,eligible:true},
  {name:'Circuit excludes effect activation at CL20',boss:circuit,threshold:20},
  {name:'Crawler responds to a card at CL5 from GY',boss:crawler,threshold:5,card:true,grave:true,eligible:true},
  {name:'Crawler excludes monster effect at CL5',boss:crawler,threshold:5,grave:true},
  {name:'Invasion Set-turn permission follows card activation',boss:invasion,threshold:3,card:true,permission:true,setTurn:true,eligible:true},
  {name:'Invasion Set-turn permission excludes monster effect',boss:invasion,threshold:3,permission:true,setTurn:true},
  ...[deployment,blaster,invasion].flatMap((boss,index)=>{
   const name=['Deployment','Blaster','Invasion'][index];
   return [
    {name:name+' Hand permission follows card activation',boss,threshold:3,card:true,permission:true,eligible:true},
    {name:name+' Hand permission excludes monster effect',boss,threshold:3,permission:true}
   ];
  })
 ];
 if(process.argv.includes('--dragon-availability'))cases.splice(0,cases.length,
  {name:'Open field allows Dragon summon',boss:dragon,threshold:2,card:true,eligible:true},
  {name:'Full field excludes Dragon summon',boss:dragon,threshold:2,card:true,full:true},
  {name:'Chained Hand removal prevents Dragon summon',boss:dragon,threshold:2,card:true,eligible:true,interrupt:true});
 if(process.argv.includes('--dragon-damage'))cases.splice(0,cases.length,
  {name:'Dragon damage responds to a card at CL2',boss:dragon,threshold:2,card:true,eligible:true,damage:true},
  {name:'Dragon damage responds to an effect at CL2',boss:dragon,threshold:2,eligible:true,damage:true},
  {name:'Dragon damage responds to an effect at CL3',boss:dragon,threshold:3,eligible:true,damage:true},
  {name:'Dragon damage excludes CL1',boss:dragon,threshold:1,card:true,damage:true});
 if(process.argv.includes('--dragon-counts'))cases.splice(0,cases.length,
  {name:'Dragon Hand cap shared and reset',boss:dragon,threshold:1,series:true,eligible:true,count:true},
  {name:'Dragon damage cap shared and reset',boss:dragon,threshold:2,eligible:true,damage:true,count:true},
  {name:'Dragon uses summon, search and damage in one turn',boss:dragon,threshold:1,series:true,eligible:true,independent:true});
 if(process.argv.includes('--swarmer-deck'))cases.splice(0,cases.length,
  {name:'Swarmer opens a chain to summon Level 1',boss:swarmer,threshold:0,eligible:true,deck:true,level:1},
  {name:'Swarmer cannot open a chain with only Level 2+',boss:swarmer,threshold:0,deck:true},
  {name:'Swarmer summons Level 2 at CL2',boss:swarmer,threshold:1,eligible:true,deck:true},
  {name:'Swarmer summons Level 3 at CL3',boss:swarmer,threshold:2,eligible:true,deck:true,level:3},
  {name:'Swarmer cannot summon Level 3 at CL2',boss:swarmer,threshold:1,deck:true,level:3},
  {name:'Swarmer excludes non-series Deck monster',boss:swarmer,threshold:1,deck:true,wrong:true},
  {name:'Swarmer excludes its own name',boss:swarmer,threshold:1,deck:true,same:true},
  {name:'Swarmer keeps lock after Deck removal',boss:swarmer,threshold:1,eligible:true,deck:true,removeDeck:true},
  {name:'Swarmer Deck cap shared and reset',boss:swarmer,threshold:1,eligible:true,deck:true,count:true},
  {name:'Swarmer self-summon and Deck summon in one turn',boss:swarmer,threshold:1,eligible:true,deck:true,combine:true});
 if(process.argv.includes('--sniper-quick'))cases.splice(0,cases.length,
  {name:'Sniper sends itself from Hand and revives Galaxy',boss:sniper,threshold:1,eligible:true,sniper:true},
  {name:'Sniper sends itself from field and revives Galaxy',boss:sniper,threshold:1,eligible:true,sniper:true,field:true},
  {name:'Sniper cannot activate without existing eligible Galaxy',boss:sniper,threshold:1,sniper:true,missing:true},
  {name:'Sniper rejects Level 5 Galaxy',boss:sniper,threshold:1,sniper:true,overlevel:true},
  {name:'Sniper rejects a non-Galaxy',boss:sniper,threshold:1,sniper:true,wrongRace:true},
  {name:'Sniper in Hand cannot revive on a full field',boss:sniper,threshold:1,sniper:true,full:true},
  {name:'Field Sniper frees the slot for revival',boss:sniper,threshold:1,eligible:true,sniper:true,field:true,full:true},
  {name:'Sniper may revive itself after eligible GY entry is removed',boss:sniper,threshold:1,eligible:true,sniper:true,removeRecipient:true});
 if(process.argv.includes('--sniper-trigger'))cases.splice(0,cases.length,
  {name:'Normal Summoned Sniper must summon DARK from Hand',boss:sniper,normalTrigger:true,trigger:true},
  {name:'Normal Summoned Sniper must summon DARK from GY',boss:sniper,normalTrigger:true,trigger:true,triggerGrave:true},
  {name:'Special Summoned Sniper must summon DARK from Hand',boss:sniper,threshold:1,eligible:true,sniper:true,removeRecipient:true,trigger:true},
  {name:'Special Summoned Sniper must summon DARK from GY',boss:sniper,threshold:1,eligible:true,sniper:true,removeRecipient:true,trigger:true,triggerGrave:true},
  {name:'Sniper does not summon LIGHT at Level 4',boss:sniper,normalTrigger:true,trigger:true,wrongAttribute:true},
  {name:'Sniper does not summon DARK at Level 5',boss:sniper,normalTrigger:true,trigger:true,triggerHigh:true});
 if(process.argv.includes('--sniper-edges'))cases.splice(0,cases.length,
  {name:'Hand Sniper cannot pay through GY redirect',boss:sniper,threshold:1,sniper:true,redirect:true},
  {name:'Field Sniper cannot pay through GY redirect',boss:sniper,threshold:1,sniper:true,field:true,redirect:true},
  {name:'Protected GY blocks Quick Effect revival',boss:sniper,threshold:1,sniper:true,necro:true},
  {name:'Protected GY blocks mandatory trigger recipient',boss:sniper,normalTrigger:true,trigger:true,triggerGrave:true,necro:true},
  {name:'Protected GY does not block mandatory Hand summon',boss:sniper,normalTrigger:true,trigger:true,necro:true},
  {name:'Late Hand banishment stops mandatory summon',boss:sniper,normalTrigger:true,trigger:true,lateTrigger:true},
  {name:'Late GY banishment stops mandatory summon',boss:sniper,normalTrigger:true,trigger:true,triggerGrave:true,lateTrigger:true});
 if(process.argv.includes('--sniper-count'))cases.splice(0,cases.length,
  {name:'Sniper Quick Effect cap shared and reset',boss:sniper,threshold:1,eligible:true,sniper:true,count:true},
  {name:'Sniper Normal and Special summon triggers share cap and reset',boss:sniper,normalTrigger:true,trigger:true,triggerCount:true});
 if(process.argv.includes('--beacon-self'))cases.splice(0,cases.length,
  {name:'Beacon Hand summon with DARK Scarstech',boss:beacon,threshold:3,card:true,eligible:true},
  {name:'Beacon GY summon with DARK Scarstech',boss:beacon,threshold:3,card:true,eligible:true,grave:true},
  {name:'Beacon rejects DARK field without Scarstech',boss:beacon,threshold:3,card:true,noSeries:true},
  {name:'Beacon rejects mixed-Attribute field',boss:beacon,threshold:3,card:true,nonDark:true},
  {name:'Beacon rejects full field',boss:beacon,threshold:3,card:true,full:true},
  {name:'Beacon rejects protected GY',boss:beacon,threshold:3,card:true,grave:true,necro:true},
  {name:'Beacon Hand unaffected by GY protection',boss:beacon,threshold:3,card:true,eligible:true,necro:true},
  {name:'Beacon interrupted by chained Hand banishment',boss:beacon,threshold:3,card:true,eligible:true,interrupt:true},
  {name:'Beacon interrupted by chained GY banishment',boss:beacon,threshold:3,card:true,eligible:true,interrupt:true,grave:true},
  {name:'Beacon Hand and GY share summon cap and reset',boss:beacon,threshold:3,card:true,eligible:true,count:true});
 if(process.argv.includes('--beacon-link'))cases.splice(0,cases.length,
  {name:'Beacon Link Summons a Galaxy after CL3 chain resolves',boss:beacon,threshold:3,linkEffect:true,accept:true},
  {name:'Beacon Galaxy Link offer can be declined',boss:beacon,threshold:3,linkEffect:true,accept:false},
  {name:'Beacon cannot use a non-Galaxy Link recipient',boss:beacon,threshold:3,linkEffect:true,wrongLink:true},
  {name:'Beacon excludes a chain that stops at CL2',boss:beacon,threshold:2,linkEffect:true,shortChain:true},
  {name:'Late material banishment prevents the Galaxy Link Summon',boss:beacon,threshold:3,linkEffect:true,accept:true,lostMaterial:true},
  {name:'Beacon self-summon and Galaxy Link in one turn',boss:beacon,threshold:3,card:true,linkEffect:true,accept:true,linkCombine:true},
  {name:'Beacon Link cap shared and reset',boss:beacon,threshold:3,linkEffect:true,accept:true,linkCount:true});
 if(process.argv.includes('--stagger-hand'))cases.splice(0,cases.length,
  {name:'Stagger alone cannot pay and then summon itself',boss:stagger,threshold:2,stagger:true},
  {name:'Stagger summons other Scarstech and destroys weaker monster',boss:stagger,threshold:2,stagger:true,eligible:true,destroy:true},
  {name:'Stagger cannot destroy equal ATK monster',boss:stagger,threshold:2,stagger:true,eligible:true,equal:true},
  {name:'Stagger declines optional destruction',boss:stagger,threshold:2,stagger:true,eligible:true,decline:true},
  {name:'Stagger does not respond to CL1',boss:stagger,threshold:1,stagger:true,other:true},
  {name:'Removing the remaining Hand card stops summon and destruction',boss:stagger,threshold:2,stagger:true,eligible:true,loseHand:true},
  {name:'Stagger Hand cap shared and reset',boss:stagger,threshold:2,stagger:true,eligible:true,count:true});
 if(process.argv.includes('--robin-cost'))cases.splice(0,cases.length,
  {name:'Robin in GY cannot banish its only recipient',boss:robin,threshold:2,robin:true,grave:true},
  {name:'Robin in GY can banish itself to summon another Charmelia',boss:robin,threshold:2,robin:true,grave:true,eligible:true},
  {name:'Robin can discard and summon itself from GY',boss:robin,threshold:2,robin:true,eligible:true},
  {name:'Robin cannot rely on discarded self under GY redirect',boss:robin,threshold:2,robin:true,redirect:true},
  {name:'Robin cannot rely on discarded self under GY protection',boss:robin,threshold:2,robin:true,necro:true},
  {name:'Robin may discard through redirect to summon another Hand monster',boss:robin,threshold:2,robin:true,redirect:true,eligible:true,other:true},
  {name:'Robin may discard under GY protection to summon another Hand monster',boss:robin,threshold:2,robin:true,necro:true,eligible:true,other:true});
 if(process.argv.includes('--octantis-cost-probe'))cases.splice(0,cases.length,
  {name:'Proper-state Octantis cannot serve as its only recipient',boss:octantis,octantis:true},
  {name:'Octantis banishes to summon another Ursarctic',boss:octantis,octantis:true,eligible:true});
 if(process.argv.includes('--stagger-grave'))cases.splice(0,cases.length,
  {name:'Stagger destroys two DARK monsters and revives',boss:stagger,grave:true,staggerGrave:true,eligible:true},
  {name:'Stagger destroys two DARK monsters on full field and revives',boss:stagger,grave:true,staggerGrave:true,eligible:true,graveFull:true},
  {name:'One DARK and one LIGHT do not enable Stagger',boss:stagger,grave:true,staggerGrave:true,lightMaterial:true},
  {name:'Protected GY excludes Stagger revival',boss:stagger,grave:true,staggerGrave:true,necro:true},
  {name:'Losing a DARK monster leaves fewer than two to destroy',boss:stagger,grave:true,staggerGrave:true,eligible:true,loseDark:true},
  {name:'GY removal stops revival but preserves the two destructions',boss:stagger,grave:true,staggerGrave:true,eligible:true,loseStagger:true},
  {name:'Stagger GY cap shared and reset',boss:stagger,grave:true,staggerGrave:true,eligible:true,graveFull:true,graveCount:true},
  {name:'Stagger Hand and GY effects resolve in one turn',boss:stagger,threshold:2,stagger:true,eligible:true,staggerBoth:true});
 if(process.argv.includes('--invasion-recruit'))cases.splice(0,cases.length,
  {name:'Invasion Tributes Level 3 and summons different Levels 1 and 2',boss:invasion,recruit:true},
  {name:'Invasion next turn can pay a different Level after old pool is gone',boss:invasion,recruit:true,recruitReset:true},
  {name:'Invasion rejects exact-Level group when names duplicate',boss:invasion,recruit:true,duplicate:true},
  {name:'Invasion rejects two-card group when Tribute frees only one zone',boss:invasion,recruit:true,recruitFull:true},
  {name:'Invasion summons one monster into the zone its Tribute frees',boss:invasion,recruit:true,recruitFull:true,single:true},
  {name:'Invasion recruits are banished when destroyed',boss:invasion,recruit:true,recruitLeave:true},
  {name:'Invasion lock lasts through opponent turn and expires',boss:invasion,recruit:true,recruitLock:true},
  {name:'Interrupted Invasion still applies the lock',boss:invasion,recruit:true,recruitLock:true,recruitInterrupted:true},
  {name:'Invasion requires a Scarstech Link monster',boss:invasion,recruit:true,noScarLink:true},
  {name:'Invasion requires a Link rather than a Scarstech Main Deck monster',boss:invasion,recruit:true,nonLink:true},
  {name:'Invasion cannot recruit during End Phase',boss:invasion,recruit:true,recruitPhase:true});
 if(process.argv.includes('--basket-cost'))cases.splice(0,cases.length,
  {name:'Basket Tributes Hallo to summon Ween',boss:basket,basket:true,eligible:true},
  {name:'Basket Tributes Ween to summon Hallo',boss:basket,basket:true,eligible:true,weenCost:true},
  {name:'Basket rejects cost without matching recipient',boss:basket,basket:true});
 if(process.argv.includes('--melville-cost-label'))cases.splice(0,cases.length,
  {name:'Melville excavates three with three materials',boss:melville,melville:true},
  {name:'Melville can excavate one after an earlier three-material use',boss:melville,melville:true,melvilleReset:true});
 if(process.argv.includes('--blast-cost-label'))cases.splice(0,cases.length,
  {name:'Blast Fist detaches and destroys two',boss:blastFist,blast:true},
  {name:'Blast Fist can detach one after an earlier two-material use',boss:blastFist,blast:true,blastReset:true});
 if(process.argv.includes('--invasion-unique'))cases.splice(0,cases.length,
  {name:'Own face-up Invasion prevents activating second copy',boss:invasion,threshold:3,card:true,permission:true,uniqueCopy:0},
  {name:'Opponent Invasion permits activation',boss:invasion,threshold:3,card:true,permission:true,uniqueCopy:1,eligible:true});
 if(process.argv.includes('--circuit-recruit'))cases.splice(0,cases.length,
  {name:'Circuit activates from Hand, destroys and searches',boss:circuit,circuitRecruit:true,eligible:true},
  {name:'Circuit rejects Hand activation without own Scarstech',boss:circuit,circuitRecruit:true,noSeries:true},
  {name:'Circuit rejects activation without eligible search',boss:circuit,circuitRecruit:true,noSearch:true},
  {name:'Circuit skips search after chained removal',boss:circuit,circuitRecruit:true,eligible:true,circuitInterrupted:true},
  {name:'Own Circuit prevents activating second copy',boss:circuit,circuitRecruit:true,circuitCopy:0},
  {name:'Opponent Circuit permits activation',boss:circuit,circuitRecruit:true,circuitCopy:1,eligible:true},
  {name:'Circuit activation search cap follows copies and resets',boss:circuit,circuitRecruit:true,eligible:true,circuitActivationCap:true});
 if(process.argv.includes('--circuit-stats'))cases.splice(0,cases.length,
  {name:'Circuit ATK loss persists past End Phase',boss:circuit,circuitStats:true},
  {name:'Circuit DEF loss persists past End Phase',boss:circuit,circuitStats:true,defense:true},
  {name:'Circuit stat reduction is once per chain and resets',boss:circuit,circuitStats:true,circuitCap:true},
  {name:'Circuit excludes own monster effect',boss:circuit,circuitStats:true,circuitOwn:true});
 if(process.argv.includes('--pray-duration'))cases.splice(0,cases.length,
  {name:'Pray halves ATK and DEF through the next turn',boss:pray,circuitStats:true,pray:true});
 if(process.argv.includes('--phantasm-duration'))cases.splice(0,cases.length,
  {name:'Phantasm Spiral Resurgence halves ATK/DEF beyond battle turn',boss:phantasm,phantasm:true});
 if(process.argv.includes('--deployment-negation'))cases.splice(0,cases.length,
  {name:'Set Deployment negates one at CL1 and persists next turn',boss:deployment,threshold:0,deploy:true,chosen:1,deployDuration:true},
  {name:'Hand Deployment at CL4 can negate four',boss:deployment,threshold:3,card:true,permission:true,eligible:true,deploy:true,chosen:4},
  {name:'Hand Deployment at CL4 can choose fewer than four',boss:deployment,threshold:3,card:true,permission:true,eligible:true,deploy:true,chosen:1},
  {name:'Deployment disables face-up Continuous Spell only',boss:deployment,threshold:0,deploy:true,deployRecipient:deploySpell,chosen:1},
  {name:'Deployment disables face-up Continuous Trap only',boss:deployment,threshold:0,deploy:true,deployRecipient:deployTrap,chosen:1},
  {name:'Deployment activation cap shares across copies and resets',boss:deployment,threshold:0,deploy:true,deployCount:true,chosen:2});
 const report=[];
 for(const test of cases){
  const {boss}=test,trace=[],errors=[];
  let threshold=test.threshold;
  const turnPlayer=test.permission&&!test.setTurn?1:0;
  const base={alias:0,setcodes:[],type:33,level:4,attribute:32,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[boss,candidateCard(boss)],[actor,{...base,code:actor,type:test.phantasm?17:base.type,setcodes:test.circuitRecruit&&!test.noSeries?[0x52f8]:test.robin?[0x12b1]:test.series||boss===beacon&&!test.noSeries?[0x52f8]:[]}],
   [quickplay,{...base,code:quickplay,type:0x10002}],[trap,{...base,code:trap,type:4}],[staggerRecipient,{...base,code:staggerRecipient,setcodes:test.robin?[0x12b1]:test.octantis?[0x163]:[0x52f8],attack:test.equal?1000:1500}],[galaxyLink,{...base,code:galaxyLink,type:0x4000021,race:test.wrongLink?1n:0x80000000n,level:2,link_marker:test.linkCount?5:40}],[scarLink,{...base,code:scarLink,type:test.nonLink?33:0x4000021,level:1,setcodes:test.noScarLink?[]:[0x52f8],link_marker:2}],[blocker,{...base,code:blocker,setcodes:test.octantis?[0x163]:[],attribute:test.nonDark||test.lightMaterial?16:base.attribute,type:test.redirect||test.necro||test.octantis?0x20002:base.type}],[handRemoval,{...base,code:handRemoval,type:4}],[searchSpell,{...base,code:searchSpell,type:2,setcodes:[0x52f8]}],[deckMonster,{...base,code:deckMonster,race:test.combine?0x80000000n:base.race,level:test.level??2,setcodes:test.wrong?[]:[0x52f8]}],[highMonster,{...base,code:highMonster,level:4,setcodes:[0x52f8]}],[sniperTarget,{...base,code:sniperTarget,level:test.overlevel?5:4,race:test.wrongRace?1n:0x80000000n}],[triggerTarget,{...base,code:triggerTarget,level:test.triggerHigh?5:4,attribute:test.wrongAttribute?16:32}]]);
  if(test.deployRecipient){
   cards.set(deploySpell,{...base,code:deploySpell,type:0x20002});
   cards.set(deployTrap,{...base,code:deployTrap,type:0x20004});
  }
  if(test.pray){
   cards.set(bob,{...base,code:bob});
   cards.set(umi,{...base,code:umi,type:0x80002});
  }
  if(test.melville||test.blast){
   cards.set(material,{...base,code:material});
   cards.set(crew,{...base,code:crew,setcodes:[0xe2f]});
  }
  if(test.blast)cards.set(scarLink,{...base,code:scarLink,type:0x800021,level:6});
  if(test.basket)for(const code of [hallo,ween])cards.set(code,{...base,code});
  if(test.recruit){
   for(const [code,level] of [[invasionCost3,3],[invasionCost4,4],[invasionLevel1,1],[invasionLevel2,2],[invasionLevel4,4]]){
    cards.set(code,{...base,code,level:test.duplicate&&code===invasionCost3?2:level,setcodes:[0x52f8]});
   }
  }
  const reader=name=>{
   if(name==='c0.lua')return '';
   if([deploySpell,deployTrap].some(code=>name===`c${code}.lua`))return `local s,id=GetID()
    function s.initial_effect(c)
     local boost=Effect.CreateEffect(c)
     boost:SetType(EFFECT_TYPE_FIELD) boost:SetCode(EFFECT_UPDATE_ATTACK)
     boost:SetRange(LOCATION_SZONE) boost:SetTargetRange(LOCATION_MZONE,0)
     boost:SetValue(${name===`c${deploySpell}.lua`?300:200})
     c:RegisterEffect(boost)
    end`;
   if(test.pray&&[bob,umi].some(code=>name===`c${code}.lua`))return inert;
   if(test.circuitRecruit&&name===`c${deckMonster}.lua`)return inert;
   if(test.basket&&[hallo,ween].some(code=>name===`c${code}.lua`))return inert;
   if(name===`c${galaxyLink}.lua`)return 'local s,id=GetID() function s.initial_effect(c) aux.AddLinkProcedure(c,nil,2,2) c:EnableReviveLimit() end';
   if(name===`c${blocker}.lua`&&(test.redirect||test.necro))return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_FIELD) e:SetRange(LOCATION_SZONE)
     e:SetCode(${test.redirect?'EFFECT_TO_GRAVE_REDIRECT':'EFFECT_NECRO_VALLEY'})
     e:SetTargetRange(${test.redirect?'LOCATION_HAND+LOCATION_MZONE':'LOCATION_GRAVE'},0)
     ${test.redirect?'e:SetValue(LOCATION_REMOVED)':''}
     c:RegisterEffect(e)
     if ${Boolean(test.robin&&test.necro)} then
      local playerEffect=e:Clone()
      playerEffect:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
      playerEffect:SetTargetRange(1,0)
      c:RegisterEffect(playerEffect)
     end
    end`;
   if((test.deck||test.recruitLock)&&[deckMonster,blocker].some(code=>name===`c${code}.lua`))return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(${test.recruitLock?'EFFECT_TYPE_QUICK_O':'EFFECT_TYPE_IGNITION'}) e:SetRange(LOCATION_HAND)
     e:SetCode(EVENT_FREE_CHAIN)
     e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
      if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
     end)
     e:SetOperation(function(e,tp) Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end)
     c:RegisterEffect(e)
    end`;
   if(name===`c${handRemoval}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
     e:SetOperation(function(e,tp)
      local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,${test.loseStagger?'LOCATION_GRAVE':test.loseDark||test.lostMaterial||test.circuitInterrupted?'LOCATION_MZONE':test.removeDeck||test.recruitInterrupted?'LOCATION_DECK':test.removeRecipient||test.lateTrigger&&test.triggerGrave||test.interrupt&&test.grave?'LOCATION_GRAVE':'LOCATION_HAND'},nil,${test.recruitInterrupted?invasionLevel1:test.loseHand?staggerRecipient:test.loseDark||test.lostMaterial||test.circuitInterrupted?actor:test.removeDeck?deckMonster:test.removeRecipient?sniperTarget:test.lateTrigger?triggerTarget:boss})
      if tc then Duel.Remove(tc,POS_FACEUP,REASON_EFFECT) end
     end)
     c:RegisterEffect(e)
    end`;
   if(name===`c${actor}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_QUICK_O) e:SetCode(EVENT_FREE_CHAIN) e:SetRange(LOCATION_MZONE)
     e:SetOperation(function() end) c:RegisterEffect(e)
     if ${Boolean(test.deploy)} then
      local boost=Effect.CreateEffect(c)
      boost:SetType(EFFECT_TYPE_SINGLE) boost:SetCode(EFFECT_UPDATE_ATTACK)
      boost:SetValue(500) c:RegisterEffect(boost)
     end
     if ${Boolean(test.circuitActivationCap)} then
      local cleanup=Effect.CreateEffect(c)
      cleanup:SetDescription(9991)
      cleanup:SetType(EFFECT_TYPE_IGNITION) cleanup:SetRange(LOCATION_MZONE)
      cleanup:SetCountLimit(1)
      cleanup:SetOperation(function(e,tp)
       local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_SZONE,0,nil,${circuit})
       assert(tc and Duel.SendtoGrave(tc,REASON_EFFECT)>0)
      end)
      c:RegisterEffect(cleanup)
     end
     if ${Boolean(test.recruitLeave)} then
      local cleanup=Effect.CreateEffect(c)
      cleanup:SetDescription(9992)
      cleanup:SetType(EFFECT_TYPE_IGNITION) cleanup:SetRange(LOCATION_MZONE)
      cleanup:SetOperation(function(e,tp)
       local g=Duel.GetMatchingGroup(Card.IsCode,tp,LOCATION_MZONE,0,nil,${invasionLevel1},${invasionLevel2})
       assert(Duel.Destroy(g,REASON_EFFECT)==2)
      end)
      c:RegisterEffect(cleanup)
     end
     if ${Boolean(test.melville)} then
      local setup=Effect.CreateEffect(c)
      setup:SetDescription(9994)
      setup:SetType(EFFECT_TYPE_IGNITION) setup:SetRange(LOCATION_MZONE)
      setup:SetOperation(function(e,tp)
       local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE+LOCATION_SZONE,0,nil,${melville})
       if tc:IsLocation(LOCATION_SZONE) then
        Duel.SendtoGrave(tc,REASON_EFFECT)
        assert(Duel.SpecialSummon(tc,0,tp,tp,true,true,POS_FACEUP)>0)
       end
       local g=Duel.GetMatchingGroup(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${material})
       if Duel.GetTurnCount()>1 then g=Group.FromCards(g:GetFirst()) end
       Duel.Overlay(tc,g)
      end)
      c:RegisterEffect(setup)
     end
     if ${Boolean(test.blast)} then
      local setup=Effect.CreateEffect(c)
      setup:SetDescription(9993)
      setup:SetType(EFFECT_TYPE_IGNITION) setup:SetRange(LOCATION_MZONE)
      setup:SetOperation(function(e,tp)
       if Duel.GetTurnCount()==1 then
        local host=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${scarLink})
        Duel.Overlay(host,Duel.GetMatchingGroup(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${material}))
       else
        local spell=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${blastFist})
        local target=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_GRAVE,nil,${blocker})
        assert(Duel.SendtoHand(spell,nil,REASON_EFFECT)>0)
        assert(Duel.SpecialSummon(target,0,tp,1-tp,false,false,POS_FACEUP)>0)
       end
      end)
      c:RegisterEffect(setup)
     end
     if ${Boolean(test.triggerCount)} then
      local setup=Effect.CreateEffect(c)
      setup:SetDescription(9998)
      setup:SetType(EFFECT_TYPE_IGNITION) setup:SetRange(LOCATION_MZONE)
      setup:SetCost(function(e,tp,eg,ep,ev,re,r,rp,chk)
       if chk==0 then return c:IsAbleToGraveAsCost() end
       Duel.SendtoGrave(c,REASON_COST)
      end)
      setup:SetOperation(function(e,tp)
       local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_HAND,0,nil,${sniper})
       assert(tc and Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP)>0)
      end)
      c:RegisterEffect(setup)
     end
     if ${Boolean(test.octantis)} then
      local setup=Effect.CreateEffect(c)
      setup:SetDescription(9997)
      setup:SetType(EFFECT_TYPE_IGNITION) setup:SetRange(LOCATION_MZONE)
      setup:SetCountLimit(1)
      setup:SetOperation(function(e,tp)
       local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_EXTRA,0,nil,${octantis})
       assert(tc and Duel.SpecialSummon(tc,0,tp,tp,true,false,POS_FACEUP)>0)
       tc:CompleteProcedure()
       Duel.SendtoGrave(tc,REASON_EFFECT)
       assert(tc:IsLocation(LOCATION_GRAVE))
       Duel.Hint(HINT_NUMBER,tp,tc:IsCanBeSpecialSummoned(e,0,tp,false,false) and 9996 or 9995)
       Duel.Destroy(Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_SZONE,0,nil,${blocker}),REASON_EFFECT)
      end)
      c:RegisterEffect(setup)
     end
     if ${boss===crawler} then
      local setup=Effect.CreateEffect(c)
      setup:SetDescription(9999)
      setup:SetType(EFFECT_TYPE_IGNITION) setup:SetRange(LOCATION_MZONE)
      setup:SetCountLimit(1)
      setup:SetOperation(function(e,tp)
       local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_EXTRA,0,nil,${crawler})
       assert(tc and Duel.SpecialSummon(tc,0,tp,tp,true,false,POS_FACEUP)>0)
       tc:CompleteProcedure()
       Duel.SendtoGrave(tc,REASON_EFFECT)
      end)
      c:RegisterEffect(setup)
     end
    end`;
   if([quickplay,trap].some(code=>name===`c${code}.lua`))return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
     e:SetOperation(function() end) c:RegisterEffect(e)
    end`;
   const file=[process.env.CCG_CHAIN_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,'tmp/omega_scripts'].filter(Boolean)
    .map(dir=>path.join(dir,name)).find(fs.existsSync);
   if(!file)return inert;
   const lua=fs.readFileSync(file,'utf8');
   if(name===`c${dragon}.lua`&&process.argv.includes('--previous-link-damage')){
    return lua.replace('e:SetLabel(ev+1)','e:SetLabel(ev)');
   }
   if(name===`c${dragon}.lua`&&process.argv.includes('--per-copy-counts')){
    return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)')
     .replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1)');
   }
   if(name===`c${dragon}.lua`&&process.argv.includes('--one-dragon-cap')){
    return lua.replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1,id)');
   }
   if(name===`c${swarmer}.lua`&&process.argv.includes('--lock-only-on-summon')){
    return lua.replace('if tc then Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP) end',
     'if not tc or Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP)==0 then return end');
   }
   if(name===`c${swarmer}.lua`&&process.argv.includes('--swarmer-per-copy-deck')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)');
   }
   if(name===`c${swarmer}.lua`&&process.argv.includes('--swarmer-one-cap')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1,id)');
   }
   if(name===`c${sniper}.lua`&&process.argv.includes('--optional-sniper-trigger')){
    return lua.replace('EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_F','EFFECT_TYPE_SINGLE+EFFECT_TYPE_TRIGGER_O');
   }
   if(name===`c${sniper}.lua`&&process.argv.includes('--ignore-sniper-gy-protection')){
    return lua.replaceAll('aux.NecroValleyFilter(s.gyfilter)','s.gyfilter')
     .replaceAll('aux.NecroValleyFilter(s.spfilter2)','s.spfilter2');
   }
   if(name===`c${sniper}.lua`&&process.argv.includes('--sniper-per-copy')){
    return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   }
   if(name===`c${sniper}.lua`&&process.argv.includes('--sniper-separate-triggers')){
    return lua.replace('e3:SetCode(EVENT_SPSUMMON_SUCCESS)','e3:SetCode(EVENT_SPSUMMON_SUCCESS) e3:SetCountLimit(1,id+101)');
   }
   if(name===`c${sniper}.lua`&&process.argv.includes('--sniper-one-cap')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1,id)');
   }
   if(name===`c${beacon}.lua`&&process.argv.includes('--beacon-ignore-attributes')){
    return lua.replace(' and not Duel.IsExistingMatchingCard(s.darkfilter,tp,LOCATION_MZONE,0,1,nil)','');
   }
   if(name===`c${beacon}.lua`&&process.argv.includes('--beacon-ignore-series')){
    return lua.replace('and Duel.IsExistingMatchingCard(s.scarfilter,tp,LOCATION_MZONE,0,1,nil)','');
   }
   if(name===`c${beacon}.lua`&&process.argv.includes('--beacon-per-copy')){
    return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   }
   if(name===`c${beacon}.lua`&&process.argv.includes('--beacon-one-cap')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1,id)');
   }
   if(name===`c${beacon}.lua`&&process.argv.includes('--beacon-per-copy-link')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)');
   }
   if(name===`c${stagger}.lua`&&process.argv.includes('--stagger-per-copy-hand')){
    return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   }
   if(name===`c${stagger}.lua`&&process.argv.includes('--stagger-per-copy-grave')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)');
   }
   if(name===`c${stagger}.lua`&&process.argv.includes('--stagger-one-cap')){
    return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1,id)');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-allow-duplicate')){
    return lua.replace('g:GetClassCount(Card.GetCode)==#g and ','');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-no-banish')){
    return lua.replace('tc:RegisterEffect(e1,true)','do end');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-short-lock')){
    return lua.replace('SetReset(RESET_PHASE+PHASE_END,2)','SetReset(RESET_PHASE+PHASE_END)');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-lock-requires-summon')){
    return lua.replace('function s.activate(e,tp)','function s.activate(e,tp) local summoned=false')
     .replace('for tc in aux.Next(sg) do','summoned=true for tc in aux.Next(sg) do')
     .replaceAll('local e1=Effect.CreateEffect(e:GetHandler())','if not summoned then return end local e1=Effect.CreateEffect(e:GetHandler())');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-no-link')){
    return lua.replace(' and Duel.IsExistingMatchingCard(s.linkfilter,tp,LOCATION_MZONE,0,1,nil)','');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-no-unique')){
    return lua.replace('c:SetUniqueOnField(1,0,id)','');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-no-cap')){
    return lua.replace('e2:SetCountLimit(1)','');
   }
   if(name===`c${invasion}.lua`&&process.argv.includes('--invasion-no-main-phase')){
    return lua.replace('return Duel.IsMainPhase() and Duel.IsExistingMatchingCard','return Duel.IsExistingMatchingCard');
   }
   if(name===`c${circuit}.lua`&&process.argv.includes('--circuit-no-chain-cap')){
    return lua.replace('return c:GetFlagEffect(id)==0','return true');
   }
   if(name===`c${circuit}.lua`&&process.argv.includes('--circuit-no-unique')){
    return lua.replace('c:SetUniqueOnField(1,0,id)','');
   }
   if(name===`c${circuit}.lua`&&process.argv.includes('--circuit-no-activation-cap')){
    return lua.replace('e1:SetCountLimit(1,id)','');
   }
   if(name===`c${circuit}.lua`&&process.argv.includes('--circuit-own-effect')){
    return lua.replace('return rp==1-tp','return true');
   }
   if(name===`c${deployment}.lua`&&process.argv.includes('--deployment-prior-link')){
    return lua.replace('local ct=Duel.GetCurrentChain()','local ct=Duel.GetCurrentChain()-1');
   }
   if(name===`c${deployment}.lua`&&process.argv.includes('--deployment-short-negation')){
    return lua.replace('SetReset(RESET_EVENT+RESETS_STANDARD)','SetReset(RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END)');
   }
   if(name===`c${deployment}.lua`&&process.argv.includes('--deployment-per-copy')){
    return lua.replace('e1:SetCountLimit(1,id+EFFECT_COUNT_CODE_OATH)','e1:SetCountLimit(1)');
   }
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>errors.push(message)});
  let phase=0;
  let setReady=!test.setTurn,prepared=boss!==crawler,started=false,link=0,turn=0,runs=0,windows=0,observed=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)));
   if(test.melville)assert(core.loadScript(duel,'melville-xyz-isolation.lua','aux.AddXyzProcedure=function() end if not Card.IsCanOverlay then Card.IsCanOverlay=function() return false end end'));
   if(test.recruit)assert(core.loadScript(duel,'invasion-level-compat.lua','if not Card.IsHasLevel then Card.IsHasLevel=Card.HasLevel or function(c) return c:GetLevel()>0 end end'));
   if(test.robin||test.pray)assert(core.loadScript(duel,'robin-chaininfo-compat.lua','CHAININFO_TRIGGERING_EFFECT=1 CHAININFO_TRIGGERING_PLAYER=2'));
   if(test.linkEffect)assert(core.loadScript(duel,'beacon-link-compat.lua','if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Card.IsLinkType then Card.IsLinkType=Card.IsType end'));
   if(boss===crawler)assert(core.loadScript(duel,'crawler-link-isolation.lua','aux.AddLinkProcedure=function() end'));
   const add=(code,location,player=0,position=P.FACEUP_ATTACK,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
   add(boss,boss===circuit&&!test.circuitRecruit||test.recruit||test.pray||test.deploy&&!test.permission?L.SZONE:boss===crawler||test.octantis?L.EXTRA:test.grave?L.GRAVE:test.melville||test.damage||test.field||test.linkEffect&&!test.linkCombine||test.deck&&!test.combine?L.MZONE:L.HAND,0,test.pray||test.deploy&&!test.permission?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK,test.melville||test.damage||test.deck||test.field||test.linkEffect?1:0);
   add(actor,L.MZONE,0,test.phantasm?P.FACEUP_DEFENSE:P.FACEUP_ATTACK);
   add(actor,L.MZONE,1);
   if(test.count){
    add(boss,test.damage||test.deck?L.MZONE:boss===beacon?L.GRAVE:L.HAND,0,P.FACEUP_ATTACK,test.damage||test.deck?2:0);
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.stagger&&(test.eligible||test.other)||test.robin&&(test.grave||test.other)&&test.eligible)add(staggerRecipient,L.HAND);
   if(test.stagger&&test.count)add(staggerRecipient,L.HAND);
   if(test.blast){
    add(scarLink,L.MZONE,0,P.FACEUP_ATTACK,1);
    add(blocker,L.MZONE,1,P.FACEUP_ATTACK,1);
    for(let i=0;i<3;i++)add(material,L.GRAVE);
    for(const player of [0,1])for(let i=0;i<4;i++)add(crew,L.DECK,player);
   }
   if(test.melville){
    for(let i=0;i<3;i++){add(material,L.GRAVE);add(crew,L.DECK);}
    for(let i=0;i<4;i++)add(blocker,L.DECK,1);
   }
   if(test.basket){
    add(test.weenCost?ween:hallo,L.MZONE,0,P.FACEUP_ATTACK,1);
    if(test.eligible)add(test.weenCost?hallo:ween,L.DECK);
   }
   if(test.phantasm)for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   if(test.pray){add(bob,L.DECK);add(umi,L.DECK);}
   if(test.circuitStats){
    add(blocker,L.MZONE,1,P.FACEUP_ATTACK,1);
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.circuitRecruit&&!test.noSearch)add(deckMonster,L.DECK);
   if(test.circuitActivationCap){
    add(circuit,L.HAND);add(deckMonster,L.DECK);
    add(staggerRecipient,L.MZONE,0,P.FACEUP_ATTACK,1);
    add(staggerRecipient,L.MZONE,0,P.FACEUP_ATTACK,2);
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.recruitPhase)add(trap,L.SZONE,1,P.FACEDOWN_DEFENSE);
   if(test.recruitLock){add(blocker,L.HAND);add(deckMonster,L.HAND);}
   if(test.recruit){
    add(scarLink,L.MZONE,0,P.FACEUP_ATTACK,test.nonLink?2:5);
    add(invasionCost3,L.MZONE,0,P.FACEUP_ATTACK,1);
    if(test.recruitFull)for(let sequence=2;sequence<5;sequence++)add(blocker,L.MZONE,0,P.FACEUP_ATTACK,sequence);
    if(test.single)add(invasionCost3,L.DECK);
    else{add(invasionLevel1,L.DECK);add(test.duplicate?invasionLevel1:invasionLevel2,L.DECK);}
    if(test.recruitReset){
     add(invasionCost4,L.MZONE,0,P.FACEUP_ATTACK,2);
     add(invasionLevel4,L.DECK);
    }
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.circuitCopy!==undefined)add(circuit,L.SZONE,test.circuitCopy,P.FACEUP_ATTACK,4);
   if(test.uniqueCopy!==undefined)add(invasion,L.SZONE,test.uniqueCopy,P.FACEUP_ATTACK,4);
   if(test.sniper&&!test.missing)add(sniperTarget,L.GRAVE);
   if(test.sniper&&test.count)add(sniperTarget,L.GRAVE);
   if(test.redirect||test.necro)add(blocker,L.SZONE,0,P.FACEUP_ATTACK,4);
   if(test.trigger)add(triggerTarget,test.triggerGrave?L.GRAVE:L.HAND);
   if(test.triggerCount){
    add(triggerTarget,L.HAND);
    add(sniper,L.HAND);add(sniper,L.HAND);
   }
   if(test.triggerCount)for(const player of [0,1])for(let i=0;i<3;i++)add(blocker,L.DECK,player);
   if(test.independent)add(searchSpell,L.DECK);
   if(test.deck){
    add(test.same?swarmer:deckMonster,L.DECK,0,P.FACEDOWN_DEFENSE);
    if(!test.removeDeck)add(highMonster,L.DECK,0,P.FACEDOWN_DEFENSE);
    add(blocker,L.HAND);
    if(test.count){
     add(deckMonster,L.DECK,0,P.FACEDOWN_DEFENSE);
     add(deckMonster,L.HAND);
    }
    if(test.removeDeck)add(handRemoval,L.SZONE,1,P.FACEDOWN_DEFENSE);
   }
   if(test.octantis){
    add(blocker,L.SZONE,0,P.FACEUP_ATTACK,1);
    if(test.eligible)add(staggerRecipient,L.HAND);
   }
   if(test.linkEffect)add(galaxyLink,L.EXTRA,0,P.FACEDOWN_DEFENSE);
   if(test.linkCount){
    add(galaxyLink,L.EXTRA,0,P.FACEDOWN_DEFENSE);
    add(beacon,L.MZONE,0,P.FACEUP_ATTACK,2);
    add(blocker,L.MZONE,0,P.FACEUP_ATTACK,3);
    add(blocker,L.MZONE,0,P.FACEUP_ATTACK,4);
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.nonDark)add(blocker,L.MZONE,0,P.FACEUP_ATTACK,1);
   if(test.graveCount){
    add(stagger,L.GRAVE);
    for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   }
   if(test.staggerGrave){
    add(test.necro?staggerRecipient:blocker,L.MZONE,0,P.FACEUP_ATTACK,1);
    if(test.graveFull)for(let sequence=2;sequence<5;sequence++)add(blocker,L.MZONE,0,P.FACEUP_ATTACK,sequence);
   }
   if(test.full)for(let sequence=test.field?2:1;sequence<5;sequence++)add(blocker,L.MZONE,0,P.FACEUP_ATTACK,sequence);
   if(test.interrupt||test.removeRecipient||test.lateTrigger||test.lostMaterial||test.loseHand||test.loseDark||test.loseStagger||test.recruitInterrupted||test.circuitInterrupted)add(handRemoval,L.SZONE,1,P.FACEDOWN_DEFENSE,1);
   if(test.card&&threshold%2===0)add(trap,L.SZONE,1,P.FACEDOWN_DEFENSE);
   if(test.card&&threshold%2===1)add(quickplay,L.HAND,turnPlayer);
   if(boss===beacon&&test.count){add(quickplay,L.HAND);add(quickplay,L.HAND);}
   if(test.linkCombine)add(quickplay,L.HAND);
   if(test.permission)add(trap,L.SZONE,1,P.FACEDOWN_DEFENSE);
   if(test.deployRecipient){add(deploySpell,L.SZONE,1,P.FACEUP_ATTACK);add(deployTrap,L.SZONE,1,P.FACEUP_ATTACK,1);}
   if(test.deploy)for(let sequence=1;sequence<5;sequence++)add(actor,L.MZONE,1,P.FACEUP_ATTACK,sequence);
   if(test.deployCount)add(deployment,L.SZONE,0,P.FACEDOWN_DEFENSE,1);
   if(test.deployDuration||test.deployCount)for(const player of [0,1])for(let i=0;i<4;i++)add(blocker,L.DECK,player);
   if(boss===deployment)core.duelNewCard(duel,{team:0,duelist:0,code:scarLink,controller:0,location:L.MZONE,sequence:5,position:P.FACEUP_ATTACK});
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let step=0;step<350&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);assert.deepEqual(errors,[]);
    for(const m of messages)if(m.type===M.CHAINING)link=m.chain_size;else if(m.type===M.CHAIN_END)link=0;else if(m.type===M.NEW_TURN)turn++;else if(m.type===M.NEW_PHASE)phase=m.phase;
    if(state===S.END){done=true;continue;}
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(test.phantasm){
      const check=()=>{
       const Q=mod.OcgQueryFlags;
       const c=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:1,location:L.MZONE}).find(c=>c?.code===actor);
       assert.deepEqual([c?.attack,c?.defense],[500,500],'Battled monster retains halved stats');
      };
      if(!started){
       const index=p.activates.findIndex(c=>c.code===phantasm);
       assert(index>=0,'Equip activation available');started=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(turn===2){
       if(runs)check();
       respond(R.SELECT_IDLECMD,{action:runs?A.TO_EP:A.TO_BP});continue;
      }
      assert.equal(turn,3);assert(runs);check();done=true;continue;
     }
     if(test.circuitStats){
      const checkStats=loss=>{
       const Q=mod.OcgQueryFlags;
       const field=player=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:player,location:L.MZONE}).filter(Boolean);
       assert.deepEqual(field(1).map(c=>[c.attack,c.defense]),Array(2).fill(test.pray?[500,500]:test.defense?[1000,1000-loss]:[1000-loss,1000]));
       assert.deepEqual(field(0).map(c=>[c.attack,c.defense]),[[1000,1000]],'Own monster stays unchanged');
      };
      if(test.circuitOwn){
       assert.equal(turn,1);
       const index=p.activates.findIndex(c=>c.code===actor);
       assert(index>=0&&!started);started=true;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(turn===2&&(!started||test.circuitCap&&runs===1)){
       if(runs===1)checkStats(100);
       const index=p.activates.findIndex(c=>c.code===actor);
       assert(index>=0);started=true;runs++;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(turn===2){
       checkStats(test.circuitCap?200:100);respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      assert.equal(turn,3);
      checkStats(test.circuitCap?200:100);
      if(test.circuitCap){
       assert.equal(windows,2,'Both same-chain repeat windows checked');
       assert.deepEqual(trace.filter(m=>m.type===M.CHAINING&&m.code===circuit).map(m=>m.chain_size),[2,2]);
      }
      done=true;continue;
     }
     if(test.circuitActivationCap){
      if(runs===3){done=true;continue;}
      if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(runs===2&&turn===1){
       assert(!p.activates.some(c=>c.code===circuit),'Another copy blocked after first leaves');
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      const cleanup=runs===1;
      const index=p.activates.findIndex(c=>cleanup?c.code===actor&&Number(c.description)===9991:c.code===circuit);
      assert(index>=0,cleanup?'Face-up Circuit can be removed':'Circuit activation available');
      runs++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.circuitRecruit){
      if(started){done=true;continue;}
      const index=p.activates.findIndex(c=>c.code===circuit&&c.location===L.HAND);
      assert.equal(index>=0,Boolean(test.eligible),'Circuit activation availability');
      if(index<0){done=true;continue;}
      started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.blast){
      if(runs===4||runs===2&&!test.blastReset){done=true;continue;}
      if(p.player!==0||runs===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const setup=runs===0||runs===2;
      const index=p.activates.findIndex(c=>setup?c.code===actor&&Number(c.description)===9993:c.code===blastFist);
      assert(index>=0,setup?'Blast Fist setup available':'Current material and opponent counts permit activation');
      runs++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.melville){
      if(runs===4||runs===2&&!test.melvilleReset){done=true;continue;}
      if(p.player!==0||runs===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const setup=runs===0||runs===2;
      const wanted=setup?actor:melville;
      const index=p.activates.findIndex(c=>c.code===wanted&&Number(c.description)===(setup?9994:132599395*16+1));
      assert(index>=0,setup?'Melville overlay setup available':'Current material count fits the remaining Deck');
      runs++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.basket){
      if(started){done=true;continue;}
      const index=p.activates.findIndex(c=>c.code===basket);
      assert.equal(index>=0,Boolean(test.eligible),'Basket must offer when its cost and recipient exist');
      if(index<0){done=true;continue;}
      started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.recruit){
      const expected=test.recruitReset||test.recruitLeave?2:1;
      if(test.recruitPhase){
       assert.equal(turn,1);
       assert(p.activates.some(c=>c.code===invasion&&Number(c.description)===132009988*16),'Recruit offered during Main Phase');
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      if(test.recruitLock&&runs>0){
       if(turn===1){
        assert(!p.activates.some(c=>c.code===blocker),'Non-Scarstech blocked on activation turn');
        assert(p.activates.some(c=>c.code===deckMonster),'Scarstech summon remains legal');
        respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
       }
       if(turn===2&&!observed){
        const index=p.activates.findIndex(c=>c.code===actor);
        assert(index>=0,'Opponent chain starter available');
        respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
       }
       if(turn===2){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
       assert.equal(turn,3);
       assert(observed,'Opponent-turn lock tested in a live response window');
       if(runs===1){
        const index=p.activates.findIndex(c=>c.code===blocker);
        assert(index>=0,'Non-Scarstech permitted after the next End Phase');
        runs++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
       }
       done=true;continue;
      }
      if(runs===expected){done=true;continue;}
      if(test.recruitLeave&&runs===1){
       const cleanup=p.activates.findIndex(c=>c.code===actor&&Number(c.description)===9992);
       assert(cleanup>=0);
       runs++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index:cleanup});continue;
      }
      if(test.recruitReset&&runs===1&&turn===1&&p.player===0){
       assert(!p.activates.some(c=>c.code===invasion&&Number(c.description)===132009988*16),'Same face-up copy cannot recruit again that turn');
      }
      if(p.player!==0||runs===1&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(test.recruitLock)assert(p.activates.some(c=>c.code===blocker),'Non-Scarstech initially legal');
      const index=p.activates.findIndex(c=>c.code===invasion&&Number(c.description)===132009988*16);
      if(test.duplicate||test.noScarLink||test.nonLink||test.recruitFull&&!test.single){
       assert(index<0,'No legal exact-sum distinct-name group within available capacity');
       done=true;continue;
      }
      assert(index>=0,runs?'New Level 4 Tribute should enable next-turn activation':'Legal Level 3 Tribute enables activation');
      runs++;started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.combine&&runs===0){
      const index=p.activates.findIndex(c=>c.code===swarmer&&c.location===L.HAND);
      assert(index>=0,'Swarmer self-summon available');
      runs=1;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.combine&&runs===1){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===swarmer&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Actual Swarmer self-summon');
      assert(!p.activates.some(c=>c.code===blocker),'Galaxy restriction in effect');
      runs=2;
     }
     if(test.independent){
      if(runs===2){done=true;continue;}
      const index=p.activates.findIndex(c=>c.code===actor);
      assert(index>=0);
      threshold=++runs;started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.count){
      if(test.deck&&p.player===0&&(runs===1||runs===2)){
       assert.equal(p.activates.some(c=>c.code===blocker),turn===3,'Scarstech restriction expires on next own turn');
       assert(p.activates.some(c=>c.code===deckMonster),'Scarstech Special Summon remains legal');
      }
      if(runs===3){done=true;continue;}
      if(p.player!==0||runs===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const index=p.activates.findIndex(c=>c.code===actor);
      assert(index>=0,'Count fixture chain starter available');
      runs++;started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.triggerCount){
      const uses=trace.filter(m=>m.type===M.CHAINING&&m.code===sniper&&Number(m.description)===133502817*16+1);
      assert.equal(uses.length,runs===0?0:runs===3?2:1,'Normal and Special Summon share trigger limit');
      if(runs===3){done=true;continue;}
      if(p.player!==0||runs===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const special=runs===1;
      const index=(special?p.activates:p.summons).findIndex(c=>special?c.code===actor&&Number(c.description)===9998:c.code===sniper);
      assert(index>=0);
      runs++;started=true;
      respond(R.SELECT_IDLECMD,{action:special?A.SELECT_ACTIVATE:A.SELECT_SUMMON,index});continue;
     }
     if(test.linkCount){
      const uses=trace.filter(m=>m.type===M.CHAINING&&m.code===beacon&&Number(m.description)===133837578*16+1);
      assert.equal(uses.length,runs===0?0:runs===3?2:1,'Beacon Link effect shares its cap between copies');
      if(runs===3){done=true;continue;}
      if(p.player!==0||runs===2&&turn===1){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const index=p.activates.findIndex(c=>c.code===actor);
      assert(index>=0);
      runs++;started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.linkCombine&&runs<2){
      if(runs===1)assert(trace.some(m=>m.type===M.MOVE&&m.card===beacon&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Actual Hand summon before second chain');
      const index=p.activates.findIndex(c=>c.code===actor);
      assert(index>=0);runs++;started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.graveCount){
      if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const index=p.activates.findIndex(c=>c.code===stagger&&c.location===L.GRAVE);
      if(runs===2){done=true;continue;}
      if(runs===1&&turn===1){
       assert(index<0,'Second GY copy shares limit');
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      assert(index>=0,'Stagger GY summon available');
      runs++;started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.staggerBoth&&started&&runs===0){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===staggerRecipient&&m.from.location===L.HAND&&m.to.location===L.MZONE));
      const index=p.activates.findIndex(c=>c.code===stagger&&c.location===L.GRAVE);
      assert(index>=0,'GY effect is available after Hand effect');
      runs=2;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.deployCount){
      if(runs===2){done=true;continue;}
      if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      const index=p.activates.findIndex(c=>c.code===deployment);
      if(runs===1&&turn===1){
       assert(index<0,'A second copy may not activate that turn');
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      assert(index>=0,'Deployment activation available');
      runs++;started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(started){
      if(test.deployDuration&&turn===1){
       respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
      }
      if(test.deck)assert.equal(p.activates.some(c=>c.code===blocker),!test.eligible,'Only resolving Deck summon effect imposes Scarstech lock');
      done=true;continue;
     }
     if(p.player!==turnPlayer){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(!setReady){
      const index=p.spell_sets.findIndex(c=>c.code===boss);
      assert(index>=0,'Invasion can be Set from the Hand');
      setReady=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_SPELL_SET,index});continue;
     }
     if(!prepared){
      const index=p.activates.findIndex(c=>c.code===actor&&Number(c.description)===9999);
      assert(index>=0,'Crawler preparation available');
      prepared=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.deck&&threshold===0){
      const deckIndex=p.activates.findIndex(c=>c.code===boss);
      assert.equal(deckIndex>=0,Boolean(test.eligible),'Opening chain offer matches Level 1 pool');
      observed=true;
      if(test.eligible){
       started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index:deckIndex});continue;
      }
      assert(p.activates.some(c=>c.code===blocker),'No prior restriction');
      done=true;continue;
     }
     if(test.staggerGrave){
      const index=p.activates.findIndex(c=>c.code===stagger&&c.location===L.GRAVE);
      assert.equal(index>=0,Boolean(test.eligible),'Stagger GY offer');
      if(index<0){done=true;continue;}
      started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.octantis){
      const index=p.activates.findIndex(c=>c.code===actor&&Number(c.description)===9997);
      assert(index>=0);started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.deploy&&!test.permission){
      const index=p.activates.findIndex(c=>c.code===deployment);
      assert(index>=0,'Set Deployment can open a chain');
      started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(test.normalTrigger){
      const index=p.summons.findIndex(c=>c.code===sniper);
      assert(index>=0,'Normal Summon available');started=true;
      respond(R.SELECT_IDLECMD,{action:A.SELECT_SUMMON,index});continue;
     }
     const index=p.activates.findIndex(c=>c.code===(test.card&&threshold===1?quickplay:actor));
     assert(index>=0,'Chain starter available');started=true;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
    }else if(test.phantasm&&p.type===M.SELECT_BATTLECMD){
     if(runs)respond(R.SELECT_BATTLECMD,{action:B.TO_M2});
     else{
      const index=p.attacks.findIndex(c=>c.code===actor);
      assert(index>=0);runs++;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
     }
    }else if(p.type===M.SELECT_CHAIN){
     if(test.trigger)assert(!p.selects.some(c=>c.code===sniper&&Number(c.description)===133502817*16+1)||p.forced,'Summon trigger must be mandatory');
     let index=-1;
     if(started&&(!test.staggerBoth||runs===0)&&link>0&&link<threshold&&(!test.linkEffect||link!==1||trace.findLast(m=>m.type===M.CHAINING)?.code!==beacon)){
      const next=link+1;
      if(p.player===(next+1+turnPlayer)%2){
       const wanted=next===threshold&&test.card?(next%2?quickplay:trap):actor;
       index=p.selects.findIndex(c=>c.code===wanted);
       assert(index>=0,`Fixture activation available at CL${next}`);
      }
     }
     if(boss!==circuit&&!test.linkEffect&&(!test.trigger||!observed)&&(!test.combine||started)&&threshold>0&&link===threshold&&p.player===0&&(!test.independent||trace.findLast(m=>m.type===M.CHAINING)?.code===actor)){
      const i=p.selects.findIndex(c=>c.code===boss&&(!test.stagger||c.location===L.HAND)&&(!test.count||boss!==beacon||c.location===(runs===1?L.HAND:L.GRAVE))&&(!test.count||!test.damage&&!test.deck||runs!==1||c.sequence===1)&&(!test.count||!test.damage&&!test.deck||runs===1||c.sequence===2)&&(test.setTurn?c.location===L.SZONE:test.damage||test.field||test.deck||test.independent&&runs===2?c.location===L.MZONE:[L.HAND,L.GRAVE].includes(c.location)));
      assert.equal(i>=0,Boolean(test.eligible&&(!test.count||runs!==2)),'Card/effect trigger scope');
      windows++;observed=true;index=test.permission&&!test.deploy?-1:i;
     }
     if(test.independent&&runs===1&&link===0){
      index=p.selects.findIndex(c=>c.code===dragon&&Number(c.description)===132768497*16+1);
     }
     if(test.octantis){
      const i=p.selects.findIndex(c=>c.code===octantis);
      if(i>=0){observed=true;index=i;}
     }
     if(test.circuitOwn&&link===1&&p.player===0){
      assert(!p.selects.some(c=>c.code===circuit),'No response to own monster effect');
      observed=true;done=true;continue;
     }
     if(test.circuitCap&&link===2&&p.player===1){
      index=p.selects.findIndex(c=>c.code===actor);
      assert(index>=0,'Opponent can add CL3');
     }else if(test.circuitCap&&link===3&&p.player===0){
      assert(!p.selects.some(c=>c.code===circuit),'No second offer during same chain');
      windows++;
     }
     if(test.circuitStats&&link===1&&p.player===0&&trace.findLast(m=>m.type===M.CHAINING)?.code===actor){
      index=p.selects.findIndex(c=>c.code===boss);
      assert(index>=0,'Opponent effect offers stat reduction');
     }
     if(test.recruitPhase&&phase===512){
      if(link===0&&p.player===1)index=p.selects.findIndex(c=>c.code===trap);
      if(link===1&&p.player===0&&trace.findLast(m=>m.type===M.CHAINING)?.code===trap){
       assert(!p.selects.some(c=>c.code===invasion),'Recruit unavailable during End Phase');
       observed=true;done=true;continue;
      }
     }
     if(test.circuitInterrupted&&link===1&&p.player===1&&trace.findLast(m=>m.type===M.CHAINING)?.code===circuit){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0);
     }
     if(test.recruitInterrupted&&turn===1&&link===1&&p.player===1&&trace.findLast(m=>m.type===M.CHAINING)?.code===invasion){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0,'Late Deck removal available');
     }
     if(test.recruitLock&&turn===2&&link===1&&p.player===0){
      assert(!p.selects.some(c=>c.code===blocker),'Non-Scarstech blocked on opponent turn');
      assert(p.selects.some(c=>c.code===deckMonster),'Scarstech legal on opponent turn');
      observed=true;
     }
     if(test.linkCombine&&runs===1&&link===3&&p.player===0){
      index=p.selects.findIndex(c=>c.code===beacon&&c.location===L.HAND);
      assert(index>=0,'Beacon Hand response to CL3 card');
     }
     if(test.linkEffect){
      const trigger=p.selects.findIndex(c=>c.code===beacon&&Number(c.description)===133837578*16+1);
      if(trigger>=0){
       assert(!test.linkCount||runs===3||!trace.some(m=>m.type===M.CHAINING&&m.code===beacon&&Number(m.description)===133837578*16+1),
       'Another copy cannot offer Link effect in the same turn');
       observed=true;index=test.accept?trigger:-1;
      }
     }
     if((test.loseDark||test.loseStagger)&&link===1&&p.player===1){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0,'Actual chained banishment available');
     }
     if(test.lostMaterial&&link===1&&p.player===1&&trace.findLast(m=>m.type===M.CHAINING)?.code===beacon){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0,'Material removal can chain to Beacon');
     }
     if(test.lateTrigger&&link===1&&p.player===1){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0,'Mandatory trigger can be interrupted');
     }
     if((test.interrupt||test.removeDeck||test.removeRecipient||test.loseHand)&&link===threshold+1&&p.player===1){
      index=p.selects.findIndex(c=>c.code===handRemoval);
      assert(index>=0,'Actual Hand removal can chain to Dragon');
     }
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(test.blast&&runs===3&&p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(16+i)))===0);
     assert.notEqual(sequence,undefined);
     respond(R.SELECT_PLACE,{places:[{player:1,location:L.MZONE,sequence}]});
    }else if(p.type===M.SELECT_PLACE){
     const spell=test.deploy||test.phantasm||test.circuitRecruit||test.basket||test.melville||test.blast?(p.field_mask&0x7f)===0x7f:!test.recruit&&!test.staggerBoth&&!test.staggerGrave&&!test.normalTrigger&&!test.combine&&(link<threshold||!observed);
     const monsterSetup=boss===crawler&&!started||test.octantis&&!observed;
     const spellZone=test.linkCombine?(p.field_mask&0x7f)===0x7f:spell&&!monsterSetup&&!test.linkEffect;
     const shift=spellZone?8:0;
     const sequence=(monsterSetup||test.linkEffect&&!spellZone&&(!test.linkCombine||runs===2)?[5,6,...(test.linkCount?[0,1,2,3,4]:[])]:[0,1,2,3,4]).find(i=>(p.field_mask&(1<<(i+shift)))===0);
     assert.notEqual(sequence,undefined);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:spellZone?L.SZONE:L.MZONE,sequence}]});
    }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else if(test.deploy&&p.type===M.SELECT_CARD){
     assert.equal(p.min,1);
     assert.equal(p.max,threshold+1,'Maximum equals Deployment actual Chain Link');
     assert(p.selects.every(c=>c.controller===1));
     const candidates=p.selects.map((c,i)=>[c,i]).filter(([c])=>c.code===(test.deployRecipient??actor));
     const count=test.deployCount?1:test.chosen;
     assert(candidates.length>=count);
     respond(R.SELECT_CARD,{indicies:candidates.slice(0,count).map(([,i])=>i)});
    }else if(test.phantasm&&p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===actor&&c.controller===0);
     assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});
    }else if(test.pray&&p.type===M.SELECT_CARD){
     assert(p.selects.every(c=>[bob,umi].includes(c.code)));
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.circuitStats&&p.type===M.SELECT_OPTION)respond(R.SELECT_OPTION,{index:test.defense?1:0});
    else if(test.circuitActivationCap&&p.type===M.SELECT_CARD){
     const code=p.selects.some(c=>c.code===staggerRecipient)?staggerRecipient:deckMonster;
     const index=p.selects.findIndex(c=>c.code===code);
     assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});
    }else if(test.circuitRecruit&&p.type===M.SELECT_CARD){
     assert.equal(p.selects.length,1);
     assert([actor,deckMonster].includes(p.selects[0].code));
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.blast&&p.type===M.ANNOUNCE_NUMBER){
     const index=p.options.findIndex(value=>Number(value)===(runs===2?2:1));
     assert(index>=0);
     respond(R.ANNOUNCE_NUMBER,{value:index});
    }else if(test.blast&&p.type===M.SELECT_YESNO)respond(R.SELECT_YESNO,{yes:false});
    else if(test.blast&&p.type===M.SELECT_CARD){
     respond(R.SELECT_CARD,{indicies:Array.from({length:p.min},(_,i)=>i)});
    }else if(test.melville&&p.type===M.SELECT_YESNO)respond(R.SELECT_YESNO,{yes:runs===2});
    else if(test.melville&&p.type===M.SELECT_CARD){
     const detaching=p.selects.every(c=>c.code===material);
     assert(detaching||p.selects.every(c=>c.code===crew));
     respond(R.SELECT_CARD,{indicies:detaching?p.selects.map((_,i)=>i):[0,1]});
    }else if(test.basket&&p.type===M.SELECT_CARD){
     assert.equal(p.selects.length,1);
     assert([hallo,ween].includes(p.selects[0].code));
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.recruit&&p.type===M.SELECT_CARD){
     const expected=runs===1?invasionCost3:invasionCost4;
     const index=p.selects.findIndex(c=>c.code===expected);
     assert(index>=0,'Expected Tribute can be selected');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(test.recruit&&p.type===M.SELECT_UNSELECT_CARD){
     const expected=test.single?invasionCost3:runs===2?invasionLevel4:p.unselect_cards.length?invasionLevel2:invasionLevel1;
     const index=p.select_cards.findIndex(c=>c.code===expected);
     assert(p.can_finish||index>=0);
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:index});
    }else if((test.staggerGrave||test.staggerBoth&&runs===2)&&p.type===M.SELECT_CARD){
     assert.equal(p.min,2);assert(p.selects.every(c=>c.controller===0&&[actor,blocker,staggerRecipient,stagger].includes(c.code)));
     respond(R.SELECT_CARD,{indicies:[0,1]});
    }else if(test.staggerGrave&&p.type===M.SELECT_UNSELECT_CARD){
     assert(p.select_cards.every(c=>c.controller===0&&[actor,blocker,staggerRecipient,stagger].includes(c.code)));
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:0});
    }else if(test.octantis&&p.type===M.SELECT_CARD){
     assert.deepEqual(p.selects.map(c=>c.code),[staggerRecipient]);
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.robin&&p.type===M.SELECT_CARD){
     assert.deepEqual(p.selects.map(c=>c.code),[test.grave||test.other?staggerRecipient:robin]);
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.stagger&&p.type===M.SELECT_YESNO){
     assert(!test.equal,'Equal ATK does not offer optional destruction');
     respond(R.SELECT_YESNO,{yes:Boolean(test.destroy)});
    }else if(test.stagger&&p.type===M.SELECT_CARD){
     if(test.count){
      const index=p.selects.findIndex(c=>c.code===staggerRecipient);
      assert(index>=0,'Hand recipient is selectable');
      if(runs===1)assert(p.selects.some(c=>c.code===stagger),'A different copy of Stagger is also legal');
      respond(R.SELECT_CARD,{indicies:[index]});continue;
     }
     assert.equal(p.selects.length,1);
     assert([staggerRecipient,actor].includes(p.selects[0].code));
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.linkEffect&&p.type===M.SELECT_EFFECTYN){
     assert.equal(p.code,beacon);
     assert(!test.linkCount||runs===3||!trace.some(m=>m.type===M.CHAINING&&m.code===beacon&&Number(m.description)===133837578*16+1),
       'Another copy cannot offer Link effect in the same turn');
     observed=true;respond(R.SELECT_EFFECTYN,{yes:Boolean(test.accept)});
    }else if(test.linkEffect&&p.type===M.SELECT_UNSELECT_CARD){
     assert(p.select_cards.every(c=>[beacon,actor,...(test.linkCount?[blocker,galaxyLink]:[])].includes(c.code)&&c.controller===0));
     const targetSequence=p.unselect_cards.length?(runs===1?3:4):(runs===1?1:2);
     const index=test.linkCount?p.select_cards.findIndex(c=>c.sequence===targetSequence):0;
     assert(p.can_finish||index>=0,'Expected own Link material remains selectable');
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:index});
    }else if(test.linkEffect&&p.type===M.SELECT_CARD){
     assert(p.selects.some(c=>c.code===galaxyLink)||p.selects.every(c=>[beacon,actor].includes(c.code)));
     respond(R.SELECT_CARD,{indicies:Array.from({length:p.min},(_,i)=>i)});
    }else if(p.type===M.SELECT_EFFECTYN){
     assert(!test.trigger||p.code!==sniper,'Mandatory trigger cannot be declined');
     if(test.octantis&&p.code===octantis)observed=true;
     respond(R.SELECT_EFFECTYN,{yes:Boolean(test.independent&&p.code===dragon||test.octantis&&p.code===octantis)});
    }
    else if(test.trigger&&p.type===M.SELECT_CARD&&p.selects.some(c=>c.code===triggerTarget)){
     assert(p.selects.every(c=>c.code===triggerTarget||test.triggerCount&&[sniper,actor].includes(c.code)));
     respond(R.SELECT_CARD,{indicies:[p.selects.findIndex(c=>c.code===triggerTarget)]});
    }else if(test.sniper&&p.type===M.SELECT_CARD){
     if(test.removeRecipient){
      assert.deepEqual(p.selects.map(c=>c.code),[sniper]);
      respond(R.SELECT_CARD,{indicies:[0]});continue;
     }
     assert(p.selects.some(c=>c.code===sniperTarget),'Existing eligible Galaxy in GY is selectable');
     assert(p.selects.every(c=>[sniper,sniperTarget].includes(c.code)&&c.location===L.GRAVE),'Only eligible GY recipients');
     respond(R.SELECT_CARD,{indicies:[p.selects.findIndex(c=>c.code===sniperTarget)]});
    }else if(test.deck&&p.type===M.SELECT_CARD){
     assert.deepEqual(p.selects.map(c=>c.code),Array(test.count&&runs===1?2:1).fill(deckMonster),'Only eligible level and name offered');
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(test.independent&&p.type===M.SELECT_CARD){
     assert.deepEqual(p.selects.map(c=>c.code),[searchSpell]);
     respond(R.SELECT_CARD,{indicies:[0]});
    }
    else throw new Error('Unexpected prompt '+p.type);
   }
   assert(done,'Duel fixture completed');
   const isThreshold=m=>m.type===M.CHAINING&&m.chain_size===threshold;
   const activation=test.trigger?trace.find(isThreshold):trace.findLast(isThreshold);
   if(threshold>0&&!test.normalTrigger)assert.equal(activation?.code,test.card?(threshold%2?quickplay:trap):actor,'Actual threshold activation');
   if(test.deploy){
    if(test.deployDuration)assert.equal(turn,2);
    if(test.deployCount){
     assert.equal(turn,3);
     assert.deepEqual(trace.filter(m=>m.type===M.CHAINING&&m.code===deployment).map(m=>m.chain_size),[1,1]);
    }
    assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===deployment)?.chain_size,threshold+1);
    const Q=mod.OcgQueryFlags;
    const opponent=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK,controller:1,location:L.MZONE}).filter(c=>c?.code===actor);
    if(test.deployRecipient)assert.deepEqual(opponent.map(c=>c.attack),Array(5).fill(test.deployRecipient===deploySpell?1700:1800));
    else assert.deepEqual(opponent.map(c=>c.attack).sort(),[...Array(test.chosen).fill(1000),...Array(5-test.chosen).fill(1500)]);
   }else if(test.circuitActivationCap){
    assert.equal(turn,3);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===circuit&&m.from.location===L.HAND&&m.to.location===L.SZONE).length,2);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===deckMonster&&m.from.location===L.DECK&&m.to.location===L.HAND).length,2);
   }else if(test.circuitOwn){
    assert(observed);
   }else if(test.phantasm){
    assert(trace.some(m=>m.type===M.BATTLE),'Actual damage calculation occurred');
   }else if(test.circuitRecruit){
    const success=test.eligible&&!test.circuitInterrupted;
    const destroyed=trace.findIndex(m=>m.type===M.MOVE&&m.card===actor&&m.from.controller===0&&m.from.location===L.MZONE&&m.to.location===L.GRAVE);
    const added=trace.findIndex(m=>m.type===M.MOVE&&m.card===deckMonster&&m.from.location===L.DECK&&m.to.location===L.HAND);
    if(success)assert(destroyed>=0&&added>destroyed,'Actual destruction precedes search receipt');
    else assert.deepEqual([destroyed,added],[-1,-1]);
    assert.equal(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===deckMonster)),Boolean(success));
    if(test.circuitInterrupted)assert(trace.some(m=>m.type===M.MOVE&&m.card===actor&&m.from.controller===0&&m.to.location===L.REMOVED));
    if(test.eligible)assert(core.duelQueryLocation(duel,{flags:mod.OcgQueryFlags.CODE,controller:0,location:L.SZONE}).some(c=>c?.code===circuit));
   }else if(test.blast){
    const destroyed=trace.filter(m=>m.type===M.MOVE&&[actor,blocker].includes(m.card)&&m.from.controller===1&&m.from.location===L.MZONE&&m.to.location===L.GRAVE);
    const detached=trace.filter(m=>m.type===M.MOVE&&m.card===material&&m.to.location===L.GRAVE&&m.from.overlay_sequence!==undefined);
    assert.equal(destroyed.length,test.blastReset?3:2);
    assert.equal(detached.length,destroyed.length);
   }else if(test.melville){
    assert.deepEqual(trace.filter(m=>m.type===M.CONFIRM_DECKTOP).map(m=>m.cards.length),test.melvilleReset?[3,1]:[3]);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===crew&&m.from.location===L.DECK&&m.to.location===L.HAND).length,2);
   }else if(test.basket){
    const release=trace.findIndex(m=>m.type===M.MOVE&&m.card===(test.weenCost?ween:hallo)&&m.from.location===L.MZONE&&m.to.location===L.GRAVE);
    const summon=trace.findIndex(m=>m.type===M.MOVE&&m.card===(test.weenCost?hallo:ween)&&m.from.location===L.DECK&&m.to.location===L.MZONE);
    if(test.eligible)assert(release>=0&&summon>release,'Actual Tribute and matching Deck summon');
    else assert.deepEqual([release,summon],[-1,-1]);
   }else if(test.recruit){
    const summoned=trace.filter(m=>m.type===M.MOVE&&m.from.location===L.DECK&&m.to.location===L.MZONE).map(m=>m.card);
    const expected=test.recruitPhase||test.recruitInterrupted||test.duplicate||test.noScarLink||test.nonLink||test.recruitFull&&!test.single?[]:test.single?[invasionCost3]:[invasionLevel1,invasionLevel2,...(test.recruitReset?[invasionLevel4]:[])];
    assert.deepEqual(summoned.sort(),expected);
    if(test.recruitPhase)assert(observed);
    if(test.recruitLeave)assert.deepEqual(trace.filter(m=>m.type===M.MOVE&&[invasionLevel1,invasionLevel2].includes(m.card)&&m.from.location===L.MZONE&&m.to.location===L.REMOVED).map(m=>m.card).sort(),expected);
    if(test.recruitInterrupted){
     assert(trace.some(m=>m.type===M.MOVE&&m.card===invasionLevel1&&m.from.location===L.DECK&&m.to.location===L.REMOVED));
     assert(trace.some(m=>m.type===M.MOVE&&m.card===invasionCost3&&m.from.location===L.MZONE&&m.to.location===L.GRAVE));
    }else if(!expected.length)assert(!trace.some(m=>m.type===M.MOVE&&m.card===invasionCost3&&m.to.location===L.GRAVE));
    if(test.recruitLock)assert(trace.some(m=>m.type===M.MOVE&&m.card===blocker&&m.from.location===L.HAND&&m.to.location===L.MZONE));
    assert.equal(turn,test.recruitReset||test.recruitLock?3:1);
    for(const cost of expected.length?[invasionCost3,...(test.recruitReset?[invasionCost4]:[])]:[]){
     assert(trace.some(m=>m.type===M.MOVE&&m.card===cost&&m.from.location===L.MZONE&&m.to.location===L.GRAVE));
    }
   }else if(test.graveCount){
    assert.equal(turn,3);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.GRAVE&&m.to.location===L.MZONE).length,2);
   }else if(test.staggerBoth){
    assert.equal(turn,1);
    assert(trace.some(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.HAND&&m.to.location===L.GRAVE));
    assert(trace.some(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.GRAVE&&m.to.location===L.MZONE));
   }else if(test.staggerGrave){
    const removed=trace.filter(m=>m.type===M.MOVE&&[actor,blocker].includes(m.card)&&m.from.controller===0&&m.from.location===L.MZONE&&m.to.location===L.GRAVE);
    const summon=trace.findIndex(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.GRAVE&&m.to.location===L.MZONE);
    assert.equal(removed.length,test.eligible&&!test.loseDark?2:0);
    if(test.loseDark||test.loseStagger){
     assert(trace.some(m=>m.type===M.CHAINING&&m.code===handRemoval&&m.chain_size===2));
     assert(trace.some(m=>m.type===M.MOVE&&m.card===(test.loseDark?actor:stagger)&&m.to.location===L.REMOVED));
    }
    if(test.eligible&&!test.loseDark&&!test.loseStagger)assert(summon>trace.indexOf(removed.at(-1)),'Both destructions precede actual revival');
    else assert.equal(summon,-1);
   }else if(test.octantis){
    assert(trace.some(m=>m.type===M.HINT&&Number(m.hint)===9995),'Completed Octantis remains barred by its summon condition');
    assert(trace.some(m=>m.type===M.MOVE&&m.card===blocker&&m.to.location===L.GRAVE),'Actual Ursarctic destruction');
    assert.equal(observed,Boolean(test.eligible),'Eligible independent recipient required');
    assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===staggerRecipient&&m.to.location===L.MZONE),Boolean(test.eligible));
   }else if(test.linkCount){
    assert.equal(turn,3);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===galaxyLink&&m.from.location===L.EXTRA&&m.to.location===L.MZONE).length,2);
    assert.deepEqual(trace.filter(m=>m.type===M.MOVE&&m.card===beacon&&m.to.location===L.GRAVE).map(m=>m.from.sequence),[1,2]);
   }else if(test.linkEffect){
    assert.equal(observed,!test.wrongLink&&!test.shortChain,'Post-chain Link offer');
    const trigger=trace.findIndex(m=>m.type===M.CHAINING&&m.code===beacon&&Number(m.description)===133837578*16+1);
    if(test.linkCombine)assert.equal(turn,1);
    const end=trace.findIndex(m=>m.type===M.CHAIN_END);
    const summon=trace.findIndex(m=>m.type===M.MOVE&&m.card===galaxyLink&&m.from.location===L.EXTRA&&m.to.location===L.MZONE);
    if(test.lostMaterial){
     assert(end>=0&&trigger>end);
     assert(trace.some(m=>m.type===M.CHAINING&&m.code===handRemoval&&m.chain_size===2));
     assert(trace.some(m=>m.type===M.MOVE&&m.card===actor&&m.from.controller===0&&m.to.location===L.REMOVED));
     assert.equal(summon,-1,'No Link Summon without enough material');
    }else if(test.accept){
     assert(end>=0&&trigger>end&&summon>trigger,'Link happens in a separate chain after resolution');
     assert.equal(trace.filter(m=>m.type===M.MOVE&&[beacon,actor].includes(m.card)&&m.from.controller===0&&m.to.location===L.GRAVE).length,2);
    }else assert.equal(summon,-1);
   }else if(test.triggerCount){
    assert.equal(turn,3);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===sniper&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,3);
    assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===triggerTarget&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,2);
   }else if(test.trigger){
    const trigger=trace.filter(m=>m.type===M.CHAINING&&m.code===sniper&&Number(m.description)===133502817*16+1);
    const moves=trace.filter(m=>m.type===M.MOVE&&m.card===triggerTarget&&m.from.location===(test.triggerGrave?L.GRAVE:L.HAND)&&m.to.location===L.MZONE);
    const eligible=!test.wrongAttribute&&!test.triggerHigh&&!(test.necro&&test.triggerGrave)&&!test.lateTrigger;
    assert.equal(moves.length,eligible?1:0,'Actual mandatory DARK summon');
    if(eligible||test.lateTrigger)assert.equal(trigger.length,1);
    if(test.lateTrigger){
     assert(trace.some(m=>m.type===M.CHAINING&&m.code===handRemoval&&m.chain_size===2));
     assert(trace.some(m=>m.type===M.MOVE&&m.card===triggerTarget&&m.to.location===L.REMOVED));
    }
   }else if(test.independent){
    assert.equal(turn,1);
    assert(trace.some(m=>m.type===M.MOVE&&m.card===dragon&&m.from.location===L.HAND&&m.to.location===L.MZONE));
    assert(trace.some(m=>m.type===M.MOVE&&m.card===searchSpell&&m.from.location===L.DECK&&m.to.location===L.HAND));
    assert.deepEqual(trace.filter(m=>m.type===M.DAMAGE&&m.player===1).map(m=>m.amount),[600]);
   }else if(test.count){
    assert.equal(turn,3);
    assert.equal(windows,3,'All three native response windows observed');
    const uses=trace.filter(m=>m.type===M.CHAINING&&m.code===boss);
    assert.deepEqual(uses.map(m=>m.chain_size),[threshold+1,threshold+1]);
    if(test.stagger){
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.HAND&&m.to.location===L.GRAVE).length,2);
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===staggerRecipient&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,2);
    }else if(boss===beacon){
     assert.deepEqual(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.MZONE).map(m=>m.from.location),[L.HAND,L.GRAVE]);
    }else if(test.sniper){
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===sniper&&m.from.location===L.HAND&&m.to.location===L.GRAVE).length,2);
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===sniperTarget&&m.from.location===L.GRAVE&&m.to.location===L.MZONE).length,2);
    }else if(test.deck){
     assert.deepEqual(uses.map(m=>m.sequence),[1,2]);
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===deckMonster&&m.from.location===L.DECK&&m.to.location===L.MZONE).length,2);
    }else if(test.damage){
     assert.deepEqual(uses.map(m=>m.sequence),[1,2]);
     assert.deepEqual(trace.filter(m=>m.type===M.DAMAGE&&m.player===1).map(m=>m.amount),[600,600]);
    }else{
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===dragon&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,2);
    }
   }else if(boss===circuit&&!test.circuitStats){
    const win=trace.find(m=>m.type===M.WIN);
    assert.equal(win?.player,test.eligible?0:undefined,'Circuit victory');
   }else if(!test.circuitStats){
    assert(observed,'Actual threshold response window');
    if(test.interrupt){
     assert(trace.some(m=>m.type===M.CHAINING&&m.code===handRemoval&&m.chain_size===threshold+2),'Removal chains after the summon effect');
     assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===(test.grave?L.GRAVE:L.HAND)&&m.to.location===L.REMOVED),'Source actually banished');
    }
    if(test.robin){
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===robin&&m.from.location===(test.grave?L.GRAVE:L.HAND)&&m.to.location===(test.grave||test.redirect?L.REMOVED:L.GRAVE)),Boolean(test.eligible),'Actual Robin cost');
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===(test.grave||test.other?staggerRecipient:robin)&&m.from.location===(test.grave||test.other?L.HAND:L.GRAVE)&&m.to.location===L.MZONE),Boolean(test.eligible),'Actual Charmelia summon');
    }else if(test.stagger){
     const paid=trace.findIndex(m=>m.type===M.MOVE&&m.card===stagger&&m.from.location===L.HAND&&m.to.location===L.GRAVE);
     const summon=trace.findIndex(m=>m.type===M.MOVE&&m.card===staggerRecipient&&m.from.location===L.HAND&&m.to.location===L.MZONE);
     const solved=trace.findIndex(m=>m.type===M.CHAIN_SOLVING&&m.chain_size===3);
     if(test.loseHand){
      assert(paid>=0&&paid<solved&&summon===-1,'Interrupted summon keeps cost paid');
      assert(trace.some(m=>m.type===M.MOVE&&m.card===staggerRecipient&&m.from.location===L.HAND&&m.to.location===L.REMOVED));
     }else if(test.eligible)assert(paid>=0&&paid<solved&&solved<summon,'Cost and actual Hand summon');
     else assert.deepEqual([paid,summon],[-1,-1]);
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===actor&&m.from.controller===1&&m.to.location===L.GRAVE),Boolean(test.destroy));
    }else if(test.sniper){
     const payment=trace.findIndex(m=>m.type===M.MOVE&&m.card===sniper&&m.from.location===(test.field?L.MZONE:L.HAND)&&m.to.location===L.GRAVE);
     const activation=trace.findIndex(m=>m.type===M.CHAINING&&m.code===sniper);
     const summon=trace.findIndex(m=>m.type===M.MOVE&&m.card===(test.removeRecipient?sniper:sniperTarget)&&m.from.location===L.GRAVE&&m.to.location===L.MZONE);
     if(test.eligible){
      const resolving=trace.findIndex(m=>m.type===M.CHAIN_SOLVING&&m.chain_size===2);
      if(test.removeRecipient)assert(trace.some(m=>m.type===M.MOVE&&m.card===sniperTarget&&m.from.location===L.GRAVE&&m.to.location===L.REMOVED));
      assert(activation>=0&&payment>=0&&payment<resolving&&resolving<summon,'Cost is paid before resolution and actual revival');
     }
     else assert.deepEqual([payment,activation,summon],[-1,-1,-1]);
    }else if(test.deck){
     if(test.combine)assert.equal(turn,1);
     assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===deckMonster&&m.from.location===L.DECK&&m.to.location===L.MZONE),Boolean(test.eligible&&!test.removeDeck),'Actual Deck summon');
     if(test.removeDeck)assert(trace.some(m=>m.type===M.MOVE&&m.card===deckMonster&&m.from.location===L.DECK&&m.to.location===L.REMOVED));
    }else if(test.damage){
     const hits=trace.filter(m=>m.type===M.DAMAGE&&m.player===1).map(m=>m.amount);
     assert.deepEqual(hits,test.eligible?[(threshold+1)*200]:[],'Damage equals Dragon effect link times 200');
    }else if(!test.permission)assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.MZONE&&(boss!==crawler||m.from.location===L.GRAVE)),Boolean(test.eligible&&!test.interrupt),'Actual summon');
   }
  }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}
  report.push({test,trace,errors,failure});
  console.log(`${failure?'FAIL':'PASS'} ${test.name}${failure?': '+failure:''}`);
 }
 fs.writeFileSync(process.argv[2],JSON.stringify(report,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(report.some(r=>r.failure))process.exitCode=1;
}

main().catch(e=>{console.error(e);process.exitCode=1;});
