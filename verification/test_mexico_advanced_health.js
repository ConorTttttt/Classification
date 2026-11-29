const assert=require("node:assert/strict");
const M=require("./mexico_engine.js");
const item=(pct,health)=>({pct,health});
const run=(ingredients,extra={})=>M.classify({ingredients,product:{state:"liquid",aerosol:false,homogeneous:true,viscosity40:14,viscosityEvidence:true},...extra});
const get=(r,k)=>r.calculations.find(c=>c.route===k);
const one=(key,category,pct,extra)=>get(run([item(pct,{[key]:category})],extra),key);
for(const [pct,k] of [[0.099,null],[0.1,"2"],[1,"2"]]){
 const c=one("carc","2",pct);assert.equal(c.category,k);
 if(k){assert.equal(c.labelStatus,"authority_specific_review");assert.equal(c.communication[0].sdsInformation,"required by NMX");}
}
assert.equal(one("carc","1A",0.1).code,"H350");
for(const [key,cat,upper,code] of [["repro","1A",0.3,"H360"],["repro","2",3,"H361"],["lactation","1",0.3,"H362"]]){
 assert.equal(one(key,cat,0.099).category,null);
 let c=one(key,cat,0.1);assert.equal(c.code,code);assert.equal(c.labelStatus,"optional_warning_under_NMX");
 assert.equal(one(key,cat,upper-0.001).labelStatus,"optional_warning_under_NMX");
 assert.equal(one(key,cat,upper).labelStatus,"higher_threshold_met");
}
let r=run([item(0.3,{repro:"1B",lactation:"1"})]);
assert.ok(r.outcomes.some(o=>o.code==="H360"));
assert.ok(r.outcomes.some(o=>o.code==="H362"));
assert.equal(r.outcomes.find(o=>o.code==="H362").signal,null);
assert.equal(r.outcomes.find(o=>o.code==="H362").pictograms.length,0);
assert.equal(get(run([item(0.06,{carc:"2"}),item(0.06,{carc:"2"})]),"carc").category,null);
assert.equal(get(run([item(0.1,{carc:"1A"}),item(1,{carc:"2"})]),"carc").category,"1");
assert.equal(get(run([item(0.1,{carc:"1A"})],{otherEvidence:true}),"carc").status,"evidence_review");
assert.equal(get(run([item(0.1,{carc:"1A",specificEvidence:true})]),"carc").status,"evidence_review");
assert.equal(get(run([item(1,{repro:"bad"})]),"repro").status,"evidence_review");
for(const [key,h1,h2] of [["stotSE","H370","H371"],["stotRE","H372","H373"]]){
 assert.equal(one(key,"1",0.99).category,null);
 let c=one(key,"1",1);assert.equal(c.status,"evidence_review");assert.equal(c.lowerThresholdCandidates[0].candidates.join(","),"1,2");
 assert.equal(one(key,"1",9.99).status,"evidence_review");
 assert.equal(one(key,"1",10).code,h1);
 assert.equal(one(key,"2",1).status,"evidence_review");
 assert.equal(one(key,"2",9.99).status,"evidence_review");
 assert.equal(one(key,"2",10).code,h2);
 assert.equal(get(run([item(6,{[key]:"2"}),item(6,{[key]:"2"})]),key).status,"evidence_review");
 c=get(run([item(10,{[key]:"1",[key+"Organs"]:"liver"}),item(10,{[key]:"2",[key+"Organs"]:"kidney"})]),key);
 assert.equal(c.category,"1");assert.equal(c.communication.length,2);assert.equal(c.additionalReview,true);assert.equal(c.communication[1].organs,"kidney");
}
r=run([item(20,{stotResp:"3"}),item(10,{stotNarc:"3"})]);
assert.equal(get(r,"stotResp").sumPct,20);
assert.equal(get(r,"stotNarc").sumPct,10);
assert.equal(get(r,"stotResp").status,"evidence_review");
assert.equal(r.outcomes.some(o=>o.code==="H335"||o.code==="H336"),false);
const asp=(pct,category,viscosity,extra={})=>get(run([item(pct,{asp:category})],{product:{state:"liquid",aerosol:false,homogeneous:true,viscosity40:viscosity,viscosityEvidence:true,...extra}}),"asp");
assert.equal(asp(9.99,"1",20.5).category,null);
assert.equal(asp(10,"1",20.5).code,"H304");
assert.equal(asp(10,"1",20.5001).category,null);
assert.equal(asp(10,"2",14).code,"H305");
assert.equal(asp(10,"2",14).status,"evidence_review");
assert.equal(asp(10,"2",14.0001).category,null);
assert.equal(asp(10,"1",0).status,"evidence_review");
assert.equal(asp(10,"1","").status,"evidence_review");
assert.equal(asp(10,"1",20.5,{homogeneous:false}).status,"evidence_review");
assert.equal(asp(10,"1",20.5,{aerosol:true}).status,"evidence_review");
assert.equal(asp(10,"1",20.5,{viscosityEvidence:false}).status,"evidence_review");
r=run([item(5,{asp:"1"}),item(5,{asp:"1"})]);assert.equal(get(r,"asp").category,"1");
r=run([item(5,{asp:"1"}),item(5,{asp:"2"})]);assert.equal(get(r,"asp").category,null);
r=run([item(10,{asp:"1"}),item(10,{asp:"2"})]);assert.equal(get(r,"asp").category,"1");
assert.equal(get(run([{pct:100,volumePct:"",health:{carc:"1"}}],{product:{state:"gas"}}),"carc").status,"evidence_review");
r=run([item(0.1,{repro:"2"})]);assert.equal(r.communication.find(c=>c.route==="repro").labelStatus,"optional_warning_under_NMX");
assert.equal(r.outcomes.find(o=>o.id==="repro").labelStatus,"optional_warning_under_NMX");
assert.equal(r.complete,false);
console.log("Mexico advanced health checks passed");
