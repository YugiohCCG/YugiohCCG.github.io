'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const root=path.resolve(__dirname,'..');
const ousia=240299292, token=240299293, helper=900009601, filler=900009602;
const archegoni=process.argv.includes('--archegoni');
const link=archegoni?245400676:241543138, recover=900009603;
const linkMode=archegoni||process.argv.includes('--link');
const beginningMode=process.argv.includes('--beginning');
const astralTokenMode=process.argv.includes('--astral-token');
const astral=232706629;
const beginning=234729347, high=900009604;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const starter=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_IGNITION)
 e:SetRange(LOCATION_MZONE)
 e:SetOperation(function(e,tp)
  local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_HAND,0,nil,${ousia})
  assert(tc and Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP_ATTACK)>0)
 end)
 c:RegisterEffect(e)
end`;

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const results=[];
 for(const scenario of (astralTokenMode?['full','shared','reset']:beginningMode?['hand','grave','deck','wrong-level','wrong-set','opponent','full','shared','reset']:archegoni?['correct-token','wrong-token','monster','summon-shared','summon-reset','search-deck','search-grave','search-decline','search-no-cost','search-wrong-type','search-redirect']:linkMode?['draw-accept','draw-decline','draw-blocked','other-archetype','wrong-link','facedown','token-then-link','redirect','recovery-shared','recovery-reset']:['normal','special','decline','full','normal-special','special-normal','token-reset'])){
  const dual=scenario.startsWith('recovery-')||scenario.startsWith('summon-');
  const reset=scenario==='recovery-reset'||scenario==='summon-reset';
  const search=scenario.startsWith('search-');
  const searchCard=scenario==='search-grave'?234729347:246524183;
  const tokenReset=scenario==='token-reset';
  const beginningDouble=beginningMode&&['shared','reset'].includes(scenario);
  const trace=[],logs=[];
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[ousia,candidateCard(ousia)],[token,candidateCard(token)],
   [helper,{...base,code:helper}],[filler,{...base,code:filler}]]);
  if(astralTokenMode)cards.set(astral,candidateCard(astral));
  if(beginningMode){cards.set(beginning,candidateCard(beginning));cards.set(high,{...base,code:high,level:scenario==='wrong-level'?10:11,setcodes:scenario==='wrong-set'?[]:[0xe80d]});}
  if(search)cards.set(searchCard,{...candidateCard(searchCard),...(scenario==='search-wrong-type'?{type:33}:null)});
  if(archegoni&&scenario==='wrong-token')cards.set(filler,{...candidateCard(token),code:filler});
  if(linkMode){
   cards.set(link,{...candidateCard(link),...(scenario==='wrong-link'?{setcodes:[]}:null)});
   cards.set(recover,{...base,code:recover,setcodes:scenario==='other-archetype'?[]:[0xe80d]});
  }
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(beginningMode&&name===`c${helper}.lua`)return starter.replace(String(ousia),String(high)).replace('LOCATION_HAND',scenario==='grave'?'LOCATION_GRAVE':scenario==='deck'?'LOCATION_DECK':'LOCATION_HAND');
   if(dual&&name===`c${helper}.lua`)return starter.replace('local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_HAND,0,nil,'+ousia+')','local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,0,nil,'+link+')').replace('Duel.SpecialSummon(tc,0,tp,tp,false,false,POS_FACEUP_ATTACK)','Duel.SendtoGrave(tc,REASON_EFFECT)');
   if(name===`c${helper}.lua`)return starter;
   if(scenario==='redirect'&&name===`c${recover}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_TO_HAND_REDIRECT) e:SetValue(LOCATION_GRAVE) c:RegisterEffect(e) end';
   if(scenario==='search-redirect'&&name===`c${searchCard}.lua`)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_TO_HAND_REDIRECT) e:SetValue(LOCATION_REMOVED) c:RegisterEffect(e) end';
   if([token,filler,recover,high,...(search?[searchCard]:[])].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,process.env.CCG_BASE_SCRIPTS,path.join(root,'tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(astralTokenMode&&name===`c${astral}.lua`&&process.argv.includes('--astral-token-no-limit'))return lua.replace('e3:SetCountLimit(1)','');
   if(astralTokenMode&&name===`c${astral}.lua`&&process.argv.includes('--astral-token-no-reset'))return lua.replace('e3:SetCountLimit(1)','e3:SetCountLimit(1,id,2)');
   if(beginningMode&&name===`c${beginning}.lua`&&process.argv.includes('--beginning-no-limit'))return lua.replace('e5:SetCountLimit(1,id+100)','');
   if(beginningMode&&name===`c${beginning}.lua`&&process.argv.includes('--beginning-optional'))return lua.replace('EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_F','EFFECT_TYPE_FIELD+EFFECT_TYPE_TRIGGER_O');
   if(archegoni&&name===`c${link}.lua`&&process.argv.includes('--archegoni-no-limit'))return lua.replace('c:RegisterEffect(e0)','');
   if(archegoni&&name===`c${link}.lua`&&process.argv.includes('--archegoni-any-material'))return lua.replace('c:IsCode(TOKEN_PROTOGENIC)','true');
   if(name===`c${ousia}.lua`&&process.argv.includes('--token-no-reset'))return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1,id,2)');
   if(name===`c${ousia}.lua`&&process.argv.includes('--recovery-per-copy'))return lua.replace('e3:SetCountLimit(1,id+100)','e3:SetCountLimit(1)');
   if(name===`c${ousia}.lua`&&process.argv.includes('--recovery-no-reset'))return lua.replace('e3:SetCountLimit(1,id+100)','e3:SetCountLimit(1,id+100,2)');
   if(name===`c${ousia}.lua`&&process.argv.includes('--merge-effect-limits'))return lua.replace('e3:SetCountLimit(1,id+100)','e3:SetCountLimit(1,id)');
   if(name===`c${ousia}.lua`&&process.argv.includes('--separate-limits'))
    return lua.replace('e2:SetCode(EVENT_SPSUMMON_SUCCESS)','e2:SetCode(EVENT_SPSUMMON_SUCCESS) e2:SetCountLimit(1,id+200)');
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  const order=tokenReset?['normal','normal']:scenario.includes('-')?scenario.split('-'):[scenario==='special'?'special':'normal'];
  let step=0,offers=0,drawOffers=0,turn=0,secondLinkTurn=0,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   assert(core.loadScript(duel,'ousia-token-observer.lua',`
    local e=Effect.GlobalEffect()
    e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
    e:SetCode(EVENT_SPSUMMON_SUCCESS)
    e:SetOperation(function(e,tp,eg)
     for tc in aux.Next(eg) do
      if tc:IsCode(${token}) then
       assert(tc:IsType(TYPE_TOKEN) and tc:IsRace(0x80000000) and tc:IsAttribute(ATTRIBUTE_LIGHT)
        and tc:GetLevel()==1 and tc:GetAttack()==0 and tc:GetDefense()==0,'Printed token stats')
      end
     end
    end)
    Duel.RegisterEffect(e,0)`));
   if(linkMode)assert(core.loadScript(duel,'ousia-link-compat.lua','if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Card.IsLinkType then Card.IsLinkType=Card.IsType end'));
   if(scenario==='draw-blocked')assert(core.loadScript(duel,'ousia-no-draw-fixture.lua',`
    local e=Effect.GlobalEffect()
    e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_CANNOT_DRAW)
    e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0)
    Duel.RegisterEffect(e,0)`));
   const add=(code,location,sequence=0,position=P.FACEUP_ATTACK,team=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   if(astralTokenMode){
    add(astral,L.SZONE,1);
    if(scenario==='full')for(let i=0;i<5;i++)add(filler,L.MZONE,i);
   }else if(beginningMode){
    const team=Number(scenario==='opponent');
    const origin=scenario==='deck'?L.DECK:scenario==='grave'?L.GRAVE:L.HAND;
    add(beginning,L.SZONE,5);add(helper,L.MZONE,0,P.FACEUP_ATTACK,team);add(high,origin,0,P.FACEUP_ATTACK,team);
    if(beginningDouble)add(high,origin,1,P.FACEUP_ATTACK,team);
    if(scenario==='full')for(let i=1;i<=3;i++)add(filler,L.MZONE,i);
   }else if(archegoni){
    add(scenario==='correct-token'||dual||search?token:filler,L.MZONE);
    add(link,L.EXTRA);
    if(search){add(searchCard,scenario==='search-grave'?L.GRAVE:L.DECK);if(scenario!=='search-no-cost')add(filler,L.HAND);}
    if(dual){add(token,L.MZONE,1);add(helper,L.MZONE,2);add(link,L.EXTRA,1);}
   }else if(linkMode){
    add(ousia,scenario==='token-then-link'?L.HAND:L.MZONE);add(filler,L.MZONE,1);add(link,L.EXTRA);
    if(dual){add(ousia,L.MZONE,2);add(filler,L.MZONE,3);add(helper,L.MZONE,4);add(link,L.EXTRA,1);add(recover,L.REMOVED,1);}
    add(recover,L.REMOVED,0,scenario==='facedown'?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
    for(let i=0;i<4;i++)add(filler,L.DECK,i);
   }else for(let i=0;i<order.length;i++)add(ousia,L.HAND,i);
   if(!astralTokenMode&&!beginningMode&&!linkMode&&order.includes('special'))add(helper,L.MZONE);
   if(!astralTokenMode&&!beginningMode&&scenario==='full')for(let i=0;i<4;i++)add(filler,L.MZONE,i);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<320&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(astralTokenMode){
      const index=p.activates.findIndex(c=>c.code===astral);
      if(scenario==='full'){assert.equal(index,-1,'Full zones suppress token ignition');done=true;continue;}
      if(scenario==='reset'&&step===1&&turn<3){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
      if(step<(scenario==='reset'?2:1)){
       assert(index>=0,'Astral Cycle token ignition available');step++;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      assert.equal(index,-1,'Token ignition cannot be reused that turn');
      assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===token).length,step,'Exactly one Token per activation');
      done=true;continue;
     }
     if(beginningMode){
      if(scenario==='opponent'&&turn===1||scenario==='reset'&&step===1&&turn<3){respond(R.SELECT_IDLECMD,{action:p.to_ep?A.TO_EP:A.TO_BP});continue;}
      if(step<(beginningDouble?2:1)){
       const index=p.activates.findIndex(c=>c.code===helper);
       assert(index>=0,'Level 11 recipient can be summoned');step++;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      const expected=['deck','wrong-level','wrong-set','opponent'].includes(scenario)?0:scenario==='reset'?2:1;
      assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===high).length,step,'All fixture monsters summoned');
      assert.equal(trace.filter(m=>m.type===M.CHAINING&&m.code===beginning).length,expected,'Mandatory effect follows the printed trigger and count limit');
      assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===token).length,scenario==='full'?0:expected,'Space rechecked at resolution');
      done=true;continue;
     }
     if(linkMode){
      if(dual&&step===1){
       const index=p.activates.findIndex(c=>c.code===helper);
       assert(index>=0,'First Link can leave the Extra Monster Zone');
       step++;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
      }
      if(dual&&step===2){
       if(reset&&turn<3){respond(R.SELECT_IDLECMD,{action:p.to_ep?A.TO_EP:A.TO_BP});continue;}
       const index=p.special_summons.findIndex(c=>c.code===link);
       if(scenario==='summon-shared'){
        assert.equal(index,-1,'Second Archegoni Link Summon is blocked this turn');
        assert(trace.some(m=>m.type===M.MOVE&&m.card===link&&m.to.location===L.GRAVE),'First copy left the Extra Monster Zone');
        assert(core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:L.MZONE}).some(c=>c?.code===token),'Second printed material remains available');
        done=true;continue;
       }
       assert(index>=0,'Second Link Summon available');
       secondLinkTurn=turn;
       step++;respond(R.SELECT_IDLECMD,{action:A.SELECT_SPECIAL_SUMMON,index});continue;
      }
      if(scenario==='token-then-link'&&step===0){
       const index=p.summons.findIndex(c=>c.code===ousia);
       assert(index>=0,'Normal Summon Ousia before Link');
       step++;
       respond(R.SELECT_IDLECMD,{action:A.SELECT_SUMMON,index});continue;
      }
      if(step++===Number(scenario==='token-then-link')){
       const index=p.special_summons.findIndex(c=>c.code===link);
       if(archegoni&&['wrong-token','monster'].includes(scenario)){
        assert.equal(index,-1,'Only the printed token can be used');done=true;continue;
       }
       assert(index>=0,'Actual Link Summon available');
       respond(R.SELECT_IDLECMD,{action:A.SELECT_SPECIAL_SUMMON,index});
       continue;
      }
      const eligible=!['wrong-link','facedown'].includes(scenario),shouldOffer=['draw-accept','draw-decline','token-then-link'].includes(scenario);
      assert(trace.some(m=>m.type===M.SPSUMMONING&&m.code===link),'Real Link Summon occurred');
      if(archegoni){
       if(search){
        const eligible=!['search-no-cost','search-wrong-type'].includes(scenario),accepted=eligible&&scenario!=='search-decline';
        assert.equal(offers,Number(eligible),'Search offer follows discard and recipient legality');
        assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===filler&&m.from.location===L.HAND&&m.to.location===L.GRAVE),accepted,'Discard paid as cost');
        const moved=trace.some(m=>m.type===M.MOVE&&m.card===searchCard&&m.to.location===(scenario==='search-redirect'?L.REMOVED:L.HAND));
        assert.equal(moved,accepted,'Expected search destination');
        assert.equal(trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===searchCard)),accepted&&scenario!=='search-redirect','Reveal requires Hand receipt');
       }
       assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===link).length,reset?2:1,'Expected natural Archegoni Link Summons');
       assert(trace.some(m=>m.type===M.MOVE&&m.card===token&&m.from.location===L.MZONE),'Printed token consumed as material');
       if(reset)assert.equal(secondLinkTurn,3,'Link limit resets next own turn');
       done=true;continue;
      }
      if(dual){
       assert.equal(trace.filter(m=>m.type===M.SPSUMMONING&&m.code===link).length,2,'Two actual Link Summons');
       assert.equal(secondLinkTurn,reset?3:1,'Second Link Summon turn');
       assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===ousia&&m.from.location===L.GRAVE&&m.to.location===L.REMOVED).length,reset?2:1,'Recovery cost shares limit and resets next turn');
       assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===recover&&m.to.location===L.HAND).length,reset?2:1,'Only available recovery effects resolve');
       done=true;continue;
      }
      assert.equal(offers,Number(eligible)+Number(scenario==='token-then-link'),'Recovery trigger eligibility and independent token cap');
      assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===ousia&&m.from.location===L.GRAVE&&m.to.location===L.REMOVED),eligible,'Ousia pays banishment cost');
      assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===recover&&m.to.location===L.HAND),eligible&&scenario!=='redirect','Selected monster reaches hand');
      assert.equal(trace.some(m=>m.type===M.DRAW&&m.player===0),scenario==='draw-accept','Draw matches accepted choice');
      if(scenario==='redirect'){
       assert(trace.some(m=>m.type===M.MOVE&&m.card===recover&&m.from.location===L.REMOVED&&m.to.location===L.GRAVE),'Redirected recovery instead goes to GY');
       assert(!trace.some(m=>m.type===M.CONFIRM_CARDS&&m.cards.some(c=>c.code===recover)),'No reveal after redirect');
      }
      assert.equal(drawOffers,Number(shouldOffer),'Only a To Proto receipt produces the draw offer');
      if(scenario==='token-then-link')assert(trace.some(m=>m.type===M.SPSUMMONING&&m.code===token),'Token effect used before recovery');
      done=true;continue;
     }
     if(tokenReset&&step===1&&turn<3){respond(R.SELECT_IDLECMD,{action:p.to_ep?A.TO_EP:A.TO_BP});continue;}
     if(step<order.length){
      const special=order[step++]==='special';
      const index=(special?p.activates:p.summons).findIndex(c=>c.code===(special?helper:ousia));
      assert(index>=0,'Expected summon available');
      respond(R.SELECT_IDLECMD,{action:special?A.SELECT_ACTIVATE:A.SELECT_SUMMON,index});
     }else{
      const flags=Q.CODE;
      const field=core.duelQueryLocation(duel,{flags,controller:0,location:L.MZONE}).filter(Boolean);
      assert.equal(field.filter(c=>c.code===ousia).length,order.length,'All planned Ousia summons resolved');
      assert.equal(offers,scenario==='full'?0:tokenReset?2:1,'Token offer obeys space and shared summon-trigger limit');
      const tokens=field.filter(c=>c.code===token);
      assert.equal(tokens.length,['decline','full'].includes(scenario)?0:tokenReset?2:1,'Expected token count');
      done=true;
     }
    }else if(p.type===M.SELECT_BATTLECMD&&(reset||tokenReset||beginningMode))respond(R.SELECT_BATTLECMD,{action:mod.SelectBattleCMDAction.TO_EP});
    else if(p.type===M.SELECT_CHAIN){
     if(beginningMode){assert(!p.selects.some(c=>c.code===beginning)||p.forced,'Token trigger must be mandatory');respond(R.SELECT_CHAIN,{index:p.forced?0:null});continue;}
     const index=p.selects.findIndex(c=>c.code===(archegoni?link:ousia)&&(!archegoni||String(c.description)!==String(133400676*16+1)));
     if(index>=0)offers++;
     respond(R.SELECT_CHAIN,{index:index>=0&&!['decline','search-decline'].includes(scenario)?index:p.forced?0:null});
    }else if(p.type===M.SELECT_EFFECTYN){
     assert(!beginningMode,'Token trigger must never require acceptance');
     assert.equal(p.code,archegoni?link:ousia);
     offers++;
     respond(R.SELECT_EFFECTYN,{yes:!['decline','search-decline'].includes(scenario)});
    }else if(p.type===M.SELECT_YESNO&&linkMode){
     drawOffers++;respond(R.SELECT_YESNO,{yes:scenario==='draw-accept'});
    }else if(p.type===M.SELECT_UNSELECT_CARD&&linkMode){
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:0});
    }else if(p.type===M.SELECT_CARD&&linkMode){
     const index=p.selects.findIndex(c=>c.code===recover); respond(R.SELECT_CARD,{indicies:index>=0?[index]:p.selects.map((_,i)=>i).slice(0,p.min)});
    }else if(p.type===M.SELECT_PLACE){
     const sequence=(linkMode?[5,6,0,1,2,3,4]:[0,1,2,3,4]).find(i=>(p.field_mask&(1<<i))===0);
     respond(R.SELECT_PLACE,{places:[{player:beginningMode?p.player:0,location:L.MZONE,sequence}]});
    }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario,failure,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 const label=process.argv.includes('--separate-limits')?'-separate-limits':process.env.CCG_OUSIA_TRACE_LABEL||'';
 fs.writeFileSync(path.join(root,'output/fresh-ccg-september',(astralTokenMode?'astral-token':beginningMode?'beginning-token':archegoni?'archegoni-link':linkMode?'ousia-link':'ousia-token')+label+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
