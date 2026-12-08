'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_current_card.cjs');
const installed=process.argv.includes('--installed');
const ROOT=path.resolve(__dirname,'..'),boss=234729347,lab=900001210,filler=900001211,helper=241868535,helper2=process.argv.includes('--official')?Number(process.argv.find(a=>a.startsWith('--recipient='))?.split('=')[1]||15989522):900001213,helper3=241447408;
async function main(){
 const mod=installed?await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport():await import(pathToFileURL(path.join(path.dirname(require.resolve('@n1xx1/ocgcore-wasm')),'dist/index.js')).href);
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),results=[];
 const control=['no-add','no-cost','ignore-set','no-limit'].find(c=>process.argv.includes('--'+c));
 for(const test of [{},{costSpell:true},{wrongSet:true},{targetSpell:true},{blocked:true},...(installed?[{redirect:true},{countReset:true}]:[])]){
 const logs=[],trace=[],base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:100,defense:100,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[boss,(installed?require('./fresh_installed_card.cjs').candidateCard:candidateCard)(boss)],[lab,{...base,code:lab,setcodes:test.wrongSet?[]:[0xe80d],type:test.targetSpell?2:33}],[helper2,{...base,code:helper2,type:test.costSpell?2:17}],[helper3,{...base,code:helper3,type:2}],[helper,{...base,code:helper,type:33}],[filler,{...base,code:filler,type:2}]]);
 const reader=name=>{if(name==='c'+lab+'.lua'&&test.redirect)return 'local s,id=GetID() function s.initial_effect(c) local z=Effect.CreateEffect(c) z:SetType(EFFECT_TYPE_SINGLE) z:SetCode(EFFECT_TO_HAND_REDIRECT) z:SetValue(LOCATION_GRAVE) c:RegisterEffect(z) end';if(name==='c'+lab+'.lua'&&test.blocked)return 'local s,id=GetID() function s.initial_effect(c) local z=Effect.CreateEffect(c) z:SetType(EFFECT_TYPE_SINGLE) z:SetCode(EFFECT_CANNOT_TO_HAND) c:RegisterEffect(z) end';if(name==='c0.lua')return '';if([lab,helper,helper2,helper3,filler].some(code=>name==='c'+code+'.lua'))return 'local s,id=GetID() function s.initial_effect(c) end';const file=[installed?path.join(process.env.CCG_OMEGA_SCRIPTS,name):path.join(ROOT,'public/CCG Downloads/CCG_Scripts',name),path.join(ROOT,'tmp/omega_scripts',name)].find(f=>fs.existsSync(f));assert(file,name);let lua=fs.readFileSync(file,'utf8');if(name==='c'+boss+'.lua'){if(control==='no-limit')lua=lua.replace('e4:SetCountLimit(1,id)','');if(control==='no-add')lua=lua.replace('Duel.SendtoHand(g,nil,REASON_EFFECT)','0');if(control==='no-cost')lua=lua.replace('Duel.Remove(g,POS_FACEUP,REASON_COST)','do end');if(control==='ignore-set')lua=lua.replace('c:IsSetCard(SET_TO_PROTO) and c:IsType(TYPE_MONSTER)','c:IsType(TYPE_MONSTER)');}return lua;};

 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let failure=null,activated=false,done=false,second=false,third=false,turn=0,attached=false;
 try{
 for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
 const add=(code,location,player=0,position=P.FACEDOWN_DEFENSE,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
 add(boss,L.SZONE,0,P.FACEUP_ATTACK,5);add(lab,L.DECK);add(helper2,L.HAND);if(test.countReset){add(helper2,L.HAND,0,P.FACEUP_ATTACK,1);add(lab,L.DECK,0,P.FACEUP_ATTACK,1);}for(const player of [0,1])for(let i=0;i<8;i++)add(filler,L.DECK,player);core.startDuel(duel);
 const query=(location,controller=0)=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.REASON|Q.ATTACK|Q.POSITION,controller,location}).filter(Boolean);
 for(let step=0;step<260&&!done;step++){
 const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);for(const m of messages)if(m.type===M.NEW_TURN)turn++;if(logs.some(x=>x.type===0))throw Error(logs.map(x=>x.message).join('; '));assert(state!==S.END);if(state!==S.WAITING)continue;const p=messages.at(-1);
 if(p.type===M.SELECT_IDLECMD){
 if(test.countReset&&activated){
  const index=p.activates.findIndex(c=>c.code===boss);
  if(turn===1){assert.equal(index,-1,'Same-turn use is capped with another cost and recipient');core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}
  if(turn===2){core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.TO_EP});continue;}
  if(!second){assert(index>=0,'Search resets next own turn');second=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}
  assert.equal(query(L.HAND).filter(c=>c.code===lab).length,2,'Second search actually resolves');done=true;continue;
 }
 const eligible=!(test.costSpell||test.wrongSet||test.targetSpell||test.blocked);if(!activated){const index=p.activates.findIndex(c=>c.code===boss);assert.equal(index>=0,eligible,'Costs and summon/search pools required');if(!eligible){done=true;continue;}activated=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}
 assert(query(L.REMOVED).some(c=>c.code===helper2&&(c.reason&128)),'Actual Handmonster banishcost');assert(query(test.redirect?L.GRAVE:L.HAND).some(c=>c.code===lab),'Search card reached expected destination');assert.equal(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===lab)),!test.redirect,'Reveal requires actual hand receipt');done=true;

 }

 else if(p.type===M.SELECT_YESNO)core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:!test.decline});
 else if(p.type===M.SELECT_CARD){assert.equal(p.min,1);assert.equal(p.max,1);assert(p.selects.every(c=>[lab,helper,helper2,helper3,filler].includes(c.code)));core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[test.countReset?Math.max(0,p.selects.findIndex(c=>c.code===helper2)):0]});}
 else if(p.type===M.SELECT_OPTION)core.duelSetResponse(duel,{type:R.SELECT_OPTION,index:test.send?1:0});
 else if(p.type===M.SELECT_EFFECTYN)core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:true});
 else if(p.type===M.SELECT_CHAIN)core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:p.forced?0:null});
 else if(p.type===M.SELECT_PLACE){const isMonster=(p.field_mask&0x7f)!==0x7f,shift=isMonster?0:8;const sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<(shift+i)))===0);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:p.player,location:isMonster?L.MZONE:L.SZONE,sequence}]});}
 else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});
 else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
 }assert(done,'Step limit');
 }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}results.push({test,failure,trace,logs});console.log((failure?'FAIL':'PASS')+' '+JSON.stringify(test)+(failure?': '+failure:''));
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/current-beginning-banish-search'+(installed?'-installed':'')+(process.argv.includes('--official')?'-official-'+helper2:'')+(process.argv.includes('--spell-target-candidate')?'-spell-target-candidate':'')+(control?'-'+control:'')+'.json'),JSON.stringify({scope:'Actual Beginning faceupField ignition banishes Handmonster as cost and searches DeckToProto monster; Spellcost/wrongset/Spelltarget/nativeCANNOT_TO_HAND excluded. No adapters. Tokenprotection/tokencreation/limits/activation/interruption/nativeOmegaOPEN',legacy_chaininfo_adapter:false,recipient:process.argv.includes('--official')?helper2:null,control,script_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT,'public/CCG Downloads/CCG_Scripts/c'+boss+'.lua'))).digest('hex'),results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');if(results.some(r=>r.failure))process.exitCode=1;
}main().catch(e=>{console.error(e);process.exitCode=1;});


