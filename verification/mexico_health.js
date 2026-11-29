/* Independent Mexican ingredient health screening, NMX §§9.2–9.5.
 * All outputs provisional; no SCL, bridging, or negative classification.
 */
(function(root,factory){
 if(typeof module==="object"&&module.exports)module.exports=factory();
 else root.MEXICO_HEALTH=factory();
})(typeof self!=="undefined"?self:this,function(){
 "use strict";
 const ge=(x,y)=>x>=y-1e-9;
 const text={
  H314:"Provoca graves quemaduras en la piel y lesiones oculares",
  H315:"Provoca irritación cutánea",H316:"Provoca una leve irritación cutánea",
  H318:"Provoca lesiones oculares graves",H319:"Provoca irritación ocular grave",
  H317:"Puede provocar una reacción cutánea alérgica",
  H334:"Puede provocar síntomas de alergia o asma o dificultades respiratorias si se inhala",
  H340:"Puede provocar defectos genéticos",H341:"Susceptible de provocar defectos genéticos"
 };
 const valid={skin:["1","1A","1B","1C","2","3","none"],eye:["1","2","2A","2B","none"],
  skinSens:["1","1A","1B","none"],respSens:["1","1A","1B","none"],muta:["1","1A","1B","2","none"]};
 const cat=(i,k)=>String((i.health||{})[k]??"").trim();
 const corrosive=c=>["1","1A","1B","1C"].includes(c);
 const severe=c=>["1","1A","1B"].includes(c);
 const num=v=> (typeof v==="number"||typeof v==="string"&&v.trim()!=="")&&Number.isFinite(Number(v))?Number(v):null;
 function calculate(input){
  const ingredients=input.ingredients||[], results=[], product=input.product||{};
  const isGas=product.state==="gas", gasBasis=isGas?ingredients.map(i=>num(i.volumePct)):null;
  const basisValid=!isGas||gasBasis.every(x=>x!==null&&x>=0&&x<=100)&&gasBasis.reduce((a,b)=>a+b,0)>0&&gasBasis.reduce((a,b)=>a+b,0)<=100+1e-8;
  const entries=ingredients.map((i,index)=>({i,name:i.name||"Ingredient "+(index+1),pct:isGas?gasBasis[index]:Number(i.pct)}));
  const overallHold=input.otherEvidence===true||product.state!=="liquid"&&product.state!=="solid"&&product.state!=="gas"||!basisValid;
  const ph=num(product.pH);
  const phReview=product.strongAcidBase===true||ph!==null&&(ph<=2||ph>=11.5||ph<0||ph>14);
  function report(route,category,code,ref,steps,notes,extraHold=false,missing=[]){
   const status=overallHold||extraHold?"evidence_review":category?"provisional":"not_established";
   const danger=["H314","H318","H334","H340"].includes(code);
   const pictograms=code==="H314"||code==="H318"?["GHS05"]:code==="H334"||code==="H340"||code==="H341"?["GHS08"]:["H315","H319","H317"].includes(code)?["GHS07"]:[];
   results.push({route,category,code,spanish:text[code],signal:code?(danger?"Peligro":"Atención"):null,pictograms,ref,status,steps,missing,
    notes:[...notes,"Ingredient screening only; missing outcomes never establish safety.",
     ...(overallHold?["Confirm physical state, valid concentration basis, and absence of overriding mixture/bridging evidence."]:[])]});
  }
  function assessSurface(key){
   const skin=key==="skin", ref=skin?"NMX 9.2.3.8; Tables 35–36; Annex A2.18":"NMX 9.3.4.3; Tables 38–39; Annex A2.19";
   let s1=0,s2=0,s3=0,na1=false,na2=false,hold=phReview,has2B=false;
   const steps=[],notes=[],missing=[];
   for(const {i,name,pct} of entries){
    if(!(pct>0))continue;
    const h=i.health||{}, k=cat(i,key), sk=cat(i,"skin");
    if(k&&!valid[key].includes(k)||!skin&&sk&&!valid.skin.includes(sk)){hold=true;notes.push(name+": invalid category");continue;}
    if(h.specificEvidence===true){hold=true;notes.push(name+": specific concentration or other evidence requires review.");}
    const c1=skin?corrosive(k):k==="1"||corrosive(sk);
    const relevant=ge(pct,1)||h.relevantBelow1===true||c1;
    if(!relevant)continue;
    if(!k&&!c1)missing.push({ingredient:name,pct});
    const mode=h[key+"Mode"];
    if(c1||k==="2"||k==="2A"||k==="2B"||k==="3"){
     if(mode!=="additive"&&mode!=="nonadditive"){hold=true;notes.push(name+": confirm additive or non-additive treatment for "+key);continue;}
     if(mode==="nonadditive"){
      if(c1&&ge(pct,1))na1=true;
      else if(!c1&&ge(pct,3))na2=true;
      steps.push(name+": "+pct+"% non-additive "+(c1?"Category 1":k));
     }else{
      if(c1)s1+=pct;else if(skin&&k==="3")s3+=pct;else{s2+=pct;if(k==="2B")has2B=true;}
      steps.push(name+": "+pct+"% additive "+(c1?"Category 1":k));
     }
    }
   }
   const weighted=10*s1+s2;
   let category=null;
   if(skin){
    category=na1||ge(s1,5)?"1":na2||ge(weighted,10)?"2":ge(weighted,1)||ge(weighted+s3,10)?"3":null;
    if(category==="2"&&s2>=10&&s2<20)notes.push("Table 35 and Annex A2.18 use 10%; Figure 22 contains a conflicting 20% entry. Table-based provisional result.");
    if(category==="1")notes.push("Generic Category 1 only; NMX Table 35 does not supply mixture 1A/1B/1C subcategory rules.");
   }else{
    category=na1||ge(s1,3)?"1":na2||ge(weighted,10)?"2A":null;
    if(category==="2A"&&(has2B||na2)){
     hold=true;notes.push("Table 38/39 and Annex summary differ on 2B/2 assignment. Numeric irritation candidate held; no automatic 2B or 2A assignment for these inputs.");
    }
    if(!category&&has2B)notes.push("2B-specific mixture classification remains unimplemented; review Annex summary and evidence.");
   }
   if(phReview)notes.push("Extreme pH or strong acid/base declaration: review buffering and mixture evidence; do not rely on additivity alone.");
   steps.push("Additive Category 1 = "+s1+"%; Category 2 = "+s2+"%; Category 3 = "+s3+"%; 10 × Cat 1 + Cat 2 = "+weighted+"%");
   report(key,category,skin?({"1":"H314","2":"H315","3":"H316"}[category]):({"1":"H318","2A":"H319"}[category]),ref,steps,notes,hold,missing);
  }
  assessSurface("skin");assessSurface("eye");
  for(const key of ["skinSens","respSens","muta"]){
   const mutation=key==="muta", resp=key==="respSens", steps=[],notes=[],missing=[];
   const ref=mutation?"NMX 9.5.3, Table 45":"NMX 9.4.2.3, Table 43";
   let category=null,hold=false;
   for(const {i,name,pct} of entries){
    if(!(pct>0))continue;
    const k=cat(i,key),h=i.health||{};
    if(!k){if(ge(pct,0.1))missing.push({ingredient:name,pct});continue;}
    if(!valid[key].includes(k)){hold=true;notes.push(name+": invalid "+key+" category");continue;}
    if(h.specificEvidence===true){hold=true;notes.push(name+": specific evidence requires review.");}
    if(k==="none")continue;
    const threshold=mutation?(k==="2"?1:0.1):k==="1A"?0.1:resp&&isGas?0.2:1;
    steps.push(name+": "+pct+"% Category "+k+"; individual threshold "+threshold+"%");
    if(ge(pct,threshold)){
     if(mutation)category=severe(k)?"1":category==="1"?"1":"2";
     else category="1";
    }
   }
   if(category==="1")notes.push("Generic Category 1 candidate; exact subcategory and route-specific wording need review.");
   report(key,category,mutation?(category==="1"?"H340":category==="2"?"H341":null):category?(resp?"H334":"H317"):null,ref,steps,notes,hold,missing);
  }
  return results;
 }
 return {calculate};
});
