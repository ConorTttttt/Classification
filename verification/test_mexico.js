const assert=require("node:assert/strict");
const M=require("./mexico_engine.js");
const negative={notAcute:true};
const ingredient=(pct,oral,dermal=negative)=>({pct,acute:{oral,dermal}});
const run=(ingredients,extra={})=>M.classify({ingredients,...extra});
const oral=r=>r.calculations.find(c=>c.route==="oral");
const physical=r=>r.calculations.find(c=>c.route==="flammableLiquid");
for(const [route,def] of Object.entries(M.ROUTES)){
  def.limits.forEach((v,i)=>assert.equal(M.category(v,route),i+1));
  assert.equal(M.category(5000.01,route),null);
  assert.equal(M.category(0,route),null);
}
let r=run([ingredient(90,{ate:100}),ingredient(10,{})]);
assert.equal(oral(r).numerator,100);
assert.equal(oral(r).formula,"Equation 2 (unmodified)");
assert.equal(oral(r).unknownPct,10);
r=run([ingredient(80,{ate:100}),ingredient(20,{})]);
assert.equal(oral(r).numerator,80);
assert.equal(oral(r).ate,100);
assert.equal(oral(r).formula,"Equation 3 (corrected)");
r=run([ingredient(80,{category:3})]);
assert.equal(r.unenteredPct,20);
assert.equal(oral(r).ate,100);
assert.equal(oral(r).missing[0].assumption,true);
assert.equal(r.complete,false);
r=run([ingredient(100,{category:5},{category:5})]);
assert.equal(oral(r).ate,2500);
assert.equal(r.outcomes.find(o=>o.id==="oral").code,"H303");
assert.equal(r.outcomes.find(o=>o.id==="dermal").code,"H313");
assert.equal(r.outcomes.find(o=>o.id==="oral").pictograms.length,0);
r=run([ingredient(0.5,{category:1}),ingredient(99.5,negative)]);
assert.equal(oral(r).contributions.length,1);
assert.equal(oral(r).ate,100);
r=run([ingredient(100,{})]);
assert.equal(oral(r).ate,null);
assert.equal(oral(r).unknownPct,100);
assert.equal(oral(r).status,"not_established");
r=run([ingredient(100,{ate:0,category:3})]);
assert.equal(oral(r).status,"invalid");
assert.equal(r.valid,false);
r=run([ingredient(100,{ate:100,category:2})]);
assert.equal(oral(r).status,"invalid");
r=run([ingredient(100,{ate:100})],{otherEvidence:true});
assert.equal(oral(r).status,"evidence_review");
assert.equal(r.outcomes.some(o=>o.id==="oral"),false);
assert.equal(run([ingredient(101,negative)]).valid,false);
assert.equal(run([ingredient("",negative)]).valid,false);
const product=(fp,bp,aerosol=false)=>({state:"liquid",aerosol,flashPoint:fp,initialBoilingPoint:bp,flashPointEvidence:true});
for(const [fp,bp,k] of [[22,35,1],[22,35.1,2],[23,null,3],[60,null,3],[60.01,null,4],[93,null,4],[93.01,null,null]]){
  r=run([ingredient(100,negative)],{product:product(fp,bp)});
  assert.equal(physical(r).category,k);
  if(k===4){const o=r.outcomes.find(o=>o.id==="flammableLiquid");assert.equal(o.code,"H227");assert.equal(o.pictograms.length,0);assert.equal(o.signal,"Atención");}
}
assert.equal(physical(run([ingredient(100,negative)],{product:product(20,null)})).status,"not_assessed");
assert.equal(physical(run([ingredient(100,negative)],{product:product(20,30,true)})).status,"not_assessed");
assert.equal(physical(run([ingredient(100,negative)],{product:{...product(70,null),flashPointEvidence:false}})).status,"not_assessed");
console.log("Mexico pilot boundary and evidence tests passed");
