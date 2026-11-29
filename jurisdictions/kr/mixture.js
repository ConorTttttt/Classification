'use strict';
// Experimental ingredient-based methods only; see README and regulatory source.
function createMixtureRules(ruleset) {
 const nc='not_classified';
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const missing=x=>x==null;
 const out=(section,status,category=null,details={})=>({ruleset,reference:'MoEL 2026-26 Annex 1 §'+section,status,category,...details});
 const ge=(a,b)=>a>=b-1e-12;
 const sum=(rows,p,f=i=>i.percent)=>rows.reduce((s,i)=>s+(p(i)?f(i):0),0);
 function validate(rows, fields) {
   if(!Array.isArray(rows)||!rows.length)return 'insufficient_data';
   let total=0;
   for(const i of rows){
     if(!i||!finite(i.percent)||i.percent<=0||i.percent>100)return 'invalid_input';
     total+=i.percent;
     for(const [key,allowed] of Object.entries(fields)){
       if(missing(i[key]))return 'insufficient_data';
       if(!allowed.includes(i[key]))return 'invalid_input';
     }
   }
   return Math.abs(total-100)>1e-8?'invalid_input':null;
 }
 const single=['1','1A','1B','2',nc];
 function threshold(input={},endpoint) {
   const configs={
     respiratorySensitisation:['3.4(c)(3)',['1','1A','1B',nc]],
     skinSensitisation:['3.4(c)(3)',['1','1A','1B',nc]],
     mutagenicity:['3.5(c)(1)',single],
     carcinogenicity:['3.6(c)(1)',single],
     reproductiveToxicity:['3.7(c)(1)',single],
     lactation:['3.7(c)(1)',[true,false]],
     ozone:['4.2(c)',[true,false]]
   };
   const [section,cats]=configs[endpoint];
   const r=(s,c,d)=>out(section,s,c,{endpoint,...d});
   const {basis,ingredients,physicalState}=input;
   if(basis!=='ingredient_threshold')return r('requires_review',null,{reason:'Explicit ingredient threshold assessment basis required; expert evidence review is outside this method'});
   const err=validate(ingredients,{[endpoint]:cats});
   if(err)return r(err);
   const hits=(category,limit)=>ingredients.map((i,index)=>({i,index})).filter(({i})=>i[endpoint]===category&&ge(i.percent,limit)).map(({i,index})=>({index,percent:i.percent,ingredientCategory:category,limit}));
   const matches=[];
   if(endpoint==='respiratorySensitisation'||endpoint==='skinSensitisation'){
     if(endpoint==='respiratorySensitisation'&&!['gas','liquid','solid'].includes(physicalState))return r(missing(physicalState)?'insufficient_data':'requires_review',null,{reason:'Gas versus solid/liquid threshold required'});
     const limit=endpoint==='respiratorySensitisation'&&physicalState==='gas'?0.2:1;
     matches.push(...hits('1',limit),...hits('1B',limit),...hits('1A',0.1));
     return matches.length?r('classified','1',{matches}):r(nc);
   }
   if(endpoint==='lactation'||endpoint==='ozone'){
     matches.push(...hits(true,endpoint==='lactation'?0.3:0.1));
     return matches.length?r('classified',endpoint==='lactation'?'lactation':'1',{matches}):r(nc);
   }
   // The mixture tables specify 1A/1B; no automatic mapping of unsplit ingredient 1.
   if(ingredients.some(i=>i[endpoint]==='1'))return r('requires_review',null,{reason:'Unsplit category 1 is not explicitly mapped by the mixture threshold table'});
   const repro=endpoint==='reproductiveToxicity';
   for(const [cat,limit] of [['1A',repro?0.3:0.1],['1B',repro?0.3:0.1],['2',repro?3:1]]){
     matches.push(...hits(cat,limit));
   }
   return matches.length?r('classified',matches[0].ingredientCategory,{matches}):r(nc);
 }
 function stot(input={},repeated=false){
   const endpoint=repeated?'stotRepeated':'stotSingle';
   const section=repeated?'3.9(c)(3)':'3.8(c)(3)';
   const r=(s,c,d)=>out(section,s,c,{endpoint,...d});
   if(input.basis!=='ingredient_threshold')return r('requires_review');
   // One endpoint/effect at a time. Caller supplies target-specific category for every ingredient.
   if(typeof input.effect!=='string'||!input.effect.trim())return r('insufficient_data',null,{reason:'Specify target organ/effect'});
   const transient=!repeated&&['respiratory_irritation','narcotic_effects'].includes(input.effect);
   const err=validate(input.ingredients,{[endpoint]:transient?['3',nc]:['1','2',nc]});
   if(err)return r(err);
   if(transient&&input.defaultThresholdConfirmed!==true)return r('requires_review',null,{reason:'20% category 3 is guidance; confirm substance-specific expert assessment and absence of more serious applicable effect'});
   const matches=[];
   for(const [i,row] of input.ingredients.entries()){
     const cat=row[endpoint];
     if(cat===nc)continue;
     const resultCat=cat==='1'?(ge(row.percent,10)?'1':ge(row.percent,1)?'2':null):cat==='2'?(ge(row.percent,10)?'2':null):ge(row.percent,20)?'3':null;
     if(resultCat)matches.push({index:i,percent:row.percent,ingredientCategory:cat,category:resultCat});
   }
   matches.sort((a,b)=>Number(a.category)-Number(b.category));
   return matches.length?r('classified',matches[0].category,{effect:input.effect,matches}):r(nc,null,{effect:input.effect});
 }
 function aspiration(input={}){
   const r=(s,c,d)=>out('3.10(c)(3)',s,c,d);
   if(input.basis!=='ingredient_threshold')return r('requires_review');
   if(!['homogeneous','separated'].includes(input.phase))return r('insufficient_data',null,{reason:'Confirm phase separation status'});
   const assess=(p)=>{
     const err=validate(p.ingredients,{aspiration:['1','2',nc]});
     if(err)return {status:err};
     if(missing(p.viscosity40C))return {status:'insufficient_data'};
     if(!finite(p.viscosity40C)||p.viscosity40C<=0)return {status:'invalid_input'};
     const c1=sum(p.ingredients,i=>i.aspiration==='1'),c2=sum(p.ingredients,i=>i.aspiration==='2');
     return {status:'assessed',category:ge(c1,10)&&p.viscosity40C<=20.5?'1':ge(c2,10)&&p.viscosity40C<=14?'2':null,category1Percent:c1,category2Percent:c2,viscosity40C:p.viscosity40C};
   };
   if(input.phase==='separated'&&(!Array.isArray(input.layers)||input.layers.length<2||input.allLayersConfirmed!==true))return r('insufficient_data',null,{reason:'All clearly separated layers must be supplied and confirmed'});
   const phases=[input,...(input.phase==='separated'?input.layers:[])];
   if(phases.some(p=>!p||typeof p!=='object'))return r('invalid_input');
   const assessments=phases.map(assess);
   const invalid=assessments.find(a=>a.status==='invalid_input');
   if(invalid)return r('invalid_input');
   const cat=assessments.some(a=>a.category==='1')?'1':assessments.some(a=>a.category==='2')?'2':null;
   if(assessments.some(a=>a.status!=='assessed'))return r('insufficient_data',null,{assessments,provisionalCategory:cat});
   return r(cat?'classified':nc,cat,{assessments});
 }
 function aquatic(input={},chronic=false){
   const endpoint=chronic?'aquaticChronic':'aquaticAcute';
   const r=(s,c,d)=>out(chronic?'4.1(c)(3)(b)':'4.1(c)(3)(a)',s,c,{endpoint,...d});
   if(input.basis!=='ingredient_summation'||input.summationOnlyConfirmed!==true)return r('requires_review',null,{reason:'Confirm classification summation is applicable and raw toxicity combination method is not required'});
   const rows=input.ingredients;
   const err=validate(rows,{[endpoint]:chronic?['1','2','3','4',nc]:['1',nc]});
   if(err)return r(err);
   const key=chronic?'chronicM':'acuteM';
   for(const i of rows.filter(i=>i[endpoint]==='1')){
     if(missing(i[key]))return r('insufficient_data',null,{reason:'Verified endpoint-specific M-factor required'});
     if(!finite(i[key])||i[key]<1||!Number.isInteger(Math.log10(i[key])))return r('invalid_input',null,{reason:'M-factor must be a positive power of ten'});
   }
   const weighted=sum(rows,i=>i[endpoint]==='1',i=>i.percent*i[key]);
   if(!finite(weighted))return r('invalid_input');
   if(!chronic)return r(ge(weighted,25)?'classified':nc,ge(weighted,25)?'1':null,{weightedCategory1:weighted});
   const c2=sum(rows,i=>i[endpoint]==='2'),c3=sum(rows,i=>i[endpoint]==='3'),c4=sum(rows,i=>i[endpoint]==='4'),c1=sum(rows,i=>i[endpoint]==='1');
   const metrics={category1:weighted,category2:10*weighted+c2,category3:100*weighted+10*c2+c3,category4:c1+c2+c3+c4};
   if(Object.values(metrics).some(x=>!finite(x)))return r('invalid_input');
   const category=['1','2','3','4'].find(c=>ge(metrics['category'+c],25))||null;
   return r(category?'classified':nc,category,{metrics});
 }
 function nonAdditive(input={},eye=false){
   const endpoint=eye?'eye':'skin';
   const r=(s,c,d)=>out(eye?'3.3(d)(3)(b)':'3.2(d)(3)(b)',s,c,{endpoint,...d});
   if(input.basis!=='ingredient_non_additive')return r('requires_review');
   const err=validate(input.ingredients,{nonAdditive:[true,false],[endpoint]:eye?['1','2','2A','2B',nc]:['1','1A','1B','1C','2',nc],strongAcidOrBase:[true,false]});
   if(err)return r(err);
   // Do not combine additive and non-additive methods without an explicit reviewed method.
   if(input.ingredients.some(i=>!i.nonAdditive&&(i[endpoint]!==nc||i.strongAcidOrBase)))return r('requires_review',null,{reason:'Mixed additive/non-additive hazardous ingredients require expert review'});
   const severe=input.ingredients.filter(i=>i.nonAdditive&&(i.strongAcidOrBase||['1','1A','1B','1C'].includes(i[endpoint]))&&ge(i.percent,1));
   const irritant=input.ingredients.filter(i=>i.nonAdditive&&['2','2A','2B'].includes(i[endpoint])&&ge(i.percent,3));
   const cat=severe.length?'1':irritant.length?'2':null;
   return r(cat?'classified':nc,cat);
 }
 return Object.freeze({
   classifyRespiratorySensitisation:i=>threshold(i,'respiratorySensitisation'),
   classifySkinSensitisation:i=>threshold(i,'skinSensitisation'),
   classifyMutagenicity:i=>threshold(i,'mutagenicity'),
   classifyCarcinogenicity:i=>threshold(i,'carcinogenicity'),
   classifyReproductiveToxicity:i=>threshold(i,'reproductiveToxicity'),
   classifyLactation:i=>threshold(i,'lactation'),
   classifyOzone:i=>threshold(i,'ozone'),
   classifySTOTSingle:i=>stot(i),
   classifySTOTRepeated:i=>stot(i,true),
   classifyAspiration:aspiration,
   classifyAquaticAcute:i=>aquatic(i),
   classifyAquaticChronic:i=>aquatic(i,true),
   classifySkinNonAdditive:i=>nonAdditive(i),
   classifyEyeNonAdditive:i=>nonAdditive(i,true)
 });
}
module.exports = createMixtureRules;
