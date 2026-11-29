'use strict';
const assert=require('node:assert/strict');
const kr=require('../jurisdictions/kr/engine');
function verify(build,assert){
 let n=0;const eq=(a,b)=>{assert(a,b);n++};
 const label=(...classifications)=>build({classifications});
 const fl=category=>({endpoint:'flammableLiquid',category});
 const asp=category=>({endpoint:'aspiration',category});
 for(const [cat,code,signal] of [['1','H224','위험'],['2','H225','위험'],['3','H226','경고'],['4','H227','경고']]){
  const x=label(fl(cat));eq(x.hazards[0].code,code);eq(x.signalWord,signal);eq(x.complete,false);eq(x.pictograms.length,cat==='4'?0:1);
 }
 const a=label(asp('2'));eq(a.hazards[0].text,'삼켜서 기도로 유입되면 유해할 수 있음');eq(a.signalWord,'경고');eq(a.precautions.response[0].code,'P301+P310');
 const b=label(fl('4'),asp('1'));eq(b.signalWord,'위험');eq(b.hazards.length,2);eq(b.precautions.disposal.length,1);eq(b.precautions.response.some(x=>x.code==='P370+P378'&&x.requiresWordingReview),true);
 eq(b.status,'requires_review');eq(b.pictogramsVisuallyVerified,false);
 eq(label(fl('1'),fl('2')).status,'invalid_input');
 eq(label(fl('3'),{endpoint:'carcinogenicity',category:'1A'}).unmapped.length,1);
 eq(label().status,'insufficient_data');
 eq(label({endpoint:'aspiration',category:2}).status,'invalid_input');
 return n;
}
console.log(`${verify(kr.buildPartialLabel,assert.strictEqual)} Korean label assertions passed`);
