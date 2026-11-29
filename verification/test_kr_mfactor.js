'use strict';
const kr=require('../jurisdictions/kr/engine');
const assert=require('node:assert/strict');
function verifyM(calc,assert){
 let n=0;const eq=(a,b)=>{assert(a,b);n++};
 const a=(valueMgL,extra={})=>calc({endpoint:'acute',category:'1',valueMgL,evidenceConfirmed:true,...extra});
 const c=(valueMgL,rapidlyDegradable)=>calc({endpoint:'chronic',category:'1',valueMgL,rapidlyDegradable,evidenceConfirmed:true});
 for(const [v,m] of [[1,1],[0.100001,1],[0.1,10],[0.0100001,10],[0.01,100],[0.001,1000],[0.0001,10000],[0.00001,100000]])eq(a(v).mFactor,m);
 for(const [v,m] of [[0.1,1],[0.010001,1],[0.01,10],[0.001,100],[0.0001,1000],[0.00001,10000],[0.000001,100000]])eq(c(v,false).mFactor,m);
 for(const [v,m] of [[0.01,1],[0.001001,1],[0.001,10],[0.0001,100],[0.00001,1000],[0.000001,10000]])eq(c(v,true).mFactor,m);
 eq(a(1.0001).status,'requires_review');eq(c(0.02,true).status,'requires_review');eq(c(0.01,undefined).status,'insufficient_data');
 eq(a(0).status,'invalid_input');eq(a(-1).status,'invalid_input');eq(a('0.1').status,'invalid_input');eq(a(0.1,{category:'2'}).status,'not_applicable');eq(a(0.1,{evidenceConfirmed:false}).status,'requires_review');
 return n;
}
console.log(`${verifyM(kr.calculateMFactor,assert.strictEqual)} Korean M-factor assertions passed`);
