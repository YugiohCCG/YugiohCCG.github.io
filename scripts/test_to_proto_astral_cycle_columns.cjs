'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');

const cycle=232706629, body=900009631, filler=900009632, spell=900009633;
const inert='local s,id=GetID() function s.initial_effect(c) end';
const specialSummon=`local s,id=GetID()
function s.initial_effect(c)
 local function recipient(tp) return Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_HAND,0,nil,${body}) end
 local e=Effect.CreateEffect(c)
 e:SetType(EFFECT_TYPE_ACTIVATE)
 e:SetCode(EVENT_FREE_CHAIN)
 e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk)
  local tc=recipient(tp)
  if chk==0 then return tc and tc:IsCanBeSpecialSummoned(e,0,tp,false,false,POS_FACEUP_ATTACK) end
 end)
 e:SetOperation(function(e,tp) assert(Duel.SpecialSummon(recipient(tp),0,tp,tp,false,false,POS_FACEUP_ATTACK)>0) end)
 c:RegisterEffect(e)
end`;

async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgPosition:P,OcgLocation:L,
  OcgProcessResult:S,SelectIdleCMDAction:A}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const control=process.argv.includes('--no-column-lock');
 const resolveOffered=process.argv.includes('--resolve-offered');
 const results=[];
 for(const player of [0,1])for(const action of ['normal','special','set'])for(const effect of [false,true]){
  const trace=[],logs=[];
  const blocked=player===0?1:3;
  const permitted=action==='set'||!effect;
  const base={alias:0,setcodes:[],type:17,level:2,attribute:1,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[cycle,candidateCard(cycle)],[body,{...base,code:body,type:effect?33:17}],
   [filler,{...base,code:filler}],[spell,{...base,code:spell,type:2}]]);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name===`c${spell}.lua`)return resolveOffered?specialSummon.replace('assert(Duel.SpecialSummon(recipient(tp),0,tp,tp,false,false,POS_FACEUP_ATTACK)>0)','Duel.SpecialSummon(recipient(tp),0,tp,tp,false,false,POS_FACEUP_ATTACK)'):specialSummon;
   if([body,filler].some(code=>name===`c${code}.lua`))return inert;
   const file=[process.env.CCG_OMEGA_SCRIPTS,process.env.CCG_BASE_SCRIPTS,path.resolve(__dirname,'../tmp/omega_scripts')]
    .filter(Boolean).map(dir=>path.join(dir,name)).find(fs.existsSync);
   assert(file,name);
   let lua=fs.readFileSync(file,'utf8');
   if(process.argv.includes('--zone-callback-trace')&&name===`c${cycle}.lua`)lua=lua.replace('function s.zoneval(e)','function s.zoneval(e,c,fp,rp,reason)\n if c then Debug.Message(string.format("zoneval code=%s control=%s location=%s fp=%s rp=%s reason=%s mask=%x", tostring(c:GetCode()),tostring(c:GetControler()),tostring(c:GetLocation()),tostring(fp),tostring(rp),tostring(reason),e:GetHandler():GetColumnZone(LOCATION_MZONE))) end');
   return control&&name===`c${cycle}.lua`?lua.replace('c:RegisterEffect(e2)',''):lua;
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5,seed:[1n,2n,3n,4n],team1:team,team2:team,
   cardReader:code=>cards.get(code),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  let attempted=false,done=false,failure;
  try{
   for(const name of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,name,reader(name)),name);
   const add=(code,location,team,sequence=0)=>core.duelNewCard(duel,{team,duelist:0,code,controller:team,location,sequence,position:P.FACEUP_ATTACK});
   add(cycle,L.SZONE,0,1);
   add(body,L.HAND,player);
   if(action==='special')add(spell,L.HAND,player);
   for(let i=0;i<5;i++)if(i!==blocked)add(filler,L.MZONE,player,i);
   core.startDuel(duel);
   const respond=(type,fields)=>core.duelSetResponse(duel,{type,...fields});
   for(let i=0;i<150&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);
    trace.push(...messages);
    assert(!logs.some(x=>x.type===0),JSON.stringify(logs));
    assert(state!==S.END,'Duel ended');
    if(state!==S.WAITING)continue;
    const p=messages.at(-1);
    if(p.type===M.SELECT_IDLECMD){
     if(p.player!==player){respond(R.SELECT_IDLECMD,{action:A.TO_EP});continue;}
     if(attempted){
      const move=trace.find(m=>m.type===M.MOVE&&m.card===body&&m.to.location===L.MZONE);
      assert.equal(move?.to.sequence,permitted?blocked:undefined,'Actual placement must obey the restriction');
      done=true;continue;
     }
     const entries=action==='normal'?p.summons:action==='set'?p.monster_sets:p.activates;
     const index=entries.findIndex(c=>c.code===(action==='special'?spell:body));
     if(permitted||!resolveOffered)assert.equal(index>=0,permitted,'Column legality depends on the summoned monster type and action');
     if(index<0){done=true;continue;}
     attempted=true;
     respond(R.SELECT_IDLECMD,{action:action==='normal'?A.SELECT_SUMMON:action==='set'?A.SELECT_MONSTER_SET:A.SELECT_ACTIVATE,index});
    }else if(p.type===M.SELECT_PLACE){
     const monster=(p.field_mask&0x1f)!==0x1f;
     const sequence=[0,1,2,3,4].find(i=>(p.field_mask&(1<<((monster?0:8)+i)))===0);
     respond(R.SELECT_PLACE,{places:[{player:p.player,location:monster?L.MZONE:L.SZONE,sequence}]});
    }else if(p.type===M.SELECT_CHAIN)respond(R.SELECT_CHAIN,{index:p.forced?0:null});
    else throw Error('Unhandled '+JSON.stringify(p,(_,v)=>typeof v==='bigint'?String(v):v));
   }
   assert(done,'Step limit');
  }catch(e){failure=e.message;}
  finally{core.destroyDuel(duel);}
  const scenario=`player ${player} ${action} ${effect?'Effect Monster':'Normal Monster'}`;
  results.push({scenario,failure,trace,logs});
  console.log(failure?`FAIL ${scenario}: ${failure}`:`PASS ${scenario}`);
 }
 fs.writeFileSync(path.resolve(__dirname,'../output/fresh-ccg-september/astral-cycle-columns'+(process.env.CCG_ASTRAL_TRACE||'')+(resolveOffered?'-resolve-offered':'')+(control?'-no-column-lock':'')+'.json'),
  JSON.stringify(results,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
 if(results.some(r=>r.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
