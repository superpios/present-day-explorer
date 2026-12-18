/*
 * Present-Day Explorer — object catalog
 *
 * Every observed fact carries its source (arXiv link, or the STScI/SIMBAD record
 * for coordinates). Predictions of the z = 0 state always say whether they come
 * from the cited literature ("literature") or from an order-of-magnitude
 * extrapolation made for this prototype ("prototype estimate").
 *
 * Coordinates are J2000 (ICRS), stored both as sexagesimal strings and as
 * decimal degrees for the sky map.
 *
 * hook, todayHeadline and visualType are plain-English display texts for the
 * interface only; they add no new measurements and restate the data below.
 *
 * Cosmological quantities (lookback time, distances, ages) are NOT stored here:
 * they are computed in js/cosmology.js from the redshift.
 */
(function (root) {
  'use strict';

  var A = function (id) { return 'https://arxiv.org/abs/' + id; };

  var SOURCES = {
    planck2018: { label: 'Planck Collaboration 2018 (VI), cosmological parameters', url: A('1807.06209') },
    shemmer2004: { label: 'Shemmer et al. 2004, near-IR spectroscopy of high-redshift AGN (TON 618)', url: A('astro-ph/0406559') },
    simbad_mgb: { label: 'SIMBAD, QSO B2016+112 (position)', url: 'https://simbad.cds.unistra.fr/simbad/sim-id?Ident=QSO+B2016%2B112' },
    spingola2019: { label: 'Spingola et al. 2019, proper motion in the lensed jets of MG B2016+112', url: A('1908.11756') },
    mgb_chandra2026: { label: 'Schwartz et al. 2026, Chandra X-ray spectral evidence for a dual AGN in MG B2016+112', url: A('2609.38590') },
    mgb_muse2026: { label: 'Huyan et al. 2026, MUSE spectroscopy of the compact dual AGN MG B2016+112', url: A('2609.31826') },
    gs9209: { label: 'Carnall et al. 2023, a massive quiescent galaxy at z = 4.658 (GS-9209)', url: A('2301.11413') },
    gs9209_stsci: { label: 'STScI JWST program 3659 target list (GS-9209 position)', url: 'https://www.stsci.edu/jwst-program-info/download/jwst/pdf/3659/' },
    spt_marrone2018: { label: 'Marrone et al. 2018, galaxy growth in a massive halo (SPT0311-58)', url: A('1712.03020') },
    spt_ganifs: { label: 'Arribas, Perna et al. 2024 (GA-NIFS), core of a massive protocluster (SPT0311-58)', url: A('2312.00899') },
    j1342: { label: 'Bañados et al. 2018, an 800-million-solar-mass black hole at z = 7.5 (ULAS J1342+0928)', url: A('1712.01860') },
    j0313: { label: 'Wang, Yang, Fan et al. 2021, a luminous quasar at z = 7.642 (J0313−1806)', url: A('2101.03179') },
    uhz1_xray: { label: 'Bogdán et al. 2024, a z ≈ 10 X-ray quasar (UHZ1)', url: A('2305.15458') },
    uhz1_spec: { label: 'Goulding, Greene et al. 2023 (UNCOVER), spectroscopic confirmation of UHZ-1 at z = 10.1', url: A('2308.02750') },
    uhz1_revisit: { label: 'Zou, Gallo et al. 2026, revisiting the direct-collapse black hole claim in UHZ1', url: A('2603.24893') },
    gnz11_oesch: { label: 'Oesch et al. 2016, a luminous galaxy at z = 11.1 (GN-z11)', url: A('1603.00461') },
    gnz11_jades: { label: 'Bunker et al. 2023 (JADES), NIRSpec spectroscopy of GN-z11 at z = 10.60', url: A('2302.07256') },
    gnz11_bh: { label: 'Maiolino, Scholtz et al. 2024, a small and vigorous black hole in GN-z11', url: A('2305.12492') },
    gsz14_jwst: { label: 'Carniani, Hainline, D\'Eugenio et al. 2024, spectroscopic confirmation of two luminous galaxies at z ~ 14', url: A('2405.18485') },
    gsz14_alma: { label: 'Schouws, Bouwens, Ormerod, Smit et al. 2025, [O III] 88 μm in JADES-GS-z14-0 at z = 14.1793', url: A('2409.20549') },
    gsz14_carniani_alma: { label: 'Carniani, D\'Eugenio et al. 2025, the eventful life of a luminous galaxy at z = 14', url: A('2409.20533') },
    momz14: { label: 'Naidu, Oesch et al. 2025, a luminous galaxy at z_spec = 14.44 (MoM-z14)', url: A('2505.11263') },
    chiang2013: { label: 'Chiang, Overzier & Gebhardt 2013, physical and observational signatures of galaxy proto-clusters', url: A('1310.2938') },
    universemachine: { label: 'Behroozi et al. 2019, UniverseMachine: galaxy growth and halo assembly from z = 0 to 10', url: A('1806.07893') },
    emerge: { label: 'Moster, Naab & White 2018, Emerge: an empirical model of galaxy formation since z ~ 10', url: A('1705.05373') },
    rabbits: { label: 'Liao et al. 2024 (RABBITS I), coalescence times of supermassive black hole binaries', url: A('2311.01499') }
  };

  var OBJECTS = [
    {
      id: 'ton618',
      name: 'TON 618',
      shortName: 'TON 618',
      hook: "One of the heaviest black holes ever weighed (~66 billion Suns).",
      todayHeadline: "ultramassive black hole",
      visualType: "quasar",
      type: 'Hyper-luminous radio-loud quasar with an ultramassive black hole',
      category: 'quasar',
      z: 2.219,
      zLabel: '2.219',
      zKind: 'spectroscopic (catalog redshift; systemic redshift from the near-IR lines 2.226)',
      zSource: 'shemmer2004',
      ra: 187.10375, dec: 31.477222,
      coords: 'RA 12h 28m 24.9s, Dec +31° 28′ 38″',
      coordsSource: 'shemmer2004',
      summary: 'One of the most luminous quasars known, powered by one of the most massive black holes ever estimated. It is the "nearest" contrast case in the catalog: its light left when the Universe was about 3 billion years old.',
      observed: [
        { label: 'Redshift', value: 'z = 2.219 (catalog redshift); systemic redshift z_sys = 2.226 from the near-IR lines', source: 'shemmer2004' },
        { label: 'Black hole mass', value: 'log(M_BH/M☉) = 10.82, i.e. ≈ 6.6 × 10¹⁰ M☉ (virial estimate from Hβ)', source: 'shemmer2004' },
        { label: 'Luminosity at 5100 Å', value: 'log(λL_λ/erg s⁻¹) = 47.31', source: 'shemmer2004' }
      ],
      observedNotes: 'Virial black hole masses carry systematic uncertainties of roughly a factor of 2–3 (prototype estimate, not stated in the source).',
      lensing: 'No lensing reported in the cited source.',
      predictions: [
        {
          title: 'Descendant type today',
          estimate: 'Ultramassive black hole (≥ a few × 10¹⁰ M☉) at the centre of a giant elliptical galaxy',
          range: 'BH mass from ~3 × 10¹⁰ to ≳ 10¹¹ M☉, depending on later growth and on the virial estimate uncertainty',
          confidence: 'medium',
          basis: 'prototype estimate',
          reasoning: 'A black hole already this massive 10.8 billion years ago must sit today in a very massive galaxy; later growth depends on how much gas it kept accreting.',
          sources: ['shemmer2004', 'universemachine']
        },
        {
          title: 'Nuclear activity today',
          estimate: 'Probably quiescent as a quasar: a "dormant" black hole with weak accretion',
          range: 'From a weakly active radio nucleus to fully quiescent',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'Quasar activity is episodic and AGN activity peaked around z ~ 2; there is no way to predict the accretion state of a single object billions of years later.',
          sources: []
        }
      ]
    },
    {
      id: 'mgb2016',
      name: 'MG B2016+112',
      shortName: 'MG B2016+112',
      hook: "Two supermassive black holes that likely merged billions of years ago — and we'll never see it.",
      todayHeadline: "a single merged black hole in a massive elliptical",
      visualType: "dual",
      type: 'Lensed system with a compact dual AGN (candidate supermassive black hole pair)',
      category: 'dual',
      z: 3.273,
      zLabel: '3.273',
      zKind: 'spectroscopic',
      zSource: 'mgb_chandra2026',
      ra: 304.825792, dec: 11.453889,
      coords: 'RA 20h 19m 18.19s, Dec +11° 27′ 14.0″',
      coordsSource: 'simbad_mgb',
      summary: 'Radio source magnified by a foreground lens galaxy (z = 1.01). Observations indicate two active galactic nuclei separated by only ~175 pc in projection: the most compact confirmed dual AGN at z > 1.',
      observed: [
        { label: 'Source redshift', value: 'z = 3.273 (spectroscopic)', source: 'mgb_chandra2026' },
        { label: 'Lens galaxy', value: 'z = 1.01', source: 'mgb_chandra2026' },
        { label: 'Projected separation', value: '≈ 175 pc between the two nuclei', source: 'mgb_chandra2026' },
        { label: 'Lens magnification', value: 'μ ~ 350 for the source inside the caustic; μ ~ 2 for the outer one', source: 'mgb_chandra2026' },
        { label: 'Radio structure', value: 'Four sub-components separated by ~175 pc, with proper motion measured with VLBI', source: 'spingola2019' }
      ],
      observedNotes: 'Debated interpretation: in 2019 the system was only a "possible" dual AGN, because a single AGN with a complex, highly magnified jet could not be excluded. The 2026 papers (Chandra, MUSE) support the dual AGN nature.',
      lensing: 'Strongly lensed system: the magnification reveals structures of ~100 pc, but complicates the measurement of intrinsic properties.',
      predictions: [
        {
          title: 'Have the two black holes merged?',
          estimate: 'Very likely they form a single supermassive black hole today',
          range: 'Merger expected within ~0.1–2 billion years of the close-binary phase, versus ~11.8 billion years available until today',
          confidence: 'medium',
          basis: 'prototype estimate',
          reasoning: 'The RABBITS hydrodynamic simulations find merger times of ~100–500 million years for disk mergers and ~1–2 billion years for elliptical mergers; even the slowest case is much shorter than the time elapsed since z = 3.273. It remains uncertain whether the two nuclei are really two distinct AGN.',
          sources: ['rabbits', 'mgb_chandra2026', 'spingola2019']
        },
        {
          title: 'Observable signal of the merger',
          estimate: 'No signal observable by us: the merger would have happened in the cosmic past of the galaxy, but the light from that event has not reached us (and may never reach us along our line of sight)',
          range: '—',
          confidence: 'high',
          basis: 'prototype estimate',
          reasoning: 'We see MG B2016+112 as it was 11.8 billion years ago; whatever happened later at its location is causally disconnected from us.',
          sources: []
        },
        {
          title: 'Host galaxy today',
          estimate: 'Massive elliptical galaxy, probably quiescent',
          range: 'From a massive field galaxy to a group member',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'A system in the middle of a galaxy merger at z ~ 3 tends to evolve into an elliptical; halo mass and environment are not directly measured in the sources consulted.',
          sources: ['universemachine']
        }
      ]
    },
    {
      id: 'gs9209',
      name: 'GS-9209',
      shortName: 'GS-9209',
      hook: "A massive galaxy that had already stopped forming stars, seen as it was 12.5 billion years ago.",
      todayHeadline: "the ancient core of one of the most massive galaxies",
      visualType: "quiescent",
      type: 'Massive quiescent (already quenched) galaxy with an AGN',
      category: 'quiescent',
      z: 4.658,
      zLabel: '4.658',
      zKind: 'spectroscopic',
      zSource: 'gs9209',
      ra: 53.108167, dec: -27.825122,
      coords: 'RA 03h 32m 25.96s, Dec −27° 49′ 30.44″',
      coordsSource: 'gs9209_stsci',
      summary: 'One of the earliest confirmed quiescent galaxies: it had already stopped forming stars when the Universe was less than a billion years old. A contrast case to galaxies in full star formation.',
      observed: [
        { label: 'Redshift', value: 'z = 4.658 (spectroscopic, JWST/NIRSpec)', source: 'gs9209' },
        { label: 'Stellar mass', value: '(3.8 ± 0.2) × 10¹⁰ M☉', source: 'gs9209' },
        { label: 'Quenching epoch', value: 'z = 6.5 (+0.2/−0.5), after ~200 million years of star formation', source: 'gs9209' },
        { label: 'Black hole mass', value: '(5 ± 1) × 10⁸ M☉ (from broad Hα)', source: 'gs9209' },
        { label: 'Effective radius', value: '215 ± 20 pc (very compact)', source: 'gs9209' }
      ],
      observedNotes: 'The authors describe it as a likely descendant of the highest-redshift submillimetre galaxies and quasars, and a likely progenitor of the dense, ancient cores of the most massive local galaxies.',
      lensing: 'No significant lensing reported.',
      predictions: [
        {
          title: 'Where it ends up today',
          estimate: 'Dense, ancient core at the centre of one of the most massive local galaxies',
          range: 'Massive elliptical galaxy, often at the centre of a group or cluster',
          confidence: 'medium',
          basis: 'literature',
          reasoning: 'Carnall et al. (2023) describe GS-9209 as a likely progenitor of the compact, ancient cores of the most massive galaxies in the local Universe.',
          sources: ['gs9209']
        },
        {
          title: 'Stellar mass of the descendant galaxy',
          estimate: '~10¹¹ M☉ or more',
          range: '~10¹¹ to a few × 10¹¹ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'Starting from 3.8 × 10¹⁰ M☉ already formed, later mergers and accretion of stars can grow the mass by a factor of a few; empirical models show that galaxy growth follows halo growth but with large scatter.',
          sources: ['gs9209', 'universemachine', 'emerge']
        },
        {
          title: 'Is it still quiescent today?',
          estimate: 'Probably yes',
          range: 'Possible brief restarts of star formation after gas-rich mergers',
          confidence: 'medium',
          basis: 'prototype estimate',
          reasoning: 'Massive galaxies that are already quiescent tend to remain so, especially in dense environments, but the quiescent fraction depends on halo mass and environment.',
          sources: ['universemachine']
        }
      ]
    },
    {
      id: 'spt0311',
      name: 'SPT0311-58',
      shortName: 'SPT0311-58',
      hook: "An extreme dusty starburst core destined to become a giant galaxy cluster.",
      todayHeadline: "a massive galaxy cluster",
      visualType: "starburst",
      type: 'Core of a massive protocluster with dusty galaxies forming stars at an extreme rate',
      category: 'protocluster',
      z: 6.900,
      zLabel: '6.900',
      zKind: 'spectroscopic',
      zSource: 'spt_marrone2018',
      ra: 47.888533, dec: -58.392567,
      coords: 'RA 03h 11m 33.248s, Dec −58° 23′ 33.24″ (field centre)',
      coordsSource: 'spt_ganifs',
      summary: 'Pair of very massive dusty galaxies, lensed, surrounded by an overdensity of galaxies: the core of the most massive protocluster ever found at the epoch of reionisation.',
      observed: [
        { label: 'Redshift', value: 'z = 6.900 ± 0.002 (spectroscopic)', source: 'spt_marrone2018' },
        { label: 'Star formation (larger galaxy, W)', value: '2900 ± 1800 M☉/yr; gas 270 billion M☉; dust 2.5 billion M☉', source: 'spt_marrone2018' },
        { label: 'Companion (E)', value: 'Projected separation ≈ 8 kpc; 35 billion M☉ of stars; SFR 540 ± 175 M☉/yr', source: 'spt_marrone2018' },
        { label: 'Lens magnification', value: 'μ_E = 1.3, μ_W = 2.2, μ_tot = 2.0 (mildly lensed)', source: 'spt_marrone2018' },
        { label: 'Dark matter halo (2018)', value: '> 4 × 10¹¹ M☉; estimate (1.4–7.0) × 10¹² M☉', source: 'spt_marrone2018' },
        { label: 'Environment (JWST/NIRSpec)', value: 'Ten new galaxies at z ~ 6.9; halo ~ (5 ± 3) × 10¹² M☉', source: 'spt_ganifs' }
      ],
      observedNotes: 'Mildly lensed system: masses and luminosities are corrected for magnification.',
      lensing: 'Mildly lensed (μ ≈ 1.3–2.2): intrinsic properties depend on the lens model.',
      predictions: [
        {
          title: 'Descendant structure today',
          estimate: 'Massive galaxy cluster, with a central dominant galaxy (BCG) born from the merger of the core galaxies',
          range: 'Cluster of ~10¹⁴ to ~10¹⁵ M☉',
          confidence: 'medium',
          basis: 'prototype estimate',
          reasoning: 'Chiang, Overzier & Gebhardt (2013), tracking ~3000 clusters in the Millennium simulations, show that protoclusters evolve into clusters from ~10¹⁴ up to a few 10¹⁵ M☉; a halo of ~5 × 10¹² M☉ already at z ~ 6.9 is among the rarest density peaks, so the descendant is likely a rich cluster.',
          sources: ['chiang2013', 'spt_ganifs', 'spt_marrone2018']
        },
        {
          title: 'State of the core galaxies',
          estimate: 'Galaxies quiescent (red) today, after exhausting or losing their gas',
          range: 'From the quiescent core of the BCG to satellite galaxies quenched by the environment',
          confidence: 'medium',
          basis: 'prototype estimate',
          reasoning: 'In present-day clusters the massive central galaxies are typically quiescent; UniverseMachine shows that quenching is strongly correlated with halo mass.',
          sources: ['universemachine']
        }
      ]
    },
    {
      id: 'j1342',
      name: 'ULAS J1342+0928',
      shortName: 'J1342+0928',
      hook: "An 800-million-Sun black hole shining during cosmic reionization.",
      todayHeadline: "a very massive, probably quiescent black hole",
      visualType: "quasar",
      type: 'Quasar at z ≈ 7.54',
      category: 'quasar',
      z: 7.5413,
      zLabel: '7.5413',
      zKind: 'spectroscopic, systemic (IRAM/NOEMA)',
      zSource: 'j1342',
      ra: 205.53375, dec: 9.477392,
      coords: 'RA 13h 42m 08.10s, Dec +09° 28′ 38.61″',
      coordsSource: 'j1342',
      summary: 'One of the most distant quasars known: a black hole of 800 million solar masses when the Universe was only ~690 million years old, in a largely neutral intergalactic medium.',
      observed: [
        { label: 'Redshift', value: 'z = 7.5413 ± 0.0007 (systemic); the discovery paper rounds it to z = 7.54', source: 'j1342' },
        { label: 'Black hole mass', value: '≈ 8 × 10⁸ M☉ (7.8 × 10⁸ M☉ from the Mg II fit)', source: 'j1342' },
        { label: 'Bolometric luminosity', value: '≈ 4 × 10¹³ L☉', source: 'j1342' },
        { label: 'Environment', value: 'Significant neutral hydrogen fraction around the quasar (> 0.33 at 68%)', source: 'j1342' }
      ],
      observedNotes: 'The black hole mass comes from virial relations calibrated locally.',
      lensing: 'No lensing reported.',
      predictions: [
        {
          title: 'Black hole today',
          estimate: 'Very massive supermassive black hole, probably quiescent',
          range: '~10⁹ – ~10¹⁰ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'The black hole can still grow a lot after z = 7.5 if it keeps accreting, but it can also stay close to the observed mass if activity shuts down early.',
          sources: ['j1342']
        },
        {
          title: 'Galaxy and environment today',
          estimate: 'Massive elliptical galaxy, probably in a group or cluster',
          range: 'From a massive group galaxy to a cluster',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'Luminous quasars at z > 6 occupy overdense regions destined to become massive structures, but the scatter between objects is large.',
          sources: ['chiang2013', 'universemachine']
        }
      ]
    },
    {
      id: 'j0313',
      name: 'J0313−1806',
      shortName: 'J0313−1806',
      hook: "A 1.6-billion-Sun quasar blasting winds at up to 20% of the speed of light.",
      todayHeadline: "an ultramassive, probably quiescent black hole",
      visualType: "quasar",
      type: 'Luminous BAL quasar at z = 7.64',
      category: 'quasar',
      z: 7.6423,
      zLabel: '7.6423',
      zKind: 'spectroscopic (ALMA, [C II])',
      zSource: 'j0313',
      ra: 48.432667, dec: -18.110111,
      coords: 'RA 03h 13m 43.84s, Dec −18° 06′ 36.4″',
      coordsSource: 'j0313',
      summary: 'Quasar with a 1.6-billion-solar-mass black hole only ~670 million years after the Big Bang, with powerful ultra-fast winds and a host galaxy forming stars intensely.',
      observed: [
        { label: 'Redshift', value: 'z = 7.6423 ± 0.0013 (ALMA, [C II])', source: 'j0313' },
        { label: 'Black hole mass', value: '(1.6 ± 0.4) × 10⁹ M☉', source: 'j0313' },
        { label: 'Bolometric luminosity', value: '3.6 × 10¹³ L☉', source: 'j0313' },
        { label: 'Host galaxy', value: 'Star formation ≈ 200 M☉/yr; dust ≈ 7 × 10⁷ M☉', source: 'j0313' },
        { label: 'Winds', value: 'BAL absorption with velocities up to ~20% of the speed of light', source: 'j0313' }
      ],
      observedNotes: 'At the time of discovery it was the most distant quasar known.',
      lensing: 'No lensing reported.',
      predictions: [
        {
          title: 'Black hole today',
          estimate: 'Ultramassive black hole, probably quiescent',
          range: '~2 × 10⁹ – ~10¹⁰ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'The observed mass is a lower limit for today; later growth depends on the accretion history, which cannot be observed.',
          sources: ['j0313']
        },
        {
          title: 'Galaxy and environment today',
          estimate: 'Massive elliptical galaxy, probably in a group or cluster',
          range: 'From a massive group galaxy to a cluster',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'As for the other z > 7 quasars, the massive, rare host tends to evolve into a massive galaxy in a dense environment, with large scatter.',
          sources: ['chiang2013', 'universemachine']
        }
      ]
    },
    {
      id: 'uhz1',
      name: 'UHZ1',
      shortName: 'UHZ1',
      hook: "A lensed early galaxy with a fiercely debated X-ray black hole claim.",
      todayHeadline: "a small-to-medium galaxy, path uncertain",
      visualType: "galaxy",
      type: 'Lensed galaxy at z ≈ 10.1; heavily obscured X-ray AGN (candidate, debated)',
      category: 'agn',
      z: 10.073,
      zLabel: '10.073',
      zKind: 'spectroscopic (JWST/NIRSpec)',
      zSource: 'uhz1_spec',
      ra: 3.567067, dec: -30.377857,
      coords: 'RA 00h 14m 16.096s, Dec −30° 22′ 40.285″',
      coordsSource: 'uhz1_xray',
      summary: 'Galaxy behind the cluster Abell 2744, proposed to host a black hole very massive relative to the stars of the galaxy (a possible "heavy seed"). A 2026 paper questions the X-ray detection and therefore the AGN nature.',
      observed: [
        { label: 'Redshift', value: 'z = 10.073 ± 0.002 (spectroscopic); a 2026 paper quotes z_spec = 10.054', source: 'uhz1_spec' },
        { label: 'Stellar mass', value: '≈ 1.4 (+0.3/−0.4) × 10⁸ M☉ (magnification-corrected)', source: 'uhz1_spec' },
        { label: 'Black hole mass (if AGN)', value: '~10⁷ – 10⁸ M☉, assuming accretion at the Eddington limit', source: 'uhz1_xray' },
        { label: 'Lens magnification', value: 'μ = 3.866 (+0.1/−0.4)', source: 'uhz1_spec' },
        { label: 'Debate', value: 'In 2026 the hard X-ray excess is only 2.0–2.9σ and MIRI data show no luminous buried AGN (L_bol < 1.3 × 10⁴⁵ erg s⁻¹)', source: 'uhz1_revisit' }
      ],
      observedNotes: 'The initial photometric redshift was z ≈ 10.3 (+0.6/−1.3). The AGN nature is currently debated: predictions about the black hole hold only if the AGN interpretation is correct.',
      lensing: 'Lensed by the cluster Abell 2744 (μ = 3.866 +0.1/−0.4).',
      predictions: [
        {
          title: 'Descendant galaxy today',
          estimate: 'Low-to-intermediate mass galaxy, perhaps similar to or smaller than the Milky Way',
          range: 'From a massive dwarf galaxy to a Milky-Way-type galaxy; rarely more massive',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'With ~10⁸ M☉ of stars at z ~ 10, the later evolutionary path can vary a lot: the galaxy can grow on its own or be absorbed into a larger galaxy.',
          sources: ['uhz1_spec', 'universemachine']
        },
        {
          title: 'Black hole today (if the AGN is real)',
          estimate: 'Supermassive black hole at the centre of the descendant galaxy',
          range: 'From ~10⁷ M☉ upward, depending on later growth',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'The initial black hole mass is estimated only if the X-ray emission really comes from an AGN, a hypothesis that is now contested.',
          sources: ['uhz1_xray', 'uhz1_revisit']
        }
      ]
    },
    {
      id: 'gnz11',
      name: 'GN-z11',
      shortName: 'GN-z11',
      hook: "An early luminous galaxy with a probable growing black hole.",
      todayHeadline: "an intermediate-mass galaxy with a supermassive black hole",
      visualType: "galaxy",
      type: 'Luminous galaxy at z = 10.6, with a probable accreting black hole',
      category: 'galaxy',
      z: 10.603,
      zLabel: '10.603',
      zKind: 'spectroscopic (JWST/NIRSpec)',
      zSource: 'gnz11_jades',
      ra: 189.106083, dec: 62.242056,
      coords: 'RA 12h 36m 25.46s, Dec +62° 14′ 31.4″',
      coordsSource: 'gnz11_oesch',
      summary: 'For years the most distant galaxy known. JWST revealed emission lines indicating an accreting black hole and an unusual nitrogen abundance.',
      observed: [
        { label: 'Redshift', value: 'z = 10.603 (JWST/NIRSpec); the 2016 HST estimate was z = 11.09 (+0.08/−0.12)', source: 'gnz11_jades' },
        { label: 'Stellar mass', value: 'log(M*/M☉) = 8.73 ± 0.06 (BEAGLE); ≈ 10⁹ M☉ from the 2016 Spitzer estimate', source: 'gnz11_jades' },
        { label: 'Star formation', value: '18.78 (+0.81/−0.69) M☉/yr (BEAGLE fit)', source: 'gnz11_jades' },
        { label: 'Black hole', value: 'log(M_BH/M☉) = 6.2 ± 0.3, accreting at ~5 times the Eddington rate', source: 'gnz11_bh' }
      ],
      observedNotes: 'The redshift changed between HST (2016) and JWST (2023): a concrete example of how much data and method matter.',
      lensing: 'No significant lensing.',
      predictions: [
        {
          title: 'Descendant galaxy today',
          estimate: 'Intermediate-mass galaxy, from Milky-Way-like to a few times more massive',
          range: 'Stellar mass ~10¹⁰ to a few × 10¹¹ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'GN-z11 was exceptionally luminous for its epoch, so probably in a density peak destined to grow; the scatter among galaxy growth histories is large, though.',
          sources: ['gnz11_jades', 'universemachine', 'emerge']
        },
        {
          title: 'Black hole today',
          estimate: 'Supermassive black hole in the nucleus of the descendant galaxy',
          range: 'From ~10⁶ M☉ (little growth) to ~10⁸–10⁹ M☉ (prolonged growth)',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'The observed black hole is relatively small (~1.6 × 10⁶ M☉) and its future growth depends on mergers and gas supply.',
          sources: ['gnz11_bh']
        }
      ]
    },
    {
      id: 'gsz14',
      name: 'JADES-GS-z14-0',
      shortName: 'GS-z14-0',
      hook: "A bright galaxy seen just 290 million years after the Big Bang.",
      todayHeadline: "an intermediate-mass or massive galaxy",
      visualType: "galaxy",
      type: 'Luminous galaxy at z ≈ 14.2',
      category: 'galaxy',
      z: 14.1793,
      zLabel: '14.1793',
      zKind: 'spectroscopic (ALMA, [O III] 88 μm)',
      zSource: 'gsz14_alma',
      ra: 53.082937, dec: -27.855629,
      coords: 'RA 03h 32m 19.9049s, Dec −27° 51′ 20.265″',
      coordsSource: 'gsz14_alma',
      summary: 'One of the most distant confirmed galaxies: its light left about 290 million years after the Big Bang.',
      observed: [
        { label: 'Redshift', value: 'z = 14.1793 ± 0.0007 (ALMA); JWST/NIRSpec gave z = 14.32 (+0.08/−0.20)', source: 'gsz14_alma' },
        { label: 'Stellar mass', value: 'log(M*/M☉) = 8.6 (+0.7/−0.2), lensing-corrected; ALMA+JWST analysis log(M*) = 8.7 (+0.5/−0.4)', source: 'gsz14_alma' },
        { label: 'Star formation', value: '19 ± 6 M☉/yr (average over 10 million years)', source: 'gsz14_jwst' },
        { label: 'Size', value: 'UV radius 260 ± 20 pc', source: 'gsz14_jwst' }
      ],
      observedNotes: 'The light is dominated by stars, not by an AGN.',
      lensing: 'Mildly magnified by a foreground galaxy at z = 3.475 (μ = 1.17); published stellar masses are corrected for it.',
      predictions: [
        {
          title: 'Descendant galaxy today',
          estimate: 'Intermediate-mass or massive galaxy',
          range: 'Stellar mass ~10¹⁰ to a few × 10¹¹ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'A galaxy already relatively massive and luminous at z ~ 14 probably occupies an early density peak, but it is not possible to tell with certainty whether it becomes a Milky-Way-like or a much more massive galaxy.',
          sources: ['gsz14_jwst', 'universemachine', 'emerge']
        }
      ]
    },
    {
      id: 'momz14',
      name: 'MoM-z14',
      shortName: 'MoM-z14',
      hook: "One of the farthest known galaxies — its light left 13.5 billion years ago, now 33.9 billion light-years away.",
      todayHeadline: "an intermediate-mass galaxy, perhaps Milky-Way-like or smaller",
      visualType: "galaxy",
      type: 'Luminous, compact galaxy at z = 14.44',
      category: 'galaxy',
      z: 14.44,
      zLabel: '14.44',
      zKind: 'spectroscopic (JWST/NIRSpec)',
      zSource: 'momz14',
      ra: 150.0933255, dec: 2.2731627,
      coords: 'RA 150.0933255°, Dec +2.2731627°',
      coordsSource: 'momz14',
      summary: 'Among the most distant spectroscopically confirmed galaxies: ~280 million years after the Big Bang. Very compact, with rapidly rising star formation and nitrogen abundances similar to globular clusters.',
      observed: [
        { label: 'Redshift', value: 'z = 14.44 ± 0.02 (spectroscopic, UV lines); 14.42 (+0.10/−0.09) from the Lyα break', source: 'momz14' },
        { label: 'Stellar mass', value: 'log(M*/M☉) = 8.1 (+0.3/−0.2)', source: 'momz14' },
        { label: 'Star formation', value: '13.0 (+3.7/−3.5) M☉/yr (average over 5 million years)', source: 'momz14' },
        { label: 'Size', value: 'Circularized effective radius 74 (+15/−12) pc', source: 'momz14' },
        { label: 'UV luminosity', value: 'M_UV = −20.23 ± 0.06', source: 'momz14' }
      ],
      observedNotes: 'The authors argue that an AGN is not the dominant source of the UV light.',
      lensing: 'No significant lensing reported.',
      predictions: [
        {
          title: 'Descendant galaxy today',
          estimate: 'Intermediate-mass galaxy, perhaps similar to the Milky Way or smaller',
          range: 'Stellar mass ~10⁹ – ~10¹¹ M☉',
          confidence: 'low',
          basis: 'prototype estimate',
          reasoning: 'With ~10⁸ M☉ of stars at z = 14.44, later growth can differ greatly from object to object; the idea that some of its stars end up in globular-cluster-like structures is suggested, but not demonstrated, by the authors.',
          sources: ['momz14', 'universemachine']
        }
      ]
    }
  ];

  root.PDE_SOURCES = SOURCES;
  root.PDE_OBJECTS = OBJECTS;
  if (typeof module !== 'undefined' && module.exports) module.exports = { SOURCES: SOURCES, OBJECTS: OBJECTS };
})(typeof globalThis !== 'undefined' ? globalThis : this);
