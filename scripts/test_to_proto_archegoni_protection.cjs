'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const boss=245400676, target=900009611, destroyer=900009612, enemy=900009613;
const inert='local s,id=GetID() function s.initial_effect(c) end';

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgQueryFlags:Q,OcgProcessResult:S,SelectIdleCMDAction:A,SelectBattleCMDAction:B}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const results=[];
 const control=process.argv[2];
 for(const scenario of ['field','grave','wrong-race','facedown','own-effect','expired','battle']){
  const trace=[],logs=[];
  const battle=scenario==='battle', ownEffect=scenario==='own-effect', expired=scenario==='expired';
  const protectedTarget=!['wrong-race','facedown'].includes(scenario);
  const base={alias:0,setcodes:[],type:33,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const fixtures=new Map([[boss,candidateCard(boss)],[target,{...base,code:target,race:scenario==='wrong-race'?1n:0x80000000n}],
   [enemy,{...base,code:enemy,attack:2000}],[destroyer,{...base,code:destroyer,type:ownEffect?2:4}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if([target,enemy].some(code=>name===`c${code}.lua`))return inert;
   if(name===`c${destroyer}.lua`)return `local s,id=GetID()
    function s.initial_effect(c)
     local e=Effect.CreateEffect(c)
     e:SetType(EFFECT_TYPE_ACTIVATE)
     e:SetCode(EVENT_FREE_CHAIN)
     e:SetOperation(function()
      local tc=Duel.GetFirstMatchingCard(Card.IsCode,0,LOCATION_MZONE,0,nil,${target})
      assert(tc,'Destruction fixture found its target')
      Duel.Destroy(tc,REASON_EFFECT)
     end)
     c:RegisterEffect(e)
    end`;
   const file=[process.env.CCG_OMEGA_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   let lua=fs.readFileSync(file,'utf8');
   if(name===`c${boss}.lua`){
    if(control==='--no-effect-protection')lua=lua.replace('tc:RegisterEffect(e2)','');
    if(control==='--no-battle-protection')lua=lua.replace('e1:SetValue(1)','e1:SetValue(0)');
    if(control==='--no-expiry')lua=lua.replace('RESET_EVENT+RESETS_STANDARD+RESET_PHASE+PHASE_END','RESET_EVENT+RESETS_STANDARD');
   }
   return lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|(battle?mod.OcgDuelMode.ATTACK_FIRST_TURN:0n),
   seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:code=>fixtures.get(code),
   scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let turn=0,used=false,destroyedAttempt=false,attacked=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team=0,sequence=0,position=P.FACEUP_ATTACK)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position});
   add(boss,scenario==='field'?L.MZONE:L.GRAVE,0,1);
   add(target,L.MZONE,0,0,scenario==='facedown'?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   if(battle)add(enemy,L.MZONE,1);
   else add(destroyer,ownEffect?L.HAND:L.SZONE,ownEffect?0:1,0,P.FACEDOWN_DEFENSE);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   const verify=()=>{
    assert.equal(used,protectedTarget,'Protection offered only for a legal target');
    assert.equal(trace.some(m=>m.type===M.MOVE&&m.card===boss&&m.from.location===(scenario==='field'?L.MZONE:L.GRAVE)&&m.to.location===L.REMOVED),protectedTarget,'Banish cost paid from the specified zone');
    const remains=core.duelQueryLocation(duel,{flags:Q.CODE,controller:0,location:L.MZONE}).some(c=>c?.code===target);
    assert.equal(remains,protectedTarget&&!ownEffect&&!expired,'Target survives only covered destruction during the turn');
    if(battle)assert(trace.some(m=>m.type===M.DAMAGE&&m.player===0&&m.amount===1000),'Actual losing battle occurred');
    done=true;
   };
   for(let i=0;i<220&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(destroyedAttempt){verify();continue;}
     const protection=p.activates.findIndex(c=>c.code===boss);
     if(!used&&(ownEffect||expired||battle)){
      assert(protection>=0,'Protection can resolve before destruction');
      used=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index:protection});continue;
     }
     if((turn===2&&!battle)||ownEffect){
      const index=p.activates.findIndex(c=>c.code===destroyer);
      assert(index>=0,'Destruction fixture available');
      destroyedAttempt=true;respond(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});continue;
     }
     respond(R.SELECT_IDLECMD,{action:battle?A.TO_BP:A.TO_EP});
    }else if(p.type===M.SELECT_CHAIN){
     const index=p.selects.findIndex(c=>c.code===boss);
     if(index>=0&&destroyedAttempt&&!used){used=true;respond(R.SELECT_CHAIN,{index});}
     else respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    }else if(p.type===M.SELECT_CARD){
     const index=p.selects.findIndex(c=>c.code===target||c.code===enemy);
     assert(index>=0,'Expected target selectable');
     respond(R.SELECT_CARD,{indicies:[index]});
    }else if(p.type===M.SELECT_BATTLECMD&&battle){
     if(attacked){verify();continue;}
     const index=p.attacks.findIndex(c=>c.code===target);
     assert(index>=0,'Galaxy monster can attack');
     attacked=true;respond(R.SELECT_BATTLECMD,{action:B.SELECT_BATTLE,index});
    }else if(p.type===M.SELECT_PLACE){
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<(8+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:L.SZONE,sequence}]});
    }else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  results.push({scenario,failure,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/archegoni-protection'+(control?'-'+control.slice(2):'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
