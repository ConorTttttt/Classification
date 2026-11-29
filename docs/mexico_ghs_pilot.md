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
