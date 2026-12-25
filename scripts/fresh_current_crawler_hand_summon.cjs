const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_current_card.cjs');
const ROOT=path.resolve(__dirname,'..'),source=213611313,spell=900004601,filler=900004602,phaseProbe=900004603,swap=900004604,response=900004605;
(async()=>{
 const mod=await import(pathToFileURL(path.join(path.dirname(require.resolve('@n1xx1/ocgcore-wasm')),'dist/index.js')).href),{OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const interrupt=process.argv.includes('--interrupt'), copies=process.argv.includes('--copies'), phase=process.argv.includes('--phase'), noPhase=process.argv.includes('--no-phase'), boundary=interrupt||copies||phase||process.argv.includes('--boundaries'), noCap=process.argv.includes('--no-cap');
 const core=await mod.default({sync:true,print(){},printErr(){}}),results=[];
 for(const test of (boundary?(interrupt?[{interrupt:true},{interrupt:true,remaining:true}]:[phase?{phase:true}:{reset:true}]):[{},{singleGalaxy:true},{wrongrace:true},{twoGalaxy:true}])){
  const logs=[],trace=[],base={alias:0,setcodes:[],type:17,level:1,attribute:1,race:1n,attack:100,defense:100,lscale:0,rscale:0,link_marker:0},cards=new Map([[source,candidateCard(source)],[spell,{...base,code:spell,race:test.wrongrace?1n:0x80000000n}],[filler,{...base,code:filler}]]);
  if(interrupt)cards.set(response,{...base,code:response,type:0x10002});
  if(copies)cards.set(swap,{...base,code:swap,type:2});
  if(test.phase)cards.set(phaseProbe,{...base,code:phaseProbe,type:0x10002});
  const reader=name=>{
   if(name==='c'+response+'.lua')return `local s,id=GetID() function s.initial_effect(c)
    local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_CHAINING)
    e:SetCondition(function(e,tp,eg,ep,ev,re) return re:GetHandler():IsCode(${source}) end)
    e:SetOperation(function(e,tp)
     local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_HAND,nil,${spell})
     assert(tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==1)
    end) c:RegisterEffect(e) end`;
   if(name==='c'+swap+'.lua')return `local s,id=GetID() function s.initial_effect(c)
    local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
    e:SetOperation(function(e,tp)
     local a=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${source})
     local b=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,${source})
     assert(a and b and Duel.SendtoGrave(a,REASON_EFFECT)==1)
     assert(Duel.MoveToField(b,tp,tp,LOCATION_MZONE,POS_FACEUP_ATTACK,true))
    end) c:RegisterEffect(e) end`;
if(name==='c'+phaseProbe+'.lua')return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) c:RegisterEffect(e) end';if(name==='c0.lua')return '';if(name==='c'+filler+'.lua')return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c'+spell+'.lua')return 'local s,id=GetID() function s.initial_effect(c) end';const file=[path.join(ROOT,'public/CCG Downloads/CCG_Scripts',name),path.join(ROOT,'tmp/omega_scripts',name)].find(p=>fs.existsSync(p));assert(file,name);let body=fs.readFileSync(boundary&&name==='c'+source+'.lua'?path.join(process.env.CCG_OMEGA_SCRIPTS,name):file,'utf8');if(boundary&&noCap&&name==='c'+source+'.lua')body=body.replace('e2:SetCountLimit(1,id)',copies?'e2:SetCountLimit(1)':'');if(name==='c'+source+'.lua'&&process.argv.includes('--low-threshold'))body=body.replace('ev>=5','ev>=1');if(name==='c'+source+'.lua'&&process.argv.includes('--old-discard-check'))body=body.replace('Duel.IsExistingMatchingCard(s.discardfilter,tp,LOCATION_HAND,0,1,nil,e,tp)','Duel.IsExistingMatchingCard(Card.IsDiscardable,tp,LOCATION_HAND,0,1,nil)').replace('Duel.DiscardHand(tp,function(c) return s.discardfilter(c,e,tp) end','Duel.DiscardHand(tp,Card.IsDiscardable');if(phase&&noPhase&&name==='c'+source+'.lua')body=body.replace('return Duel.IsMainPhase()','return true');return body;};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:c=>cards.get(c),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});let failure=null,activated=false,done=false,uses=0,turn=0,currentPhase=0,swapped=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
   const add=(code,location,player=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence:0,position:P.FACEDOWN_DEFENSE});core.duelNewCard(duel,{team:0,duelist:0,code:source,controller:0,location:L.MZONE,sequence:0,position:P.FACEUP_ATTACK});add(spell,L.HAND);if(test.twoGalaxy)add(spell,L.HAND);else if(!test.singleGalaxy)add(filler,L.HAND);if(copies){add(swap,L.HAND);add(source,L.GRAVE);}if(interrupt)add(response,L.SZONE,1);if(test.remaining)add(spell,L.HAND);if(test.phase)add(phaseProbe,L.HAND);if(test.reset){add(filler,L.HAND);add(spell,L.HAND);}for(const player of [0,1])for(let i=0;i<6;i++)add(filler,L.DECK,player);core.startDuel(duel);
   for(let step=0;step<250&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);for(const m of messages)if(m.type===M.NEW_PHASE)currentPhase=m.phase;turn+=messages.filter(m=>m.type===M.NEW_TURN).length;assert(!logs.some(x=>x.type===0),JSON.stringify(logs));if(state!==S.WAITING)continue;const p=messages.at(-1);
    if(test.phase&&p.type===M.SELECT_IDLECMD){
     assert(p.activates.some(c=>c.code===source),'Main Phase offers the effect');
     core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;
    }
    if(test.phase&&p.type===M.SELECT_CHAIN&&p.player===0&&currentPhase===512){
     assert(p.selects.some(c=>c.code===phaseProbe),'Neutral Quick-Play proves an End Phase response window');
     assert(!p.selects.some(c=>c.code===source),'End Phase excludes Crawler with legal resources');
     done=true;continue;
    }
    if(p.type===M.SELECT_IDLECMD&&test.reset){
     const query=loc=>core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:loc}).filter(Boolean);
     const send=(action,index)=>core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action,index});
     if(turn===2){send(A.TO_EP);continue;}
     const index=p.activates.findIndex(c=>c.code===source);
     if(uses===1&&turn===1){
      if(copies&&!swapped){
       const swapIndex=p.activates.findIndex(c=>c.code===swap);
       assert(swapIndex>=0);swapped=true;send(A.SELECT_ACTIVATE,swapIndex);continue;
      }
      if(copies)assert(trace.some(m=>m.type===M.MOVE&&m.card===source&&m.from.location===L.GRAVE&&m.to.location===L.MZONE),'Second copy actually entered');

      assert(query(L.HAND).some(c=>c.code===spell)&&query(L.HAND).some(c=>c.code===filler),'Resources remain for another use');
      assert.equal(index,-1,'Same-turn reuse excluded with another valid pair');
      send(A.TO_EP);continue;
     }
     if(uses===2){
      assert.equal(turn,3);
      assert.equal(query(L.MZONE).filter(c=>c.code===spell).length,2,'Both Galaxy monsters actually summoned');
      assert.equal(query(L.GRAVE).filter(c=>c.code===filler).length,2,'Both discards paid');
      done=true;continue;
     }
     assert(index>=0,'Legal summon offered on own turn');
     uses++;send(A.SELECT_ACTIVATE,index);continue;
    }
    if(interrupt&&activated&&p.type===M.SELECT_IDLECMD){
     assert(trace.some(m=>m.type===M.CHAINING&&m.code===response&&m.chain_size===2),'Actual interruption at CL2');
     assert(trace.some(m=>m.type===M.MOVE&&m.card===spell&&m.from.location===L.HAND&&m.to.location===L.REMOVED),'Galaxy actually banished');
     assert(trace.some(m=>m.type===M.MOVE&&m.card===filler&&m.from.location===L.HAND&&m.to.location===L.GRAVE),'Discard remains paid');
     assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===spell&&m.from.location===L.HAND&&m.to.location===L.MZONE).length,test.remaining?1:0,'Resolution uses the remaining eligible Hand pool');
     done=true;continue;
    }
    if(p.type===M.SELECT_IDLECMD){if(!activated){const index=p.activates.findIndex(c=>c.code===source);if(test.singleGalaxy||test.wrongrace){assert.equal(index,-1,'No independent discard/Galaxy pair blocks activation');done=true;continue;}assert(index>=0,'Galaxy summon available');activated=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}const query=loc=>core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:loc}).filter(Boolean);assert(query(L.MZONE).some(c=>c.code===spell),'Actual Galaxy Special Summon');assert(query(L.GRAVE).some(c=>c.code===(test.twoGalaxy?spell:filler)),'Independent discard paid');assert(!p.activates.some(c=>c.code===source),'Named once-turn used');done=true;}
    else if(p.type===M.SELECT_CHAIN){
     const responseIndex=interrupt?p.selects.findIndex(c=>c.code===response):-1;
     core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:responseIndex>=0?responseIndex:p.forced?0:null});
    }
    else if(p.type===M.SELECT_CARD){const index=p.selects.findIndex(c=>c.code===filler);core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[index>=0?index:0]});}
    else if(p.type===M.SELECT_PLACE){let location=L.MZONE,sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<i))===0);if(sequence===undefined){location=L.SZONE;sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);}assert(sequence!==undefined);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:p.player,location,sequence}]});}
    else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});else throw Error('Unhandled '+p.type);
   }assert(done,'Step limit');
  }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}results.push({test,failure,trace,logs});console.log((failure?'FAIL':'PASS')+' '+JSON.stringify(test)+(failure?': '+failure:''));
 }
 const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/current-crawler-hand-summon'+(boundary?(interrupt?'-interrupt':copies?(noCap?'-copies-control':'-copies'):phase?(noPhase?'-phase-control':'-phase'):noCap?'-boundary-no-cap':'-boundary'):'')+(process.argv.includes('--old-discard-check')?'-old-discard-check':'')+'.json'),JSON.stringify({scope:'Actual Crawler discard cost and Hand Galaxy Special Summon. Independent discard plus Galaxy and two Galaxy hands valid; sole Galaxy or wrong-race pair blocked. Initial source face-up via fixture, not original Link Summon. Native Omega/full Crawler open.',control:process.argv.includes('--old-discard-check')?'old-discard-check':null,script_sha256:sha(path.join(ROOT,'public/CCG Downloads/CCG_Scripts/c'+source+'.lua')),harness_sha256:sha(__filename),results},(_,v)=>typeof v==='bigint'?String(v):v,2));if(results.some(x=>x.failure))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
