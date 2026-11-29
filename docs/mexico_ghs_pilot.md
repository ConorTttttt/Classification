# Mexico workplace GHS — first pilot

Status: incomplete, provisional ingredient-based decision support, not a legal classification or compliant SDS/label.

## Regulatory baseline
- NOM-018-STPS-2015, uploaded official-publication HTML, SHA-256 cab8472f05757a887644a6c9b249421f64d499c91e6a9e630ab6f4d7ca8ec1a7. Sections 2, 3.3, 8.1, 9.1, 16 and Appendices A–E. Appendix A.3 allows NMX criteria or GHS editions equivalent to or later than Rev.3. It spells the NMX identifier 2010, whereas section 3.3 and section 16 say 2011; use the supplied 2011 standard as technical baseline.
- NMX-R-019-SCFI-2011, uploaded PDF, SHA-256 ef3ef0897bc36fad0fe9a1f3866fb7a2f9cc1147afb8801667822c1155453dc7. Partially aligned with GHS Rev.3 (2009), printed p.4. NOM §16 describes partial alignment with NMX and GHS Rev.5.
- The pilot does not claim to implement all Rev.3 or Rev.5 criteria or later revisions. Do not silently blend them.
- NOM §8.1 covers workplace physical and health hazards. NMX Chapter 10 environmental calculations should be a separately identified assessment; other authorities may have requirements. NOM §9.1(c) addresses SDS sections 12–15 according to competent authority requirements.

## Repository assessment
EU verification/engine.js is a browser/Node UMD module containing CLP-specific classification, normalization, H-code parsing, Article 26–28 label logic and report generation. Canada already uses a separate UMD engine and HTML calculator with source manifests and coverage warnings. Follow the Canadian separation pattern; no changes to EU or Canadian files. Shared arithmetic helpers can be extracted only after jurisdiction equivalence is verified. Do not transfer EU Annex VI entries or SCLs without checking suitability for Mexico.

## Implemented paths
| Path | Source (printed pages) | Limitations |
| --- | --- | --- |
| Oral/dermal ATE thresholds and conversion values | NMX 9.1.1, Table 30 p.93; 9.1.1.7 p.94; Table 31 p.99 | Categories 1–5 numeric candidates. Category 5 requires additional evidence review per 9.1.1.4.3; dermal range supported by 9.1.1.7 and Table 31. |
| Relevance | NMX 9.1.3.6.1 pp.96–97 | At least 1%, categories 1/2 included below 1%; optional evidence flag for other relevant low concentrations. |
| ATE formula | NMX 9.1.5.1–2 pp.102–103 | Equation 2 for unknown ≤10%; Equation 3 for unknown >10%; explicit negative evidence distinct from missing data. |
| Liquid flammability | NMX 8.6.1–2 Tables 10–11 p.54 | Supported finished-product flash point, boiling point when required, liquid/non-aerosol declaration; numeric screen only. |
| Spanish hazard text | NOM Appendix C | Individual outcome codes only; not final combined label, P-statements or precedence. |

Input contract: classify({ingredients:[{name,pct,acute:{oral:{ate,category,notAcute,unknown,relevantBelow1},dermal:{...}}}],otherEvidence,product:{state,aerosol,flashPoint,initialBoilingPoint,flashPointEvidence}}). Use either ATE or category (or consistent values); blank means unknown; notAcute is an explicit user declaration of supported negative evidence, not a default. Concentrations are weight percent for the two implemented routes. Values of ATE in mg/kg. Below 100% is allowed; unentered balance is treated as unknown for the provisional calculation, and is not normalized. This is a deliberate conservative pilot assumption, not an assertion that the actual balance has unknown toxicology. The total must not exceed 100%. A declared whole-mixture/bridging evidence flag holds acute candidates for review. Physical screening is independent of the ingredient table. Always inspect issues and per-endpoint status.

## Next implementation stages
1. Inhalation (gas ppmV, vapour and dust/mist mg/L; 4h basis, volume fractions where required; Cat 5 evidence).
2. Skin and eye additivity including skin Cat 3 and eye Cat 2B, non-additivity and pH; sensitisation and CMR with endpoint-specific concentration limits and distinguish disclosure from classification.
3. STOT, aspiration (including Cat 2), other physical hazard assessment with product-level evidence; optional separately scoped environmental assessment.
4. Mexican hazard picker, ingredient provenance, scope screen, H/P statements and precedence, SDS disclosure/unknown toxicity text, side-by-side comparison.
5. Independent regulatory review, complete boundary fixtures and browser workflow tests before enabling any production/compliance claim.

Test: npm test auto-discovers verification/test_mexico.js. Existing tests remain unchanged. No completeness or negative classification claim follows from missing outcomes.


## Phase 2 — inhalation and initial additional health hazards

The original phase 1 implementation summary and roadmap above are historical. The current pilot also loads `verification/mexico_health.js` and `verification/test_mexico_health.js`.

| Endpoint | Technical basis | Implemented |
| --- | --- | --- |
| Inhalation | NMX 9.1.2, Tables 30–31, printed pp.93, 95, 100 | Gas (ppmV, volume %); vapour and dust/mist (mg/L, weight %). 1h experimental data divided by 2 for gas/vapour or 4 for dust/mist. NMX gas Cat 4 point estimate is **3500**, not CLP 4500. |
| Skin | NMX 9.2.3.8, Tables 35–37, pp.115–118; Annex A2.18 | Generic Cat 1 at additive sum ≥5%; Cat 2 at 10 × Cat 1 + Cat 2 ≥10%; Cat 3 at weighted sum ≥1% or weighted sum plus Cat 3 ≥10%; separately assessed non-additive ingredient triggers. Figure 22's inconsistent 20% Cat 2 threshold is flagged; table and annex are followed provisionally. |
| Eye | NMX 9.3.4.3, Tables 38–40 pp.133–136; Annex A2.19 | Combined skin-corrosive and eye Cat 1 concentrations counted once per ingredient; ≥3% Cat 1, weighted sum ≥10% Cat 2A. Non-additive corrosive ≥1%. Non-additive irritation and additive 2B-driven irritation held for review due to inconsistent 2A/2B text in Annex A2.19. |
| Sensitisation | NMX 9.4.2.3, Table 43 p.150 | Individual ingredient thresholds; skin 1/1B ≥1%, 1A ≥0.1%; respiratory 1/1B ≥1% solid/liquid or ≥0.2% gas; 1A ≥0.1%. No summation. Generic Cat 1 candidate, not final subcategory. |
| Mutagenicity | NMX 9.5.3, Table 45 | Individual Cat 1 ≥0.1%, Cat 2 ≥1%. Cat 1 candidate supersedes Cat 2. No summation; route and exact subcategory require review. |

Inputs added: `inhalation:{form:"gas"|"vapour"|"dust_mist",singleFormConfirmed:true}`; ingredient `volumePct`; `acute[form]:{category,ate,hours,notAcute,unknown,relevantBelow1}`; `health:{skin,eye,skinMode,eyeMode,skinSens,respSens,muta,specificEvidence,relevantBelow1}`; product `pH,strongAcidBase,state`. Health modes must be explicitly additive/nonadditive for classified skin/eye ingredients. "none" is supported negative evidence; blank is unknown. Skin-corrosive ingredients require an eye treatment mode even if eye classification is blank. Use mass % for solids/liquids, volume % for gas health calculations. Gas screening currently also requires a valid weight-percent table because the oral/dermal engine validates that table. Do not infer missing volume percentages from mass percentages.

Only a single compatible inhalation form is evaluated at a time; mixed forms, near-gas vapours, inhalation Cat 5, respiratory tract corrosion and unit conversions beyond specified 1h to 4h conversion need review. Numeric inhalation Cat 5 is not assigned because Tables 30–31 contain no numeric inhalation Cat 5 thresholds/point estimates. Unknown balance continues to be included provisionally. Extreme pH or declared strong acid/base, specific evidence and whole-mixture/bridging evidence hold relevant generic candidates. Corrosive ingredients below 1% are conservatively included in additive screening; confirm relevance with evidence. Eye 2B input is accepted but automatic H320 is not released. No complete classification or final combined label is produced.

Next: carcinogenicity, reproductive toxicity/lactation (distinguish disclosure and label thresholds in Tables 47/49 and accompanying clauses), STOT, aspiration, environmental hazards, complete pH/SCL/bridging pathways and regulatory review. Phase 2 tests are auto-discovered by npm test; both Mexico suites passed 130 assertions in an isolated JS harness. Full repository CI and actual browser tests still need verification.


## Phase 3 — CMR, STOT and aspiration

Adds `verification/mexico_advanced_health.js` and `verification/test_mexico_advanced_health.js`. These are **NMX-based provisional classification candidates**, not mandatory NOM label decisions. NOM Appendix A.3 permits the NMX or an equivalent/later UN GHS edition; this profile continues using the NMX technical baseline rather than silently importing CLP thresholds.

| Path | NMX source (printed pages) | Implementation |
| --- | --- | --- |
| Carcinogenicity | 9.6.3.3–4 Table 47, p.167; 7.6.1 | Individual Cat 1/2 ≥0.1%; Cat 2 communication flagged for authority-specific review (9.6.3.4 does not establish a universal label cutoff). Cat 1 takes precedence in provisional outcome; all triggers retained. |
| Reproductive toxicity and lactation | 9.7.5.3.1–6 Table 49, pp.179–180 | Lower candidate/SDS threshold 0.1%; higher HDS and label threshold 0.3% for Cat 1 and lactation, 3% for Cat 2. Below higher threshold the warning is facultative under NMX, not a final NOM label decision. Lactation independent of reproductive category. |
| STOT SE/RE | 9.8.8.3 Table 52 pp.196–197; 9.9.6.3 Table 56 p.210 | Separate single and repeated exposure. Individual Cat 1/2 at ≥10% produces provisional respective category. At 1–<10% retain lower-threshold candidate(s) and SDS information, hold automatic assignment; Cat 1 may also be considered Cat 2 by expert. Preserve contributions/target organs even when different severity categories coexist. No summation of Cat 1/2. |
| STOT SE Cat 3 | 9.8.7, 9.8.8, Annex A2.25 pp.309–310 | Respiratory irritation and narcotic effects independently recorded, sums for review only. No numerical mixture trigger located in the reviewed NMX provisions. Do not import EU 20% silently. H335/H336 held for expert review. |
| Aspiration | 9.10.4.3.1–2 pp.218–219, Table 59 | Sum Cat 1 ≥10% plus whole-mixture kinematic viscosity at 40 °C ≤20.5 mm²/s; Cat 2 sum ≥10% and ≤14 mm²/s gives held H305 candidate, since expert judgement required. Categories summed separately; Cat 1 takes precedence. Phase-separated and aerosol paths not automated. |

Inputs added to ingredient health: `carc,repro,lactation,stotSE,stotRE,stotResp,stotNarc,asp,stotSEOrgans,stotREOrgans`. All category values are strings; lactation "1" means additional category; "none" is supported negative evidence; blank is unknown. Product inputs `homogeneous,viscosity40,viscosityEvidence` required for aspiration alongside state and aerosol status. Viscosity is kinematic mm²/s at 40 °C, not dynamic mPa·s. No automatic density conversion or ingredient viscosity averaging.

Result `communication` keeps individual concentration triggers separate from hazard outcomes. `labelStatus` is a threshold review finding only. The SDS flag identifies NMX information requirements; it does not itself decide complete Section 3 disclosure. STOT lower-threshold candidates remain visible even when another ingredient triggers a higher threshold. Route-specific/organ-specific label wording, exact CMR subcategories and reproductive differentiation require review. Incomplete formulation and overriding evidence safeguards remain. No EU or WHMIS source file changed.

All three Mexican suites passed 210 assertions (80 added in phase 3) in isolated JS execution. Browser script parsed; real browser interactions and latest GitHub CI not yet independently confirmed at time of writing. Next phase: NMX Chapter 10 environmental calculations as separate assessment, then physical hazard screening and hazard communication.


## Phase 4 — optional environmental classification (NMX Chapter 10)

New `verification/mexico_environment.js` and `verification/test_mexico_environment.js`. The core engine returns a separate `environmental` result and never adds these H-codes to workplace `outcomes`. Explicit opt-in required; no automatic assertion of other environmental legal obligations.

| Rule | Source (printed pages) | Implemented |
| --- | --- | --- |
| Relevance | NMX 10.1.3.1, p.233 | ≥1% w/w; Cat 1 included at all positive concentrations as a conservative pilot choice; additional below-1% evidence flag. No EU-specific 0.1/M cutoffs imported. |
| Acute summation | NMX 10.1.3.5.5.3 Table 63 pp.240–241; Annex A2.28(a) pp.314–316 | A1 = Σ(M×C1); A2 = 10×A1 + ΣC2; A3 = 100×A1 + 10×ΣC2 + ΣC3. |
| Chronic summation | NMX 10.1.3.5.5.4 Table 64 pp.241–242; Annex A2.28(b) pp.317–320 | Same weighting for Chronic 1–3; Chronic 4 = unweighted sum of all Chronic 1–4. Highest severity first. |
| M-factors | NMX 10.1.3.5.5.5 Table 65 p.243 | Separate entered acute/chronic M. Acute derivation from confirmed C(E)L50: 0.1 < value ≤1 gives M=1, 0.01 < value ≤0.1 gives M=10, and so on. Chronic M must be NMX-compatible and supplied; do not silently import EU chronic NOEC-based factors. Missing or invalid M holds the candidate; M=1 shown only as lower-bound contribution. |
| Acute additivity | NMX 10.1.3.5.2–4 Eq.5 pp.238–239 | C(E)L50 of tested fraction = ΣC / Σ(C / C(E)L50), followed by acute category assignment and weighted summation with other classified ingredients. Explicit category or data route per ingredient prevents double-counting. Common organism preferred; mixed organisms require confirmation of most sensitive endpoints when common data are unavailable. |
| Unknown hazards | NMX 10.1.3.6 p.244 | Separate unknown acute and chronic percentage and Spanish disclosure candidate. Unentered balance treated as unknown; no normalization. No definitive category when relevant information is missing. |
| Ozone depletion | NMX 10.2.2–3 Tables 68–69 pp.251–252; Annex A2.29 p.321; Annex 3 H420 | Any one verified Montreal Protocol-listed ingredient ≥0.1%; no summation. Confirm applicable scope, excluding equipment and specified medical aerosols. |
| Communication | NMX Tables 66–67 pp.244–245, Table 69 p.252, Annex 3 Table A3.3 | H400–402, H410–413, H420; Spanish text, individual pictograms and signal words only. No final label precedence or SDS approval. |

**Source discrepancy:** Tables 63/64 state >25%, whereas Annex A2.28 states ≥25%. Both sequential outcomes are calculated. If they differ at a boundary, the inclusive candidate is shown as held for evidence review, with the strict-table alternative retained. No automatic outcome is emitted for the disputed endpoint. This is a deliberate pilot safeguard.

Inputs: `environmental:{enabled,otherEvidence,mostSensitiveConfirmed,ozoneScopeConfirmed}`, ingredient `environment:{acute,chronic,mAcute,mChronic,acuteValue,acuteSpecies,acuteDataConfirmed,relevantBelow1,specificEvidence,ozone}`. Acute categories "1"–"3", chronic "1"–"4", "none" is supported negative evidence, blank is unknown, acute "data" invokes Eq.5. `acuteSpecies` is fish/crustacean/algae/mostSensitive, supplied endpoint in mg/L. `ozone` is listed/none/blank. Verify tested endpoint suitability and regulatory basis of category declarations externally; no automatic substance-list lookup. Where multiple valid calculation approaches exist, NMX 10.1.3.5.4 requires the most restrictive result; automatic comparison of all possible alternative groupings, whole-mixture tests and bridging are not implemented. Raw chronic NOEC/ECx/degradation/bioaccumulation derivation, complex metals/solubility cases and final environmental communication remain outside the pilot.

All four Mexico test suites passed 295 assertions (85 added in phase 4) in an isolated JS harness. Browser script parsed; browser interaction and final CI still require verification. EU and Canadian engine files unchanged. Next: physical hazard dashboard and supported product-evidence rules, then H/P statement selection, ingredient picker, scope and SDS/reporting improvements.
