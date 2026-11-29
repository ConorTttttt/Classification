/* Mexico NMX-R-019-SCFI-2011 §§9.6–9.10; provisional ingredient paths.
 * Keep classification candidates distinct from NMX communication thresholds.
 */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory();
 else root.MEXICO_ADVANCED=factory();
})(typeof self!=="undefined"?self:this,function(){
 "use strict";
 const number=x=>(typeof x==="number"||typeof x==="string"&&x.trim()!=="")&&Number.isFinite(Number(x))?Number(x):null;
 const ge=(x,y)=>x>=y-1e-9;
 const severe=k=>["1","1A","1B"].includes(k);
 const text={H350:"Puede provocar cáncer",H351:"Susceptible de provocar cáncer",
 H360:"Puede perjudicar la fertilidad o dañar al feto",H361:"Susceptible de perjudicar la fertilidad o dañar al feto",
 H362:"Puede perjudicar a los niños alimentados con leche materna",
 H370:"Provoca daños en los órganos",H371:"Puede provocar daños en los órganos",
 H372:"Provoca daños en los órganos tras exposiciones prolongadas o repetidas",
 H373:"Puede provocar daños en los órganos tras exposiciones prolongadas o repetidas",
 H335:"Puede irritar las vías respiratorias",H336:"Puede provocar somnolencia o vértigo",
 H304:"Puede ser mortal en caso de ingestión y de penetración en las vías respiratorias",
 H305:"Puede ser nocivo en caso de ingestión y de penetración en las vías respiratorias"};
 function calculate(input){
  const product=input.product||{}, isGas=product.state==="gas", results=[];
  const rows=(input.ingredients||[]).map((i,index)=>({name:i.name||"Ingredient "+(index+1),pct:number(isGas?i.volumePct:i.pct),h:i.health||{}}));
  const total=rows.reduce((s,r)=>s+(r.pct||0),0);
  const hold=input.otherEvidence===true||!["solid","liquid","gas"].includes(product.state)||rows.some(r=>r.pct===null||r.pct<0||r.pct>100)||total<=0||total>100+1e-8;
  const cat=(r,key)=>String(r.h[key]??"").trim();
  function emit(route,category,code,ref,steps,notes,extraHold=false,extra={}){
   const danger=["H350","H360","H370","H372","H304"].includes(code);
   const status=hold||extraHold?"evidence_review":category?"provisional":"not_established";
   results.push({route,category,code,spanish:text[code],signal:code&&code!=="H362"?(danger?"Peligro":"Atención"):null,
    pictograms:!code||code==="H362"?[]:["H335","H336"].includes(code)?["GHS07"]:["GHS08"],ref,status,steps,
    notes:[...notes,"No absent outcome establishes non-classification.",...(hold?["Confirm concentration basis, physical state and absence of overriding whole-mixture/bridging evidence."]:[])],...extra});
  }
  for(const key of ["carc","repro","lactation"]){
   const carc=key==="carc", lact=key==="lactation";
   const ref=carc?"NMX 9.6.3.3–4 Table 47; 7.6.1":"NMX 9.7.5.3.1–6 Table 49; 7.6.1";
   const triggers=[],steps=[],notes=[],missing=[];let blocked=false;
   for(const r of rows){
    if(!(r.pct>0))continue;
    const k=cat(r,key);
    if(!k){if(ge(r.pct,0.1))missing.push({ingredient:r.name,pct:r.pct});continue;}
    if(!(lact?["1","none"]:["1","1A","1B","2","none"]).includes(k)){blocked=true;notes.push(r.name+": invalid category");continue;}
    if(r.h.specificEvidence===true)blocked=true;
    if(k==="none")continue;
    const threshold=carc?(k==="2"?1:0.1):k==="2"?3:0.3;
    steps.push(r.name+": "+r.pct+"% Category "+k+"; NMX lower threshold 0.1%; higher threshold "+threshold+"%.");
    if(ge(r.pct,0.1))triggers.push({ingredient:r.name,pct:r.pct,ingredientCategory:k,
     category:lact?"additional":severe(k)?"1":"2",sdsInformation:"required by NMX",
     labelStatus:carc&&k==="2"?"authority_specific_review":ge(r.pct,threshold)?"higher_threshold_met":"optional_warning_under_NMX"});
   }
   const category=triggers.some(t=>t.category==="1")?"1":triggers.some(t=>t.category==="2")?"2":triggers.length?"additional":null;
   const chosen=triggers.filter(t=>t.category===category);
   const labelStatus=chosen.some(t=>t.labelStatus==="higher_threshold_met")?"higher_threshold_met":chosen.some(t=>t.labelStatus==="authority_specific_review")?"authority_specific_review":chosen.length?"optional_warning_under_NMX":null;
   if(labelStatus==="authority_specific_review")notes.push("NMX Table 47 classifies Category 2 at 0.1%; §9.6.3.4 defers label cutoffs to specific standards. Do not infer a Mexican mandatory label threshold from CLP.");
   if(labelStatus==="optional_warning_under_NMX")notes.push("NMX requires SDS information at this level; label warning is facultative under NMX. Verify workplace NOM obligations before label approval.");
   if(category==="1")notes.push("Generic Category 1; exact subcategory, reproductive effects and route-specific wording require review.");
   if(blocked)notes.push("Specific or invalid ingredient evidence requires review.");
   emit(key,category,category?(carc?(category==="1"?"H350":"H351"):lact?"H362":category==="1"?"H360":"H361"):null,ref,steps,notes,blocked,{missing,communication:triggers,labelStatus});
  }
  for(const key of ["stotSE","stotRE"]){
   const se=key==="stotSE",ref=se?"NMX 9.8.8.3 Table 52, 9.8.8.3.2–7":"NMX 9.9.6.3 Table 56; 9.8.8.3.2–7";
   const steps=[],notes=[],missing=[],triggers=[];let blocked=false;
   for(const r of rows){
    if(!(r.pct>0))continue;
    const k=cat(r,key);
    if(!k){if(ge(r.pct,1))missing.push({ingredient:r.name,pct:r.pct});continue;}
    if(!["1","2","none"].includes(k)){blocked=true;notes.push(r.name+": invalid category");continue;}
    if(r.h.specificEvidence===true)blocked=true;
    if(k==="none")continue;
    const organs=String(r.h[key+"Organs"]||"").trim();
    steps.push(r.name+": "+r.pct+"% Category "+k+(organs?"; organs: "+organs:"; organs not supplied"));
    if(ge(r.pct,1))triggers.push({ingredient:r.name,pct:r.pct,ingredientCategory:k,organs,
     sdsInformation:"required by NMX",higherThreshold:ge(r.pct,10),
     candidates:k==="1"?(ge(r.pct,10)?["1"]:["1","2"]):["2"]});
   }
   const high=triggers.filter(t=>t.higherThreshold), low=triggers.filter(t=>!t.higherThreshold);
   const category=high.some(t=>t.ingredientCategory==="1")?"1":high.length?"2":null;
   if(low.length)notes.push("NMX tables list alternative 1% and 10% thresholds; Cat 1 at 1–<10% also permits expert Cat 2 assessment. Lower threshold candidates are separately retained for review.");
   if(triggers.length)notes.push("Verify target organs, exposure route and synergistic effects; do not discard distinct organ effects when a more severe category exists.");
   if(high.some(t=>t.ingredientCategory==="1")&&high.some(t=>t.ingredientCategory==="2"))notes.push("Mixed categories across organs require expert review; both candidates retained in communication details.");
   emit(key,category,category?(se?(category==="1"?"H370":"H371"):(category==="1"?"H372":"H373")):null,ref,steps,notes,blocked||(!category&&low.length>0),
    {missing,communication:triggers,lowerThresholdCandidates:low,additionalReview:low.length>0||high.some(t=>t.ingredientCategory!==category)});
  }
  for(const [key,code] of [["stotResp","H335"],["stotNarc","H336"]]){
   const matches=rows.filter(r=>r.pct>0&&cat(r,key)==="3"),sum=matches.reduce((a,r)=>a+r.pct,0);
   emit(key,matches.length?"3":null,matches.length?code:null,"NMX 9.8.7; 9.8.8; Annex A2.25",
    matches.map(r=>r.name+": "+r.pct+"%"),["Category 3 evidence screen only; NMX does not specify a numerical ingredient mixture trigger in the reviewed clauses. Effects assessed separately; no CLP 20% rule imported."],matches.length>0,
    {sumPct:sum,missing:rows.filter(r=>r.pct>=1&&!cat(r,key)).map(r=>({ingredient:r.name,pct:r.pct}))});
  }
  const ref="NMX 9.10.4.3.1–2; Table 59";
  let sum1=0,sum2=0,blocked=false;const steps=[],notes=[],missing=[];
  for(const r of rows){
   if(!(r.pct>0))continue;
   const k=cat(r,"asp");
   if(!k){missing.push({ingredient:r.name,pct:r.pct});continue;}
   if(!["1","2","none"].includes(k)){blocked=true;continue;}
   if(r.h.specificEvidence===true)blocked=true;
   if(k==="1")sum1+=r.pct;else if(k==="2")sum2+=r.pct;
   if(k!=="none")steps.push(r.name+": "+r.pct+"% Category "+k);
  }
  const visc=number(product.viscosity40);
  steps.push("Category 1 sum "+sum1+"%; Category 2 sum "+sum2+"%; finished-mixture viscosity at 40 °C: "+(visc===null?"missing":visc+" mm²/s"));
  const category=ge(sum1,10)&&visc!==null&&visc>0&&visc<=20.5?"1":ge(sum2,10)&&visc!==null&&visc>0&&visc<=14?"2":null;
  if(product.state!=="liquid"||product.aerosol!==false||product.homogeneous!==true||visc===null||visc<=0||product.viscosityEvidence!==true){
   blocked=true;notes.push("Confirm homogeneous non-aerosol liquid and supported kinematic viscosity at 40 °C. Phase-separated layers, spray presentation and missing viscosity require independent review.");
  }
  if(category==="2"){blocked=true;notes.push("Category 2 requires expert judgement of surface tension, water solubility, boiling point and volatility (especially water mixtures).");}
  emit("asp",category,category==="1"?"H304":category==="2"?"H305":null,ref,steps,notes,blocked,{missing,sum1,sum2,viscosity40:visc});
  return results;
 }
 return {calculate};
});
