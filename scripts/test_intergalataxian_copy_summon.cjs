'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');
const {candidateCard}=require('./fresh_installed_card.cjs');

const root=path.resolve(__dirname,'..');
const boss=259792415, neutralSpell=900009501, body=900009502, attacker=900009503, station=258934904;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const spellScript=`local s,id=GetID()
function s.initial_effect(c)
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetOperation(function(e,tp) Duel.Recover(tp,500,REASON_EFFECT) end)
 c:RegisterEffect(e)
end`;

async function main(){
 const m=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:A,SelectBattleCMDAction:B,
  OcgLocation:L,OcgPosition:P,OcgProcessResult:S,OcgQueryFlags:Q}=m;
 const core=await m.default({sync:true,print(){},printErr(){}});
 const results=[];
 for(const scenario of ['accept','decline','full-zone','wrong-set','no-summon','shared','tactics-own','tactics-opponent','end-accept','end-decline','end-damage-only','end-destroy-only','return','return-shared','quick-reset','formation-deck','formation-grave','formation-no-target','grounds-deck','grounds-grave','grounds-banished','grounds-no-station','station-copy','fusion-copy','fusion-unrestricted','end-shared-negated','membership']){
  const phaseTest=scenario.startsWith('end-')||scenario.startsWith('return');
  const negate=scenario==='end-shared-negated';
  const reset=scenario==='quick-reset';
  const tactics=scenario.startsWith('tactics-');
  const formation=scenario.startsWith('formation-');
  const grounds=scenario.startsWith('grounds-');
  const stationCopy=scenario==='station-copy';
  const fusion=scenario.startsWith('fusion-');
  const unrestricted=scenario==='fusion-unrestricted';
  const majoris=219002796;
  const actualSpell=tactics||formation||grounds||stationCopy||fusion;
  const spell=tactics?226902471:formation?239127930:grounds?250829750:stationCopy?station:fusion?245395343:neutralSpell;
  const battleTurn=scenario==='tactics-own'?1:2;
  const trace=[], logs=[];
  const base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[boss,candidateCard(boss)],[body,{...base,code:body,attack:phaseTest?2000:1000,setcodes:formation||fusion?[0x9c9]:[]}],[attacker,{...base,code:attacker,race:fusion?0x20n:1n}],[station,candidateCard(station)],
   [spell,actualSpell?candidateCard(spell):{...base,code:spell,type:2,setcodes:scenario==='wrong-set'?[]:[0x9c9]}]]);
  if(fusion)cards.set(majoris,candidateCard(majoris));
  if(scenario==='membership'&&process.argv.includes('--no-membership'))cards.get(boss).setcodes=[];
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(!actualSpell&&name===`c${spell}.lua`){
    if(scenario==='membership')return spellScript.replace('Duel.Recover(tp,500,REASON_EFFECT)',`
     local tc=Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_HAND,0,nil,${boss})
     assert(tc and tc:IsSetCard(0x9c9),'Intergalataxian is a Galactica card in hand')
     Duel.Recover(tp,500,REASON_EFFECT)`);
    return spellScript;
   }
   if(scenario==='end-damage-only'&&name===`c${attacker}.lua`)return `local s,id=GetID() function s.initial_effect(c)
    local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_SINGLE) e:SetCode(EFFECT_INDESTRUCTABLE_BATTLE) e:SetValue(1) c:RegisterEffect(e)
   end`;
   if([body,attacker].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,process.env.CCG_BASE_SCRIPTS,path.join(root,'tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   const lua=fs.readFileSync(file,'utf8');
   if(fusion&&name===`c${majoris}.lua`){
    const compatible=lua.replace('mc:IsFusionSetCard(SET_GALACTICA)','mc:IsSetCard(SET_GALACTICA)');
    return unrestricted?compatible.replace('c:RegisterEffect(e0)',''):compatible;
   }
   if(name!==`c${boss}.lua`)return lua;
   const control=process.argv[2];
   if(control==='--per-copy')return lua.replace('e1:SetCountLimit(1,id)','e1:SetCountLimit(1)');
   if(control==='--no-phase-end')return lua.replace('Duel.SkipPhase(1-tp,PHASE_BATTLE,RESET_PHASE+PHASE_BATTLE,1)','');
   if(control==='--no-destroy-trigger')return lua.replace('c:RegisterEffect(e2)','');
   if(control==='--no-damage-trigger')return lua.replace('c:RegisterEffect(e3)','');
   if(control==='--battle-per-copy')return lua.replace('e2:SetCountLimit(1,id+100)','e2:SetCountLimit(1)');
   if(control==='--no-return')return lua.replace('c:RegisterEffect(e4)','');
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:m.OcgDuelMode.MODE_MR5|(battleTurn===1?m.OcgDuelMode.ATTACK_FIRST_TURN:0n),seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  const activationTurns=[];
  let failure,turn=0,activated=false,offered=false,placementOffered=false,done=false,attacked=false,continuedBattle=false,attackCount=0;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   if(fusion)assert(core.loadScript(duel,'fusion-material-compat.lua','if not Duel.GetMustMaterial then Duel.GetMustMaterial=function() return Group.CreateGroup() end end if not Duel.CheckMustMaterial then Duel.CheckMustMaterial=function() return true end end'));
   if(grounds)assert(core.loadScript(duel,'grounds-faceup-compat.lua','if not Card.IsFaceupEx then Card.IsFaceupEx=function(c) return not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup() end end'));
   if(scenario==='end-destroy-only')assert(core.loadScript(duel,'neutral-battle-damage-lock.lua',`
    local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD) e:SetCode(EFFECT_AVOID_BATTLE_DAMAGE)
    e:SetProperty(EFFECT_FLAG_PLAYER_TARGET) e:SetTargetRange(1,0) e:SetValue(1) Duel.RegisterEffect(e,1)`));
   if(negate)assert(core.loadScript(duel,'neutral-negate-first-phase-end.lua',`
    local e=Effect.GlobalEffect()
    e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
    e:SetCode(EVENT_CHAIN_SOLVING)
    e:SetCondition(function(e,tp,eg,ep,ev,re,r,rp)
     return rp~=tp and re:GetHandler():IsCode(${boss}) and Duel.GetCurrentPhase()==PHASE_DAMAGE
    end)
    e:SetOperation(function(e,tp,eg,ep,ev)
     Duel.NegateEffect(ev)
     e:Reset()
    end)
    Duel.RegisterEffect(e,1)`));
   if(scenario==='no-summon')assert(core.loadScript(duel,'neutral-summon-lock.lua',`
    local e=Effect.GlobalEffect()
    e:SetType(EFFECT_TYPE_FIELD)
    e:SetCode(EFFECT_CANNOT_SPECIAL_SUMMON)
    e:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
    e:SetTargetRange(1,0)
    Duel.RegisterEffect(e,0)`));
   const add=(code,location,team=0,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
   if(phaseTest){
    add(boss,L.MZONE,0,1);
    if(scenario==='return-shared'||negate)add(boss,L.MZONE,0,2);

    add(body,L.MZONE);
    add(attacker,L.MZONE,1);
    add(attacker,L.MZONE,1,1);
   }else{
    add(boss,L.HAND);
    add(spell,L.DECK);
    if(fusion){add(majoris,L.EXTRA);add(body,L.REMOVED);add(attacker,L.REMOVED,0,1);}
    if(grounds&&scenario!=='grounds-no-station')add(station,scenario==='grounds-grave'?L.GRAVE:scenario==='grounds-banished'?L.REMOVED:L.DECK,0,1);
    if(scenario==='shared'||reset){add(boss,L.HAND);add(spell,L.DECK,0,1);}
    add(body,L.MZONE,1);
    if(formation&&scenario!=='formation-no-target')add(body,scenario==='formation-grave'?L.GRAVE:L.DECK,0,1);
   }
   if(scenario==='full-zone')for(let i=0;i<5;i++)add(body,L.MZONE,0,i);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let step=0;step<180&&!done;step++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(x=>x.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(phaseTest){
      if(turn===3){
       const returned=trace.findIndex(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.HAND);
       assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.HAND).length,1,'Only one copy may use the End Phase return');
       assert(returned>=0,'Mandatory opponent End Phase return resolved');
       assert.equal(trace.slice(0,returned).findLast(m=>m.type===M.NEW_PHASE)?.phase,512,'Return happened during the End Phase');
       assert.equal(offered,scenario.startsWith('end-'),'Only qualifying battle offers Battle Phase end');
       if(scenario.startsWith('end-')){
        assert.equal(continuedBattle,scenario==='end-decline'||negate,'Battle Phase continues only when declined');
        assert.equal(trace.some(m=>m.type===M.DAMAGE&&m.player===1),scenario!=='end-destroy-only','Expected battle damage path');
        assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===attacker&&m.to.location===L.GRAVE),scenario!=='end-damage-only','Expected battle destruction path');
       }
       if(negate){
        assert(trace.some(m=>m.type===M.CHAIN_DISABLED),'Neutral opponent effect negated the first phase end');
        assert.equal(attackCount,2,'Two battles checked the shared limit');
       }
       if(scenario!=='return-shared'){done=true;continue;}
      }
      if(scenario==='return-shared'&&turn===5){
       assert.equal(trace.filter(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.HAND).length,2,'Remaining copy returns next opponent End Phase');
       done=true;continue;
      }
      if(turn<3)assert(!trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.to.location===L.HAND),'No return in controller End Phase');
      respond(R.SELECT_IDLECMD,{action:turn===2&&!attacked&&!scenario.startsWith('return')?A.TO_BP:p.to_ep?A.TO_EP:A.TO_BP});
      continue;
     }
     assert(!p.activates.some(c=>c.code===boss),'Quick Effect is unavailable in Main Phase');
     respond(R.SELECT_IDLECMD,{action:turn===battleTurn||reset&&turn===3?A.TO_BP:p.to_ep?A.TO_EP:A.TO_BP});
    }else if(p.type===M.SELECT_CHAIN){
     const index=p.selects.findIndex(c=>c.code===boss);
     if(phaseTest){if(negate&&index>=0&&!p.forced){assert(!offered,'Another copy offered the Battle Phase end');offered=true;respond(R.SELECT_CHAIN,{index});}else respond(R.SELECT_CHAIN,{index:p.forced&&index>=0?index:null});continue;}
     if(index>=0){
      assert(turn===battleTurn||reset&&turn===3,'Battle Phase activation');
      assert(!activationTurns.includes(turn),'Shared activation limit');
      activationTurns.push(turn);
      activated=true;
     }
     respond(R.SELECT_CHAIN,{index:index>=0?index:p.forced?0:null});
    }else if(p.type===M.SELECT_OPTION){
     assert(tactics,'Copied Spell asks for stat direction');
     respond(R.SELECT_OPTION,{index:0});
    }else if(p.type===M.SELECT_CARD){
     if(phaseTest){const index=p.selects.findIndex(c=>c.code===body);assert(index>=0,'Strongest defender selectable');respond(R.SELECT_CARD,{indicies:[index]});continue;}
     assert([spell,...(formation?[body]:[]),...(grounds?[station]:[]),...(fusion?[majoris]:[])].includes(p.selects[0].code),'Expected copy cost or search selection');
     respond(R.SELECT_CARD,{indicies:[0]});
    }else if(p.type===M.SELECT_UNSELECT_CARD&&fusion){
     respond(R.SELECT_UNSELECT_CARD,{index:p.can_finish?null:0});
    }else if(p.type===M.SELECT_YESNO||p.type===M.SELECT_EFFECTYN){
     if(phaseTest){if(scenario!=='end-decline')assert(!offered,'Only one accepted Battle Phase end offer');offered=true;respond(R.SELECT_EFFECTYN,{yes:scenario!=='end-decline'});continue;}
     if(grounds&&!placementOffered&&scenario!=='grounds-no-station'){placementOffered=true;respond(R.SELECT_YESNO,{yes:true});continue;}
     offered=true;
     respond(p.type===M.SELECT_YESNO?R.SELECT_YESNO:R.SELECT_EFFECTYN,{yes:scenario!=='decline'&&!reset&&!formation&&!grounds&&!stationCopy&&!fusion});
    }else if(p.type===M.SELECT_POSITION)respond(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});
    else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4,5,6].find(i=>(p.field_mask&(1<<i))===0);
     respond(R.SELECT_PLACE,{places:[{player:0,location:L.MZONE,sequence}]});
    }else if(p.type===M.SELECT_BATTLECMD){
     if(phaseTest){
      if(negate&&attackCount===1){
       const index=p.attacks.findIndex(c=>c.code===attacker);
       assert(index>=0,'Negation leaves the second attack available');
       continuedBattle=true;attackCount++;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});continue;
      }
      if(attacked||scenario.startsWith('return')){
       if(attacked&&!negate)continuedBattle=p.attacks.some(c=>c.code===attacker);
       respond(R.SELECT_BATTLECMD,{action:B.TO_EP});
      }else{
       const index=p.attacks.findIndex(c=>c.code===attacker);
       assert(index>=0,'Opponent can declare attack');
       attacked=true;attackCount++;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
      }
      continue;
     }
     const index=p.chains.findIndex(c=>c.code===boss);
     if(index>=0){
      assert(turn===battleTurn||reset&&turn===3,'Battle Phase activation');
      assert(!activationTurns.includes(turn),'Shared activation limit across two copies');
      activationTurns.push(turn);
      activated=true;
      respond(R.SELECT_BATTLECMD,{action:B.SELECT_CHAIN,index});
      continue;
     }
     if(reset&&turn===2){
      assert.deepEqual(activationTurns,[2],'First Battle Phase used the Quick Effect');
      respond(R.SELECT_BATTLECMD,{action:B.TO_EP});continue;
     }
     if(reset){
      assert.deepEqual(activationTurns,[2,3],'Quick Effect available again next turn');
      assert.equal(trace.filter(x=>x.type===M.RECOVER&&x.player===0&&x.amount===500).length,2,'Both copied effects resolved');
      done=true;continue;
     }
     const eligible=!['wrong-set','formation-no-target','fusion-copy'].includes(scenario);
     assert.equal(activated,eligible,'Only eligible Galactica Spell enables activation');
     assert.equal(trace.some(x=>x.type===M.MOVE&&x.card===spell&&x.from.location===L.DECK&&x.to.location===L.GRAVE),eligible,'Copy cost paid from Deck');
     if(tactics){
      const opponent=core.duelQueryLocation(duel,{flags:Q.CODE|Q.ATTACK|Q.DEFENSE,controller:1,location:L.MZONE}).find(c=>c?.code===body);
      assert.equal(opponent.attack,eligible?0:1000,'Battle Tactics changes opposing ATK');
      assert.equal(opponent.defense,eligible?0:1000,'Battle Tactics changes opposing DEF');
     }else if(formation){
      assert.equal(trace.some(x=>x.type===M.MOVE&&x.card===body&&x.to.location===L.HAND),eligible,'Formation adds the Galactica monster');
      assert.equal(trace.some(x=>x.type===M.CONFIRM_CARDS&&x.player===1&&x.cards.some(c=>c.code===body&&c.location===L.HAND)),eligible,'Formation reveals the received monster');
     }else if(fusion){
      assert.equal(trace.some(x=>x.type===M.MOVE&&x.card===majoris&&x.to.location===L.MZONE),unrestricted,'Only the unrestricted test recipient is Fusion Summoned');
     }else if(grounds||stationCopy){
      const placed=trace.some(x=>x.type===M.MOVE&&x.card===station&&[L.SZONE,L.FZONE].includes(x.to.location));
      assert.equal(placed,grounds&&scenario!=='grounds-no-station','Only copied Grounds placement puts Station on field');
     }else assert.equal(trace.some(x=>x.type===M.RECOVER&&x.player===0&&x.amount===500),eligible,'Copied Spell operation resolved');
     const onField=core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:L.MZONE}).some(c=>c?.code===boss);
     assert.equal(onField,(['accept','shared','membership'].includes(scenario)||tactics),'Optional Hand summon honors the choice');
     assert.equal(offered,(['accept','decline','shared','membership'].includes(scenario)||tactics||formation&&eligible||grounds||stationCopy||unrestricted),'Offer only when legally summonable');
     done=true;
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario,failure,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 const output=process.env.CCG_INTERGALATAXIAN_TRACE||'intergalataxian-copy-summon.json';
 fs.writeFileSync(path.join(root,'output/fresh-ccg-september',output),JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
