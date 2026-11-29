'use strict';
const kr=require('../jurisdictions/kr/engine');
const assert=require('node:assert/strict');
function verify(kr,assert){
 let n=0;const eq=(a,b)=>{assert(a,b);n++};
 const x=(endpoint,category)=>({endpoint,category});
 const b=(...classifications)=>kr.buildPartialLabel({classifications});
 const cases=[
 ['acuteOral','1','H300','위험','GHS06','P321'],['acuteOral','4','H302','경고','GHS07','P301+P312'],
 ['acuteDermal','3','H311','위험','GHS06','P361+P364'],['acuteDermal','4','H312','경고','GHS07','P362+P364'],
 ['acuteInhalation','1','H330','위험','GHS06','P320'],['acuteInhalation','4','H332','경고','GHS07','P304+P340'],
 ['skin','1A','H314','위험','GHS05','P301+P330+P331'],['skin','2','H315','경고','GHS07','P332+P313'],
 ['eye','1','H318','위험','GHS05','P310'],['eye','2','H319','경고','GHS07','P337+P313'],['eye','2B','H320','경고','','P264'],
 ['respiratorySensitisation','1','H334','위험','GHS08','P342+P311'],['skinSensitisation','1B','H317','경고','GHS07','P272'],
 ['mutagenicity','1B','H340','위험','GHS08','P201'],['carcinogenicity','2','H351','경고','GHS08','P308+P313'],
 ['reproductiveToxicity','1A','H360','위험','GHS08','P202'],['lactation','lactation','H362',null,'','P263'],
 ['stotSingle','1','H370','위험','GHS08','P321'],['stotSingle','2','H371','경고','GHS08','P308+P311'],
 ['stotRespiratoryIrritation','3','H335','경고','GHS07','P271'],['stotNarcoticEffects','3','H336','경고','GHS07','P403+P233'],
 ['stotRepeated','1','H372','위험','GHS08','P314'],['stotRepeated','2','H373','경고','GHS08','P260'],
 ['aquaticAcute','1','H400','경고','GHS09','P391'],['aquaticChronic','1','H410','경고','GHS09','P391'],
 ['aquaticChronic','2','H411',null,'GHS09','P391'],['aquaticChronic','3','H412',null,'','P273'],['aquaticChronic','4','H413',null,'','P501'],
 ['ozone','1','H420','경고','GHS07','P502']
 ];
 for(const [endpoint,category,code,signal,picto,prec] of cases){
  const r=b(x(endpoint,category));eq(r.hazards[0].code,code);eq(r.signalWord,signal);eq(r.pictograms.join(','),picto);eq(Object.values(r.precautions).flat().some(p=>p.code===prec&&typeof p.text==='string'),true);eq(r.complete,false);
 }
 eq(b(x('acuteInhalation','4')).precautions.disposal.length,0);
 eq(b(x('skin','1'),x('eye','2')).pictograms.includes('GHS07'),false);
 eq(b(x('skin','1'),x('eye','2'),x('acuteOral','4')).pictograms.includes('GHS07'),true);
 eq(b(x('respiratorySensitisation','1'),x('skinSensitisation','1')).pictograms.includes('GHS07'),false);
 eq(b(x('respiratorySensitisation','1'),x('stotNarcoticEffects','3')).pictograms.includes('GHS07'),true);
 eq(b(x('acuteOral','3'),x('acuteDermal','4')).pictograms.includes('GHS07'),false);
 eq(b(x('carcinogenicity','1A')).hazards[0].requiresWordingReview,true);
 eq(b(x('aquaticAcute','1'),x('aquaticChronic','1')).hazards.length,2);
 eq(b(x('stotSingle','3')).unmapped.length,1);
 eq(b(x('acuteOral','5')).unmapped.length,1);
 eq(b(x('flammableLiquid','4'),x('aspiration','1')).signalWord,'위험');
 return n;
}
console.log(`${verify(kr,assert.strictEqual)} Korean expanded label assertions passed`);
