'use strict';
// Equations 1 and 2 recovered from original HWP Section1 equation objects.
function createAcuteMixture(kr){
 const rules={oral:['mg/kg',[0.5,5,100,500]],dermal:['mg/kg',[5,50,300,1100]],inhalationGas:['ppmV',[10,100,700,4500],2],inhalationVapour:['mg/L',[0.05,0.5,3,11],2],inhalationDustMist:['mg/L',[0.005,0.05,0.5,1.5],4]};
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 return function classifyAcuteMixture(input={}){
  const {basis,route,unit,ingredients}=input;
  const out=(status,category=null,details={})=>({ruleset:kr.ruleset,reference:'MoEL 2026-26 Annex 1 §3.1(c)(3)',status,category,route,unit,...details});
  if(basis!=='ingredient_ate')return out('requires_review',null,{reason:'Confirm ingredient calculation method; whole-mixture evidence and bridging take priority'});
  if(route==null||unit==null)return out('insufficient_data');
  if(!Object.hasOwn(rules,route)||unit!==rules[route][0])return out('invalid_input');
  const [,points,divisor]=rules[route];
  if(!Array.isArray(ingredients)||!ingredients.length)return out('insufficient_data');
  let total=0,unknown=0,denominator=0;
  const contributions=[];
  for(const [index,row] of ingredients.entries()){
   if(!row||!finite(row.percent)||row.percent<=0||row.percent>100)return out('invalid_input');
   total+=row.percent;
   if(row.kind==null)return out('insufficient_data');
   if(!['unknown','known_non_toxic','category','ate'].includes(row.kind))return out('invalid_input');
   if(['unknown','known_non_toxic'].includes(row.kind)){
    if(row.ate!=null||row.category!=null)return out('invalid_input');
    if(row.kind==='unknown')unknown+=row.percent;
    else if(row.evidenceConfirmed!==true)return out('requires_review',null,{reason:'Ignoring a constituent requires confirmed route-specific non-toxic evidence'});
    contributions.push({index,kind:row.kind,percent:row.percent});continue;
   }
   let ate;
   if(row.kind==='category'){
    if(row.ate!=null||row.exposureHours!=null)return out('invalid_input');
    if(!['1','2','3','4'].includes(row.category))return out(row.category==null?'insufficient_data':'requires_review');
    ate=points[Number(row.category)-1];
   }else{
    if(row.category!=null)return out('invalid_input');
    if(row.ate==null||row.unit==null)return out('insufficient_data');
    if(!finite(row.ate)||row.ate<=0||row.unit!==unit)return out('invalid_input');
    ate=row.ate;
    if(divisor){
     if(row.exposureHours==null)return out('insufficient_data');
     if(row.exposureHours===1)ate/=divisor;
     else if(row.exposureHours!==4)return out('requires_review',null,{reason:'Only 1h or 4h inhalation values supported'});
    }
   }
   const term=row.percent/ate;
   if(!finite(term)||term<=0)return out('invalid_input');
   denominator+=term;
   contributions.push({index,kind:row.kind,percent:row.percent,ate,contribution:term});
  }
  if(Math.abs(total-100)>1e-8||!finite(denominator))return out('invalid_input',null,{reason:'Exact composition must total 100%'});
  const corrected=unknown>10+1e-12;
  const numerator=corrected?100-unknown:100;
  const details={unknownPercent:unknown,formula:corrected?2:1,numerator,denominator,contributions,unknownDisclosureRequired:corrected};
  if(denominator===0)return out(unknown>0?'insufficient_data':'not_classified',null,details);
  const ate=numerator/denominator;
  if(!finite(ate)||ate<=0)return out('invalid_input',null,details);
  const assessment=kr.classifyAcuteATE({route,unit,ate,exposureHours:divisor?4:undefined});
  if(unknown>0&&assessment.status==='not_classified')return out('requires_review',null,{...details,ate,provisionalStatus:assessment.status,reason:'Unknown toxicity precludes a definitive negative result'});
  return out(assessment.status,assessment.category,{...details,ate,provisional:unknown>0});
 };
}
module.exports = createAcuteMixture;
