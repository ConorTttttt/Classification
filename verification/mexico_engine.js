/* Mexico workplace GHS pilot. Independent of CLP and WHMIS.
 * Technical basis: NMX-R-019-SCFI-2011 §§8.6, 9.1; NOM-018-STPS-2015 Appendix C.
 * Candidate calculations only; no complete label or SDS determination.
 */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.MEXICO=factory();
})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  const HEALTH=typeof module==="object"&&module.exports?require("./mexico_health.js"):globalThis.MEXICO_HEALTH;
  const ADVANCED=typeof module==="object"&&module.exports?require("./mexico_advanced_health.js"):globalThis.MEXICO_ADVANCED;
  const ENV=typeof module==="object"&&module.exports?require("./mexico_environment.js"):globalThis.MEXICO_ENV;
  const PROFILE=Object.freeze({id:"MX-NOM018-2015-NMX019-2011-pilot",
    country:"Mexico", regulation:"NOM-018-STPS-2015", technicalBasis:"NMX-R-019-SCFI-2011",
    ghs:"NMX partially aligned with UN GHS Rev. 3 (2009); NOM partially aligned with Rev. 5",
    complete:false});
  const ROUTES=Object.freeze({
    oral:{unit:"mg/kg",limits:[5,50,300,2000,5000],points:[0.5,5,100,500,2500],
      codes:["H300","H300","H301","H302","H303"]},
    dermal:{unit:"mg/kg",limits:[50,200,1000,2000,5000],points:[5,50,300,1100,2500],
      codes:["H310","H310","H311","H312","H313"]}
  });
  const INHALATION=Object.freeze({
    gas:{unit:"ppmV",limits:[100,500,2500,20000],points:[10,100,700,3500],codes:["H330","H330","H331","H332"]},
    vapour:{unit:"mg/L",limits:[0.5,2,10,20],points:[0.05,0.5,3,11],codes:["H330","H330","H331","H332"]},
    dust_mist:{unit:"mg/L",limits:[0.05,0.5,1,5],points:[0.005,0.05,0.5,1.5],codes:["H330","H330","H331","H332"]}
  });
  const definition=route=>ROUTES[route]||INHALATION[route];
  const HTEXT=Object.freeze({H224:"Líquido y vapores extremadamente inflamables",
    H225:"Líquido y vapores muy inflamables",H226:"Líquido y vapores inflamables",
    H227:"Líquido combustible",H300:"Mortal en caso de ingestión",
    H301:"Tóxico en caso de ingestión",H302:"Nocivo en caso de ingestión",
    H303:"Puede ser nocivo en caso de ingestión",H310:"Mortal en contacto con la piel",
    H311:"Tóxico en contacto con la piel",H312:"Nocivo en contacto con la piel",
    H313:"Puede ser nocivo en contacto con la piel",H330:"Mortal si se inhala",H331:"Tóxico si se inhala",H332:"Nocivo si se inhala"});
  const NOT_ASSESSED=Object.freeze(["Inhalation Category 5, mixed inhalation forms, near-gas vapours and respiratory tract corrosion; Category 5 evidence beyond numeric estimates",
    "Skin corrosion subcategory assignment, eye Category 2B, pH/buffering and specific concentration limits; CMR subcategories and specific effect wording, STOT lower-threshold/Category 3 decisions, aspiration Category 2 expert review and separated layers",
    "All physical classes other than the limited flammable-liquid path",
    "Environmental raw chronic toxicity data and complex evidence (separate Chapter 10 assessment); scope exclusions, transport classifications",
    "Whole-mixture acute toxicity data, bridging, specific evidence, final label precedence, P-statements, complete SDS disclosure"]);
  const number=v=> (typeof v==="number" || typeof v==="string"&&v.trim()!=="") && Number.isFinite(Number(v))?Number(v):null;
  const entered=v=>v!==undefined&&v!==null&&v!=="";
  function category(ate,route){
    if(!definition(route)||!(ate>0)||!Number.isFinite(ate))return null;
    const k=definition(route).limits.findIndex(v=>ate<=v);
    return k<0?null:k+1;
  }
  function resolve(raw,route){
    if(!raw||typeof raw!=="object")return {kind:"unknown"};
    const c=number(raw.category); let a=number(raw.ate);
    if(raw.notAcute===true){
      if(entered(raw.ate)||entered(raw.category)||raw.unknown===true)return {kind:"invalid",reason:"Conflicting toxicity evidence"};
      return {kind:"negative",source:"User-declared supporting negative evidence"};
    }
    if(raw.unknown===true&&(entered(raw.ate)||entered(raw.category)))return {kind:"invalid",reason:"Unknown status conflicts with entered data"};
    if(entered(raw.category)&&(!Number.isInteger(c)||c<1||c>definition(route).limits.length))return {kind:"invalid",reason:"Invalid category"};
    if(entered(raw.ate)){
      if(!(a>0))return {kind:"invalid",reason:"ATE must be positive"};
      if(INHALATION[route]){
        const hours=number(raw.hours);
        if(hours!==1&&hours!==4)return {kind:"invalid",reason:"Inhalation ATE requires a documented 1h or 4h basis"};
        if(hours===1)a/=route==="dust_mist"?4:2;
      }
      if(c!==null&&category(a,route)!==c)return {kind:"invalid",reason:"ATE and category disagree"};
      return {kind:"known",ate:a,category:category(a,route),source:INHALATION[route]&&number(raw.hours)===1?"Entered 1h value converted to 4h (NMX 9.1.2.1)":"Entered route-specific ATE"};
    }
    if(c!==null)return {kind:"known",ate:definition(route).points[c-1],category:c,source:"NMX Table 31 point estimate"};
    return {kind:"unknown"};
  }
  function acute(ingredients,total,route,hold){
    const def=definition(route), contributions=[], missing=[], excluded=[], issues=[];
    let unknown=Math.max(0,100-total), denominator=0;
    if(unknown>1e-8)missing.push({ingredient:"Unentered formulation balance",pct:unknown,assumption:true});
    ingredients.forEach((i,index)=>{
      const pct=number(i.pct), name=i.name||"Ingredient "+(index+1);
      if(!pct)return;
      const raw=i.acute&&i.acute[route], v=resolve(raw,route);
      if(v.kind==="invalid"){issues.push(name+": "+v.reason);return;}
      const relevant=pct>=1||v.category===1||v.category===2||raw&&raw.relevantBelow1===true;
      if(!relevant){excluded.push({ingredient:name,pct,reason:"Below relevance threshold (NMX 9.1.3.6.1)"});return;}
      if(v.kind==="unknown"){unknown+=pct;missing.push({ingredient:name,pct});return;}
      if(v.kind==="negative"||v.category===null){excluded.push({ingredient:name,pct,reason:v.source+"; no numeric contribution within implemented categories"});return;}
      const term=pct/v.ate;denominator+=term;
      contributions.push({ingredient:name,pct,ate:v.ate,term,source:v.source});
    });
    const modified=unknown>10+1e-8, numerator=modified?Math.max(0,100-unknown):100;
    const ate=issues.length||denominator<=0||numerator<=0?null:numerator/denominator;
    const cat=category(ate,route);
    const status=issues.length?"invalid":hold?"evidence_review":cat?"provisional":"not_established";
    return {route,unit:def.unit,ref:"NMX 9.1.3.6.1, 9.1.5.1–2; Tables 30–31",
      status,ate,category:cat,unknownPct:unknown,numerator,denominator,
      formula:modified?"Equation 3 (corrected)":"Equation 2 (unmodified)",
      contributions,missing,excluded,issues,
      disclosureReview:missing.some(m=>m.pct>=1),
      notes:["Ingredient-only screening; no absent classification establishes safety.",
        ...(unknown>0?["Unknown relevant toxicity; missing formulation balance treated as unknown for this pilot."]:[]),
        ...(cat===5?["Category 5 numerical candidate only; review NMX 9.1.1.4.3 and 9.1.1.6–7 evidence before assigning."]:[]),
        ...(hold?["Whole-mixture or bridging evidence declared; candidate withheld pending review."]:[])]};
  }
  function flammable(product){
    const ref="NMX 8.6.1 Table 10; 8.6.2 Table 11";
    if(product.state!=="liquid"||product.aerosol!==false)
      return {route:"flammableLiquid",ref,status:"not_assessed",category:null,notes:["Confirm liquid state and non-aerosol presentation; aerosols are assessed separately."]};
    const fp=number(product.flashPoint), bp=number(product.initialBoilingPoint);
    if(fp===null||fp<23&&bp===null||product.flashPointEvidence!==true)
      return {route:"flammableLiquid",ref,status:"not_assessed",category:null,notes:["Enter supported whole-product flash point and, below 23 °C, initial boiling point."]};
    const cat=fp<23?(bp<=35?1:2):fp<=60?3:fp<=93?4:null;
    return {route:"flammableLiquid",ref,status:cat?"provisional":"not_established",category:cat,
      flashPoint:fp,initialBoilingPoint:bp,notes:["Numerical Table 10 screening only; verify test method, special cases and other physical hazards."]};
  }
  function outcome(c){
    const k=c.category, liquid=c.route==="flammableLiquid";
    const code=liquid?["H224","H225","H226","H227"][k-1]:definition(c.route).codes[k-1];
    return {id:c.route,category:k,code,spanish:HTEXT[code],status:"provisional",
      signal:(liquid?k<=2:k<=3)?"Peligro":"Atención",
      pictograms:liquid?(k<=3?["GHS02"]:[]):k<=3?["GHS06"]:k===4?["GHS07"]:[],
      ref:c.ref+"; NOM Appendix C"};
  }
  function classify(input={}){
    const ingredients=Array.isArray(input.ingredients)?input.ingredients:[], issues=[];
    let total=0;
    if(!ingredients.length)issues.push("No ingredients supplied.");
    ingredients.forEach((i,index)=>{
      const pct=number(i&&i.pct);
      if(pct===null||pct<0||pct>100)issues.push("Ingredient "+(index+1)+": invalid concentration");
      else total+=pct;
    });
    if(total>100+1e-8)issues.push("Concentration exceeds 100%.");
    if(total<=0)issues.push("No positive concentration supplied.");
    const valid=!issues.length;
    const calculations=valid?Object.keys(ROUTES).map(r=>acute(ingredients,total,r,input.otherEvidence===true)):[];
        const inhalation=input.inhalation||{};
    const form=inhalation.form;
    if(valid&&INHALATION[form]){
      let inhIngredients=ingredients, inhTotal=total;
      let issue=null;
      if(form==="gas"){
        // Gas concentration basis must be supplied independently; never use mass percentages.
        inhIngredients=ingredients.map(i=>({...i,pct:i.volumePct}));
        if(inhIngredients.some(i=>number(i.pct)===null||number(i.pct)<0||number(i.pct)>100))
          issue="Gas calculation requires volume % for every ingredient.";
        else {
          inhTotal=inhIngredients.reduce((s,i)=>s+number(i.pct),0);
          if(inhTotal<=0||inhTotal>100+1e-8)issue="Gas volume percentages must total >0 and ≤100%.";
        }
      }
      if(inhalation.singleFormConfirmed!==true)issue="Confirm single compatible inhalation form and units for all relevant ingredients.";
      if(ingredients.some(i=>Object.keys(INHALATION).some(k=>k!==form&&i.acute&&i.acute[k]&&Object.keys(i.acute[k]).length)))
        issue="Mixed inhalation form evidence requires expert review; no cross-form ATE conversion performed.";
      if(issue)calculations.push({route:form,category:null,status:"evidence_review",ref:"NMX 9.1.2, 9.1.3.6.1",notes:[issue]});
      else {
        const result=acute(inhIngredients,inhTotal,form,input.otherEvidence===true);
        result.ref+="; NMX 9.1.2.1–2";
        result.notes.push("Only Categories 1–4 have numeric inhalation thresholds/point estimates in NMX Tables 30–31. Review Category 5 and respiratory corrosivity independently.");
        calculations.push(result);
      }
    }else calculations.push({route:"inhalation",category:null,status:"not_assessed",ref:"NMX 9.1.2",notes:["Select the applicable inhalation form and provide compatible evidence."]});
    if(valid&&HEALTH)calculations.push(...HEALTH.calculate(input));
    else if(valid)calculations.push({route:"health",status:"not_assessed",category:null,ref:"NMX §§9.2–9.5",notes:["Health module unavailable."]});
    if(valid&&ADVANCED)calculations.push(...ADVANCED.calculate(input));
    else if(valid)calculations.push({route:"advancedHealth",status:"not_assessed",category:null,ref:"NMX §§9.6–9.10",notes:["Advanced health module unavailable."]});
    const physical=flammable(input.product||{});
    calculations.push(physical);
    for(const c of calculations)if(c.issues&&c.issues.length)issues.push(...c.issues);
    const outcomes=calculations.filter(c=>c.status==="provisional"&&c.category).map(c=>c.code?{id:c.route,category:c.category,code:c.code,spanish:c.spanish,signal:c.signal,pictograms:c.pictograms,status:c.status,labelStatus:c.labelStatus,additionalReview:c.additionalReview,ref:c.ref+"; NOM Appendix C"}:outcome(c));
    const environmental=ENV?ENV.calculate(input,valid):{enabled:input.environmental?.enabled===true,complete:false,outcomes:[],calculations:[],note:"Environmental module unavailable."};
    return {profile:PROFILE,complete:false,valid:!issues.length,totalPct:total,environmental,
      unenteredPct:Math.max(0,100-total),issues,calculations,outcomes,communication:calculations.flatMap(c=>(c.communication||[]).map(t=>({...t,route:c.route,status:c.status,ref:c.ref}))),notAssessed:[...NOT_ASSESSED],
      review:["Verify jurisdiction-specific raw-material evidence and whole-mixture/bridging data.",
        "No complete classification or final Mexican label/SDS is produced.",
        ...(total<100-1e-8?["Incomplete formulation: do not normalise entered concentrations to 100%."]:[])]};
  }
  return {PROFILE,ROUTES,INHALATION,HTEXT,NOT_ASSESSED,category,classify};
});
