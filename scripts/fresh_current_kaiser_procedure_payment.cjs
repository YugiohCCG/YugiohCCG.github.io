'use strict';
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const assert=require('node:assert/strict');

const file=path.join(__dirname,'fresh_current_hydra_fusion.cjs');
let source=fs.readFileSync(file,'utf8');
function replace(oldText,newText){
 assert(source.includes(oldText),oldText);
 source=source.replace(oldText,newText);
}
replace('[{},{duplicate:true},{wrongRace:true},{missingHeart:true},{blocked:true},{centerMaterial:true},{heartSpell:true}]','[{},{replacement:true}]');
replace("   if([heart,blocker,...mats]",String.raw`   if(name==='c'+blocker+'.lua'&&test.replacement)return 'local s,id=GetID() function s.initial_effect(c) local e=Effect.CreateEffect(c) e:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS) e:SetCode(EFFECT_SEND_REPLACE) e:SetRange(LOCATION_MZONE) e:SetTarget(function(e,tp,eg) return eg:IsExists(function(tc) return tc:IsCode(900001171) end,1,nil) end) e:SetValue(function(e,tc) return tc:IsCode(900001171) end) c:RegisterEffect(e) end';
   if([heart,blocker,...mats]`);
replace('if(test.blocked)add(blocker,L.MZONE,0,2);','if(test.replacement)add(blocker,L.MZONE,1,4);');
const code=Number(process.argv[2]);
assert([239179363].includes(code));
replace("current-hydra-fusion'","current-kaiser-procedure-payment-"+code+"'");

replace('boss=239935098','boss='+code);
replace('setcodes:[],type:33,level:2,attribute:2,race:524288n','setcodes:[0x52f8],type:33,level:2,attribute:32,race:4096n');
const setupStart=source.indexOf('   add(boss,L.EXTRA);');
const setupEnd=source.indexOf('core.startDuel(duel);',setupStart);
assert(setupStart>=0&&setupEnd>setupStart);
source=source.slice(0,setupStart)+"   add(boss,L.HAND);add(mats[0],L.GRAVE);add(mats[1],L.GRAVE);add(mats[2],L.GRAVE);if(test.replacement)add(blocker,L.MZONE,1,4);for(const p of [0,1])for(let i=0;i<8;i++)add(blocker,L.DECK,p);"+source.slice(setupEnd);
const resultStart=source.indexOf('const b=query(L.MZONE)');
const resultEnd=source.indexOf('done=true;}',resultStart);
assert(resultStart>=0&&resultEnd>resultStart);
source=source.slice(0,resultStart)+"const b=query(L.MZONE).find(c=>c.code===boss);assert.equal(Boolean(b),!test.replacement||process.argv.includes('--before'));assert(query(L.REMOVED).some(c=>c.code===mats[1]));assert.equal(query(L.GRAVE).some(c=>c.code===mats[0]),Boolean(test.replacement));"+source.slice(resultEnd);
if(process.argv.includes('--before')){
 replace("let lua=fs.readFileSync(file,'utf8');","let lua=fs.readFileSync(name==='c'+boss+'.lua'?path.join(ROOT,'output/fresh-ccg-september/kaiser-procedure-payment-before-repair',name):file,'utf8');");
 replace("current-kaiser-procedure-payment-"+code+"'","current-kaiser-procedure-payment-"+code+"-before'");
}
replace('else if(p.type===M.SELECT_CHAIN)', 'else if(p.type===M.SELECT_CARD)core.duelSetResponse(duel,{type:R.SELECT_CARD,indicies:p.selects.map((_,i)=>i).slice(0,p.min)}); else if(p.type===M.SORT_CARD)core.duelSetResponse(duel,{type:R.SORT_CARD,order:{length:0,*[Symbol.iterator](){yield 1;}}}); else if(p.type===M.SELECT_EFFECTYN)core.duelSetResponse(duel,{type:R.SELECT_EFFECTYN,yes:false}); else if(p.type===M.SELECT_CHAIN)');
if(process.argv.includes('--grave')){
 replace('add(boss,L.HAND);','add(boss,L.GRAVE);');
 const artifact='current-kaiser-procedure-payment-'+code+(process.argv.includes('--before')?'-before':'');
 replace(artifact+"'",artifact+"-grave'");
}
if(process.argv.includes('--unique')){
 replace('[{},{replacement:true}]','[{},{ownCopy:true},{opponentCopy:true}]');
 const artifact='current-kaiser-procedure-payment-'+code+(process.argv.includes('--grave')?'-grave':'');
 replace(artifact+"'","kaiser-gain-dependency-batch/unique"+(process.argv.includes('--grave')?'-grave':'-hand')+(process.argv.includes('--no-unique')?'-control':'')+"'");
 replace('add(mats[0],L.GRAVE);','if(test.ownCopy||test.opponentCopy)add(boss,L.MZONE,test.opponentCopy?1:0,1);add(mats[0],L.GRAVE);');
 replace('const eligible=!test.duplicate','const eligible=!test.ownCopy&&!test.duplicate');
 replace("let lua=fs.readFileSync(file,'utf8');", "let lua=fs.readFileSync(name==='c'+boss+'.lua'?path.join(process.env.CCG_OMEGA_SCRIPTS,name):file,'utf8'); "+(process.argv.includes('--no-unique')?"if(name==='c'+boss+'.lua')lua=lua.replace('c:SetUniqueOnField(1,0,id)','');":""));
}
if(process.argv.includes('--eligibility')){
 replace('[{},{replacement:true}]','[{},{short:true},{light:true},{repeatName:true},{oneScarstech:true}]');
 const fromGrave=process.argv.includes('--grave');
 const artifact='current-kaiser-procedure-payment-'+code+(fromGrave?'-grave':'');
 replace(artifact+"'","kaiser-gain-dependency-batch/eligibility"+(fromGrave?'-grave':'-hand')+"'");
 replace("const cards=new Map(mats.map(code=>[code,{...base,code}]));",
  "const cards=new Map(mats.map(code=>[code,{...base,code}])); cards.get(mats[2]).setcodes=[]; if(test.light)cards.get(mats[2]).attribute=16; if(test.oneScarstech)cards.get(mats[1]).setcodes=[];");
 replace('add(mats[1],L.GRAVE);add(mats[2],L.GRAVE);',
  'add(test.repeatName?mats[0]:mats[1],L.GRAVE);if(!test.short)add(mats[2],L.GRAVE);add(mats[3],L.MZONE,0,3);add(mats[3],L.MZONE,0,4);');
 replace('cards.set(boss,candidateCard(boss));',"cards.set(boss,require('./fresh_installed_card.cjs').candidateCard(boss));");
 replace("assert(query(L.REMOVED).some(c=>c.code===mats[1]));","assert.equal(query(L.REMOVED).filter(c=>mats.includes(c.code)&&(c.reason&0x80)).length,3,'Exactly three real cost banishments');");
 replace('const eligible=!test.duplicate', 'const eligible=!test.short&&!test.light&&!test.repeatName&&!test.oneScarstech&&!test.duplicate');
 replace('if(!summoned){const index=',"if(!summoned){assert(![...p.summons,...p.monster_sets].some(c=>c.code===boss),'No Normal Summon or Set with two Tribute monsters');const index=");
 replace("let lua=fs.readFileSync(file,'utf8');", "let lua=fs.readFileSync(name==='c'+boss+'.lua'?path.join(process.env.CCG_OMEGA_SCRIPTS,name):file,'utf8');");
}
const fixture=new Module(file,module);
fixture.filename=file;
fixture.paths=module.paths;
fixture._compile(source,file);
