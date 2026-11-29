const assert=require("node:assert/strict");
const M=require("./mexico_engine.js"), E=require("./mexico_environment.js");
const item=(pct,environment)=>({pct,environment});
const run=(ingredients,environmental={})=>M.classify({ingredients,environmental:{enabled:true,ozoneScopeConfirmed:true,...environmental}}).environmental;
const get=(r,k)=>r.calculations.find(c=>c.route===k);
const a=(r)=>get(r,"aquaticAcute"), c=(r)=>get(r,"aquaticChronic"), o=(r)=>get(r,"ozone");
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
for(const [v,m] of [[1,1],[0.100001,1],[0.1,10],[0.010001,10],[0.01,100],[0.001,1000],[0.0001,10000],[0.00001,100000],[0,null],[1.1,null]])assert.equal(E.mFactor(v),m);
for(const [v,k] of [[1,1],[1.0001,2],[10,2],[10.0001,3],[100,3],[100.0001,null]])assert.equal(E.acuteCategory(v),k);
for(const [pct,k] of [[25.01,1],[24.99,2],[2.51,2],[2.49,3],[0.251,3],[0.249,null]]){
 let r=run([item(pct,{acute:"1",mAcute:1,chronic:"1",mChronic:1})]);assert.equal(a(r).category,k);assert.equal(c(r).category,k);
}
for(const [pct,annex,table] of [[25,1,2],[2.5,2,3],[0.25,3,null]]){
 let r=run([item(pct,{acute:"1",mAcute:1,chronic:"1",mChronic:1})]);
 assert.equal(a(r).annexCategory,annex);assert.equal(a(r).tableCategory,table);assert.equal(a(r).status,"evidence_review");
 assert.equal(c(r).status,"evidence_review");
}
let r=run([item(0.03,{acute:"1",mAcute:1000,chronic:"1",mChronic:100})]);
 assert.equal(a(r).category,1);assert.equal(c(r).category,2);near(a(r).weightedCategory1,30);near(c(r).weightedCategory1,3);
r=run([item(10,{acute:"2",chronic:"2"}),item(16,{acute:"3",chronic:"3"})]);assert.equal(a(r).category,3);assert.equal(c(r).category,3);
r=run([item(26,{chronic:"4"})]);assert.equal(c(r).category,4);assert.equal(c(r).code,"H413");
r=run([item(25,{chronic:"4"})]);assert.equal(c(r).status,"evidence_review");assert.equal(c(r).tableCategory,null);
r=run([item(26,{acute:"1",chronic:"1"})]);assert.equal(a(r).status,"evidence_review");assert.equal(c(r).status,"evidence_review");
r=run([item(26,{acute:"1",mAcute:2})]);assert.equal(a(r).status,"evidence_review");
r=run([item(3,{acute:"1",acuteValue:0.1,acuteDataConfirmed:true})]);assert.equal(a(r).category,1);near(a(r).weightedCategory1,30);
r=run([item(3,{acute:"1",mAcute:1,acuteValue:0.1,acuteDataConfirmed:true})]);assert.equal(a(r).status,"evidence_review");
r=run([item(30,{acute:"2",acuteValue:0.1})]);assert.equal(a(r).status,"evidence_review");
r=run([item(0.8,{acute:"2",chronic:"2"}),item(0.8,{acute:"2",chronic:"2",relevantBelow1:true})]);assert.equal(a(r).excluded.length,1);near(a(r).categoryTotals[1],0.8);
r=run([item(10,{acute:"data",acuteValue:0.1,acuteSpecies:"fish",acuteDataConfirmed:true}),item(10,{acute:"data",acuteValue:1,acuteSpecies:"fish",acuteDataConfirmed:true}),item(80,{acute:"none",chronic:"none"})]);
near(a(r).addition.value,20/110);assert.equal(a(r).addition.category,1);assert.equal(a(r).addition.mFactor,1);assert.equal(a(r).category,2);assert.equal(a(r).contributions.length,1);
r=run([item(30,{acute:"data",acuteValue:0.5,acuteSpecies:"fish",acuteDataConfirmed:true}),item(10,{acute:"2"}),item(60,{acute:"none"})]);assert.equal(a(r).category,1);assert.equal(a(r).contributions.length,2);
const mixed=[item(30,{acute:"data",acuteValue:0.5,acuteSpecies:"fish",acuteDataConfirmed:true}),item(10,{acute:"data",acuteValue:1,acuteSpecies:"algae",acuteDataConfirmed:true})];
assert.equal(a(run(mixed)).status,"evidence_review");assert.equal(a(run(mixed,{mostSensitiveConfirmed:true})).status,"provisional");
r=run([item(30,{acute:"data",acuteValue:1,acuteSpecies:"fish"})]);assert.equal(a(r).status,"evidence_review");near(a(r).unknownPct,100);
r=run([item(30,{acute:"2",chronic:"none"}),item(20,{acute:"none"}),item(10,{})]);
near(a(r).unknownPct,50);near(c(r).unknownPct,70);assert.ok(a(r).supplementalSpanish.includes("50 %"));assert.equal(a(r).category,2);
r=run([item(40,{acute:"2"})],{otherEvidence:true});assert.equal(a(r).status,"evidence_review");
r=run([item(0.1,{ozone:"listed"})]);assert.equal(o(r).code,"H420");assert.equal(o(r).pictograms[0],"GHS07");
r=run([item(0.06,{ozone:"listed"}),item(0.06,{ozone:"listed"})]);assert.equal(o(r).category,null);
r=run([item(0.1,{ozone:"listed"})],{ozoneScopeConfirmed:false});assert.equal(o(r).status,"evidence_review");
r=run([item(101,{acute:"1",mAcute:1})]);assert.equal(r.calculations.length,0);
let overall=M.classify({ingredients:[item(40,{acute:"2"})],environmental:{enabled:true}});
assert.equal(overall.outcomes.some(x=>x.code==="H401"),false);assert.equal(overall.environmental.outcomes.some(x=>x.code==="H401"),true);
assert.equal(M.classify({ingredients:[item(100,{acute:"1",mAcute:1})]}).environmental.enabled,false);
assert.equal(run([item(26,{acute:"2",chronic:"2"})]).outcomes.find(x=>x.code==="H401").pictograms.length,0);
assert.equal(run([item(26,{acute:"2",chronic:"2"})]).outcomes.find(x=>x.code==="H411").pictograms[0],"GHS09");
console.log("Mexico environmental checks passed");
