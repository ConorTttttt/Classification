'use strict';
const assert = require('node:assert/strict');
const kr = require('../jurisdictions/kr/engine');
function verify(kr,assert){
 let n=0;const eq=(a,b)=>{assert(a,b);n++};
 const nc='not_classified';
 const mix=(key,c,p,other=nc,extras={})=>({basis:'ingredient_threshold',ingredients:[{percent:p,[key]:c},{percent:100-p,[key]:other}],...extras});
 const check=(fn,key,c,at,cat,extra={},other=nc)=>{
   eq(kr[fn](mix(key,c,at,other,extra)).category,cat);
   eq(kr[fn](mix(key,c,at-0.0001,other,extra)).status,nc);
 };
 check('classifyRespiratorySensitisation','respiratorySensitisation','1B',0.2,'1',{physicalState:'gas'});
 check('classifyRespiratorySensitisation','respiratorySensitisation','1',1,'1',{physicalState:'liquid'});
 check('classifyRespiratorySensitisation','respiratorySensitisation','1A',0.1,'1',{physicalState:'solid'});
 check('classifySkinSensitisation','skinSensitisation','1A',0.1,'1');
 check('classifySkinSensitisation','skinSensitisation','1B',1,'1');
 for(const [fn,key,repro] of [['classifyMutagenicity','mutagenicity',false],['classifyCarcinogenicity','carcinogenicity',false],['classifyReproductiveToxicity','reproductiveToxicity',true]]){
   for(const c of ['1A','1B','2'])check(fn,key,c,c==='2'?(repro?3:1):(repro?0.3:0.1),c);
   eq(kr[fn](mix(key,'1',10)).status,'requires_review');
   eq(kr[fn]({basis:'ingredient_threshold',ingredients:[{percent:0.06,[key]:'1A'},{percent:0.06,[key]:'1A'},{percent:99.88,[key]:nc}]}).status,nc);
   eq(kr[fn](mix(key,'1A',1,'2')).category,'1A');
 }
 check('classifyLactation','lactation',true,0.3,'lactation',{},false);
 check('classifyOzone','ozone',true,0.1,'1',{},false);
 for(const [fn,key] of [['classifySTOTSingle','stotSingle'],['classifySTOTRepeated','stotRepeated']]){
   const extras={effect:'liver'};
   eq(kr[fn](mix(key,'1',10,nc,extras)).category,'1');
   eq(kr[fn](mix(key,'1',9.999,nc,extras)).category,'2');
   check(fn,key,'1',1,'2',extras);
   check(fn,key,'2',10,'2',extras);
 }
 const transient={effect:'narcotic_effects',defaultThresholdConfirmed:true};
 check('classifySTOTSingle','stotSingle','3',20,'3',transient);
 eq(kr.classifySTOTSingle(mix('stotSingle','3',20,nc,{effect:'narcotic_effects'})).status,'requires_review');
 const asp=(c,p,v)=>({...mix('aspiration',c,p),phase:'homogeneous',viscosity40C:v});
 eq(kr.classifyAspiration(asp('1',10,20.5)).category,'1');
 eq(kr.classifyAspiration(asp('1',9.999,20.5)).status,nc);
 eq(kr.classifyAspiration(asp('1',10,20.501)).status,nc);
 eq(kr.classifyAspiration(asp('2',10,14)).category,'2');
 eq(kr.classifyAspiration(asp('2',10,14.001)).status,nc);
 const separated={...asp('1',5,30),phase:'separated',allLayersConfirmed:true,layers:[asp('1',10,20.5),asp('1',1,30)]};
 eq(kr.classifyAspiration(separated).category,'1');
 eq(kr.classifyAspiration({...separated,allLayersConfirmed:false}).status,'insufficient_data');
 const aq=(key,c,p,m)=>({basis:'ingredient_summation',summationOnlyConfirmed:true,ingredients:[{percent:p,[key]:c,[key==='aquaticAcute'?'acuteM':'chronicM']:m},{percent:100-p,[key]:nc}]});
 eq(kr.classifyAquaticAcute(aq('aquaticAcute','1',2.5,10)).category,'1');
 eq(kr.classifyAquaticAcute(aq('aquaticAcute','1',2.4999,10)).status,nc);
 eq(kr.classifyAquaticAcute(aq('aquaticAcute','1',25)).status,'insufficient_data');
 eq(kr.classifyAquaticAcute(aq('aquaticAcute','1',25,3)).status,'invalid_input');
 for(const [p,m,c] of [[2.5,10,'1'],[0.25,10,'2'],[0.025,10,'3'],[0.0249,10,null]])eq(kr.classifyAquaticChronic(aq('aquaticChronic','1',p,m)).category,c);
 eq(kr.classifyAquaticChronic(aq('aquaticChronic','2',2.5)).category,'3');
 eq(kr.classifyAquaticChronic(aq('aquaticChronic','4',25)).category,'4');
 eq(kr.classifyAquaticChronic(aq('aquaticChronic','4',24.999)).status,nc);
 eq(kr.classifyAquaticChronic({basis:'ingredient_summation',summationOnlyConfirmed:true,ingredients:[{percent:20,aquaticChronic:'3'},{percent:5,aquaticChronic:'4'},{percent:75,aquaticChronic:nc}]}).category,'4');
 for(const [fn,key] of [['classifySkinNonAdditive','skin'],['classifyEyeNonAdditive','eye']]){
   const non=(cat,p,strong=false)=>({basis:'ingredient_non_additive',ingredients:[{percent:p,[key]:cat,nonAdditive:true,strongAcidOrBase:strong},{percent:100-p,[key]:nc,nonAdditive:false,strongAcidOrBase:false}]});
   eq(kr[fn](non('1',1)).category,'1');
   eq(kr[fn](non('1',0.999)).status,nc);
   eq(kr[fn](non('2',3)).category,'2');
   eq(kr[fn](non('2',2.999)).status,nc);
   eq(kr[fn](non(nc,1,true)).category,'1');
   const mixed=non('2',3);mixed.ingredients[1][key]='2';eq(kr[fn](mixed).status,'requires_review');
 }
 eq(kr.classifyCarcinogenicity({basis:'ingredient_threshold',ingredients:[{percent:100}]}).status,'insufficient_data');
 eq(kr.classifyCarcinogenicity({basis:'ingredient_threshold',ingredients:[{percent:99,carcinogenicity:nc}]}).status,'invalid_input');
 eq(kr.classifyCarcinogenicity(mix('carcinogenicity','1A',0.1)).reference,'MoEL 2026-26 Annex 1 §3.6(c)(1)');
 return n;
}
console.log(`${verify(kr, assert.strictEqual)} Korean mixture assertions passed`);
