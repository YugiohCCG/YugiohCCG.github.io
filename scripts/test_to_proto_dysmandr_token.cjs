'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_installed_card.cjs');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const boss=223512283, token=240299293, variant=process.argv.includes("--database-token")?240299294:900004407, monster=900004402, destroyer=900004405, limiter=900004406;
 const restriction=process.argv[2]==='block-light'?16:process.argv[2]==='block-dark'?32:0;
 const logs=[],trace=[];
 const base={alias:0,setcodes:[],type:17,level:2,attribute:16,race:8192n,attack:100,defense:200,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[boss,candidateCard(boss)],[token,candidateCard(token)],
  [variant,process.argv.includes("--database-token")?candidateCard(variant):{...candidateCard(token),code:variant,alias:token,attribute:32}],[monster,{...base,code:monster}],
  [destroyer,{...base,code:destroyer,type:2}],[limiter,{...base,code:limiter,type:0x20002}]]);
 const reader=name=>{
  if(name==='c0.lua'||[monster,token,variant].some(code=>name===`c${code}.lua`))return '';
  if(name===`c${limiter}.lua`)return `local s,id=GetID()
   function s.initial_effect(c)
    local e=Effect.CreateEffect(c)
    e:SetType(EFFECT_TYPE_FIELD)
    e:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
    e:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
    e:SetRange(LOCATION_SZONE)
    e:SetTargetRange(1,0)
    e:SetTarget(function(e,tc) return tc:IsType(TYPE_TOKEN) and tc:IsAttribute(${restriction}) end)
    c:RegisterEffect(e)
   end`;
  if(name===`c${destroyer}.lua`)return `local s,id=GetID()
   function s.initial_effect(c)
    local e=Effect.CreateEffect(c)
    e:SetType(EFFECT_TYPE_ACTIVATE)
    e:SetCode(EVENT_FREE_CHAIN)
    e:SetOperation(function(e,tp)
     local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${monster})
     assert(tc and Duel.Destroy(tc,REASON_EFFECT)==1)
    end)
    c:RegisterEffect(e)
   end`;
  const file=[name===`c${boss}.lua`&&process.env.CCG_AZRYNIOR_OVERLAY&&path.join(process.env.CCG_AZRYNIOR_OVERLAY,name),
   process.env.CCG_OMEGA_SCRIPTS&&path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(CUSTOM,name),path.join(OMEGA,name)]
   .find(file=>file&&fs.existsSync(file));
  assert(file,name);
  return fs.readFileSync(file,'utf8');
 };
 const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
  cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let turn=0,activated=false,offered=false,done=false;
 try{
  for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
  const add=(code,location,sequence=0)=>core.duelNewCard(duel,{team:0,duelist:0,code,controller:0,location,sequence,position:P.FACEUP_ATTACK});
  add(boss,L.MZONE);
  add(monster,L.MZONE,1);
  add(destroyer,L.HAND);
  if(restriction)add(limiter,L.SZONE);
  core.startDuel(duel);
  const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
  for(let i=0;i<150&&!done;i++){
   const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
   trace.push(...messages);
   turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
   assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
   assert(state!==S.END,'Duel ended');
   if(state!==S.WAITING)continue;
   const p=messages.at(-1);
   if(p.type===M.SELECT_IDLECMD){
    if(turn>=2){
     assert(trace.some(m=>m.type===M.MOVE&&m.card===monster&&m.from.location===L.MZONE&&m.to.location===L.GRAVE),'Actual destruction enabled End Phase trigger');
     assert.equal(offered,restriction!==32,'Token trigger availability');
     const tokens=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTRIBUTE|Q.LEVEL|Q.RACE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE})
      .filter(c=>[token,variant].includes(c?.code));
     assert.equal(tokens.length,restriction===32?0:1,'Actual DARK Token count');
     for(const c of tokens)assert.deepEqual([c.attribute,c.level,BigInt(c.race),c.attack,c.defense],[32,1,0x80000000n,0,0]);
     done=true;continue;
    }
    if(!activated){
     const index=p.activates.findIndex(c=>c.code===destroyer);
     assert(index>=0);
     activated=true;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
    }else respond(R.SELECT_IDLECMD,{action:A.TO_EP});
   }else if(p.type===M.SELECT_EFFECTYN){
    offered=true;
    respond(R.SELECT_EFFECTYN,{yes:true});
   }else if(p.type===M.SELECT_CHAIN){
    const index=turn===1&&!offered?p.selects.findIndex(c=>c.code===boss):-1;
    if(index>=0)offered=true;
    respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
   }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
   else if(p.type===M.SELECT_PLACE){
    const monsterZone=(p.field_mask&0x1f)!==0x1f;
    const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((monsterZone?0:8)+i)))===0);
    respond(R.SELECT_PLACE,{places:[{player:p.player,location:monsterZone?L.MZONE:L.SZONE,sequence}]});
   }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
  }
  assert(done,'Step limit');
 }finally{core.destroyDuel(duel);}
 console.log(`PASS Dysmandr attribute restriction ${restriction}`);
}main().catch(e=>{console.error(e);process.exitCode=1});
