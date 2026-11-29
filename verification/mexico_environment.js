/* NMX-R-019-SCFI-2011 Chapter 10, environmental assessment only.
 * Independent of workplace NOM health/physical outcomes. No CLP cutoffs imported.
 */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory();
 else root.MEXICO_ENV=factory();
})(typeof self!=="undefined"?self:this,function(){
 "use strict";
 const EPS=1e-9;
 const n=v=>(typeof v==="number"||typeof v==="string"&&v.trim()!=="")&&Number.isFinite(Number(v))?Number(v):null;
 const str=v=>String(v??"").trim();
 const present=v=>v!==undefined&&v!==null&&v!=="";
 const codes={aquaticAcute:["H400","H401","H402"],aquaticChronic:["H410","H411","H412","H413"],ozone:["H420"]};
 const texts={H400:"Muy tóxico para los organismos acuáticos",H401:"Tóxico para los organismos acuáticos",H402:"Nocivo para los organismos acuáticos",H410:"Muy tóxico para los organismos acuáticos, con efectos nocivos duraderos",H411:"Tóxico para los organismos acuáticos, con efectos nocivos duraderos",H412:"Nocivo para los organismos acuáticos, con efectos nocivos duraderos",H413:"Puede ser nocivo para los organismos acuáticos, con efectos nocivos duraderos",H420:"Causa daños a la salud pública y el medio ambiente al destruir el ozono en la atmósfera superior"};
 const unsupported=["Chronic classification from raw NOEC/ECx, degradation or bioaccumulation data; use supported NMX-compatible chronic ingredient categories.",
 "Whole-mixture tests, bridging, metals/poorly soluble substances and complex evidence require independent review.",
 "Montreal Protocol identity/list verification and sector-specific environmental obligations.",
 "Final environmental label, precautionary statements and SDS approval."];
 function acuteCategory(v){return v>0&&v<=1?1:v>1&&v<=10?2:v>10&&v<=100?3:null;}
 function mFactor(v){
  if(!Number.isFinite(v)||v<=0||v>1)return null;
  // Table 65: exact powers of ten belong to the more severe interval.
  const exp=Math.floor(-Math.log10(v)+1e-12);
  const m=10**exp;
  return Number.isSafeInteger(m)?m:null;
 }
 function validM(m){return Number.isSafeInteger(m)&&m>=1&&Math.abs(Math.log10(m)-Math.round(Math.log10(m)))<1e-12;}
 function summarize(s,weighted,chronic){
  const values=[weighted,10*weighted+s[2],100*weighted+10*s[2]+s[3]];
  if(chronic)values.push(s[1]+s[2]+s[3]+s[4]);
  const first=fn=>{const i=values.findIndex(fn);return i<0?null:i+1;};
  return {values,tableCategory:first(v=>v>25+EPS),annexCategory:first(v=>v>=25-EPS)};
 }
 function calculate(input,valid=true){
  const enabled=input.environmental?.enabled===true;
  const profile="NMX Chapter 10 — separate environmental assessment";
  const result={enabled,profile,complete:false,calculations:[],outcomes:[],notAssessed:[...unsupported]};
  if(!enabled||!valid){result.note=enabled?"Invalid formulation concentrations; environmental assessment blocked.":"Environmental assessment not requested.";return result;}
  const opts=input.environmental||{}, rows=(input.ingredients||[]).map((i,index)=>({name:i.name||"Ingredient "+(index+1),pct:n(i.pct),e:i.environment||{}})).filter(r=>r.pct>0);
  const total=rows.reduce((s,r)=>s+r.pct,0);
  const balance=Math.max(0,100-total);
  const hold=opts.otherEvidence===true;
  const scope="Separate from NOM workplace hazard classification; review applicable environmental authority requirements.";
  function emit(route,category,status,ref,steps,notes,extra={}){
   const code=category?codes[route][category-1]:null;
   const signal=code&&(category===1)?"Atención":null;
   const pictograms=route==="ozone"&&code?["GHS07"]:code&&(category===1||route==="aquaticChronic"&&category===2)?["GHS09"]:[];
   const row={route,category,status,code,spanish:texts[code],signal,pictograms,ref,steps,notes:[scope,...notes],...extra};
   result.calculations.push(row);
   if(status==="provisional"&&code)result.outcomes.push({id:route,category,status,code,spanish:row.spanish,signal,pictograms,ref,scope:"environmental"});
  }
  for(const route of ["aquaticAcute","aquaticChronic"]){
   const chronic=route==="aquaticChronic", key=chronic?"chronic":"acute", max=chronic?4:3;
   const ref="NMX 10.1.3.1, 10.1.3.5–6, Tables "+(chronic?"64–65, 67":"63, 65–66")+"; Annex A2.28";
   const s=[0,0,0,0,0], missing=[], excluded=[], contributions=[], steps=[], notes=[], raw=[];
   let weighted=0,blocked=hold;
   if(balance>EPS)missing.push({ingredient:"Unentered formulation balance",pct:balance,assumption:true});
   function add(name,pct,k,m,source){
    s[k]+=pct;if(k===1)weighted+=pct*m;
    contributions.push({ingredient:name,pct,category:k,mFactor:k===1?m:null,weightedPct:k===1?pct*m:pct,source});
   }
   for(const r of rows){
    const {name,pct,e}=r, k=str(e[key]), val=n(e.acuteValue);
    const useData=!chronic&&k==="data";
    const relevant=pct>=1-EPS||k==="1"||e.relevantBelow1===true||useData&&acuteCategory(val)===1;
    if(!relevant){excluded.push({ingredient:name,pct,reason:"Below 1% relevance screen; verify relevance for very toxic or other special ingredients."});continue;}
    if(e.specificEvidence===true){blocked=true;notes.push(name+": special evidence requires review.");}
    if(k==="none"){if(!chronic&&present(e.acuteValue)){blocked=true;notes.push(name+": negative acute declaration conflicts with entered test data.");}continue;}
    if(useData){
     if(!(val>0)||e.acuteDataConfirmed!==true||!["fish","crustacean","algae","mostSensitive"].includes(e.acuteSpecies)){
      blocked=true;missing.push({ingredient:name,pct});notes.push(name+": usable confirmed acute endpoint and organism required.");continue;}
     raw.push({ingredient:name,pct,value:val,species:e.acuteSpecies});continue;
    }
    if(!k){missing.push({ingredient:name,pct});continue;}
    const cat=Number(k);
    if(!Number.isInteger(cat)||cat<1||cat>max){blocked=true;missing.push({ingredient:name,pct});notes.push(name+": invalid "+key+" category.");continue;}
    let m=1;
    if(cat===1){
     const field=chronic?e.mChronic:e.mAcute;
     const derived=!chronic&&val>0?mFactor(val):null;
     if(present(field)){
      m=n(field);
      if(!validM(m)){blocked=true;notes.push(name+": invalid M-factor (positive power of ten required).");m=1;}
      if(derived!==null&&m!==derived){blocked=true;notes.push(name+": entered acute M-factor differs from Table 65 value.");}
     }else if(derived!==null&&e.acuteDataConfirmed===true)m=derived;
     else {blocked=true;notes.push(name+": Category 1 M-factor missing; M=1 shown only as a lower-bound contribution.");}
    }
    if(!chronic&&present(e.acuteValue)&&(!(val>0)||acuteCategory(val)!==cat)){blocked=true;notes.push(name+": entered acute category conflicts with test endpoint.");}
    if(!Number.isFinite(pct*m)||pct*m>Number.MAX_SAFE_INTEGER){blocked=true;notes.push(name+": weighted contribution exceeds supported numeric range.");continue;}
    add(name,pct,cat,m,"Declared NMX-compatible category");
   }
   let addition=null;
   if(raw.length){
    const pct=raw.reduce((a,r)=>a+r.pct,0), denominator=raw.reduce((a,r)=>a+r.pct/r.value,0);
    const value=pct/denominator, k=acuteCategory(value), m=k===1?mFactor(value):1;
    addition={pct,denominator,value,category:k,mFactor:k===1?m:null,components:raw};
    if(new Set(raw.map(r=>r.species)).size>1||raw.some(r=>r.species==="mostSensitive")){
     notes.push("Mixed organism data: confirm most sensitive endpoint for every ingredient if common-species data are unavailable (10.1.3.5.3).");
     if(opts.mostSensitiveConfirmed!==true)blocked=true;
    }
    if(!Number.isFinite(value)||value<=0||k===1&&m===null){blocked=true;notes.push("Equation 5 result outside supported numeric range.");}
    else if(k)add("Test-data fraction (Equation 5)",pct,k,m,"Fraction C(E)L50 = "+value+" mg/L");
    steps.push("Equation 5: "+pct+" / "+denominator+" = "+value+" mg/L (fraction only; not renormalised to whole formulation).");
   }
   const summary=summarize(s,weighted,chronic), category=summary.annexCategory;
   const conflict=summary.tableCategory!==summary.annexCategory;
   if(conflict){blocked=true;notes.push("Boundary discrepancy: Tables 63/64 use >25%; Annex A2.28 uses ≥25%. Both candidates retained for review.");}
   steps.push("Unweighted category totals: "+s.slice(1,max+1).join(", ")+"%; weighted Category 1 = "+weighted+"%.");
   summary.values.forEach((v,i)=>steps.push("Category "+(i+1)+" summation = "+v+"% (25% boundary)."));
   const unknownPct=missing.reduce((a,r)=>a+r.pct,0);
   if(unknownPct>EPS)notes.push("Unknown aquatic hazard: no definitive category; result based on available information (10.1.3.6).");
   if(hold)notes.push("Whole-mixture/bridging environmental evidence declared; ingredient candidates held.");
   emit(route,category,blocked?"evidence_review":category?"provisional":"not_established",ref,steps,notes,
     {unknownPct,missing,excluded,contributions,addition,categoryTotals:s.slice(1,max+1),weightedCategory1:weighted,
      summationValues:summary.values,tableCategory:summary.tableCategory,annexCategory:summary.annexCategory,
      supplementalSpanish:unknownPct>EPS?Number(unknownPct.toPrecision(10))+" % de la mezcla está constituida por uno o varios componentes de peligro desconocido para el medio ambiente acuático.":null});
  }
  const ozoneRef="NMX 10.2.2 Table 68; 10.2.3 Table 69; Annex A2.29";
  const matches=[],missing=[],notes=[];let blocked=opts.ozoneScopeConfirmed!==true;
  if(balance>EPS)missing.push({ingredient:"Unentered formulation balance",pct:balance,assumption:true});
  for(const {name,pct,e} of rows){
   const k=str(e.ozone);
   if(pct<0.1-EPS)continue;
   if(k==="listed")matches.push({ingredient:name,pct});
   else if(k!=="none")missing.push({ingredient:name,pct});
   if(k&& !["listed","none"].includes(k)){blocked=true;notes.push(name+": invalid ozone declaration.");}
  }
  if(blocked)notes.push("Confirm in-scope chemical mixture and verify Montreal Protocol listing; equipment and excluded medical aerosols require scope review.");
  if(missing.length)notes.push("Missing ozone listing evidence; absence of a candidate is not a negative determination.");
  emit("ozone",matches.length?1:null,blocked?"evidence_review":matches.length?"provisional":"not_established",ozoneRef,
   matches.map(r=>r.ingredient+": "+r.pct+"% individually ≥0.1%"),notes,{missing,contributions:matches});
  return result;
 }
 return {calculate,mFactor,acuteCategory,summarize};
});
