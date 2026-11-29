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


## Phase 2: Ingredient-based mixture methods
All functions below are exported by engine.js. They assess explicit Korean endpoint inputs, never infer missing data from EU classifications. For each endpoint the caller must confirm the appropriate method, reviewed composition, and evidence hierarchy (CMR: ingredient thresholds take priority under §§3.5–3.7, subject to expert review). Percentages are exact numeric percentages, not fractions; use an appropriate documented concentration basis (e.g. volume for gas where relevant).

| Method | Ingredient fields / additional inputs | Annex 1 |
|---|---|---|
| classifyRespiratorySensitisation | respiratorySensitisation: 1/1A/1B/not_classified; physicalState: gas/liquid/solid | 3.4(c)(3) |
| classifySkinSensitisation | skinSensitisation: 1/1A/1B/not_classified | 3.4(c)(3) |
| classifyMutagenicity / classifyCarcinogenicity / classifyReproductiveToxicity | respective endpoint: 1A/1B/2/not_classified; unsplit 1 triggers review | 3.5–3.7(c)(1) |
| classifyLactation | lactation: true/false | 3.7(c)(1) |
| classifySTOTSingle / classifySTOTRepeated | stotSingle or stotRepeated: category per supplied effect; effect: reviewed target organ/effect string; transient category 3 requires defaultThresholdConfirmed: true | 3.8–3.9(c)(3) |
| classifyAspiration | aspiration: 1/2/not_classified; viscosity40C in mm²/s; phase: homogeneous/separated; separated requires allLayersConfirmed: true and layers array with complete composition and viscosity for each layer, as well as bulk inputs | 3.10(c)(3) |
| classifyOzone | ozone: true/false, independently checked against Korean statutory specified-substance list | 4.2(c) |
| classifyAquaticAcute / classifyAquaticChronic | aquaticAcute: 1/not_classified or aquaticChronic: 1/2/3/4/not_classified; verified acuteM or chronicM for category 1; summationOnlyConfirmed: true | 4.1(c)(3) |
| classifySkinNonAdditive / classifyEyeNonAdditive | skin or eye classification; nonAdditive: true/false; strongAcidOrBase: true only for verified strong acid pH ≤2 or strong base pH ≥11.5 | 3.2–3.3(d)(3)(b) |

Use basis: 'ingredient_threshold' for sensitisation, CMR, lactation, STOT, aspiration and ozone; 'ingredient_summation' for aquatic; 'ingredient_non_additive' for non-additive skin/eye. All ingredients require percent and explicit endpoint data. Thresholds apply to individual ingredients except where the notice specifies summation (aspiration and aquatic). Do not sum CMR or sensitiser concentrations across substances. STOT runs one reviewed effect at a time; it is not a complete organ/route label generator. Evaluate lactation independently from reproductive category. Mixed additive/non-additive hazardous ingredients require review. Aquatic summation requires verified M-factors separately for acute and chronic categories and confirmation that the raw-data combination method is not needed. No default M=1, no automated statutory ozone lookup, no SCL inference.

Example:
    kr.classifyReproductiveToxicity({
      basis:'ingredient_threshold',
      ingredients:[
        {percent:0.3,reproductiveToxicity:'1B'},
        {percent:99.7,reproductiveToxicity:'not_classified'}
      ]
    });


## Not implemented / release blockers
Acute mixture ATE equations (including unknown toxicity and conversion values), mixed-method skin/eye, automated evidence selection, remaining physical endpoints and raw-data health/environmental assessments, bridging decisions, labels/H/P statements, NICS substance data, exemptions and SDS generation. Review Annex 18 of the Enforcement Rules and NICS lists before production. The source HWP extraction omits certain equations; validate against the original formatted source. No silent EU fallback. This module is not wired into the application UI or production classification pipeline. Independent regulatory review and full regression testing are required before enabling it.

## Verification
Run `node verification/test_kr_initial.js`, `node verification/test_kr_mixture.js` or `npm test` (existing runner discovers test_*.js).
