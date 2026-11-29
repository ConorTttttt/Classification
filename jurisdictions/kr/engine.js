'use strict';
// Experimental Korean workplace GHS subset; not a complete classifier.
// Source: supplied MoEL 2026-26, Annex 1. See README for evidence and limits.
function createKoreanEngine() {
  const ruleset = Object.freeze({jurisdiction:'KR', notice:'MoEL 2026-26', effectiveDate:'2026-04-24', maturity:'experimental-partial'});
  const result = (section,status,category=null,details={}) => ({ruleset,reference:`MoEL 2026-26 Annex 1 §${section}`,status,category,...details});
  const finite = x => typeof x==='number' && Number.isFinite(x);
  const missing = x => x===undefined || x===null;
  function classifyFlammableLiquid(input={}) {
    const {physicalState,flashPointC,initialBoilingPointC}=input;
    const out=(s,c,d)=>result('2.6',s,c,d);
    if(missing(physicalState))return out('insufficient_data',null,{reason:'Physical state required'});
    if(!['liquid','solid','gas','aerosol'].includes(physicalState))return out('invalid_input');
    if(physicalState!=='liquid')return out('not_applicable');
    if(missing(flashPointC))return out('insufficient_data');
    if(!finite(flashPointC)||flashPointC < -273.15)return out('invalid_input');
    if(flashPointC>93)return out('not_classified');
    if(flashPointC>60)return out('classified','4');
    if(flashPointC>=23)return out('classified','3');
    if(missing(initialBoilingPointC))return out('insufficient_data',null,{reason:'Initial boiling point needed to distinguish categories 1 and 2'});
    if(!finite(initialBoilingPointC)||initialBoilingPointC < -273.15)return out('invalid_input');
    return out('classified',initialBoilingPointC<=35?'1':'2');
  }
  const acute = Object.freeze({
    oral:{unit:'mg/kg',limits:[5,50,300,2000]},
    dermal:{unit:'mg/kg',limits:[50,200,1000,2000]},
    inhalationGas:{unit:'ppmV',limits:[100,500,2500,20000]},
    inhalationVapour:{unit:'mg/L',limits:[0.5,2,10,20]},
    inhalationDustMist:{unit:'mg/L',limits:[0.05,0.5,1,5]}
  });
  function classifyAcuteATE({route,ate,unit,exposureHours}={}) {
    const out=(s,c,d)=>result('3.1(b)',s,c,{route,...d});
    if(missing(route))return out('insufficient_data');
    if(!Object.prototype.hasOwnProperty.call(acute,route))return out('invalid_input');
    const rule=acute[route];
    if(missing(ate)||missing(unit))return out('insufficient_data');
    if(!finite(ate)||ate<=0||unit!==rule.unit)return out('invalid_input');
    if(route.startsWith('inhalation')&&exposureHours!==4)return out('requires_review',null,{reason:'Only four-hour inhalation ATEs are supported; duration conversion not implemented'});
    const i=rule.limits.findIndex(limit=>ate<=limit);
    return i<0?out('not_classified',null,{ate,unit,scope:'Categories 1–4 only; reference-only category 5 not evaluated'}):out('classified',String(i+1),{ate,unit});
  }
  function additiveAssessment(input, endpoint) {
    const section=endpoint==='skin'?'3.2(d)(3)(a)':'3.3(d)(3)(a)';
    const out=(s,c,d)=>result(section,s,c,d);
    const {basis,ingredients}=input||{};
    // Caller must establish that whole-mixture evidence/bridging do not apply, and that additivity is valid.
    if(basis!=='ingredient_additive')return out('requires_review',null,{reason:'Explicit ingredient_additive basis required; whole-mixture data, bridging and non-additive methods not implemented'});
    if(!Array.isArray(ingredients)||ingredients.length===0)return out('insufficient_data');
    let total=0;
    const skinCats=['1','1A','1B','1C','2','not_classified'];
    const eyeCats=['1','2','2A','2B','not_classified'];
    for(const i of ingredients){
      if(!i||!finite(i.percent)||i.percent<=0||i.percent>100)return out('invalid_input',null,{reason:'Each concentration must be a positive numeric percentage'});
      total+=i.percent;
      if(missing(i.skin)|| (endpoint==='eye'&&missing(i.eye)))return out('insufficient_data',null,{reason:'Explicit endpoint classification required for every ingredient'});
      if(!skinCats.includes(i.skin)||(endpoint==='eye'&&!eyeCats.includes(i.eye)))return out('invalid_input',null,{reason:'Unsupported ingredient category'});
    }
    if(Math.abs(total-100)>1e-8)return out('invalid_input',null,{reason:'Exact composition must total 100%; no implicit normalization'});
    // Decimal boundary tolerance only for floating-point representation error, not input rounding.
    const ge=(a,b)=>a>=b-1e-12;
    const sum=predicate=>ingredients.reduce((a,i)=>a+(predicate(i)?i.percent:0),0);
    const corrosive=i=>['1','1A','1B','1C'].includes(i.skin);
    if(endpoint==='skin'){
      const c=sum(corrosive), irritant=sum(i=>i.skin==='2');
      const metrics={corrosivePercent:c,irritantPercent:irritant,weightedPercent:10*c+irritant};
      if(ge(c,5)){
        if(ingredients.some(i=>i.skin==='1'))return out('classified','1',metrics);
        if(ge(sum(i=>i.skin==='1A'),5))return out('classified','1A',metrics);
        if(ge(sum(i=>['1A','1B'].includes(i.skin)),5))return out('classified','1B',metrics);
        return out('classified','1C',metrics);
      }
      return ge(metrics.weightedPercent,10)?out('classified','2',metrics):out('not_classified',null,metrics);
    }
    const severe=i=>corrosive(i)||i.eye==='1';
    const c=sum(severe), irritant=sum(i=>!severe(i)&&['2','2A','2B'].includes(i.eye));
    const metrics={damageOrCorrosivePercent:c,irritantPercent:irritant,weightedPercent:10*c+irritant};
    if(ge(c,3))return out('classified','1',metrics);
    if(ge(metrics.weightedPercent,10))return out('classified',ingredients.every(i=>i.eye==='2B')&&c===0?'2B':'2',metrics);
    return out('not_classified',null,metrics);
  }
  return Object.freeze({...require('./mixture')(ruleset),ruleset,classifyFlammableLiquid,classifyAcuteATE,classifySkinAdditive:input=>additiveAssessment(input,'skin'),classifyEyeAdditive:input=>additiveAssessment(input,'eye')});
}
const baseEngine = createKoreanEngine();
module.exports = Object.freeze({...baseEngine, classifyAcuteMixture:require('./acute')(baseEngine), buildPartialLabel:require('./labels')(baseEngine.ruleset), calculateMFactor:require('./mfactor')(baseEngine.ruleset)});
