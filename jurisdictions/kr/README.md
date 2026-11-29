# South Korea (KR) — experimental classification module

Regulatory basis: Ministry of Employment and Labor Notice 2026-26, effective 2026-04-24, 화학물질의 분류·표시 및 물질안전보건자료에 관한 기준. K-OSHA Act 22122 Articles 104 and 110 establish the legal framework. Notice Articles 4 and 12 point to Annex 1; Annex 1 §1.2 sets the whole-mixture evidence, bridging and ingredient-data hierarchy.

## Scope
- Annex 1 §2.6: liquid flash point and initial boiling point categories 1–4, using measured product properties at standard pressure.
- §3.1(b): direct, already established ATE classification (categories 1–4); five routes/forms with explicit units. Four-hour inhalation values only. Category 5 in the notice is reference material, not implemented.
- §3.2(d)(3)(a): additive skin corrosion/irritation; cumulative subcategories and weighted irritancy.
- §3.3(d)(3)(a): additive eye damage/irritation, counting an ingredient classified both skin corrosion and eye damage once; category 2B only when all ingredients are 2B.
- Results carry ruleset version, section, endpoint status, category and where appropriate calculation metrics.

## API (CommonJS, Node 18+)
    const kr = require('./jurisdictions/kr/engine');
    kr.classifyFlammableLiquid({physicalState:'liquid', flashPointC:75});
    kr.classifyAcuteATE({route:'oral', ate:50, unit:'mg/kg'});
    kr.classifySkinAdditive({basis:'ingredient_additive', ingredients:[
      {percent:5,skin:'1A'},
      {percent:95,skin:'not_classified'}
    ]});
    kr.classifyEyeAdditive({basis:'ingredient_additive', ingredients:[
      {percent:3,skin:'1',eye:'1'},
      {percent:97,skin:'not_classified',eye:'not_classified'}
    ]});

Statuses: classified, not_classified, insufficient_data, invalid_input, not_applicable, requires_review. A negative result refers ONLY to the endpoint and method assessed, never the product as a whole. Explicit classifications must be independently established under Korean criteria. Percentages must be exact, positive and total 100; no range inputs or normalization. The caller must affirm that ingredient additivity is appropriate and that higher-priority whole-mixture or bridging data are unavailable. Never use this path for non-additive substances, unresolved ingredient classification, or conflicting evidence. No general ingredient exclusion/cutoff or specific concentration-limit inference is performed.

## Not implemented / release blockers
Acute mixture ATE equations (including unknown toxicity and conversion values), non-additive skin/eye and evidence selection, remaining physical/health/environmental endpoints, bridging decisions, labels/H/P statements, NICS substance data, exemptions and SDS generation. Review Annex 18 of the Enforcement Rules and NICS lists before production. The source HWP extraction omits certain equations; validate against the original formatted source. No silent EU fallback. This module is not wired into the application UI or production classification pipeline. Independent regulatory review and full regression testing are required before enabling it.

## Verification
Run `node verification/test_kr_initial.js` or `npm test` (existing runner discovers test_*.js).
