'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const ROOT=path.resolve(__dirname,'..');
async function main(){
 const scenario=process.argv[2]||'guidance-hand',restriction=process.argv[3]||'open';
 const guidance=scenario.startsWith('guidance'),grave=scenario.endsWith('grave');
 const card=guidance?222257685:238064522,token=guidance?222257686:238064523;
 const copy=900004420,limiter=900004421,check=900004422;
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}}),logs=[];
 const base={code:copy,alias:0,setcodes:[],type:17,level:6,attribute:32,race:8192n,attack:1200,defense:1400,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[card,candidateCard(card)],[token,candidateCard(token)],[copy,base],[limiter,{...base,code:limiter,type:0x20002}],[check,{...base,code:check,type:2}]]);
 const blocked=guidance?restriction==='block-final':restriction==='block-all',level=process.argv.includes('--level4')?4:6;
 const expression=restriction==='block-all'?'(tc:IsLevel(4) or tc:IsLevel(6))':restriction==='open'?'false':guidance?`tc:IsAttribute(${blocked?32:16})`:`tc:IsLevel(${restriction==='block-final'?6:4})`;
 const reader=name=>{
  if(name==='c0.lua'||name===`c${token}.lua`||name===`c${copy}.lua`)return '';
  if(name===`c${limiter}.lua`)return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON) e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetRange(LOCATION_SZONE) e:SetTargetRange(1,0) e:SetTarget(function(e,tc) return tc:IsType(TYPE_TOKEN) and (${expression}) end) c:RegisterEffect(e) end`;
  if(name===`c${check}.lua`)return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp) local tc=Duel.GetFirstMatchingCard(Card.IsType,tp,LOCATION_MZONE,0,nil,TYPE_TOKEN) assert(tc and tc:IsCode(${token})${guidance?` and tc:IsCode(${copy})`:''},'Copied name and original name') end) c:RegisterEffect(e) end`;
  const file=[process.env.CCG_TOKEN_PROPERTY_OVERLAY&&path.join(process.env.CCG_TOKEN_PROPERTY_OVERLAY,name),process.env.CCG_OMEGA_SCRIPTS&&path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(ROOT,'public/CCG Downloads/CCG_Scripts',name),path.join(ROOT,'tmp/omega_scripts',name)].find(f=>f&&fs.existsSync(f));assert(file,name);return fs.readFileSync(file,'utf8');
 };
 const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:c=>cards.get(c),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let activated=false,checked=false,done=false;
 try{
  for(const n of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,n,reader(n)));
  const add=(code,location)=>core.duelNewCard(duel,{team:0,duelist:0,code,controller:0,location,sequence:0,position:P.FACEUP_ATTACK});
  add(card,grave?L.GRAVE:L.HAND);if(guidance)add(copy,grave?L.GRAVE:L.HAND);add(check,L.HAND);if(restriction!=='open')add(limiter,L.SZONE);
  core.startDuel(duel);
  const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
  for(let i=0;i<100&&!done;i++){
   const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);assert(!logs.some(l=>l.type===0),JSON.stringify(logs));assert(state!==S.END);if(state!==S.WAITING)continue;const p=messages.at(-1);
   if(p.type===M.SELECT_IDLECMD){
    if(!activated){const index=p.activates.findIndex(c=>c.code===card);if(blocked){assert.equal(index,-1,'Final property restriction prevents activation');done=true;continue;}assert(index>=0,'Legal activation');activated=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});}
    else if(!checked){const tokens=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTRIBUTE|Q.LEVEL|Q.RACE|Q.ATTACK|Q.DEFENSE|Q.POSITION,controller:0,location:L.MZONE}).filter(Boolean);assert.equal(tokens.length,1,'Actual Token summon');const t=tokens[0];assert.deepEqual([t.attribute,t.level,BigInt(t.race),t.attack,t.defense],[guidance?32:8,level,guidance?8192n:512n,guidance?1200:1000,guidance?1400:1000]);if(guidance)assert.equal(t.position,P.FACEUP_DEFENSE);const index=p.activates.findIndex(c=>c.code===check);assert(index>=0);checked=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});}
    else done=true;
   }else if(p.type===M.SELECT_CHAIN)respond(R.SELECT_CHAIN,{index:p.forced?0:null});
   else if(p.type===M.SELECT_CARD)respond(R.SELECT_CARD,{indicies:[p.selects.findIndex(c=>c.code===copy)]});
   else if(p.type===M.ANNOUNCE_NUMBER)respond(R.ANNOUNCE_NUMBER,{value:p.options.findIndex(n=>Number(n)===level)});
   else if(p.type===M.SELECT_OPTION)respond(R.SELECT_OPTION,{index:1});
   else if(p.type===M.SELECT_YESNO)respond(R.SELECT_YESNO,{yes:false});
   else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_DEFENSE});
   else if(p.type===M.SELECT_PLACE){const mz=(p.field_mask&31)!==31;const location=mz?L.MZONE:L.SZONE;const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((mz?0:8)+i)))===0);respond(R.SELECT_PLACE,{places:[{player:p.player,location,sequence}]});}
   else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
  }assert(done,'Step limit');
 }finally{core.destroyDuel(duel);}
 console.log(`PASS ${scenario} ${restriction}: native script; corrected transport; copied properties and both names checked`);
}main().catch(e=>{console.error(e);process.exitCode=1});
