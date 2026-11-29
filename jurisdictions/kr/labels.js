'use strict';
// Partial Annex 2 label mapping; not a complete label generator.
function createLabels(ruleset){
 const extra=require('./label-health');
 const H=Object.freeze({...extra.H,H224:'극인화성 액체 및 증기',H225:'고인화성 액체 및 증기',H226:'인화성 액체 및 증기',H227:'가연성 액체',H304:'삼켜서 기도로 유입되면 치명적일 수 있음',H305:'삼켜서 기도로 유입되면 유해할 수 있음'});
 const P=Object.freeze({...extra.P,
 P210:'열, 고온의 표면, 스파크, 화염 및 그 밖의 점화원으로부터 멀리하시오. 금연',
 P233:'용기를 단단히 밀폐하시오.',P240:'용기와 수용설비를 접지하시오.',
 P241:'방폭형 [전기/환기/조명/…]설비를 사용하시오.',P242:'스파크가 발생하지 않는 도구를 사용하시오.',
 P243:'정전기 방지 조치를 취하시오.',P280:'보호장갑/보호의/보안경/안면보호구를(을) 착용하시오.',
 'P303+P361+P353':'피부(또는 머리카락)에 묻으면: 오염된 모든 의류를 즉시 벗으시오. 피부를 물로 씻으시오[또는 샤워하시오].',
 'P370+P378':'화재 시: 불을 끄기 위해 …을(를) 사용하시오.',
 'P403+P235':'환기가 잘 되는 곳에 보관하시오. 저온으로 유지하시오.',
 P403:'환기가 잘 되는 곳에 보관하시오.',P405:'잠금장치를 하여 저장하시오.',
 P501:'폐기물 관련 법령에 따라 내용물/용기를 폐기하시오',
 'P301+P310':'삼켰다면: 즉시 의료기관/의사/…의 진찰을 받으시오.',P331:'토하게 하지 마시오.'
 });
 const flamm={prevention:['P210','P233','P240','P241','P242','P243','P280'],response:['P303+P361+P353','P370+P378'],storage:['P403+P235'],disposal:['P501']};
 const flamm4={prevention:['P210','P280'],response:['P370+P378'],storage:['P403'],disposal:['P501']};
 const asp={prevention:[],response:['P301+P310','P331'],storage:['P405'],disposal:['P501']};
 // Pictogram mappings are standard GHS assignments, not visually verified against HWP images.
 const groups={...extra.groups,
 flammableLiquid:{reference:'Annex 2 §1.1.6',cats:{'1':['위험','H224',['GHS02'],flamm],'2':['위험','H225',['GHS02'],flamm],'3':['경고','H226',['GHS02'],flamm],'4':['경고','H227',[],flamm4]}},
 aspiration:{reference:'Annex 2 §1.2.10',cats:{'1':['위험','H304',['GHS08'],asp],'2':['경고','H305',['GHS08'],asp]}}
 };
 function buildPartialLabel({classifications}={}){
  const out=(status,details={})=>({ruleset,status,complete:false,reference:'MoEL 2026-26 Annex 2; Article 6-2',...details});
  if(!Array.isArray(classifications)||!classifications.length)return out('insufficient_data');
  const hazards=[],unmapped=[],pictograms=new Set(),signal=new Set(),seen=new Set();
  const codes={prevention:new Set(),response:new Set(),storage:new Set(),disposal:new Set()};
  for(const c of classifications){
   if(!c||typeof c.endpoint!=='string'||typeof c.category!=='string')return out('invalid_input');
   if(seen.has(c.endpoint))return out('invalid_input',{reason:'Multiple mutually exclusive categories for an endpoint'});seen.add(c.endpoint);
   const g=Object.hasOwn(groups,c.endpoint)?groups[c.endpoint]:null;
   const mapped=g&&Object.hasOwn(g.cats,c.category)?g.cats[c.category]:null;
   if(!mapped){unmapped.push({endpoint:c.endpoint,category:c.category});continue;}
   const [word,h,p,ps]=mapped;
   if(word)signal.add(word);hazards.push({code:h,text:H[h],endpoint:c.endpoint,reference:g.reference,requiresWordingReview:/\(주\d+\)/.test(H[h])});p.forEach(x=>pictograms.add(x));
   Object.keys(codes).forEach(k=>ps[k].forEach(x=>codes[k].add(x)));
  }
  const removedPictograms=[];
  if(pictograms.has('GHS07')){
   const reasons=hazards.filter(x=>['H302','H312','H332','H315','H319','H317','H335','H336','H420'].includes(x.code));
   const skull=pictograms.has('GHS06'), corrosion=pictograms.has('GHS05'), respiratory=hazards.some(x=>x.code==='H334');
   const suppressed=reasons.filter(x=>skull||(corrosion&&['H315','H319'].includes(x.code))||(respiratory&&['H315','H319','H317'].includes(x.code)));
   if(reasons.length&&suppressed.length===reasons.length){pictograms.delete('GHS07');removedPictograms.push({code:'GHS07',reference:'Article 6-2(2)',suppressedFor:suppressed.map(x=>x.code)});}
  }
  const precautions=Object.fromEntries(Object.entries(codes).map(([k,v])=>[k,[...v].map(code=>({code,text:P[code],requiresWordingReview:/[…/\[\]]/.test(P[code])}))]));
  return out('requires_review',{mappedCount:hazards.length,unmapped,signalWord:signal.has('위험')?'위험':signal.has('경고')?'경고':null,hazards,pictograms:[...pictograms],removedPictograms,pictogramsVisuallyVerified:false,precautions,reason:'Partial label only; other endpoints, pictogram verification, contextual wording and full product assessment required. No optional statement or pictogram reduction applied.'});
 }
 return buildPartialLabel;
}
module.exports = createLabels;
