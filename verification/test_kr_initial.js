'use strict';
const assert = require('node:assert/strict');
const engine = require('../jurisdictions/kr/engine');
function verify(engine, assertEqual) {
  let n=0;
  const eq=(a,b)=>{assertEqual(a,b);n++;};
  const f=(fp,bp)=>engine.classifyFlammableLiquid({physicalState:'liquid',flashPointC:fp,initialBoilingPointC:bp});
  for(const [fp,bp,expected] of [[22.999,35,'1'],[22.999,35.001,'2'],[23,undefined,'3'],[60,undefined,'3'],[60.001,undefined,'4'],[93,undefined,'4'],[93.001,undefined,null]])eq(f(fp,bp).category,expected);
  eq(f(93.001).status,'not_classified');eq(f(10).status,'insufficient_data');eq(f('60').status,'invalid_input');
  eq(engine.classifyFlammableLiquid({physicalState:'solid'}).status,'not_applicable');
  const data={oral:['mg/kg',5,50,300,2000],dermal:['mg/kg',50,200,1000,2000],inhalationGas:['ppmV',100,500,2500,20000],inhalationVapour:['mg/L',0.5,2,10,20],inhalationDustMist:['mg/L',0.05,0.5,1,5]};
  for(const [route,[unit,...limits]] of Object.entries(data)){
    for(let i=0;i<limits.length;i++){
      const a=ate=>engine.classifyAcuteATE({route,ate,unit,exposureHours:4});
      eq(a(limits[i]).category,String(i+1));eq(a(limits[i]+limits[i]*1e-6).category,i===3?null:String(i+2));
    }
  }
  eq(engine.classifyAcuteATE({route:'inhalationGas',ate:100,unit:'ppmV',exposureHours:1}).status,'requires_review');
  eq(engine.classifyAcuteATE({route:'oral',ate:0,unit:'mg/kg'}).status,'invalid_input');
  eq(engine.classifyAcuteATE({route:'oral',ate:5,unit:'mg/L'}).status,'invalid_input');
  const nc='not_classified';
  const mix=(...ingredients)=>({basis:'ingredient_additive',ingredients});
  const row=(percent,skin=nc,eye=nc)=>({percent,skin,eye});
  const skin=(...r)=>engine.classifySkinAdditive(mix(...r));
  const eye=(...r)=>engine.classifyEyeAdditive(mix(...r));
  eq(skin(row(5,'1A'),row(95)).category,'1A');
  eq(skin(row(2,'1A'),row(3,'1B'),row(95)).category,'1B');
  eq(skin(row(2,'1A'),row(2,'1B'),row(1,'1C'),row(95)).category,'1C');
  eq(skin(row(4,'1A'),row(1,'1'),row(95)).category,'1');
  eq(skin(row(4.999,'1A'),row(95.001)).category,'2');
  eq(skin(row(0.5,'1'),row(5,'2'),row(94.5)).category,'2');
  eq(skin(row(9.999,'2'),row(90.001)).status,'not_classified');
  eq(skin(row(10,'2'),row(90)).category,'2');
  eq(eye(row(2,'1','1'),row(98)).category,'2');
  eq(eye(row(1,'1','1'),row(2,nc,'1'),row(97)).category,'1');
  eq(eye(row(0.5,'1','1'),row(5,nc,'2'),row(94.5)).category,'2');
  eq(eye(row(10,nc,'2B'),row(90)).category,'2');
  eq(eye(row(100,nc,'2B')).category,'2B');
  eq(eye(row(9.999,nc,'2'),row(90.001)).status,'not_classified');
  eq(skin(row(90)).status,'invalid_input');
  eq(skin({percent:100}).status,'insufficient_data');
  eq(eye({percent:100,skin:nc}).status,'insufficient_data');
  eq(engine.classifySkinAdditive({basis:'non_additive',ingredients:[row(100)]}).status,'requires_review');
  eq(engine.classifyEyeAdditive({ingredients:[row(100)]}).status,'requires_review');
  eq(skin(row(-1),row(101)).status,'invalid_input');
  return n;
}
console.log(`${verify(engine, assert.strictEqual)} Korean ruleset assertions passed`);
