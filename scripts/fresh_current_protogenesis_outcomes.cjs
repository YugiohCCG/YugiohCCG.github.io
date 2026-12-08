'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_current_card.cjs');
const installed=process.argv.includes('--installed');
const ROOT=path.resolve(__dirname,'..'),boss=246524183,lab=900001210,filler=900001211,helper=900001212,helper2=process.argv.includes('--official')?Number(process.argv.find(a=>a.startsWith('--recipient='))?.split('=')[1]||15989522):900001213,helper3=900001214;
async function main(){
 const mod=installed?await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport():await import(pathToFileURL(path.join(path.dirname(require.resolve('@n1xx1/ocgcore-wasm')),'dist/index.js')).href);
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),results=[];
 const control=['no-summon','no-banish','no-loss','ignore-relation','no-limit'].find(c=>process.argv.includes('--'+c));
 for(const test of [...([false,true].flatMap(hand=>[false,true].map(special=>({hand,special})))),...(installed?[{full:true},{full:true,special:true},{hand:true,wrongSet:true},{hand:true,publicHand:true},{hand:true,publicHand:true,deckAlternative:true},{hand:true,interrupt:true},{countReset:true}]:[])]){
 const logs=[],trace=[],base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:100,defense:100,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[boss,(installed?require('./fresh_installed_card.cjs').candidateCard:candidateCard)(boss)],[lab,{...base,code:lab,type:test.special?33554465:17,setcodes:test.wrongSet?[]:[0xe80d]}],[helper2,{...base,code:helper2}],[helper3,{...base,code:helper3,type:test.interrupt?4:2}],[filler,{...base,code:filler,type:2}]]);
 const reader=name=>{if(test.interrupt&&name==='c'+helper3+'.lua')return `local s,id=GetID() function s.initial_effect(c)
 local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_CHAINING)
 e:SetCondition(function(e,tp,eg,ep,ev,re) return re:GetHandler():IsCode(${boss}) end)
 e:SetOperation(function(e,tp) local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_HAND,nil,${lab}) assert(tc and Duel.SendtoGrave(tc,REASON_EFFECT)>0) end)
 c:RegisterEffect(e) end`;if(test.deckAlternative&&name==='c'+helper+'.lua')return 'local s,id=GetID() function s.initial_effect(c) end';if(test.publicHand&&name==='c'+lab+'.lua')return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_PUBLIC) e:SetProperty(EFFECT_FLAG_SINGLE_RANGE) e:SetRange(LOCATION_HAND) c:RegisterEffect(e) end';if(name==='c0.lua')return '';if([lab,helper2,helper3,filler].some(code=>name==='c'+code+'.lua'))return 'local s,id=GetID() function s.initial_effect(c) end';const file=[installed?path.join(process.env.CCG_OMEGA_SCRIPTS,name):path.join(ROOT,'public/CCG Downloads/CCG_Scripts',name),path.join(ROOT,'tmp/omega_scripts',name)].find(f=>fs.existsSync(f));assert(file,name);let lua=fs.readFileSync(file,'utf8');if(name==='c'+boss+'.lua'){if(control==='no-limit')lua=lua.replace('e1:SetCountLimit(1,id)','');if(control==='ignore-relation')lua=lua.replace('tc and tc:IsRelateToEffect(e) and tc:IsLocation(LOCATION_HAND+LOCATION_DECK)','tc');if(control==='no-summon'){assert(lua.includes('Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP)'));lua=lua.replace('Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP)','0');}if(control==='no-banish')lua=lua.replace('Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)','0');if(control==='no-loss')lua=lua.replace('Duel.SetLP(tp,math.max(0,Duel.GetLP(tp)-val))','do end');if(control==='no-shuffle'){assert(lua.includes('Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)'));lua=lua.replace('Duel.SendtoDeck(g,nil,SEQ_DECKSHUFFLE,REASON_EFFECT)','do end');}if(control==='any-type'){assert(lua.includes('c:IsType(TYPE_MONSTER) and '));lua=lua.replace('c:IsType(TYPE_MONSTER) and ','');}}return lua;};

 if(test.deckAlternative)cards.set(helper,{...cards.get(lab),code:helper});
 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let failure=null,activated=false,done=false,second=false,third=false,turn=0,attached=false,secondActivation=false;
 try{
 for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
 const add=(code,location,player=0,position=P.FACEDOWN_DEFENSE,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
 add(boss,L.SZONE,0,P.FACEDOWN_DEFENSE);if(test.countReset){add(boss,L.SZONE,0,P.FACEDOWN_DEFENSE,1);add(lab,L.DECK,0,P.FACEUP_ATTACK,1);}if(test.interrupt)add(helper3,L.SZONE,1,P.FACEDOWN_DEFENSE);add(lab,test.hand?L.HAND:L.DECK);if(test.deckAlternative)add(helper,L.DECK);if(test.full)for(let i=0;i<5;i++)add(helper2,L.MZONE,0,P.FACEUP_ATTACK,i);else add(helper2,L.MZONE,0,P.FACEUP_ATTACK,4);for(const player of [0,1])for(let i=0;i<8;i++)add(filler,L.DECK,player);core.startDuel(duel);
 const query=(location,controller=0)=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.REASON|Q.ATTACK|Q.POSITION,controller,location}).filter(Boolean);
 for(let step=0;step<260&&!done;step++){
 const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);for(const m of messages)if(m.type===M.NEW_TURN)turn++;if(logs.some(x=>x.type===0))throw Error(logs.map(x=>x.message).join('; '));assert(state!==S.END);if(state!==S.WAITING)continue;const p=messages.at(-1);
 if(p.type===M.SELECT_IDLECMD){
if(!activated){const index=p.activates.findIndex(c=>c.code===boss);const eligible=!(test.full&&!test.special||test.wrongSet||test.publicHand&&!test.deckAlternative);assert.equal(index>=0,eligible,'Only a legal hidden To Proto route enables activation');if(!eligible){done=true;continue;}activated=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}if(test.countReset){
 const index=p.activates.findIndex(c=>c.code===boss);
 if(turn===1){assert.equal(index,-1,'Second copy shares the activation limit');core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}
 if(turn===2){core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}
 if(turn===3&&!secondActivation){assert(index>=0,'Second copy available on next own turn');secondActivation=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}
 if(turn===3){assert.equal(query(L.MZONE).filter(c=>c.code===lab).length,2,'Second copy completes a summon');core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}
 assert.deepEqual(trace.filter(m=>m.type===M.LPUPDATE&&m.player===0).map(m=>m.lp),[7600,7000],'One original-stat penalty per successful turn');done=true;continue;
}if(turn===1){assert(query(test.interrupt?L.GRAVE:test.special?L.REMOVED:L.MZONE).some(c=>c.code===(test.deckAlternative?helper:lab)),'Actual summon/banish destination or interrupted recipient');core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP,index:0});continue;}assert.equal(turn,2);const expected=8000-(test.full?1000:test.special?200:400);assert.equal(trace.some(m=>m.type===M.LPUPDATE&&m.player===0&&m.lp===expected),!test.interrupt,'End Phase LP loss follows successful outcome');if(test.interrupt)assert(!trace.some(m=>m.type===M.LPUPDATE&&m.player===0),'Interrupted effect schedules no loss');assert(!trace.some(m=>m.type===M.DAMAGE),'Direct LP loss rather than damage');assert(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.player===1&&m.cards.some(c=>c.code===(test.deckAlternative?helper:lab))),'Selected recipient actually revealed');done=true;

 }

 else if(p.type===M.SELECT_YESNO)core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:!test.decline});
 else if(p.type===M.SELECT_CARD){assert.equal(p.min,1);assert.equal(p.max,Math.min(2,test.pair||test.split||test.single?2:1));assert(p.selects.every(c=>c.code===lab||c.code===helper2||test.deckAlternative&&c.code===helper),'Only monsters selectable');const indicies=test.single?[p.selects.findIndex(c=>c.code===lab)]:p.selects.map((c,i)=>i).slice(0,p.min);core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies});}
 else if(p.type===M.SELECT_OPTION)core.duelSetResponse(duel,{type:R.SELECT_OPTION,index:test.send?1:0});
 else if(p.type===M.SELECT_EFFECTYN)core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:true});
 else if(p.type===M.SELECT_CHAIN){const index=test.interrupt?p.selects.findIndex(c=>c.code===helper3):-1;core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0?index:p.forced?0:null});}
 else if(p.type===M.SELECT_PLACE){const isMonster=(p.field_mask&0x7f)!==0x7f,shift=isMonster?0:8;const sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<(shift+i)))===0);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:p.player,location:isMonster?L.MZONE:L.SZONE,sequence}]});}
 else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});
 else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
 }assert(done,'Step limit');
 }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}results.push({test,failure,trace,logs});console.log((failure?'FAIL':'PASS')+' '+JSON.stringify(test)+(failure?': '+failure:''));
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/current-protogenesis-outcomes'+(installed?'-installed':'')+(process.argv.includes('--official')?'-official-'+helper2:'')+(process.argv.includes('--spell-target-candidate')?'-spell-target-candidate':'')+(control?'-'+control:'')+'.json'),JSON.stringify({scope:'Protogenesis Hand/Deck summon or banish, reveal eligibility and End Phase LP loss with installed-script mode and corrected public transport. Live Omega remains open',recipient:process.argv.includes('--official')?helper2:null,control,script_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,'public/CCG Downloads/CCG_Scripts/c'+boss+'.lua'))).digest('hex'),results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');if(results.some(r=>r.failure))process.exitCode=1;
}main().catch(e=>{console.error(e);process.exitCode=1;});


