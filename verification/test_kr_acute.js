'use strict';
const kr=require('../jurisdictions/kr/engine');
const assert=require('node:assert/strict');
function verify(kr,assert){
 let n=0;const eq=(a,b)=>{assert(a,b);n++};
 const row=(percent,ate,unit='mg/kg',exposureHours)=>({percent,kind:'ate',ate,unit,exposureHours});
 const safe=percent=>({percent,kind:'known_non_toxic',evidenceConfirmed:true});
 const unk=percent=>({percent,kind:'unknown'});
 const mix=(ingredients,route='oral',unit='mg/kg')=>kr.classifyAcuteMixture({basis:'ingredient_ate',route,unit,ingredients});
 eq(mix([row(10,50),safe(90)]).ate,500);
 eq(mix([row(10,50),safe(90)]).category,'4');
 eq(mix([row(10,50),unk(10),safe(80)]).formula,1);
 eq(mix([row(10,50),unk(10),safe(80)]).ate,500);
 eq(mix([row(10,50),unk(20),safe(70)]).formula,2);
 eq(mix([row(10,50),unk(20),safe(70)]).ate,400);
 eq(mix([row(10,50),unk(20),safe(70)]).unknownDisclosureRequired,true);
 eq(mix([row(10,50),unk(10),safe(80)]).unknownDisclosureRequired,false);
 eq(mix([unk(100)]).status,'insufficient_data');
 eq(mix([safe(100)]).status,'not_classified');
 eq(mix([safe(90),unk(10)]).status,'insufficient_data');
 eq(mix([row(1,2000),safe(89),unk(10)]).status,'requires_review');
 eq(mix([row(1,2000),safe(99)]).status,'not_classified');
 eq(mix([row(50,50),row(50,50)]).category,'2');
 const data={oral:['mg/kg',[0.5,5,100,500],['1','1','3','4']],dermal:['mg/kg',[5,50,300,1100],['1','1','3','4']],inhalationGas:['ppmV',[10,100,700,4500],['1','1','3','4']],inhalationVapour:['mg/L',[0.05,0.5,3,11],['1','1','3','4']],inhalationDustMist:['mg/L',[0.005,0.05,0.5,1.5],['1','1','2','4']]};
 for(const [route,[unit,points,categories]] of Object.entries(data))for(let i=0;i<4;i++){
  const r=mix([{percent:100,kind:'category',category:String(i+1)}],route,unit);
  eq(Math.abs(r.ate-points[i])<1e-10,true);eq(r.category,categories[i]);
 }
 for(const [route,unit,value,expected] of [['inhalationGas','ppmV',200,100],['inhalationVapour','mg/L',1,0.5],['inhalationDustMist','mg/L',0.2,0.05]]){
  const r=mix([row(100,value,unit,1)],route,unit);eq(r.ate,expected);eq(r.category,'1');
 }
 eq(mix([row(100,1,'mg/L',2)],'inhalationVapour','mg/L').status,'requires_review');
 eq(mix([row(100,1,'mg/L')],'inhalationVapour','mg/L').status,'insufficient_data');
 eq(mix([row(100,1,'mg/L')]).status,'invalid_input');
 eq(mix([row(99,1)]).status,'invalid_input');
 eq(mix([{percent:100}]).status,'insufficient_data');
 eq(mix([{percent:100,kind:'known_non_toxic'}]).status,'requires_review');
 eq(mix([{percent:100,kind:'category',category:'5'}]).status,'requires_review');
 eq(mix([row(100,0)]).status,'invalid_input');
 eq(mix([row(100,Infinity)]).status,'invalid_input');
 return n;
}
console.log(`${verify(kr,assert.strictEqual)} Korean acute mixture assertions passed`);
