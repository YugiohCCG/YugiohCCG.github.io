'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const fall=process.argv.includes('--fall');
const birth=fall?224751741:239245471, azrynior=fall?223512283:245099829, dragon=900009661, spell=900009662, attacker=900009663, response=900009664;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const remover=(own,banish)=>`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,${own?'tp':'1-tp'},LOCATION_MZONE,0,nil,${azrynior})
  assert(tc and ${banish?'Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)':'Duel.Destroy(tc,REASON_EFFECT)'}==1)
 end)
 c:RegisterEffect(e)
end`;
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const perCopy=process.argv.includes('--per-copy-limit');
 const scenarios=[
  {name:'Opponent removal without Dragon'},
  {name:'Opponent battle destruction',battle:true,dragon:fall,shuffle:fall},
  {name:'Shuffle LIGHT Dragon from GY',dragon:true,shuffle:true},
  {name:'Shuffle DARK Dragon from banishment',dragon:true,shuffle:true,dark:true},
  {name:'Decline the optional Dragon shuffle',dragon:true},
  {name:'Face-down banished Dragon cannot be chosen',dragon:true,dark:true,hiddenDragon:true},
  {name:'Wrong race cannot be chosen',dragon:true,wrong:true},
  {name:'Own effect removal does not trigger',own:true},
  {name:'Face-down Azrynior does not trigger',hidden:true},
  {name:'Shared recovery limit and reset',shared:true},
 ];
 if(process.argv.includes('--redirect'))scenarios.splice(0,scenarios.length,
  {name:'Legal recovery with Dragon shuffle',dragon:true,shuffle:true},
  {name:'Recovery redirected to Deck after Dragon shuffle',dragon:true,shuffle:true,redirect:true});
 if(process.argv.includes('--interrupt'))scenarios.splice(0,scenarios.length,
  {name:'Chain moves the recovering Spell out of the GY',dragon:true,shuffle:true,interrupt:true});
 if(process.argv.includes('--leave-banish'))scenarios.splice(0,scenarios.length,
  {name:'Opponent banishes named monster',banish:true,dragon:fall,shuffle:fall},
  {name:'Own effect banishes named monster',banish:true,own:true,dragon:fall});
 const faceDownProbe=process.argv.includes('--face-down-eligible');
 if(faceDownProbe)scenarios.splice(0,scenarios.length,
  {name:'Opponent destroys face-down named monster',hidden:true,dragon:fall,shuffle:fall},
  {name:'Opponent destroys face-up named monster',dragon:fall,shuffle:fall});
 const results=[];
 for(const scenario of scenarios.filter(s=>!fall||s.name!=='Decline the optional Dragon shuffle')){
  const trace=[],logs=[];
  const player=scenario.own?0:1;
  const base={alias:0,setcodes:[],type:33,level:2,attribute:16,race:8192n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[birth,candidateCard(birth)],[azrynior,candidateCard(azrynior)],
   [dragon,{...base,code:dragon,race:scenario.wrong?1n:base.race,attribute:scenario.dark?32:16}],
   [spell,{...base,code:spell,type:2}],[attacker,{...base,code:attacker}],[response,{...base,code:response,type:0x10002}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${response}.lua`)return `local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_CHAINING)
 e:SetCondition(function(e,tp,eg,ep,ev,re) return re:GetHandler():IsCode(${birth}) end)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,1-tp,LOCATION_GRAVE,0,nil,${birth})
  assert(tc and Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)==1)
 end)
 c:RegisterEffect(e)
end`;
   if(name===`c${spell}.lua`)return remover(scenario.own,scenario.banish);
   if([dragon,azrynior,attacker].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_FACE_DOWN_OVERLAY,process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   let lua=fs.readFileSync(file,'utf8');
   if(scenario.redirect&&name===`c${birth}.lua`)lua=lua.replace('function s.initial_effect(c)',`function s.initial_effect(c)
 local redirect=Effect.CreateEffect(c)
 redirect:SetType(EFFECT_TYPE_SINGLE)
 redirect:SetCode(EFFECT_TO_HAND_REDIRECT)
 redirect:SetValue(LOCATION_DECK)
 c:RegisterEffect(redirect)`);
   return perCopy&&name===`c${birth}.lua`?lua.replace('e2:SetCountLimit(1,id)','e2:SetCountLimit(1)'):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attempts=0,turn=0,shufflePrompts=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   if(fall)assert(core.loadScript(duel,'fall-fusion-attribute-compat.lua','if not Card.IsFusionAttribute then Card.IsFusionAttribute=Card.IsAttribute end'));
   const add=(code,location,team=0,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(birth,L.GRAVE);
   if(scenario.interrupt)add(response,L.SZONE,1,0,P.FACEDOWN_DEFENSE);
   add(azrynior,L.MZONE,0,0,scenario.hidden?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   if(scenario.battle)add(attacker,L.MZONE,1);else add(spell,L.HAND,player);
   const dragonOrigin=scenario.dark?L.REMOVED:L.GRAVE;
   if(scenario.dragon)add(dragon,dragonOrigin,0,0,scenario.hiddenDragon?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   if(scenario.shared){
    for(let i=1;i<3;i++){add(birth,L.GRAVE);add(azrynior,L.MZONE,0,i);add(spell,L.HAND,player);}
    if(fall)for(let i=0;i<3;i++)add(dragon,L.GRAVE);
   }
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<250&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==player){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(scenario.battle){respond(R.SELECT_IDLECMD,{action:A.TO_BP});continue;}
     if(attempts){
      const removed=trace.filter(m=>m.type===M.MOVE&&m.card===azrynior&&m.from.location===L.MZONE&&m.to.location===(scenario.banish?L.REMOVED:L.GRAVE));
      assert.equal(removed.length,attempts,'Actual named monster removal');
      const moved=trace.filter(m=>m.type===M.MOVE&&m.card===birth&&m.from.location===L.GRAVE&&m.to.location===L.HAND);
      const redirected=trace.filter(m=>m.type===M.MOVE&&m.card===birth&&m.from.location===L.GRAVE&&m.to.location===L.DECK);
      const legalDragon=scenario.dragon&&!scenario.hiddenDragon&&!scenario.wrong;
      const expected=scenario.shared?(attempts===3?2:1):scenario.own||(scenario.hidden&&!faceDownProbe)||(fall&&!legalDragon)?0:1;
      assert.equal(moved.length,(scenario.redirect||scenario.interrupt)?0:expected,'Recovery count');
      if(scenario.redirect)assert.equal(redirected.length,1,'Actual redirected Deck receipt');
      const interrupted=trace.filter(m=>m.type===M.MOVE&&m.card===birth&&m.from.location===L.GRAVE&&m.to.location===L.REMOVED);
      if(scenario.interrupt){
       assert.equal(interrupted.length,1,'Actual banishment before resolution');
       assert(trace.some(m=>m.type===M.CHAINING&&m.code===response),'Actual chained response');
      }
      const reveals=trace.filter(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===birth));
      assert.equal(reveals.length,(scenario.redirect||scenario.interrupt)?0:expected,'Recovery reveal count');
      const shuffles=trace.filter(m=>m.type===M.MOVE&&m.card===dragon&&m.from.location===dragonOrigin&&m.to.location===L.DECK);
      assert.equal(shuffles.length,fall?expected:scenario.shuffle?1:0,'Dragon shuffle count');
      for(let i=0;i<shuffles.length;i++)assert(trace.indexOf(shuffles[i])<trace.indexOf((scenario.redirect?redirected:scenario.interrupt?interrupted:moved)[i]),'Shuffle is paid before recovery');
      assert.equal(shufflePrompts,!fall&&legalDragon?1:0);
      if(!scenario.shared||attempts===3){done=true;continue;}
      if(attempts===2&&turn===2){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     }
     const index=p.activates.findIndex(c=>c.code===spell);
     assert(index>=0,'Removal fixture available');
     attempts++;
     respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});
    }else if(p.type===M.SELECT_BATTLECMD){
     if(attempts){
      assert(trace.some(m=>m.type===M.MOVE&&m.card===azrynior&&m.from.location===L.MZONE&&m.to.location===L.GRAVE),'Actual battle destruction');
      assert(trace.some(m=>m.type===M.MOVE&&m.card===birth&&m.from.location===L.GRAVE&&m.to.location===L.HAND),'Battle destruction recovers the spell');
      if(fall)assert(trace.some(m=>m.type===M.MOVE&&m.card===dragon&&m.from.location===L.GRAVE&&m.to.location===L.DECK));
      done=true;continue;
     }
     const index=p.attacks.findIndex(c=>c.code===attacker);
     assert(index>=0,'Battle fixture can attack');
     attempts++;
     respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
    }else if(p.type===M.SELECT_EFFECTYN){
     respond(R.SELECT_EFFECTYN,{yes:true});
    }else if(p.type===M.SELECT_YESNO){
     shufflePrompts++;
     respond(R.SELECT_YESNO,{yes:Boolean(scenario.shuffle)});
    }else if(p.type===M.SELECT_CHAIN){
     const index=p.selects.findIndex(c=>c.code===birth||(scenario.interrupt&&c.code===response));
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===dragon||(scenario.battle&&c.code===azrynior));
     assert(index>=0,'Eligible Dragon is selectable');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario:scenario.name,failure,trace,logs});
  console.log(failure?`FAIL ${scenario.name}: ${failure}`:`PASS ${scenario.name}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/'+(fall?'fall-gy-recovery':'birth-gy-recovery')+(perCopy?'-per-copy':'')+(process.argv.includes('--redirect')?'-redirect':'')+(process.argv.includes('--interrupt')?'-interrupt':'')+(process.argv.includes('--leave-banish')?'-leave-banish':'')+(faceDownProbe?(process.env.CCG_FACE_DOWN_LABEL||'-face-down'):'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
