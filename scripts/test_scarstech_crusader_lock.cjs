'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');
const dragonSearch=process.argv.includes('--dragon-search');
const swarmer=process.argv.includes('--swarmer-self')||process.argv.includes('--swarmer-edges');
const boss=swarmer?248884592:dragonSearch?240768497:232104829,light=900009701,dark=900009702,interrupt=900009703,searchCard=900009704,starter=900009705,remover=900009706;
const installed=process.env.CCG_OMEGA_SCRIPTS;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true});
 const base={alias:0,setcodes:[],type:17,level:2,attribute:16,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[boss,candidateCard(boss)],[light,{...base,code:light}],[dark,{...base,code:dark,attribute:32,race:swarmer?0x80000000n:base.race}],[interrupt,{...base,code:interrupt,type:4}]]);
 const extended=swarmer||process.argv.includes('--extended');
 const timing=process.argv.includes('--timing');
 const search=dragonSearch||process.argv.includes('--search');
 const stringId=dragonSearch?132768497:132104829;
 const destroy=process.argv.includes('--destroy');
 const control=process.argv.find(arg=>['--no-special-lock','--no-expiry','--per-copy','--no-phase-check','--no-turn-check','--reveal-redirected','--separate-search-caps','--early-destruction','--allow-wrong-cost','--allow-facedown-cost','--per-copy-destruction','--one-effect-cap','--allow-monster-search','--unconditional-galaxy-lock','--ignore-grave-protection'].includes(arg));
 const results=[];
 const cases=swarmer&&timing?[{interrupted:false},{interrupted:true}]:
 process.argv.includes('--swarmer-edges')?[
  {name:'Full field excludes Hand summon',full:true},
  {name:'Full field excludes GY summon',full:true,fromGrave:true},
  {name:'Protected GY excludes summon',necro:true,fromGrave:true},
  {name:'Protected GY leaves Hand summon legal',necro:true,handControl:true}
 ]:swarmer?[
  {name:'Swarmer succeeds from Hand',interrupted:false,fromGrave:false},
  {name:'Swarmer succeeds from GY',interrupted:false,fromGrave:true},
  {name:'Swarmer interrupted in Hand',interrupted:true,fromGrave:false},
  {name:'Swarmer interrupted in GY',interrupted:true,fromGrave:true}
 ]:destroy?[
  {name:'Chain Link 3 destruction',high:true},
  {name:'Chain Link 2 exclusion',high:false},
  {name:'Non-Scarstech excluded from cost',high:true,wrongCost:true},
  {name:'Face-down Scarstech excluded from cost',high:true,hiddenCost:true},
  {name:'Chained banishment removes target',high:true,removeTarget:true},
  {name:'No payable return cost',high:true,noCost:true},
  {name:'No legal opponent target',high:true,noTarget:true},
  {name:'Destruction cap shared across copies and resets',high:true,sharedDestruction:true},
  {name:'All three Crusader effects in one turn',high:true,independent:true}
 ]:search?[
  {name:'Normal Summon search',normal:true},
  {name:'Special Summon search'},
  {name:'No Scarstech Deck card',wrongPool:true},
  {name:'Search receipt redirected',redirect:true},
  ...(dragonSearch?[{name:'Scarstech Trap search',trapSearch:true},{name:'Scarstech monster excluded',monsterPool:true}]:[]),
  {name:'Normal and Special Summon share search cap and reset',normal:true,sharedSearch:true}
 ]:[{interrupted:false},{interrupted:true}];
 for(const scenario of cases){
  const {interrupted,normal,wrongPool,redirect,sharedSearch,high,wrongCost,hiddenCost,removeTarget,noCost,noTarget,sharedDestruction,independent,trapSearch,monsterPool,fromGrave,full,necro,handControl}=scenario;
  if(search)cards.set(searchCard,{...base,code:searchCard,type:monsterPool?17:trapSearch?4:2,setcodes:wrongPool?[]:[0x52f8]});
  if(dragonSearch)cards.set(starter,{...base,code:starter,type:0x10002,setcodes:[0x52f8]});
  if(destroy){
   cards.set(starter,{...base,code:starter,type:0x10002});
   cards.set(searchCard,{...base,code:searchCard,setcodes:wrongCost?[]:[0x52f8]});
   cards.set(remover,{...base,code:remover,type:4});
  }
  if(necro)cards.set(searchCard,{...base,code:searchCard,type:33});
  const eligible=high&&!noCost&&!noTarget;
  const trace=[],errors=[];
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(necro&&name===`c${searchCard}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_NECRO_VALLEY)
     e:SetRange(LOCATION_MZONE) e:SetTargetRange(LOCATION_GRAVE,0)
     c:RegisterEffect(e)
    end`;
   if(noCost&&name===`c${searchCard}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CANNOT_TO_HAND)
     e:SetRange(LOCATION_MZONE) e:SetTargetRange(LOCATION_MZONE,0)
     c:RegisterEffect(e)
    end`;
   if(name===`c${searchCard}.lua`)return redirect?`local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_TO_HAND_REDIRECT) e:SetValue(LOCATION_GRAVE)
     c:RegisterEffect(e)
    end`:'local s,id=GetID() function s.initial_effect(c) end';
   if([light,dark].some(code=>name===`c${code}.lua`)){
    if(!extended)return 'local s,id=GetID() function s.initial_effect(c) end';
    return `local s,id=GetID()
     function s.initial_effect(c)
      local e=Effect.CreateEffect(c)
      e:SetType(EFFECT_TYPE_IGNITION) e:SetRange(LOCATION_HAND)
      e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
       if chk==0 then return Duel.GetLocationCount(tp,LOCATION_MZONE)>0 and c:IsCanBeSpecialSummoned(e,0,tp,false,false) end
      end)
      e:SetOperation(function(e,tp) Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end)
      c:RegisterEffect(e)
     end`;
   }
   if(name===`c${remover}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
     e:SetOperation(function(e,tp)
      local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${light})
      if tc then Duel.Remove(tc,POS_FACEUP,REASON_EFFECT) end
     end)
     c:RegisterEffect(e)
    end`;
   if([interrupt,starter].some(code=>name===`c${code}.lua`))return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
     if ${Boolean(noTarget&&name===`c${interrupt}.lua`)} then
      local protection=Effect.CreateEffect(c)
      protection:SetType(EFFECT_TYPE_SINGLE) protection:SetCode(EFFECT_CANNOT_BE_EFFECT_TARGET)
      protection:SetValue(1) c:RegisterEffect(protection)
     end
     e:SetOperation(function() ${timing||destroy||dragonSearch?'':'local g=Duel.GetMatchingGroup(Card.IsCode,0,'+(fromGrave?'LOCATION_GRAVE':'LOCATION_HAND')+',0,nil,'+boss+') Duel.Remove(g,POS_FACEUP,REASON_EFFECT)'} end)
     c:RegisterEffect(e)
    end`;
   const file=[process.env.CCG_CRUSADER_OVERLAY,installed,'tmp/omega_scripts'].filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(name!==`c${boss}.lua`)return lua;
   if(control==='--no-special-lock')return lua.replace('e2:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)','e2:SetCode(EFFECT_CANNOT_ATTACK)');
   if(control==='--no-expiry')return lua.replace('e1:SetReset(RESET_PHASE+PHASE_END)','');
   if(control==='--per-copy')return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   if(control==='--no-phase-check')return lua.replace(' and Duel.IsMainPhase()','');
   if(control==='--no-turn-check')return lua.replace('Duel.IsTurnPlayer(tp) and ','');
   if(control==='--reveal-redirected')return lua.replace(' and tc:IsLocation(LOCATION_HAND) and tc:IsControler(tp)','');
   if(control==='--separate-search-caps')return lua.replace('e3:SetCode(EVENT_SPSUMMON_SUCCESS)','e3:SetCode(EVENT_SPSUMMON_SUCCESS) e3:SetCountLimit(1,id+101)');
   if(control==='--early-destruction')return lua.replace('return ev>=3','return ev>=2');
   if(control==='--allow-wrong-cost')return lua.replace(' and c:IsSetCard(SET_SCARSTECH) and c:IsType(TYPE_MONSTER)',' and c:IsType(TYPE_MONSTER)');
   if(control==='--allow-facedown-cost')return lua.replace('return c:IsFaceup() and c:IsSetCard(SET_SCARSTECH)','return c:IsSetCard(SET_SCARSTECH)');
   if(control==='--per-copy-destruction')return lua.replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1)');
   if(control==='--one-effect-cap')return lua.replace('e4:SetCountLimit(1,id+200)','e4:SetCountLimit(1,id)');
   if(control==='--allow-monster-search')return lua.replace(' and c:IsType(TYPE_SPELL+TYPE_TRAP)','');
   if(control==='--unconditional-galaxy-lock'){
    return lua.replace('and Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP)>0 then',
     'then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end do');
   }
   if(control==='--ignore-grave-protection'){
    return lua.replace('and (not c:IsLocation(LOCATION_GRAVE) or aux.NecroValleyFilter(Card.IsCanBeSpecialSummoned)(c,e,0,tp,false,false)) end','end');
   }
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>errors.push(message)});
  let handUsed=false,searchSummons=0,destructionChains=0,sharedCapObserved=false,started=false,chained=false,darkActivated=false,lightActivated=false,turn=0,phase=0,link=0,destructionWindow=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)));
   const add=(code,location,player=0,sequence=0,position=P.FACEDOWN_DEFENSE)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
   if(destroy){
    if(independent){add(boss,L.HAND);add(searchCard,L.DECK);}
    else add(boss,L.MZONE,0,0,P.FACEUP_ATTACK);
    add(searchCard,L.MZONE,0,1,hiddenCost?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
    if(!noTarget)add(light,L.MZONE,1,0,P.FACEUP_ATTACK);
    add(interrupt,L.SZONE,1);
    if(removeTarget)add(remover,L.SZONE,1,1);
    add(starter,L.HAND);
    if(high)add(starter,L.HAND);
    if(sharedDestruction){
     add(boss,L.MZONE,0,2,P.FACEUP_ATTACK);
     for(const sequence of [1,2])add(light,L.MZONE,1,sequence,P.FACEUP_ATTACK);
     for(const sequence of [1,2])add(interrupt,L.SZONE,1,sequence);
     for(let i=0;i<5;i++)add(starter,L.HAND);
    }
   }else{
    add(boss,fromGrave?L.GRAVE:L.HAND);
    for(const code of [light,dark])add(code,L.HAND);
   }
   if(extended&&!interrupted&&!timing&&!full&&!necro)add(boss,swarmer&&!fromGrave?L.GRAVE:L.HAND);
   if(!destroy){add(light,L.MZONE,0,0);add(dark,L.MZONE,0,1);}
   if(interrupted||timing)add(interrupt,L.SZONE,1);
   if(full)for(let i=2;i<5;i++)add(dark,L.MZONE,0,i,P.FACEUP_ATTACK);
   if(necro)add(searchCard,L.MZONE,0,2,P.FACEUP_ATTACK);
   if(search)add(searchCard,L.DECK);
   if(dragonSearch)add(starter,L.HAND);
   if(sharedSearch){
    add(searchCard,L.DECK);
    add(boss,L.HAND);add(boss,L.HAND);
   }
   for(const player of [0,1])for(let i=0;i<5;i++)add(dark,L.DECK,player);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let step=0;step<(sharedDestruction?350:150)&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);for(const m of messages){if(m.type===M.NEW_TURN)turn++;if(m.type===M.NEW_PHASE)phase=m.phase;if(m.type===M.CHAINING)link=m.chain_size;if(m.type===M.CHAIN_END)link=0;}assert.deepEqual(errors,[]);assert.notEqual(state,S.END);
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(destroy){
     if(p.type===M.SELECT_IDLECMD){
      if(independent&&!handUsed){
       const index=p.activates.findIndex(c=>c.code===boss);
       assert(index>=0,'Hand summon offered');
       handUsed=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(independent&&!started){
       assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Actual Hand summon');
       assert(trace.some(m=>m.type===M.MOVE&&m.card===searchCard&&m.from.location===L.DECK&&m.to.location===L.HAND),'Actual search receipt');
      }
      if(sharedDestruction){
       const uses=trace.filter(m=>m.type===M.CHAINING&&m.code===boss);
       assert.deepEqual(uses.map(m=>m.chain_size),destructionChains===0?[]:destructionChains===3?[4,4]:[4]);
       if(destructionChains===3){
        assert.equal(turn,3);
        assert(sharedCapObserved);
        assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===light&&m.to.location===L.GRAVE).length,2);
        assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.sequence===0&&m.to.location===L.HAND),'First copy pays with itself');
        done=true;continue;
       }
       if(p.player!==0||destructionChains===2&&turn===1){
        respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
       }
       const index=p.activates.findIndex(c=>c.code===starter);
       assert(index>=0,'Chain starter available');
       destructionChains++;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(!started){
       const index=p.activates.findIndex(c=>c.code===starter);
       assert(index>=0);
       started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      assert(destructionWindow,'Actual response window occurred');
      assert.equal(trace.find(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===132104829*16+2)?.chain_size,eligible?4:undefined);
      if(independent)assert.equal(turn,1);
      const cost=wrongCost||hiddenCost?boss:searchCard;
      const paid=trace.findIndex(m=>m.type===M.MOVE&&m.card===cost&&m.from.location===L.MZONE&&m.to.location===L.HAND);
      const target=trace.findIndex(m=>m.type===M.BECOME_TARGET);
      assert.equal(paid>=0,eligible,'Actual cost return');
      if(eligible)assert(target>paid,'Target selected after cost paid');
      assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===light&&m.from.controller===1&&m.to.location===L.GRAVE),eligible&&!removeTarget,'Opponent target destroyed');
      if(removeTarget){
       assert(trace.some(m=>m.type===M.CHAINING&&m.code===remover&&m.chain_size===5),'Actual chained removal');
       assert(trace.some(m=>m.type===M.MOVE&&m.card===light&&m.to.location===L.REMOVED),'Target actually banished');
      }
      done=true;
     }else if(p.type===M.SELECT_CHAIN){
      if(independent&&!started){
       const index=p.selects.findIndex(c=>c.code===boss&&Number(c.description)===132104829*16+1);
       respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});continue;
      }
      let wanted;
      if(link===1&&p.player===1)wanted=interrupt;
      if(link===2&&p.player===0){
       assert(!p.selects.some(c=>c.code===boss&&Number(c.description)===132104829*16+2),'No destruction response to Chain Link 2');
       if(high)wanted=starter;
       else destructionWindow=true;
      }
      if(link===3&&p.player===0){
       const offered=eligible&&(!sharedDestruction||destructionChains!==2);
       if(sharedDestruction&&destructionChains===2)sharedCapObserved=true;
       if(offered)wanted=boss;
       assert.equal(p.selects.some(c=>c.code===boss&&Number(c.description)===132104829*16+2),offered,'Destruction availability in response to Chain Link 3');
       destructionWindow=true;
      }
      if(removeTarget&&link===4&&p.player===1)wanted=remover;
      const index=p.selects.findIndex(c=>c.code===wanted&&(wanted!==boss||Number(c.description)===132104829*16+2)&&(!sharedDestruction||destructionChains!==1||wanted!==boss||c.sequence===0));
      respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
     }else if(independent&&!started&&p.type===M.SELECT_EFFECTYN){
      respond(R.SELECT_EFFECTYN,{yes:true});
     }else if(independent&&!started&&p.type===M.SELECT_CARD){
      assert.deepEqual(p.selects.map(c=>c.code),[searchCard]);
      respond(R.SELECT_CARD,{indicies:[0]});
     }else if(p.type===M.SELECT_CARD){
      const paying=p.selects.some(c=>c.controller===0);
      if(paying){
       assert(p.selects.every(c=>c.controller===0&&[boss,searchCard].includes(c.code)),'Only own Scarstech are valid costs');
       if(wrongCost||hiddenCost)assert(!p.selects.some(c=>c.code===searchCard),'Invalid cost excluded');
      }else assert(p.selects.every(c=>c.controller===1),'Only opposing cards are valid targets');
      const selfCost=wrongCost||hiddenCost||sharedDestruction&&destructionChains===1;
      const wanted=paying?(selfCost?boss:searchCard):light;
      const index=p.selects.findIndex(c=>c.code===wanted&&(!sharedDestruction||!selfCost||!paying||c.sequence===0));
      assert(index>=0);respond(R.SELECT_CARD,{indicies:[index]});
     }else if(independent&&!started&&p.type===M.SELECT_PLACE){
      const sequence=[0,2,3,4].find(i=>(p.field_mask&(1<<i))===0);
      assert.notEqual(sequence,undefined);
      respond(R.SELECT_PLACE,{places:[{player:0,location:L.MZONE,sequence}]});
     }else if(independent&&!started&&p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
     else if(p.type===M.SELECT_PLACE){
      const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(i+8)))===0);
      assert.notEqual(sequence,undefined);
      respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
     }else throw new Error('Unexpected destruction prompt '+p.type);
     continue;
    }
    if(search){
     if(p.type===M.SELECT_IDLECMD){
      if(sharedSearch){
       const searches=trace.filter(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===stringId*16+1).length;
       const summons=trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE).length;
       assert.equal(summons,searchSummons,'Each Crusader actually enters from Hand');
       if(p.player!==0||searchSummons===2&&turn===1){
        assert.equal(searches,1,'Normal and Special Summons share the search cap');
        assert(!p.activates.some(c=>c.code===boss&&Number(c.description)===stringId*16+1),'No extra search');
        respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
       }
       if(searchSummons===3){
        assert.equal(turn,3);
        assert.equal(searches,2,'Search reset on next own turn');
        assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===searchCard&&m.to.location===L.HAND).length,2);
        done=true;continue;
       }
       const special=searchSummons===1;
       const index=(special?p.activates:p.summons).findIndex(c=>c.code===(special&&dragonSearch?starter:boss));
       assert(index>=0,'Next Crusader summon available');
       searchSummons++;respond(R.SELECT_IDLECMD,{action:special?A.SELECT_ACTIVATE:A.SELECT_SUMMON,index});continue;
      }
      if(!started){
       const index=(normal?p.summons:p.activates).findIndex(c=>c.code===(!normal&&dragonSearch?starter:boss));
       assert(index>=0,'Crusader summon available');
       started=true;respond(R.SELECT_IDLECMD,{action:normal?A.SELECT_SUMMON:A.SELECT_ACTIVATE,index});continue;
      }
      assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===L.HAND&&m.to.location===L.MZONE));
      assert.equal(trace.filter(m=>m.type===M.CHAINING&&m.code===boss&&Number(m.description)===stringId*16+1).length,wrongPool||monsterPool?0:1,'Search trigger availability');
      assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===searchCard&&m.from.location===L.DECK&&m.to.location===(redirect?L.GRAVE:L.HAND)),!wrongPool&&!monsterPool,'Search receipt');
      assert.equal(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===searchCard)),!wrongPool&&!monsterPool&&!redirect,'Only actual Hand receipt is revealed');
      done=true;
     }else if(p.type===M.SELECT_CHAIN){
      const index=p.selects.findIndex(c=>c.code===boss&&Number(c.description)===(dragonSearch&&link===1&&trace.findLast(m=>m.type===M.CHAINING)?.code===starter?stringId*16:stringId*16+1));
      respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
     }else if(p.type===M.SELECT_EFFECTYN)respond(R.SELECT_EFFECTYN,{yes:true});
     else if(p.type===M.SELECT_CARD){
      assert(p.selects.length>0&&p.selects.every(c=>c.code===searchCard));
      respond(R.SELECT_CARD,{indicies:[0]});
     }else if(p.type===M.SELECT_PLACE){
      const monsterZone=([2,3,4].some(i=>(p.field_mask&(1<<i))===0));
      const sequence=(monsterZone?[2,3,4]:[0,1,2,3,4]).find(i=>(p.field_mask&(1<<(i+(monsterZone?0:8))))===0);
      assert.notEqual(sequence,undefined);
      respond(R.SELECT_PLACE,{places:[{player:0,location:monsterZone?L.MZONE:L.SZONE,sequence}]});
     }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
     else throw new Error('Unexpected search prompt '+p.type);
     continue;
    }
    if(timing){
     const main=phase===4||phase===256;
     const boundedWindow=interrupted?turn===2&&main:turn===1&&phase===512;
     if(p.type===M.SELECT_IDLECMD){
      if(turn===1)assert(p.activates.some(c=>c.code===boss),'Own Main Phase offers Hand effect');
      if(boundedWindow&&!started&&p.player===1){
       const index=p.activates.findIndex(c=>c.code===interrupt);
       assert(index>=0,'Opponent Main Phase chain starter available');
       started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
      }else respond(R.SELECT_IDLECMD,{action:A.TO_EP});
     }else if(p.type===M.SELECT_CHAIN){
      if(boundedWindow&&p.player===0&&trace.some(m=>m.type===M.CHAINING&&m.code===interrupt)){
       assert(!p.selects.some(c=>c.code===boss),'Crusader excluded in requested timing window');
       done=true;continue;
      }
      const index=boundedWindow&&!started&&p.player===1?p.selects.findIndex(c=>c.code===interrupt):-1;
      if(index>=0)started=true;
      respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
     }else throw new Error('Unexpected timing prompt '+p.type);
     continue;
    }
    if(p.type===M.SELECT_IDLECMD){
     const activation=code=>p.activates.findIndex(c=>c.code===code);
     if(extended&&turn>1){
      if(p.player!==0){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(!lightActivated){
       assert.equal(turn,3);
       assert(p.summons.some(c=>c.code===light),'LIGHT Normal Summon legal after expiry');
       assert(p.pos_changes.some(c=>c.code===light),'LIGHT Flip Summon legal after expiry');
       if(!interrupted)assert(activation(boss)>=0,'Other copy resets next own turn');
       const index=activation(light);
       assert(index>=0,'LIGHT Special Summon legal after expiry');
       lightActivated=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      assert(trace.some(m=>m.type===M.MOVE&&m.card===light&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Actual LIGHT Special Summon after expiry');
      done=true;continue;
     }
     if(full||necro){
      assert.equal(activation(boss)>=0,Boolean(handControl),'Self-summon offer under capacity or GY restriction');
      done=true;continue;
     }
     if(!started){
      const index=p.activates.findIndex(c=>c.code===boss);
      assert(index>=0,'Hand effect is available in own Main Phase');
      for(const code of [light,dark]){
       assert(p.summons.some(c=>c.code===code),'Normal Summon initially legal');
       assert(p.pos_changes.some(c=>c.code===code),'Flip Summon initially legal');
       if(extended)assert(activation(code)>=0,'Special Summon initially legal');
      }
      started=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     if(darkActivated){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===dark&&m.from.location===L.HAND&&m.to.location===L.MZONE),'Actual DARK Special Summon under restriction');
      respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;
     }
     assert.equal(chained,interrupted);
     assert(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===(fromGrave?L.GRAVE:L.HAND)&&m.to.location===(interrupted?L.REMOVED:L.MZONE)),'Actual Hand movement');
     assert(p.summons.some(c=>c.code===dark),'DARK Normal Summon remains legal');
     assert(p.pos_changes.some(c=>c.code===dark),'DARK Flip Summon remains legal');
     assert(p.monster_sets.some(c=>c.code===light),'LIGHT Normal Set remains legal');
     assert.equal(p.summons.some(c=>c.code===light),swarmer,'Normal Summon restriction scope');
     assert.equal(p.pos_changes.some(c=>c.code===light),swarmer,'Flip Summon restriction scope');
     if(extended){
      assert.equal(activation(light)>=0,swarmer&&interrupted,'Special Summon restriction scope');
      if(!interrupted)assert(activation(boss)<0,'Other copy shares self-summon cap');
      const index=activation(dark);
      assert(index>=0,'DARK Special Summon remains legal');
      darkActivated=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     done=true;
    }else if(p.type===M.SELECT_CHAIN){
     const index=started&&!chained?p.selects.findIndex(c=>c.code===interrupt):-1;
     if(index>=0)chained=true;
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(p.type===M.SELECT_PLACE){
     const sequence=[2,3,4].find(i=>(p.field_mask&(1<<i))===0);
     assert.notEqual(sequence,undefined);
     respond(R.SELECT_PLACE,{places:[{player:0,location:L.MZONE,sequence}]});
    }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else throw new Error('Unexpected prompt '+p.type);
   }
   assert(done);
  }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}
  results.push({scenario,trace,errors,failure});
  console.log(`${failure?'FAIL':'PASS'} ${scenario.name??(timing?(interrupted?'opponent Main Phase':'own End Phase'):interrupted?'interrupted':'uninterrupted')}${failure?': '+failure:''}`);
 }
 fs.writeFileSync(process.argv[2],JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
