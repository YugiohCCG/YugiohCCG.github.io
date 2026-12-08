'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{candidateCard}=require('./fresh_installed_card.cjs');
const ROOT=path.resolve(__dirname,'..'),CUSTOM=path.join(ROOT,'public/CCG Downloads/CCG_Scripts'),OMEGA=path.join(ROOT,'tmp/omega_scripts');
async function main(){
 const mod=await require('./fresh_corrected_card_data_transport.cjs').loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const restoration=236239443, boss=245099829, token=240299293, variant=process.argv.includes("--database-token")?240299294:900004407;
 const victim=900004402, destroyer=900004405, other=900004408, stale=900004409;
 const scenario=process.argv.find(a=>a.startsWith("--match="))?.slice(8);
 const interrupt=process.argv.find(a=>a.startsWith("--interrupt="))?.slice(12),responder=900004410;
 const zone=process.argv.find(a=>a.startsWith("--zone="))?.slice(7),filler=900004411;
 const battle=process.argv.includes("--battle-only")||process.argv.includes("--battle-match"),battleOnly=process.argv.includes("--battle-only"),attacker=900004412;
 const oneAtTime=process.argv.includes("--one-at-time");
 const edge=process.argv.find(a=>a.startsWith("--edge="))?.slice(7);
 const negative=(oneAtTime&&!!scenario)||battleOnly||["expired","no-support","no-token","own-effect","not-destroyed"].includes(edge)||(zone==="full"&&!!scenario),activePlayer=edge==="own-effect"?0:1;
 const alias=process.argv.includes('--alias-fixture')||process.argv.includes('--database-token');
 const shared=process.argv.includes("--shared-limit"),perCopy=process.argv.includes("--per-copy-control");
 const compat=process.argv.includes('--cost-check-compat');
 const logs=[],trace=[];
 const base={alias:0,setcodes:[],type:17,level:2,attribute:16,race:8192n,attack:100,defense:200,lscale:0,rscale:0,link_marker:0};
 const cards=new Map([[restoration,candidateCard(restoration)],[boss,candidateCard(boss)],[token,candidateCard(token)],
  [variant,process.argv.includes("--database-token")?candidateCard(variant):{...candidateCard(token),code:variant,alias:token,attribute:32}],[victim,{...base,code:victim}],
  [destroyer,{...base,code:destroyer,type:2}]]);
 if(scenario){
  const second={...base,code:other,level:3,attribute:32,race:1n,attack:300,defense:400};
  const prop={race:'race',attribute:'attribute',level:'level',attack:'attack',defense:'defense'}[scenario];
  if(prop)second[prop]=base[prop];
  cards.set(other,second);cards.set(stale,{...base,code:stale});
 }
 if(battle)cards.set(attacker,{...base,code:attacker,attack:1000});
 if(zone)cards.set(filler,{...base,code:filler});
 if(interrupt)cards.set(responder,{...base,code:responder,type:0x10002});
 const reader=name=>{
  if(name==='c0.lua'||[victim,other,stale,filler,attacker,token,variant].some(code=>name===`c${code}.lua`))return '';
  if(name===`c${boss}.lua`)return `local s,id=GetID() function s.initial_effect(c) ${oneAtTime?'local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_FIELD) e:SetCode(59822133) e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetRange(LOCATION_MZONE) e:SetTargetRange(1,0) c:RegisterEffect(e)':''} end`;
  if(name===`c${responder}.lua`)return `local s,id=GetID() function s.initial_effect(c)
   local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN)
   e:SetOperation(function(e,tp)
    local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,${interrupt==='target'||interrupt==='matchremove'?'LOCATION_GRAVE':'LOCATION_ONFIELD'},0,nil,${interrupt==='target'?victim:interrupt==='handler'?restoration:interrupt==='matchremove'?other:boss})
    assert(tc and ${interrupt==='target'||interrupt==='matchremove'?'Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)':'Duel.SendtoGrave(tc,REASON_EFFECT)'}==1)
   end) c:RegisterEffect(e) end`;
  if(name===`c${destroyer}.lua`)return `local s,id=GetID()
   function s.initial_effect(c)
    local e=Effect.CreateEffect(c)
    e:SetType(EFFECT_TYPE_ACTIVATE)
    e:SetCode(EVENT_FREE_CHAIN)
    e:SetOperation(function(e,tp)
     local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_MZONE,0,nil,${victim})
     ${shared?'if not tc then tc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_GRAVE,0,nil,'+victim+') assert(tc and Duel.SpecialSummon(tc,0,0,0,false,false,POS_FACEUP)==1) end':''}
     assert(tc) local g=Group.FromCards(tc) ${scenario&&!battle?'g:AddCard(Duel.GetFirstMatchingCard(Card.IsCode,tp,0,LOCATION_MZONE,nil,'+other+'))':''} assert(${edge==='not-destroyed'?'Duel.SendtoGrave':'Duel.Destroy'}(g,REASON_EFFECT)==${scenario&&!battle?2:1})
     ${zone?'while Duel.GetLocationCount(0,LOCATION_MZONE)>'+ (zone==='full'?0:1)+' do local fc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_DECK,0,nil,'+filler+') assert(fc and Duel.SpecialSummon(fc,0,0,0,false,false,POS_FACEUP)==1) end':''}
    end)
    c:RegisterEffect(e)
   end`;
  const file=[process.env.CCG_OMEGA_SCRIPTS&&path.join(process.env.CCG_OMEGA_SCRIPTS,name),path.join(CUSTOM,name),path.join(OMEGA,name)]
   .find(file=>file&&fs.existsSync(file));
  assert(file,name);
  const lua=fs.readFileSync(file,'utf8');return perCopy&&name===`c${restoration}.lua`?lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)'):lua;
 };
 const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
 const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
  cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
 let attempted=false,recovered=false,done=false,turn=0,attempts=0,recoveryCount=0,interrupted=false,battleDeclared=false,offeredBeforeExpiry=false;
 try{
  for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
  if(compat)assert(core.loadScript(duel,'restoration-cost-check-compat.lua','if not Effect.IsCostChecked then Effect.IsCostChecked=function() return false end end'));
  const add=(code,location,team=0,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
  const paid=alias?variant:token;
  add(restoration,L.SZONE);
  if(edge!=="no-support")add(boss,L.MZONE);
  if(edge!=="no-token")add(paid,L.MZONE,0,1);
  add(victim,L.MZONE,0,2);
  if(scenario){add(other,L.MZONE,0,3);add(stale,L.GRAVE);}
  add(destroyer,L.HAND,activePlayer);
  if(shared){add(restoration,L.SZONE,0,1);add(token,L.MZONE,0,3);add(destroyer,L.HAND,1);add(destroyer,L.HAND,1);}
  if(interrupt)add(responder,L.HAND,1);
  if(battle)add(attacker,L.MZONE,1);
  if(zone)for(let i=0;i<5;i++)add(filler,L.DECK);
  core.startDuel(duel);
  const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
  for(let i=0;i<150&&!done;i++){
   const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
   trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
   assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
   assert(state!==S.END,'Duel ended');
   if(state!==S.WAITING)continue;
   const p=messages.at(-1);
   if(p.type===M.SELECT_IDLECMD){
    if(p.player!==activePlayer){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
    if(battle&&!battleDeclared){respond(R.SELECT_IDLECMD,{action:A.TO_BP});continue;}
    if(battleOnly)attempted=true;
    if(shared){
     if(attempts===1||attempts===2){
      assert.equal(recoveryCount,1,'Two copies share the effect cap');
      if(attempts===2&&turn===2){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     }
     if(attempts===3){
      assert.equal(recoveryCount,2,'Effect cap resets on next opponent turn');
      const moves=trace.filter(m=>m.type===M.MOVE);
      assert.equal(moves.filter(m=>m.card===token&&m.from.location===L.MZONE&&m.to.location===0).length,2,'Two actual Tribute costs');
      assert.equal(moves.filter(m=>m.card===victim&&m.from.location===L.GRAVE&&m.to.location===L.MZONE).length,3,'Two actual effect revivals and neutral fixture revival before third destruction');
      done=true;continue;
     }
     const index=p.activates.findIndex(c=>c.code===destroyer);assert(index>=0,'Actual repeated destruction');
     attempts++;attempted=true;recovered=false;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
    }
    if(!attempted){
     const index=p.activates.findIndex(c=>c.code===destroyer);
     assert(index>=0);
     attempted=true;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
    }
    if(edge==='expired'&&turn===2){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
    if(edge==='expired')assert(offeredBeforeExpiry,'Eligible in destruction turn before expiry');
    if(negative){assert(!recovered,'Ineligible Restoration not offered');assert(trace.some(m=>m.type===M.MOVE&&m.card===victim&&m.to.location===L.GRAVE),'Actual removal occurred');done=true;continue;}
    assert(recovered,'Restoration offered after enemy destruction');
    const moves=trace.filter(m=>m.type===M.MOVE);
    assert(moves.some(m=>m.card===paid&&m.from.location===L.MZONE&&m.to.location===0),'Token was Tributed');
    assert.equal(moves.some(m=>m.card===victim&&m.from.location===L.GRAVE&&m.to.location===L.MZONE),!['target','handler'].includes(interrupt),'Target revival after interruption');if(interrupt)assert(interrupted,'Actual chained interruption');
    if(scenario){
     assert(moves.some(m=>m.card===other&&m.from.location===L.MZONE&&m.to.location===L.GRAVE),'Other monster actually destroyed');
     assert.equal(moves.some(m=>m.card===other&&m.from.location===L.GRAVE&&m.to.location===L.MZONE),scenario!=='none'&&interrupt!=='matchremove','Matching monster revival');
     assert(!moves.some(m=>m.card===stale&&m.from.location===L.GRAVE&&m.to.location===L.MZONE),'Old GY monster excluded');
    }
    done=true;
   }else if(p.type===M.SELECT_BATTLECMD){
    if(!battleDeclared){const index=p.attacks.findIndex(c=>c.code===attacker);assert(index>=0);battleDeclared=true;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});}
    else respond(R.SELECT_BATTLECMD,{action:B.TO_M2});
   }else if(p.type===M.SELECT_CHAIN){
    let index=attempted&&!recovered&&trace.some(m=>m.type===M.MOVE&&m.card===victim&&m.to.location===L.GRAVE)
     ?p.selects.findIndex(c=>c.code===restoration):-1;
    if(index>=0&&edge==='expired'&&turn===2){offeredBeforeExpiry=true;index=-1;}
    if(index>=0){recovered=true;recoveryCount++;}
    else if(interrupt&&recovered&&!interrupted){index=p.selects.findIndex(c=>c.code===responder);if(index>=0)interrupted=true;}
    respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
   }else if(p.type===M.SELECT_CARD){
    const battleTarget=battleOnly?victim:other;const index=battle&&p.selects.some(c=>c.code===battleTarget&&c.controller===0&&c.location===L.MZONE)?p.selects.findIndex(c=>c.code===battleTarget):p.selects.findIndex(c=>[paid,token,victim].includes(c.code));
    assert(index>=0,'Token or recovery target can be selected');
    respond(R.SELECT_CARD,{indicies:[index]});
   }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
   else if(p.type===M.SELECT_PLACE){
    const monsterZone=(p.field_mask&0x1f)!==0x1f;
    const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((monsterZone?0:8)+i)))===0);
    respond(R.SELECT_PLACE,{places:[{player:p.player,location:monsterZone?L.MZONE:L.SZONE,sequence}]});
   }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
  }
  assert(done,'Step limit');
 }finally{
  core.destroyDuel(duel);
  fs.writeFileSync(path.join(ROOT,'output/fresh-ccg-september/restoration-token-'+(alias?'alias':'original')+(compat?'-compat':'')+(scenario?'-'+scenario:'')+(edge?'-'+edge:'')+(oneAtTime?'-one-at-time':'')+(battle?(battleOnly?'-battle-only':'-battle-match'):'')+(zone?'-zone-'+zone:'')+(interrupt?'-interrupt-'+interrupt:'')+(shared?'-shared':'')+(perCopy?'-per-copy':'')+'.json'),
   JSON.stringify({trace,logs},(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 }
 console.log(`PASS Restoration ${shared?'shared-limit/reset':(battle?(battleOnly?'battle-only':'battle-match'):null)||zone||interrupt||edge||scenario||'single'} with ${alias?(process.argv.includes('--database-token')?'database DARK alias':'synthetic DARK alias'):'original'} Token`);
}main().catch(e=>{console.error(e);process.exitCode=1});
