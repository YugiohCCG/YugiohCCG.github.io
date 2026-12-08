'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_current_card.cjs');
const installed=process.argv.includes('--installed');
const ROOT=path.resolve(__dirname,'..'),boss=212377618,lab=900001210,filler=900001211,helper=900001212,helper2=900001213,helper3=900001214;
async function main(){
 const mod=installed?await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport():await import(pathToFileURL(path.join(path.dirname(require.resolve('@n1xx1/ocgcore-wasm')),'dist/index.js')).href);
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),results=[];
 const control=['no-membership','wrong-type'].find(c=>process.argv.includes('--'+c));
 for(const test of [{},{set:true}]){
 const logs=[],trace=[],base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:100,defense:100,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[boss,(installed?require('./fresh_installed_card.cjs').candidateCard:candidateCard)(boss)],[lab,{...base,code:lab,type:33,setcodes:test.wrongSet?[]:[0x8d]}],[filler,{...base,code:filler,type:2}],[helper,{...base,code:helper,type:2}],[helper2,{...base,code:helper2,type:2}],[helper3,{...base,code:helper3,type:2}]]);
 if(control==='no-membership')cards.get(boss).setcodes=[];
 if(control==='wrong-type')cards.get(boss).type=33;
 const reader=name=>{
 if(name==='c'+helper+'.lua')return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp) local ok=true for _,loc in ipairs{LOCATION_HAND,LOCATION_DECK,LOCATION_GRAVE,LOCATION_REMOVED,LOCATION_MZONE} do local g=Duel.GetMatchingGroup(Card.IsCode,tp,loc,0,nil,${boss}) local tc=g:GetFirst() ok=ok and g:GetCount()==1 and tc:IsSetCard(0x9c9) and tc:IsType(TYPE_NORMAL) and not tc:IsType(TYPE_EFFECT) and tc:GetLevel()==2 and tc:GetAttack()==1000 and tc:GetDefense()==0 and tc:IsAttribute(ATTRIBUTE_LIGHT) and tc:IsRace(RACE_WARRIOR) end Duel.Hint(HINT_NUMBER,tp,ok and 901 or 900) end) c:RegisterEffect(e) end`;

 if([lab,filler].some(c=>name==='c'+c+'.lua'))return 'local s,id=GetID() function s.initial_effect(c) end';if(name==='c0.lua')return '';
 const file=[installed?path.join(process.env.CCG_OMEGA_SCRIPTS,name):path.join(ROOT,'public/CCG Downloads/CCG_Scripts',name),path.join(ROOT,'tmp/omega_scripts',name)].find(f=>fs.existsSync(f));assert(file,'Missing '+name);let lua=fs.readFileSync(file,'utf8');
return lua;
 };
 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let failure=null,activated=false,done=false,second=false,third=false,turn=0;
 try{
 for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
 const add=(code,location,player=0,position=P.FACEDOWN_DEFENSE,sequence=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence,position});
 add(boss,L.HAND);add(helper,L.HAND);for(const location of [L.DECK,L.GRAVE,L.REMOVED,L.MZONE])add(boss,location,0,P.FACEUP_ATTACK);
 for(const player of [0,1])for(let i=0;i<8;i++)add(filler,L.DECK,player);core.startDuel(duel);
 const query=location=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.REASON,controller:0,location}).filter(Boolean);
 for(let step=0;step<260&&!done;step++){
 const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);for(const m of messages)if(m.type===M.NEW_TURN)turn++;if(logs.some(x=>x.type===0))throw Error(logs.map(x=>x.message).join('; '));assert(state!==S.END);if(state!==S.WAITING)continue;const p=messages.at(-1);
 if(p.type===M.SELECT_IDLECMD){
 if(!activated){const index=p.activates.findIndex(c=>c.code===helper);assert(index>=0);activated=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}
 if(!second){assert(trace.some(m=>m.type===M.CHAIN_SOLVED),'Membership/stats fixture resolved');assert(trace.some(m=>m.type===M.HINT&&String(m.hint)==='901'),'Actual native current metadata in five locations');const index=(test.set?p.monster_sets:p.summons).findIndex(c=>c.code===boss);assert(index>=0,'Normal route permitted');assert(!p.activates.some(c=>c.code===boss),'No invented activated effects');second=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:test.set?A.SELECT_MONSTER_SET:A.SELECT_SUMMON,index});continue;}
 assert.equal(query(L.MZONE).filter(c=>c.code===boss).length,2,'Actual Normal Summon/Set resolves');assert.equal(query(L.HAND).filter(c=>c.code===boss).length,0);assert(trace.some(m=>m.type===(test.set?M.SET:M.SUMMONED)),'Native Normal route event');done=true;
 }

 else if(p.type===M.SELECT_CARD){const index=p.selects.findIndex(c=>c.code===lab);assert(index>=0);core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:[index]});}
 else if(p.type===M.SELECT_EFFECTYN)core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:true});
 else if(p.type===M.SELECT_CHAIN){const index=p.selects.findIndex(c=>c.code===boss);core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:index>=0?index:p.forced?0:null});}
 else if(p.type===M.SELECT_PLACE){const isMonster=(p.field_mask&0x7f)!==0x7f,shift=isMonster?0:8;const sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<(shift+i)))===0);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:0,location:isMonster?L.MZONE:L.SZONE,sequence}]});}
 else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});
 else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
 }assert(done,'Step limit');
 }catch(e){failure=e.message;}finally{core.destroyDuel(duel);}results.push({test,failure,trace,logs});console.log((failure?'FAIL':'PASS')+' '+JSON.stringify(test)+(failure?': '+failure:''));
 }
 fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/current-cassiopeia-normal'+(installed?'-installed':'')+(control?'-'+control:'')+'.json'),JSON.stringify({scope:'Cassiopeia current metadata: native Galactica membership/Normal type/printed stats in Hand Deck GY banishment face-up field; actual Normal Summon and Normal Set. Neutral inspection Spell. No API adapters. Native Omega and interactions unverified',control,script_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(installed?process.env.CCG_OMEGA_SCRIPTS:path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),'c'+boss+'.lua'))).digest('hex'),results},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');if(results.some(r=>r.failure))process.exitCode=1;
}main().catch(e=>{console.error(e);process.exitCode=1;});

