#!/usr/bin/env python3
"""
Present-Day Explorer — cosmology verification.

Runs js/cosmology.js with Node.js and compares lookback time, comoving
distance, age of the Universe at emission, light-travel distance and proper
distance at emission with astropy.

Comparisons:
  1. astropy FlatLambdaCDM with the SAME parameters as the JS (H0=67.66,
     Om0=0.3111, Planck18 radiation) -> checks the numerical integration;
  2. the default astropy Planck18 (Om0=0.30966, one massive neutrino of
     0.06 eV) -> checks consistency with the reference Planck 2018 cosmology.

Usage:  python3 scripts/verify_cosmology.py
Needs:  astropy, scipy, node.
"""
import json
import os
import shutil
import subprocess
import sys

from astropy.cosmology import Planck18, FlatLambdaCDM
import astropy.units as u

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOL = 0.01  # 1%

NODE_SNIPPET = r"""
const C = require(process.argv[1]);
const D = require(process.argv[2]);
const cosmo = C.makeCosmology();
const out = {params: {H0: cosmo.H0, Om0: cosmo.Om0, Or0: cosmo.Or0, Ode0: cosmo.Ode0},
             age0: C.ageGyr(cosmo, 0), objects: []};
for (const o of D.OBJECTS) {
  const r = C.compute(cosmo, o.z);
  out.objects.push({id: o.id, name: o.name, z: o.z, lookback: r.lookbackGyr,
                    dcGpc: r.comovingGpc, dcGly: r.comovingGly,
                    age: r.ageAtEmissionGyr, lightGly: r.lightTravelGly,
                    properGly: r.properAtEmissionGly});
}
console.log(JSON.stringify(out));
"""


def run_js():
    node = shutil.which("node")
    if not node:
        sys.exit("Node.js not found: it is needed to run js/cosmology.js")
    res = subprocess.run(
        [node, "-e", NODE_SNIPPET,
         os.path.join(ROOT, "js", "cosmology.js"),
         os.path.join(ROOT, "data", "objects.js")],
        capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def rel(a, b):
    return abs(a - b) / abs(b) if b else abs(a - b)


def main():
    js = run_js()
    same = FlatLambdaCDM(H0=67.66, Om0=0.3111, Tcmb0=2.7255, Neff=3.046,
                         m_nu=0.0 * u.eV, name="same parameters as JS")
    models = [("same parameters", same), ("Planck18", Planck18)]

    print("Present-Day Explorer — JS cosmology vs astropy")
    print(f"JS: H0={js['params']['H0']}, Om0={js['params']['Om0']}, "
          f"Or0={js['params']['Or0']:.6g}, Ode0={js['params']['Ode0']:.6f}, "
          f"age today={js['age0']:.4f} Gyr")
    for label, m in models:
        print(f"astropy [{label}]: Om0={m.Om0:.5f}, age today={m.age(0).to_value(u.Gyr):.4f} Gyr")
    print()

    header = (f"{'object':<18}{'z':>9}{'lookback':>10}{'Dc [Gpc]':>10}{'Dc [Gly]':>10}"
              f"{'age [Gyr]':>11}{'c·t [Gly]':>11}{'Dp(em)':>9}   max deviation (same par. / Planck18)")
    print(header)
    print("-" * len(header))

    worst = {label: 0.0 for label, _ in models}
    failures = []
    for o in sorted(js["objects"], key=lambda x: x["z"]):
        z = o["z"]
        devs = {}
        for label, m in models:
            dc = m.comoving_distance(z)
            ref = {
                "lookback": m.lookback_time(z).to_value(u.Gyr),
                "dcGpc": dc.to_value(u.Gpc),
                "dcGly": dc.to_value(u.Glyr),
                "age": m.age(z).to_value(u.Gyr),
                "lightGly": m.lookback_time(z).to_value(u.Gyr),  # c·t in Gly = t in Gyr
                "properGly": dc.to_value(u.Glyr) / (1 + z),
            }
            d = max(rel(o[k], ref[k]) for k in ref)
            devs[label] = d
            worst[label] = max(worst[label], d)
            if d > TOL:
                failures.append((o["name"], label, d))
        print(f"{o['name']:<18}{z:>9.4f}{o['lookback']:>10.4f}{o['dcGpc']:>10.4f}"
              f"{o['dcGly']:>10.3f}{o['age']:>11.4f}{o['lightGly']:>11.3f}{o['properGly']:>9.3f}   "
              f"{devs['same parameters']*100:>8.4f}% / {devs['Planck18']*100:.4f}%")

    print()
    for label, _ in models:
        print(f"Max deviation vs {label}: {worst[label]*100:.4f}%")
    if failures:
        print("RESULT: FAILED — deviations above 1%:")
        for f in failures:
            print("  ", f)
        sys.exit(1)
    print("RESULT: OK — all objects within 1% for all quantities.")


if __name__ == "__main__":
    main()
