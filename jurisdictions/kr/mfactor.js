'use strict';
function createMFactor(ruleset){
 const finite=x=>typeof x==='number'&&Number.isFinite(x);
 const out=(status,details={})=>({ruleset,reference:'MoEL 2026-26 Annex 1 §4.1(c)(3), M-factor table',status,mFactor:null,...details});
 return function calculateMFactor({endpoint,category,valueMgL,rapidlyDegradable,evidenceConfirmed}={}){
  if(endpoint==null||category==null||valueMgL==null)return out('insufficient_data');
  if(!['acute','chronic'].includes(endpoint)||!finite(valueMgL)||valueMgL<=0)return out('invalid_input');
  if(category!=='1')return out('not_applicable',{reason:'M-factor table applies to category 1'});
  if(endpoint==='chronic'&&typeof rapidlyDegradable!=='boolean')return out(rapidlyDegradable==null?'insufficient_data':'invalid_input');
  if(evidenceConfirmed!==true)return out('requires_review',{reason:'Confirm appropriate acute L(E)C50 or chronic NOEC and degradation evidence'});
  const upper=endpoint==='acute'?1:rapidlyDegradable?0.01:0.1;
  if(valueMgL>upper)return out('requires_review',{reason:'Toxicity value outside category 1 M-factor table; chronic category based on acute data requires separate review'});
  // Compare against decimal thresholds directly rather than log rounding at exact boundaries.
  let exponent=0;
  while(valueMgL<=Number(`${upper}e-${exponent+1}`)){
   exponent++;
   if(exponent>300)return out('requires_review',{reason:'Extreme value outside supported numeric range'});
  }
  const mFactor=10**exponent;
  if(!finite(mFactor))return out('invalid_input');
  return out('calculated',{mFactor,endpoint,valueMgL,rapidlyDegradable:endpoint==='chronic'?rapidlyDegradable:undefined});
 };
}
module.exports=createMFactor;
