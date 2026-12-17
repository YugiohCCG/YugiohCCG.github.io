'use strict';
// Public core probes only. Use --compat to translate Omega-only callbacks for the neutral fixtures.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {candidateCard}=require('./fresh_installed_card.cjs');
const {loadCorrectedTransport}=require('./fresh_corrected_card_data_transport.cjs');
const custom=process.env.CCG_OMEGA_SCRIPTS,stock=process.env.CCG_STOCK_SCRIPTS;
const compat=process.argv.includes('--compat');
if(!custom||!stock||!process.env.CCG_INSTALLED_CARD_DB)throw Error('Set CCG_OMEGA_SCRIPTS, CCG_STOCK_SCRIPTS and CCG_INSTALLED_CARD_DB to the matching test files');
const cut=228472690,shade=259615843,sol=259475154,bah=244168521;
const [host,unit,mat,spell,helper,filler,fusion]=Array.from({length:7},(_,i)=>900019010+i);
async function main(){
 const mod=await loadCorrectedTransport();
 const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgProcessResult:S,SelectIdleCMDAction:A,OcgQueryFlags:Q}=mod;
 const core=await mod.default({sync:true,print(){},printErr(){}});
 const {MZONE:F,SZONE:T,DECK:D,HAND:H,GRAVE:G,EXTRA:E,REMOVED:B}=L;
 const tests=[];
 for(const controller of [0,1])for(const zone of [0,1,2,3,4])for(const player of [0,1])for(const target of [5,6])tests.push({boss:bah,controller,zone,player,target});
 for(const mode of ['transfer','plain','unrelated','notXyz'])tests.push({boss:cut,mode});
 for(const mode of ['monster','stay','spell','self','noHost','detachHand','detachGY','opponent','wrongRank'])tests.push({boss:shade,mode});
 for(const mode of ['deck','grave','removed','hidden','unrelated','summon','noFusion'])tests.push({boss:sol,mode});
 for(const test of tests){
  const {boss,mode,zone}=test,detach=['detachHand','detachGY','opponent','wrongRank'].includes(mode),summon=['summon','noFusion'].includes(mode);
  const base={alias:0,setcodes:[],type:17,level:4,attribute:2,race:1n,attack:1000,defense:1000,lscale:0,rscale:0,link_marker:0};
  const cards=new Map([[boss,candidateCard(boss)]]);
  const set=(code,row)=>cards.set(code,{...base,code,...row});
  set(host,{type:mode==='notXyz'?33:0x800021,level:mode==='wrongRank'?5:6,setcodes:mode==='unrelated'||mode==='noHost'?[]:[boss===cut?0x8d:0x3de1]});
  set(unit,{setcodes:mode==='unrelated'?[]:[0xbc5]});set(mat,{});set(spell,{type:0x20002});set(helper,{type:2});set(filler,{});set(fusion,{type:boss===bah?0x4000021:0x61,link_marker:boss===bah?2:0,setcodes:[0xbc5]});
  const setup=[],actions=[],choices=[],logs=[],trace=[];
  const place=(c,l,side=0,seq=0,pos=P.FACEUP_ATTACK)=>setup.push({team:side,controller:side,duelist:0,location:l,code:c,sequence:seq,position:pos});
  let op='',forbidden=false;
  if(boss===bah){
   place(boss,F,test.controller,zone);
   place(fusion,E,test.player,0,P.FACEDOWN_DEFENSE);
   op='local x='+test.player+' local c=Duel.GetFirstMatchingCard(Card.IsCode,x,LOCATION_EXTRA,0,nil,'+fusion+') assert(c) local mask='+(1<<test.target)+' if c:IsCanBeSpecialSummoned(e,0,x,true,true,POS_FACEUP_ATTACK,x,mask) then Duel.SpecialSummon(c,0,x,x,true,true,POS_FACEUP_ATTACK,mask) end';
  }else if(boss===cut||boss===shade){
   place(boss,detach?(mode==='detachGY'?G:H):F);place(host,F,mode==='opponent'?1:0,1);
   if(mode==='transfer'||detach){
    place(mat,G);
    op='Duel.Overlay(Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_MZONE,LOCATION_MZONE,nil,'+(detach?host:cut)+'),Group.FromCards(Duel.GetFirstMatchingCard(Card.IsCode,tp,LOCATION_GRAVE,0,nil,'+mat+')))';
   }
   if(mode==='monster'||mode==='stay')place(unit,F,1);
   if(mode==='stay')place(spell,T,1);
   if(mode==='spell')place(spell,T,1);
   forbidden=['unrelated','notXyz','noHost','wrongRank'].includes(mode);
   if(!forbidden)choices.push(['monster','stay'].includes(mode)?unit:mode==='spell'?spell:mode==='self'?shade:host);
  }else{
   place(boss,summon?H:F);
   if(mode==='summon')place(fusion,E,0,0,P.FACEDOWN_DEFENSE);
   place(unit,mode==='grave'?G:['hidden','removed'].includes(mode)?B:D,0,0,mode==='hidden'?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK);
   forbidden=['hidden','unrelated','noFusion'].includes(mode);
   if(!forbidden)choices.push(...(summon?[fusion,unit]:[sol,unit]));
  }
  if(op){place(helper,H);actions.push(helper)}
  if(!forbidden&&boss!==bah)actions.push(boss);
  const reader=name=>{
   if(name==='c0.lua')return '';
   if(name==='c'+helper+'.lua')return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_ACTIVATE) e:SetCode(EVENT_FREE_CHAIN) e:SetOperation(function(e,tp) '+op+' end) c:RegisterEffect(e) end';
   if(name==='c'+boss+'.lua'){
    let src=fs.readFileSync(path.join(boss===bah&&process.env.CCG_ZONE_SOURCE||custom,name),'utf8');
    if(compat&&boss===bah&&src.includes('EFFECT_DISABLE_FIELD'))src=src.replace('e0:SetValue(s.disval)','e0:SetOperation(s.disval)');
    if(process.argv.includes('--negative-control')){
     const [before,after]={
      [bah]:['0x600060 & ~e:GetHandler():GetLinkedZone()','0x600060'],
      [cut]:['Duel.Overlay(tc,og)','Duel.SendtoGrave(og,REASON_RULE)'],
      [shade]:mode==='stay'?['e:GetHandler():GetFlagEffect(id+500)==0','true']:['e0:SetValue(1000)','e0:SetValue(500)'],
      [sol]:['c:ReverseInDeck()','do end'],
     }[boss];
     assert(src.includes(before));src=src.replace(before,after);
    }
    return src;
   }
   if(/^c\d+\.lua$/.test(name))return 'local s,id=GetID() function s.initial_effect(c) end';
   return fs.readFileSync(path.join(stock,name),'utf8');
  };
  const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
  const duel=core.createDuel({flags:mod.OcgDuelMode.MODE_MR5|mod.OcgDuelMode.PSEUDO_SHUFFLE,seed:[1n,2n,3n,4n],team1:team,team2:team,cardReader:c=>cards.get(c),scriptReader:reader,errorHandler:(type,message)=>logs.push({type,message})});
  try{
   for(const n of ['constant.lua','utility.lua','procedure.lua'])assert(core.loadScript(duel,n,reader(n)));
   if(compat)assert(core.loadScript(duel,'fixture-compat.lua',`
    Card.IsCanOverlay=Card.IsCanOverlay or function(c) return c:IsLocation(LOCATION_ONFIELD) and not c:IsType(TYPE_TOKEN) end
    Card.IsFaceupEx=Card.IsFaceupEx or function(c) return not c:IsLocation(LOCATION_ONFIELD+LOCATION_REMOVED+LOCATION_EXTRA) or c:IsFaceup() end
   `));
   for(let side=0;side<=1;side++)for(let i=0;i<6;i++)place(filler,D,side);
   for(const c of setup)core.duelNewCard(duel,c);
   core.startDuel(duel);
   const query=(l,side=0)=>core.duelQueryLocation(duel,{controller:side,location:l,flags:Q.CODE|Q.ATTACK|Q.POSITION|Q.OVERLAY_CARD}).filter(Boolean);
   const find=(c,l,side=0)=>query(l,side).find(x=>x.code===c);
   let done=false,turn=0;
   for(let i=0;i<150&&!done;i++){
    const state=core.duelProcess(duel),messages=core.duelGetMessage(duel);trace.push(...messages);turn+=messages.filter(m=>m.type===M.NEW_TURN).length;
    const error=logs.find(x=>x.type===0);if(error)throw Error(logs.at(-1).message);
    assert.notEqual(state,S.END);if(state!==S.WAITING)continue;
    const p=messages.at(-1),send=(type,data)=>core.duelSetResponse(duel,{type,...data});
    switch(p.type){
     case M.SELECT_IDLECMD:{
      if(mode==='stay'&&p.player===1){send(R.SELECT_IDLECMD,{action:A.TO_EP});break}
      if(actions.length){
       const code=actions.shift(),index=p.activates.findIndex(x=>x.code===code);
       assert(index>=0,'Missing activation '+code);
       send(R.SELECT_IDLECMD,{action:A.SELECT_ACTIVATE,index});break;
      }
      if(forbidden){assert(!p.activates.some(x=>x.code===boss),'Illegal activation');done=true;break}
      if(boss===bah){
       const blocked=test.player===test.controller&&(test.target===5?[0,2]:[2,4]).includes(zone);
       assert.equal(!!find(fusion,F,test.player),!blocked,'Summon to EMZ '+test.target+' by player '+test.player);
       assert.equal(!!find(fusion,E,test.player),blocked,'Extra Deck state');
       if(!blocked)assert(trace.some(m=>m.type===M.MOVE&&m.card===fusion&&m.to.controller===test.player&&m.to.location===F&&m.to.sequence===test.target),'Actual Summon destination');
      }else if(boss===cut){
       assert.deepEqual(find(host,F).overlayCards.slice().sort(),(mode==='transfer'?[boss,mat]:[boss]).sort());assert(!find(boss,F));
      }else if(boss===shade){
       if(detach){assert(find(boss,F)&&find(mat,G),'Material paid and Shade summoned');assert.equal(find(host,F,mode==='opponent'?1:0).overlayCards.length,0)}
       else assert.deepEqual(find(host,F).overlayCards,[['monster','stay'].includes(mode)?unit:mode==='spell'?spell:shade]);
       if(mode!=='opponent')assert.equal(find(host,F).attack,mode==='self'?1000:2000);
       if(mode!=='self')assert.equal(find(shade,F).attack,1000);
       if(mode==='stay'){
        assert(find(spell,T,1),'Legal second target should still be present');
        assert(!p.activates.some(x=>x.code===shade),'Second attachment while continuously face-up');
        if(turn<3){send(R.SELECT_IDLECMD,{action:A.TO_EP});break}
        assert.equal(turn,3);
       }
      }else{
       const moved=find(summon?unit:sol,D,1);
       assert(moved,'Opponent deck receipt');assert(find(summon?sol:unit,summon?F:H),'Second action');assert(moved.position&(P.FACEUP_ATTACK|P.FACEUP_DEFENSE),'Reversed in deck '+moved.position);
      }
      done=true;break;
     }
     case M.SELECT_CHAIN:send(R.SELECT_CHAIN,{index:p.forced?0:null});break;
     case M.SELECT_CARD:{
      const index=p.selects.findIndex(x=>x.code===choices[0]);
      if(index>=0)choices.shift();else assert.equal(p.selects.length,1,'Unexpected options');
      send(R.SELECT_CARD,{indicies:[Math.max(index,0)]});break;
     }
     case M.SELECT_PLACE:{
      const n=Array.from({length:13},(_,i)=>i).find(i=>!(p.field_mask&(1<<i)));
      assert(n!==undefined);if(boss===bah&&n<8){assert.equal(p.player,test.player);assert.equal(n,test.target)}send(R.SELECT_PLACE,{places:[{player:p.player,location:n<8?F:T,sequence:n%8}]});break;
     }
     case M.SELECT_POSITION:send(R.SELECT_POSITION,{position:P.FACEUP_ATTACK});break;
     case M.SELECT_EFFECTYN:send(R.SELECT_EFFECTYN,{yes:false});break;
     default:throw Error('Unexpected prompt '+p.type);
    }
   }
   assert(done,'Duel did not finish');
  }catch(e){test.failure=e.message;test.tail=trace.slice(-6);test.logs=logs}
  finally{core.destroyDuel(duel)}
  console.log(test.failure?'FAIL':'PASS',boss,mode??[test.controller,zone,test.player,test.target].join("/"),(test.failure||'').slice(0,115));
 }
 const report=process.argv[process.argv.indexOf('--output')+1];
 if(process.argv.includes('--output'))fs.writeFileSync(report,JSON.stringify({compat,negativeControl:process.argv.includes('--negative-control'),tests},(_,v)=>typeof v==='bigint'?String(v):v,2));
 if(tests.some(t=>t.failure))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});

