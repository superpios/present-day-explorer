# Present-Day Explorer

An interactive prototype that links a set of famous high-redshift cosmic objects, **as we observe them in the past**, to their **most likely state today**.

From every distant object we only receive light that left a long time ago: the *lookback time* tells how many billion years ago that light left. Since then the Universe has expanded and the object has kept evolving. For each object, Present-Day Explorer shows:

1. **How we see it (past)** — redshift, lookback time, age of the Universe at emission, type, sky position and observed properties (with sources).
2. **Where it is today** — comoving distance today, compared with the distance travelled by the light, and a plain explanation of why the two differ.
3. **What it might be like today** — probabilistic predictions of the state at z = 0 (mass, quiescence, descendant galaxy type, black hole merger), with range, confidence level, reasoning and sources.

A **Map** view adds an interactive all-sky map (Mollweide projection, J2000) and a radial distance view that animates the expansion between "when the light left" and "today".

> The present state of these objects **cannot be observed**: whatever happens today at their location lies outside our past light cone. The predictions are inferences based on literature, simulations and models, not measurements.

## Key concepts

| Concept | Meaning |
|---|---|
| **Lookback time** | Time elapsed since the observed light left the object. |
| **Light-travel distance** | Lookback time multiplied by the speed of light. |
| **Proper distance at emission** | Distance of the object when the light left: comoving distance / (1 + z). |
| **Comoving distance today** | Present-day distance of the object on the "grid" that expands with the Universe. It is larger than the light-travel distance because space stretched during the journey. |
| **Inferred state at z = 0** | What the object might be like today, according to the evolution predicted by models and simulations. |

## Running it

No installation and no build step: plain HTML, CSS and JavaScript.

- **Double-click** `index.html` (works as a local `file://` page), or
- from a terminal, inside the project folder:

```bash
python3 -m http.server 8000
```

then open <http://localhost:8000>.

Each object, tab and map view has a direct address, for example `index.html#mgb2016/today`, `index.html#map/sky` or `index.html#map/distance`.

### Cosmology check

```bash
pip install astropy scipy   # or inside a virtual environment
python3 scripts/verify_cosmology.py
```

The script runs `js/cosmology.js` with Node.js and compares the results with `astropy` (same parameters, and Planck 2018).

## Catalog

10 objects, all with spectroscopic redshift:

| Object | z | Type | RA, Dec (J2000) |
|---|---|---|---|
| TON 618 | 2.219 | Hyper-luminous quasar with an ultramassive black hole | 12h 28m 24.9s, +31° 28′ 38″ |
| MG B2016+112 | 3.273 | Lensed system with a compact dual AGN | 20h 19m 18.19s, +11° 27′ 14.0″ |
| GS-9209 | 4.658 | Massive quiescent galaxy with an AGN | 03h 32m 25.96s, −27° 49′ 30.44″ |
| SPT0311-58 | 6.900 | Core of a massive protocluster | 03h 11m 33.248s, −58° 23′ 33.24″ |
| ULAS J1342+0928 | 7.5413 | Quasar | 13h 42m 08.10s, +09° 28′ 38.61″ |
| J0313−1806 | 7.6423 | BAL quasar | 03h 13m 43.84s, −18° 06′ 36.4″ |
| UHZ1 | 10.073 | Lensed galaxy, candidate X-ray AGN (debated) | 00h 14m 16.096s, −30° 22′ 40.285″ |
| GN-z11 | 10.603 | Luminous galaxy with a probable black hole | 12h 36m 25.46s, +62° 14′ 31.4″ |
| JADES-GS-z14-0 | 14.1793 | Luminous galaxy | 03h 32m 19.9049s, −27° 51′ 20.265″ |
| MoM-z14 | 14.44 | Luminous, compact galaxy | 150.0933255°, +2.2731627° |

## Map

- **All-sky map**: Mollweide projection of equatorial coordinates (J2000), right ascension increasing to the left. Optional coordinate grid and Milky Way plane (dashed). Hovering or focusing a marker shows a tooltip; clicking or pressing Enter selects the object and shows its details, with a button to open it in the Explorer. Markers are keyboard-focusable.
- **Distance view**: top-down radial plot centred on the Milky Way; the angle is the object's right ascension and the radius is a distance. A slider (or the "Play expansion" button) moves each object from its proper distance when the light left, D_C/(1+z), to its comoving distance today, D_C, interpolating the scale factor logarithmically. Light-travel distances are shown as crosses. A table lists all distances. The plot shows distances along the line of sight, not true 3D positions (declination is not used).

## Interface

- **Hero**: "We only ever see the past." with two actions, *Explore Objects* and *Watch the Universe Expand* (opens the distance view and starts the expansion animation). A light animated starfield sits in the background and stays static when the system asks for reduced motion.
- **Plain-English hooks**: each object has a short hook shown in the catalog and at the top of its card. Hooks are display texts in data/objects.js (hook, todayHeadline, visualType) and add no new measurements.
- **Then → Today strip**: three cards for each object: when the light left (lookback time and age of the Universe then), the distance then → today with the expansion factor 1 + z, and the likely state today with its confidence and basis.
- **Share this object**: copies a short text plus the link to the object; *Post on X* opens the X composer with the same text. Open Graph and X Card meta tags point to assets/og-image.png.
- **Maps**: labels on both maps are placed automatically to avoid overlaps, with thin leader lines when a label is moved away from its marker. The expansion animation runs with requestAnimationFrame and easing, with a live readout of the epoch and progress.
- **Mobile**: the catalog becomes a horizontal strip of cards, the overview table becomes stacked cards, and the sky map fills the card width.

## Data sources and methodology

- **Cosmology**: flat ΛCDM with Planck 2018 parameters (H₀ = 67.66 km/s/Mpc, Ωₘ = 0.3111, radiation included). Lookback time, distances, ages and epochs are computed in JavaScript with Gauss-Legendre quadrature. Details in [docs/METHODOLOGY.md](docs/METHODOLOGY.md).
- **Observational data**: redshift, type, measurements and coordinates were checked against the original papers (arXiv) and, for some coordinates, SIMBAD or the STScI target list. Every displayed value links to its source. The audit is in [docs/DATA_AUDIT.md](docs/DATA_AUDIT.md).
- **Predictions at z = 0**: they draw on studies of protoclusters and their descendants (Chiang, Overzier & Gebhardt 2013, Millennium simulations), on the galaxy–halo connection (Behroozi et al. 2019, UniverseMachine; Moster, Naab & White 2018, Emerge) and on merger times of supermassive black hole binaries (Liao et al. 2024, RABBITS).
- Each prediction states whether it is **based on the literature** or a **prototype estimate**, i.e. an order-of-magnitude extrapolation made for this prototype.

## Limitations and uncertainties

- Distances depend on the cosmological parameters (H₀, Ωₘ).
- Even spectroscopic redshifts can be revised with better data (e.g. GN-z11, JADES-GS-z14-0).
- For lensed objects (MG B2016+112, UHZ1, SPT0311-58, mildly JADES-GS-z14-0) intrinsic properties depend on the lens model.
- The link between a high-redshift object and its descendant at z = 0 has large scatter and depends on the model.
- Some interpretations are debated: the dual AGN nature of MG B2016+112 (supported by 2026 papers) and the AGN nature of UHZ1 (questioned in 2026).
- Predictions are not rigorously computed probabilities: the confidence level (high/medium/low) is a qualitative judgement.
- No dataset can be declared correct "with 100% certainty": values are those published in the cited sources, with their published uncertainties, and some physical properties (masses, magnifications) are model-dependent.

## Structure

```
index.html                  main page
css/style.css               style
js/cosmology.js             cosmological calculations
js/app.js                   interface, tabs, SVG charts
js/map.js                   all-sky map and distance view
data/objects.js             catalog, coordinates, predictions and sources
scripts/verify_cosmology.py comparison with astropy
docs/METHODOLOGY.md         formulas and source notes per object
docs/DATA_AUDIT.md          independent data audit
LICENSE                     MIT license
assets/og-image.png         preview image for link cards (Open Graph / X)
```

## Possible next steps

- Expand the catalog (more quasars and JWST galaxies, intermediate-redshift objects).
- Galactic or ecliptic coordinate frames on the sky map; zoom.
- Link to simulation catalogs (for example halos and merger trees from Millennium, IllustrisTNG, EAGLE) for quantitative descendant predictions.
- Uncertainty ranges computed by varying the cosmological parameters.
- Next.js/React version with per-object pages and open data format.

## License

MIT — see [LICENSE](LICENSE). Holder: superpios.
