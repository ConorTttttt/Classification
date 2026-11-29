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



## Phase 3: acute toxicity and initial label mapping
Annex 1 §3.1(c)(3) formulas recovered directly from original HWP BodyText/Section1 equation records (HWPTAG_EQEDIT), not inferred from EU rules:
- Formula 1: 100 / ATE_mix = sum(C_i / ATE_i).
- Formula 2: (100 - sum(C_unknown)) / ATE_mix = sum(C_i / ATE_i), when unknown concentration exceeds 10%.
- Category conversion values from §3.1(b)(1): oral 0.5/5/100/500; dermal 5/50/300/1100; gas 10/100/700/4500 ppmV; vapour 0.05/0.5/3/11 mg/L; dust/mist 0.005/0.05/0.5/1.5 mg/L. Some conversion points sit exactly on a more severe classification boundary; preserve the Korean table and apply direct ATE limits rather than forcing the input category.
- For legacy 1-hour inhalation test data, divide by 2 for gas/vapour or 4 for dust/mist (§3.1(b)(2)). Do not reconvert category-based points.
- `classifyAcuteMixture({basis:'ingredient_ate',route:'oral',unit:'mg/kg',ingredients:[{percent:10,kind:'ate',ate:50,unit:'mg/kg'},{percent:90,kind:'known_non_toxic',evidenceConfirmed:true}]})` yields ATE 500, category 4. Other kinds: category (string 1–4), unknown. Use explicit route-specific evidence. Unknown concentrations, contribution trace, formula and disclosure flag returned. A negative estimate with unknown toxicity is routed to review as an additional conservative software safeguard, not a separate statutory classification criterion. Positive results with unknown data are marked provisional. No inference of missing route data, no category 5 conversion.

`buildPartialLabel({classifications:[{endpoint:'flammableLiquid',category:'4'},{endpoint:'aspiration',category:'1'}]})` maps Annex 2 §§1.1.6 and 1.2.10, Korean H/P wording, signal-word precedence and exact duplicate P-code removal. It always returns requires_review with complete:false; other endpoints are explicitly unmapped, pictogram IDs use standard GHS mappings pending visual verification of HWP images, contextual wording still requires review. No optional reduction to four pictograms/six precautions, no automatic contextual substitution or complete Section 2 output.


## Not implemented / release blockers
mixed-method skin/eye, automated evidence selection, remaining physical endpoints and raw-data health/environmental assessments, bridging decisions, remaining label mappings and precedence rules, NICS substance data, exemptions and SDS generation. Review Annex 18 of the Enforcement Rules and NICS lists before production. Acute mixture equation objects recovered directly; raw aquatic equation objects also located but aquatic raw-data integration remains unimplemented. Pictogram images and contextual statements still require verification. No silent EU fallback. This module is not wired into the application UI or production classification pipeline. Independent regulatory review and full regression testing are required before enabling it.

## Verification
Run `node verification/test_kr_initial.js`, `node verification/test_kr_mixture.js`  `node verification/test_kr_acute.js`, `node verification/test_kr_labels.js` or `npm test` (existing runner discovers test_*.js).
