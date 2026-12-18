# Methodology — Present-Day Explorer

## 1. Cosmology

Flat ΛCDM universe, Planck 2018 parameters adopted by the project:

| Parameter | Value |
|---|---|
| H₀ | 67.66 km/s/Mpc |
| Ωₘ | 0.3111 |
| Ωᵣ (photons + relativistic neutrinos) | ≈ 8.98 × 10⁻⁵ |
| ΩΛ = 1 − Ωₘ − Ωᵣ | ≈ 0.68881 |

The radiation density is computed as in `astropy`:

```
Ωγ = 4.48162687719e-7 · T_cmb⁴ / h²,   T_cmb = 2.7255 K
Ων = Ωγ · N_eff · (7/8)^(4/3) · (4/11)^(4/3),   N_eff = 3.046
Ωr = Ωγ + Ων
```

Dimensionless Hubble function:

```
E(z) = sqrt( Ωr (1+z)⁴ + Ωm (1+z)³ + ΩΛ )
```

Computed quantities (in `js/cosmology.js`):

| Quantity | Formula |
|---|---|
| Comoving distance | D_C(z) = (c / H₀) ∫₀ᶻ dz′ / E(z′) |
| Lookback time | t_L(z) = (1 / H₀) ∫₀ᶻ dz′ / [(1+z′) E(z′)] |
| Age of the Universe at z | t(z) = (1 / H₀) ∫_z^∞ dz′ / [(1+z′) E(z′)] |
| Age of the Universe today | t(0) ≈ 13.786 billion years |
| Light-travel distance | c · t_L(z) |
| Proper distance at emission | D_C(z) / (1 + z) |
| Scale factor | a = 1 / (1 + z) |
| Luminosity distance | D_L = (1 + z) D_C |
| Angular diameter distance | D_A = D_C / (1 + z) |

**Numerical integration.** Composite 8-point Gauss-Legendre quadrature (96 panels for the comoving distance, 128 for times). Time integrals use the substitution u = ln(1 + z′), which turns the interval up to z → ∞ into a finite, smooth interval.

**Conversions.** 1 Mpc = 3.2615637771 × 10⁻³ billion light-years; year = Julian year of 365.25 days (as in `astropy`).

## 2. Check against astropy

`scripts/verify_cosmology.py` runs `js/cosmology.js` with Node.js and compares, for every catalog object, lookback time, comoving distance (Gpc and billion light-years), age at emission, light-travel distance and proper distance at emission with:

1. `astropy` `FlatLambdaCDM` with the **same parameters** as the JS code (checks the integration);
2. the default `astropy` **Planck18** (Ωₘ = 0.30966, one massive neutrino of 0.06 eV).

Acceptance threshold: relative deviation < 1%.

Result (16 December 2026): maximum deviation 0.0106% against the same parameters and 0.0455% against Planck18. All objects are within the threshold.

Note: Ωₘ = 0.3111 is the value requested for the project; the Planck18 realisation in `astropy` uses Ωₘ = 0.30966. The difference produces negligible deviations (≪ 1%).

## 3. Maps

- **All-sky map**: Mollweide projection. The auxiliary angle θ solves 2θ + sin 2θ = π sin δ (Newton iteration); x = (2√2/π) λ cos θ, y = √2 sin θ. The plot longitude is λ = 180° − RA, so that right ascension increases to the left, centred on RA = 12h. The Milky Way plane is the curve of galactic latitude b = 0, converted to equatorial coordinates with the IAU J2000 convention (north galactic pole at RA 192.85948°, Dec +27.12825°; galactic longitude of the north celestial pole 122.93192°). As a check, the galactic centre (l = 0, b = 0) maps to RA 266.40°, Dec −28.94°.
- **Distance view**: polar plot, angle = RA, radius = distance. At slider position t ∈ [0, 1] the displayed distance of an object is D_C · a(t), where ln a(t) = (1 − t) · ln(1/(1+z)): t = 0 gives the proper distance at emission D_C/(1+z), t = 1 gives the comoving distance today D_C. The interpolation is in log scale factor, a display choice, not a physical time axis.

## 4. Catalog: data and sources per object

All redshifts are spectroscopic. Links point to arXiv unless stated otherwise. The full value-by-value audit is in [DATA_AUDIT.md](DATA_AUDIT.md).

### TON 618 — z = 2.219
- Radio-loud quasar; log(M_BH/M☉) = 10.82 from the Hβ virial estimate; log(λL_λ) at 5100 Å = 47.31. The observation log lists catalog redshift 2.219 and systemic redshift 2.226. Position RA 12h 28m 24.9s, Dec +31° 28′ 38″. Source: [Shemmer et al. 2004, arXiv:astro-ph/0406559](https://arxiv.org/abs/astro-ph/0406559).
- "Nearest" contrast case.

### MG B2016+112 — z = 3.273
- Radio source lensed by a galaxy at z = 1.01; four sub-components separated by ~175 pc; magnification μ ~ 350 inside the caustic. In 2019 the dual AGN nature was only "possible". Source: [Spingola et al. 2019, arXiv:1908.11756](https://arxiv.org/abs/1908.11756).
- Chandra spectral evidence (2026) for a dual AGN with projected separation 175 pc; J2000 position given as J201918.1+112713. Source: [Schwartz et al. 2026, arXiv:2609.38590](https://arxiv.org/abs/2609.38590).
- MUSE spectroscopy (2026): "most compact confirmed dual AGN at z > 1". Source: [Huyan et al. 2026, arXiv:2609.31826](https://arxiv.org/abs/2609.31826).
- Position used: SIMBAD QSO B2016+112, 20h 19m 18.19s +11° 27′ 14.0″.
- Merger times of black hole binaries: ~100–500 million years (disk mergers), ~1–2 billion years (elliptical mergers). Source: [Liao et al. 2024, RABBITS I, arXiv:2311.01499](https://arxiv.org/abs/2311.01499).
- **Main prediction (prototype estimate, medium confidence):** very likely the two black holes form a single black hole today, because the available time (~11.8 billion years) is much longer than the simulated merger times. Conditional on the dual AGN interpretation being correct.

### GS-9209 — z = 4.658
- Quiescent galaxy; M* = (3.8 ± 0.2) × 10¹⁰ M☉; quenching at z = 6.5 (+0.2/−0.5); M_BH = (5 ± 1) × 10⁸ M☉; r_e = 215 ± 20 pc. The authors describe it as a likely progenitor of the dense, ancient cores of the most massive local galaxies. Source: [Carnall et al. 2023, arXiv:2301.11413](https://arxiv.org/abs/2301.11413).
- Position: STScI JWST program 3659 target list, 03h 32m 25.96s −27° 49′ 30.44″ (the discovery paper does not list coordinates).
- **Main prediction (literature, medium confidence):** dense, ancient core at the centre of one of the most massive local galaxies.

### SPT0311-58 — z = 6.900
- Pair of dusty galaxies; SFR 2900 ± 1800 M☉/yr in the larger one; magnifications μ_E = 1.3, μ_W = 2.2; halo > 4 × 10¹¹ M☉, estimate (1.4–7.0) × 10¹² M☉. Source: [Marrone et al. 2018, arXiv:1712.03020](https://arxiv.org/abs/1712.03020).
- JWST/NIRSpec: ten new galaxies at z ~ 6.9; protocluster core in a halo of ~ (5 ± 3) × 10¹² M☉; field centre 03h 11m 33.248s −58° 23′ 33.24″. Source: [Arribas, Perna et al. 2024, arXiv:2312.00899](https://arxiv.org/abs/2312.00899).
- Protoclusters evolve into clusters from ~10¹⁴ up to a few 10¹⁵ M☉ (Millennium). Source: [Chiang, Overzier & Gebhardt 2013, arXiv:1310.2938](https://arxiv.org/abs/1310.2938).
- **Main prediction (prototype estimate, medium confidence):** massive galaxy cluster with a central dominant galaxy.

### ULAS J1342+0928 — z = 7.5413
- Systemic redshift z = 7.5413 ± 0.0007 (the abstract rounds to z = 7.54); M_BH ≈ 8 × 10⁸ M☉; L_bol ≈ 4 × 10¹³ L☉; largely neutral intergalactic medium. The name encodes the position 13h 42m 08.10s +09° 28′ 38.61″. Source: [Bañados et al. 2018, arXiv:1712.01860](https://arxiv.org/abs/1712.01860).

### J0313−1806 — z = 7.6423
- ALMA [C II] redshift 7.6423 ± 0.0013; M_BH = (1.6 ± 0.4) × 10⁹ M☉; L_bol = 3.6 × 10¹³ L☉; host SFR ≈ 200 M☉/yr; position 03h 13m 43.84s −18° 06′ 36.4″. Source: [Wang, Yang, Fan et al. 2021, arXiv:2101.03179](https://arxiv.org/abs/2101.03179).

### UHZ1 — z = 10.073
- Spectroscopic confirmation z = 10.073 ± 0.002; M* ≈ 1.4 (+0.3/−0.4) × 10⁸ M☉; μ = 3.866 (+0.1/−0.4). Source: [Goulding, Greene et al. 2023, arXiv:2308.02750](https://arxiv.org/abs/2308.02750).
- Proposed obscured X-ray AGN with M_BH ~ 10⁷–10⁸ M☉; position RA 0:14:16.096, Dec −30:22:40.285. Source: [Bogdán et al. 2024, arXiv:2305.15458](https://arxiv.org/abs/2305.15458).
- 2026 reassessment: hard X-ray excess only 2.0–2.9σ; no luminous buried AGN in MIRI data; z_spec = 10.054 quoted. Source: [Zou, Gallo et al. 2026, arXiv:2603.24893](https://arxiv.org/abs/2603.24893). **AGN nature debated.**

### GN-z11 — z = 10.603
- HST 2016: z = 11.09 (+0.08/−0.12), M* ~ 10⁹ M☉; position 12h 36m 25.46s +62° 14′ 31.4″. Source: [Oesch et al. 2016, arXiv:1603.00461](https://arxiv.org/abs/1603.00461).
- JWST/NIRSpec: z = 10.603; log(M*/M☉) = 8.73 ± 0.06; SFR 18.78 (+0.81/−0.69) M☉/yr. Source: [Bunker et al. 2023, arXiv:2302.07256](https://arxiv.org/abs/2302.07256).
- Accreting black hole: log(M_BH/M☉) = 6.2 ± 0.3. Source: [Maiolino et al. 2024, arXiv:2305.12492](https://arxiv.org/abs/2305.12492).

### JADES-GS-z14-0 — z = 14.1793
- NIRSpec: z = 14.32 (+0.08/−0.20); log(M*/M☉) = 8.6 (+0.7/−0.2); SFR₁₀ = 19 ± 6 M☉/yr; UV radius 260 ± 20 pc; magnification μ = 1.17; position 03h 32m 19.905s −27° 51′ 20.27″. Source: [Carniani et al. 2024, arXiv:2405.18485](https://arxiv.org/abs/2405.18485).
- ALMA [O III] 88 μm: z = 14.1793 ± 0.0007; position 03h 32m 19.9049s −27° 51′ 20.265″; log(M*) = 8.7 (+0.5/−0.4). Source: [Schouws et al. 2025, arXiv:2409.20549](https://arxiv.org/abs/2409.20549).
- Earlier in this project the value ≈ 4 × 10⁸ M☉ (uncertainty ~0.4 dex) was taken from Carniani et al. 2025 ([arXiv:2409.20533](https://arxiv.org/abs/2409.20533)); the audit replaced it with the Schouws et al. 2025 value above.

### MoM-z14 — z = 14.44
- z_spec = 14.44 ± 0.02; log(M*/M☉) = 8.1 (+0.3/−0.2); SFR (5 Myr) = 13.0 (+3.7/−3.5) M☉/yr; r_e = 74 (+15/−12) pc; M_UV = −20.23 ± 0.06; position RA 150.0933255°, Dec +2.2731627°. Source: [Naidu, Oesch et al. 2025, arXiv:2505.11263](https://arxiv.org/abs/2505.11263).

## 5. Predictions of the z = 0 state

Each prediction contains: central estimate or qualitative outcome, range, confidence (high/medium/low), reasoning, type of basis and sources.

- **based on the literature**: the outcome is explicitly stated in a cited paper (currently only GS-9209).
- **prototype estimate**: order-of-magnitude extrapolation made for this prototype. The cited sources provide the physical context (halo growth, quenching, merger times), not necessarily the stated value.

Context references:
- [Behroozi et al. 2019, UniverseMachine, arXiv:1806.07893](https://arxiv.org/abs/1806.07893): galaxy growth correlates with halo assembly; quenching correlates with halo mass.
- [Moster, Naab & White 2018, Emerge, arXiv:1705.05373](https://arxiv.org/abs/1705.05373): empirical model of galaxy formation from z ~ 10 to today; at fixed final halo mass, star formation histories can be very different.
- [Chiang, Overzier & Gebhardt 2013, arXiv:1310.2938](https://arxiv.org/abs/1310.2938): evolution of protoclusters into clusters at z = 0.
- [Liao et al. 2024, RABBITS I, arXiv:2311.01499](https://arxiv.org/abs/2311.01499): coalescence times of supermassive black hole binaries.

The confidence level is a qualitative judgement, not a computed probability.

## 6. Limitations

See the "Notes on uncertainties" section in the interface, the README and the data audit.
