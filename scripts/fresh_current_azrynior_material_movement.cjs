'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_installed_card.cjs');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const boss=Number(process.argv[2]||239245471), ally=boss===239245471?245099829:223512283, top=900004402, filler=900004403, token=240299293, mode=process.argv[3]||'current';
 const link=900004404, clear=900004405, checkLink=mode.startsWith('token-link');
 const hand=mode==='hand', rank=mode==='rank';
 const tokenVariant=process.argv.includes("--database-token")?240299294:900004407;
 const restriction=mode==='block-light'?16:mode==='block-dark'?32:0, restrictionCard=900004406;
 for(const scenario of (checkLink||hand||rank||restriction?['normal']:['normal','replace','redirect'])){
  const logs=[],base={alias:0,setcodes:[0x67ee],type:17,level:9,attribute:16,race:8192n,attack:100,defense:200,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[token,candidateCard(token)],[tokenVariant,process.argv.includes("--database-token")?candidateCard(tokenVariant):{...candidateCard(token),code:tokenVariant,alias:token,attribute:32}],[boss,candidateCard(boss)],[ally,candidateCard(ally)],[top,{...base,code:top,type:rank?0x800021:base.type}],[filler,{...base,code:filler}],[link,{...base,code:link,type:0x4000021,level:1,link_marker:1}],[clear,{...base,code:clear,type:2}],[restrictionCard,{...base,code:restrictionCard,type:0x20002}]]);
  const reader=name=>{
   if(name==='c'+token+'.lua'||name==='c'+tokenVariant+'.lua'||name==='c0.lua'||name==='c'+filler+'.lua')return '';
   if(name==='c'+top+'.lua')return scenario==='normal'?'local s,id=GetID() function s.initial_effect(c) end':scenario==='replace'?
    'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(EFFECT_SEND_REPLACE) e:SetRange(LOCATION_MZONE) e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) return eg:IsContains(e:GetHandler()) and e:GetHandler():IsReason(REASON_FUSION) end) e:SetValue(function(e,tc) return tc==e:GetHandler() end) c:RegisterEffect(e) end':
    'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_LEAVE_FIELD_REDIRECT) e:SetProperty(EFFECT_FLAG_CANNOT_DISABLE) e:SetValue(LOCATION_REMOVED) c:RegisterEffect(e) end';
   if(name==='c'+restrictionCard+'.lua')return `local s,id=GetID() function s.initial_effect(c)
    local e=Effect.CreateEffect(c)
    e:SetType(EFFECT_TYPE_FIELD)
    e:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
    e:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
    e:SetRange(LOCATION_SZONE)
    e:SetTargetRange(1,0)
    e:SetTarget(function(e,tc) return tc:IsType(TYPE_TOKEN) and tc:IsAttribute(${restriction}) end)
    c:RegisterEffect(e)
   end`;
   if(name==='c'+clear+'.lua')return `local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp)
    local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,${ally})
    assert(tc and Duel.SendtoGrave(tc,REASON_EFFECT)==1)
   end) c:RegisterEffect(e) end`;
   if(name==='c'+link+'.lua')return `local s,id=GetID() function s.initial_effect(c) c:EnableReviveLimit() aux.AddLinkProcedure(c,function(tc) return tc:IsCode(${token}) end,1,1) end`;
   const file=[name==='c'+boss+'.lua'&&process.env.CCG_AZRYNIOR_OVERLAY&&path.join(process.env.CCG_AZRYNIOR_OVERLAY,name),process.env.CCG_OMEGA_SCRIPTS&&path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(CUSTOM,name),path.join(OMEGA,name)].find(f=>f&&fs.existsSync(f));assert(file,name);
   if(name==='c'+boss+'.lua'&&mode==='before'){
    return fs.readFileSync(path.join(ROOT,'output/fresh-ccg-september/azrynior-material-movement-before-repair',name),'utf8');
   }
   const lua=fs.readFileSync(file,'utf8');
   if(name==='c'+boss+'.lua'&&mode==='token-link-unlocked')return lua.replace('token:RegisterEffect(e1)','');
   return name==='c'+boss+'.lua'&&mode==='candidate'?lua.replace('Duel.SendtoGrave(mat,REASON_EFFECT+REASON_MATERIAL+REASON_FUSION)','if Duel.SendtoGrave(mat,REASON_EFFECT+REASON_MATERIAL+REASON_FUSION)~=#mat then return end'):lua;
  };
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},team2:{startingLP:8000,startingDrawCount:0,drawCountPerTurn:0},cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let activated=false,clearing=false,done=false;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])core.loadScript(duel,name,reader(name));
   const add=(code,location,player=0)=>core.duelNewCard(duel,{team:player,duelist:0,code,controller:player,location,sequence:0,position:P.FACEUP_ATTACK});
   core.loadScript(duel,'empty-mandatory.lua','aux.MustMaterialCheck=function() return true end');
   if(boss===224751741)core.loadScript(duel,'neutral-dragon-attribute.lua','Card.IsFusionAttribute=function(c,a) assert(c:IsCode(900004402)) return c:IsAttribute(a) end');
   add(boss,L.HAND);
   core.duelNewCard(duel,{team:0,duelist:0,code:top,controller:0,location:hand?L.HAND:L.MZONE,sequence:hand?0:2,position:P.FACEUP_ATTACK});
   
   add(ally,L.EXTRA);
   if(restriction)add(restrictionCard,L.SZONE);
   if(checkLink){
    core.loadScript(duel,'retained-token-link-compat.lua','if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Card.IsLinkType then Card.IsLinkType=Card.IsType end');
    core.duelNewCard(duel,{team:0,duelist:0,code:token,controller:0,location:L.MZONE,sequence:4,position:P.FACEUP_ATTACK});
    add(link,L.EXTRA);add(clear,L.HAND);
   }for(const player of [0,1])for(let i=0;i<8;i++)add(filler,L.DECK,player);
   core.startDuel(duel);
   const query=location=>core.duelQueryLocation(duel,{flags:Q.CODE|Q.REASON|Q.POSITION,controller:0,location}).filter(Boolean);
   for(let step=0;step<100&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    if(logs.some(x=>x.type===0))throw Error(logs.map(x=>x.message).join('; '));if(state===S.END)throw Error('Duel ended');if(state!==S.WAITING)continue;const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(!activated){if(restriction===(boss===224751741?32:16)){
      assert(!p.activates.some(c=>c.code===boss),'Matching Token restriction prevents activation');
      console.log(JSON.stringify({boss,mode,blocked:true}));done=true;continue;
     }
     if(checkLink)assert(p.special_summons.some(c=>c.code===link),'Original Token is legal Link Material');const index=p.activates.findIndex(x=>x.code===boss);assert(index>=0,'Fusion activation available');activated=true;core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;}
     const locations=Object.fromEntries([L.MZONE,L.GRAVE,L.REMOVED].map(location=>[location,query(location).map(x=>x.code)]));
     assert.equal(locations[L.MZONE].includes(ally),!clearing&&(scenario!=='replace'||mode==='before'),'Fusion outcome');
     assert.equal(locations[L.MZONE].includes(top),scenario==='replace','Retained material');
     assert.equal(locations[L.GRAVE].includes(top),scenario==='normal','Graveyard material');
     assert.equal(locations[L.REMOVED].includes(top),scenario==='redirect','Redirected material');
     if(checkLink){
      const retained=core.duelQueryLocation(duel,{flags:Q.CODE|Q.LEVEL|Q.ATTRIBUTE|Q.RACE|Q.ATTACK|Q.DEFENSE,controller:0,location:L.MZONE}).filter(c=>[token,tokenVariant].includes(c?.code));
      assert.equal(retained.length,1,'New Token remains after using old Token as Fusion material');
      assert.deepEqual([retained[0].level,retained[0].attribute,BigInt(retained[0].race),retained[0].attack,retained[0].defense],[1,boss===224751741?32:16,0x80000000n,0,0]);
      if(!clearing){
       const index=p.activates.findIndex(c=>c.code===clear);
       assert(index>=0);
       clearing=true;
       core.duelSetResponse(duel,{type:R.SELECT_IDLECMD,action:A.SELECT_ACTIVATE,index});continue;
      }
      assert.equal(p.special_summons.some(c=>c.code===link),mode==='token-link-unlocked','New Token Link restriction');
     }else assert(!locations[L.MZONE].some(code=>[token,tokenVariant].includes(code)),'Token consumed');
     console.log(JSON.stringify({boss,scenario,mode,locations}));done=true;
    }else if(p.type===M.SELECT_CHAIN){core.duelSetResponse(duel,{type:R.SELECT_CHAIN,index:p.forced?0:null});}
    else if(p.type===M.SELECT_CARD){core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:p.selects.map((_,i)=>i).slice(0,p.min)});}
    else if(p.type===M.SELECT_UNSELECT_CARD){
     const old=checkLink?p.select_cards.findIndex(c=>c.code===token&&c.sequence===4):-1;
     core.duelSetResponse(duel,{type:R.SELECT_UNSELECT_CARD,index:p.can_finish?null:old>=0?old:0});
    }
    else if(p.type===M.SELECT_YESNO)core.duelSetResponse(duel,{type:R.SELECT_YESNO,yes:false});
    else if(p.type===M.SELECT_POSITION)core.duelSetResponse(duel,{type:R.SELECT_POSITION,position:P.FACEUP_ATTACK});
    else if(p.type===M.SELECT_EFFECTYN)core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:false});
    else if(p.type===M.SELECT_PLACE){let location=L.MZONE,sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<i))===0);if(sequence===undefined){location=L.SZONE;sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);}assert(sequence!==undefined);core.duelSetResponse(duel,{type:R.SELECT_PLACE,places:[{player:0,location,sequence}]});}
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }assert(done);
  }finally{core.destroyDuel(duel);}
 }
}main().catch(e=>{console.error(e);process.exitCode=1});
