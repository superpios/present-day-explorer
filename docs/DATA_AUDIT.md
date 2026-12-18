# Data audit — Present-Day Explorer

Date: 16 December 2026.

## Scope and method

Every observed value displayed in the catalog was re-checked against the **primary paper**: the arXiv abstract, the arXiv HTML full text and, where useful, the LaTeX source downloaded from arXiv. Secondary press releases were not used. Coordinates were checked against the discovery paper when it lists them, otherwise against SIMBAD (via the CDS Sesame service) or the STScI JWST target list.

Status labels:

- **verified** — the value matches the cited primary source.
- **revised** — the value or its wording was changed in this audit.
- **added** — new information added in this audit.
- **unverified** — could not be checked against a primary source.

No dataset can be guaranteed "100% correct". What this audit establishes is that each displayed value matches the cited source as published, including its published uncertainties. Many physical quantities (stellar masses, black hole masses, magnifications) are model-dependent, and some interpretations are debated; these caveats are kept visible in the app.

## The 2026 arXiv records

| arXiv ID | Exists? | Title on arXiv | Submitted | Claim in the app | Outcome |
|---|---|---|---|---|---|
| 2603.24893 | yes | Revisiting the Claim for a Direct-Collapse Black Hole in UHZ1 at z=10.05 | 26 Mar 2026 | Hard X-ray excess only 2.0–2.9σ; MIRI limit L_bol < 1.3 × 10⁴⁵ erg s⁻¹; quotes z_spec = 10.054 | verified, kept |
| 2609.38590 | yes | Chandra X-ray Spectral Evidence of the Dual AGN Nature of the Gravitational lens MG B2016+112 at z=3.273 with 175 pc separation | 29 Sep 2026 | Dual AGN, 175 pc, lens z = 1.01, μ ~ 350 | verified, kept |
| 2609.31826 | yes | MUSE spectroscopy of the compact dual AGN in the z=3.273 radio-loud gravitational lens MG B2016+112 | 25 Sep 2026 | "most compact confirmed dual AGN at z > 1" | verified, kept |

## TON 618

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 2.219 (catalog); z_sys = 2.226 | Shemmer et al. 2004, observation log (arXiv:astro-ph/0406559) | revised | Added the systemic redshift 2.226 listed in the same table; 2.219 kept as the catalog value used for the cosmology. |
| Type | Hyper-luminous radio-loud quasar | Shemmer et al. 2004 (table note: radio-loud quasar) | verified | — |
| Black hole mass | log(M_BH/M☉) = 10.82 (Hβ virial) | Shemmer et al. 2004, results table | verified | — |
| Luminosity at 5100 Å | log(λL_λ) = 47.31 | Shemmer et al. 2004 | verified | — |
| Coordinates | 12h 28m 24.9s +31° 28′ 38″ | Shemmer et al. 2004, observation log | added | Matches SIMBAD (12:28:24.96 +31:28:37.6). |
| Lensing | none reported | — | unverified | Wording changed to "No lensing reported in the cited source". |

## MG B2016+112

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 3.273 | arXiv:2609.38590; arXiv:2609.31826 | verified | — |
| Lens redshift | z = 1.01 | arXiv:2609.38590 | verified | — |
| Separation | ≈ 175 pc | arXiv:2609.38590; Spingola et al. 2019 | verified | — |
| Magnification | μ ~ 350 (inside caustic), μ ~ 2 (outside) | arXiv:2609.38590; Spingola et al. 2019 | verified | — |
| Radio structure | four sub-components, ~175 pc, VLBI proper motion | Spingola et al. 2019 (arXiv:1908.11756) | verified | — |
| Coordinates | 20h 19m 18.19s +11° 27′ 14.0″ | SIMBAD, QSO B2016+112 | added | Consistent with J201918.1+112713 given in arXiv:2609.38590. |

## GS-9209

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 4.658 (JWST/NIRSpec) | Carnall et al. 2023 (arXiv:2301.11413) | verified | — |
| Stellar mass | (3.8 ± 0.2) × 10¹⁰ M☉ | Carnall et al. 2023, abstract | verified | — |
| Quenching | z = 6.5 (+0.2/−0.5), ~200 Myr of star formation | Carnall et al. 2023 | verified | — |
| Black hole mass | (5 ± 1) × 10⁸ M☉ | Carnall et al. 2023, abstract (log 8.7 ± 0.1 in the text) | verified | — |
| Effective radius | 215 ± 20 pc | Carnall et al. 2023 | verified | — |
| Coordinates | 03h 32m 25.96s −27° 49′ 30.44″ | STScI JWST program 3659 target list | added | The discovery paper does not list coordinates; NED and SIMBAD name lookups did not resolve "GS-9209". |

## SPT0311-58

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 6.900 ± 0.002 | Marrone et al. 2018 (arXiv:1712.03020) | revised | Added the published uncertainty ±0.002. |
| SFR, larger galaxy (W) | 2900 ± 1800 M☉/yr; gas 270 billion M☉; dust 2.5 billion M☉ | Marrone et al. 2018 | revised | Added the SFR uncertainty ±1800. |
| Companion (E) | ≈ 8 kpc; 35 billion M☉ stars; 540 ± 175 M☉/yr | Marrone et al. 2018 | revised | Added the SFR uncertainty ±175. |
| Magnification | μ_E = 1.3, μ_W = 2.2, μ_tot = 2.0 | Marrone et al. 2018 | added | Previously only described as "lensed". |
| Halo (2018) | > 4 × 10¹¹ M☉; (1.4–7.0) × 10¹² M☉ | Marrone et al. 2018 | verified | — |
| Environment | ten new galaxies at z ~ 6.9; halo ~ (5 ± 3) × 10¹² M☉ | Arribas, Perna et al. 2024 (arXiv:2312.00899) | verified | — |
| Coordinates | 03h 11m 33.248s −58° 23′ 33.24″ | arXiv:2312.00899 (centre of the NIRSpec field) | added | SIMBAD (SPT-S J031134-5823.4) gives 03:11:33.14 −58:23:33.3, ~1″ away; negligible on an all-sky map. |

## ULAS J1342+0928

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 7.5413 ± 0.0007 (systemic) | Bañados et al. 2018 (arXiv:1712.01860) | revised | Previously z = 7.54 (the rounded value in the abstract). Now uses the systemic redshift; cosmology recomputed (change < 0.01%). |
| Black hole mass | ≈ 8 × 10⁸ M☉ (7.8 × 10⁸ from Mg II fit) | Bañados et al. 2018 | verified | Added the Mg II fit value. |
| Bolometric luminosity | ≈ 4 × 10¹³ L☉ | Bañados et al. 2018 | verified | — |
| Neutral fraction | > 0.33 at 68% | Bañados et al. 2018 | verified | — |
| Coordinates | 13h 42m 08.10s +09° 28′ 38.61″ | Encoded in the object name ULAS J134208.10+092838.61 given in the paper | added | SIMBAD/NED: 13:42:08.10 +09:28:38.3. |

## J0313−1806

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 7.6423 ± 0.0013 (ALMA [C II]) | Wang et al. 2021 (arXiv:2101.03179) | verified | — |
| Black hole mass | (1.6 ± 0.4) × 10⁹ M☉ | Wang et al. 2021 | verified | — |
| Bolometric luminosity | 3.6 × 10¹³ L☉ | Wang et al. 2021 | verified | — |
| Host | SFR ≈ 200 M☉/yr; dust ≈ 7 × 10⁷ M☉ | Wang et al. 2021 | verified | — |
| Winds | BAL, up to ~20% of c | Wang et al. 2021 | verified | — |
| Coordinates | 03h 13m 43.84s −18° 06′ 36.4″ | Wang et al. 2021, Table 1 | added | SIMBAD: 03:13:43.84 −18:06:36.3. |

## UHZ1

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 10.073 ± 0.002 | Goulding et al. 2023 (arXiv:2308.02750) | revised | Added note that arXiv:2603.24893 quotes z_spec = 10.054. The difference changes distances by < 0.1%. |
| Stellar mass | ≈ 1.4 (+0.3/−0.4) × 10⁸ M☉ | Goulding et al. 2023, abstract | verified | — |
| Black hole mass (if AGN) | ~10⁷ – 10⁸ M☉ | Bogdán et al. 2024 (arXiv:2305.15458) | verified | — |
| Magnification | μ = 3.866 (+0.1/−0.4) | Goulding et al. 2023 | revised | Previously "μ ≈ 3.8–3.9"; replaced by the exact published value and errors. |
| Debate | 2.0–2.9σ X-ray excess; MIRI limit | Zou, Gallo et al. 2026 (arXiv:2603.24893) | verified | — |
| Coordinates | 00h 14m 16.096s −30° 22′ 40.285″ | Bogdán et al. 2024; same in arXiv:2603.24893 | added | — |

## GN-z11

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 10.603 (JWST); HST 2016: 11.09 (+0.08/−0.12) | Bunker et al. 2023 (arXiv:2302.07256); Oesch et al. 2016 (arXiv:1603.00461) | verified | — |
| Stellar mass | log(M*/M☉) = 8.73 ± 0.06; ~10⁹ M☉ (Spitzer 2016) | Bunker et al. 2023; Oesch et al. 2016 | verified | — |
| Star formation | 18.78 (+0.81/−0.69) M☉/yr | Bunker et al. 2023, Table 2 | revised | Previously "≈ 19"; replaced by the published value with errors. |
| Black hole | log(M_BH/M☉) = 6.2 ± 0.3, ~5× Eddington | Maiolino et al. 2024 (arXiv:2305.12492) | verified | — |
| Coordinates | 12h 36m 25.46s +62° 14′ 31.4″ | Oesch et al. 2016 | added | NED: 12:36:25.45 +62:14:31.3. |

## JADES-GS-z14-0

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 14.1793 ± 0.0007 (ALMA); NIRSpec 14.32 (+0.08/−0.20) | Schouws et al. 2025 (arXiv:2409.20549); Carniani et al. 2024 (arXiv:2405.18485) | verified | — |
| Stellar mass | log = 8.6 (+0.7/−0.2); ALMA+JWST log = 8.7 (+0.5/−0.4) | Carniani et al. 2024; Schouws et al. 2025 | revised | Previously "≈ 4 × 10⁸ M☉ with ~0.4 dex uncertainty" attributed to Carniani et al. 2025 (arXiv:2409.20533). Replaced by the value with published asymmetric errors from Schouws et al. 2025, and the source link was corrected. |
| Star formation | 19 ± 6 M☉/yr (10 Myr) | Carniani et al. 2024 | verified | — |
| Size | UV radius 260 ± 20 pc | Carniani et al. 2024 | revised | Added the published uncertainty. |
| Magnification | μ = 1.17 | Carniani et al. 2024, Methods | revised | Previously "mildly magnified"; added the published factor and the foreground lens at z = 3.475. |
| Coordinates | 03h 32m 19.9049s −27° 51′ 20.265″ | Schouws et al. 2025, Table 1 | added | Carniani et al. 2024 gives 03:32:19.905 −27:51:20.27. |

## MoM-z14

| Quantity | Value in app | Source | Status | Change |
|---|---|---|---|---|
| Redshift | z = 14.44 ± 0.02 (UV lines) | Naidu et al. 2025 (arXiv:2505.11263) | revised | Added the Lyα-break redshift 14.42 (+0.10/−0.09). |
| Stellar mass | log = 8.1 (+0.3/−0.2) | Naidu et al. 2025 | verified | — |
| Star formation | 13.0 (+3.7/−3.5) M☉/yr (5 Myr) | Naidu et al. 2025 | verified | — |
| Size | 74 (+15/−12) pc | Naidu et al. 2025 | verified | — |
| UV luminosity | M_UV = −20.23 ± 0.06 | Naidu et al. 2025, table | revised | Previously −20.2; replaced by the table value with error. |
| Coordinates | RA 150.0933255°, Dec +2.2731627° | Naidu et al. 2025, table | added | SIMBAD: 10:00:22.39 +02:16:23.3 (same position). |

## Predictions

Predictions were not changed in substance. They remain labelled **prototype estimate**, except the GS-9209 descendant statement, which is labelled **based on the literature** because Carnall et al. 2023 explicitly describe GS-9209 as a likely progenitor of the dense, ancient cores of the most massive local galaxies. Confidence levels are qualitative judgements.

## Summary of corrections

1. TON 618: added systemic redshift 2.226 next to the catalog value 2.219.
2. SPT0311-58: added uncertainties on redshift and SFRs, and the lens magnifications.
3. ULAS J1342+0928: redshift changed from 7.54 to the systemic 7.5413 ± 0.0007.
4. UHZ1: magnification changed to μ = 3.866 (+0.1/−0.4); noted the alternative z_spec = 10.054.
5. GN-z11: SFR changed to 18.78 (+0.81/−0.69) M☉/yr.
6. JADES-GS-z14-0: second stellar-mass estimate corrected and re-attributed; added radius and magnification uncertainties/values.
7. MoM-z14: M_UV changed to −20.23 ± 0.06; added Lyα-break redshift.
8. Coordinates added for all 10 objects, with sources.
9. Source labels for the 2026 papers now include first-author names (Schwartz et al., Huyan et al., Zou, Gallo et al.).
