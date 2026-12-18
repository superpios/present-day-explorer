/*
 * Present-Day Explorer — cosmology
 * Flat ΛCDM universe with the Planck 2018 parameters chosen for the project:
 *   H0 = 67.66 km/s/Mpc, Ωm = 0.3111, ΩΛ = 1 - Ωm - Ωr.
 * Radiation (photons + relativistic neutrinos) is included optionally.
 * Numerical integration: composite 8-point Gauss-Legendre quadrature.
 *
 * Works both in the browser (global PDECosmology) and in Node (module.exports),
 * so the verification script can compare the same numbers with astropy.
 */
(function (root) {
  'use strict';

  var C_KM_S = 299792.458;            // speed of light [km/s]
  var MPC_IN_GLYR = 3.2615637771e-3;  // 1 Mpc in billion light-years
  var SEC_PER_GYR = 3.15576e16;       // Julian year (365.25 days), as in astropy

  var DEFAULTS = {
    H0: 67.66,
    Om0: 0.3111,
    includeRadiation: true,
    Tcmb0: 2.7255,   // K (Planck18 in astropy)
    Neff: 3.046
  };

  // Radiation density: photons + massless neutrinos (same formula as astropy)
  function radiationDensity(p) {
    var h = p.H0 / 100;
    var ogamma = 4.48162687719e-7 * Math.pow(p.Tcmb0, 4) / (h * h);
    var onu = ogamma * p.Neff * Math.pow(7 / 8, 4 / 3) * Math.pow(4 / 11, 4 / 3);
    return ogamma + onu;
  }

  function makeCosmology(opts) {
    var p = {};
    Object.keys(DEFAULTS).forEach(function (k) { p[k] = DEFAULTS[k]; });
    Object.keys(opts || {}).forEach(function (k) { p[k] = opts[k]; });
    p.Or0 = p.includeRadiation ? radiationDensity(p) : 0;
    p.Ode0 = 1 - p.Om0 - p.Or0;
    // Hubble time in Gyr: 1/H0, Mpc -> km, / (km/s) -> s, -> Gyr
    p.hubbleTimeGyr = (3.0856775814913673e19 / p.H0) / SEC_PER_GYR;
    return p;
  }

  function efunc(cosmo, z) {
    var zp1 = 1 + z;
    return Math.sqrt(cosmo.Or0 * Math.pow(zp1, 4) + cosmo.Om0 * Math.pow(zp1, 3) + cosmo.Ode0);
  }

  // 8-point Gauss-Legendre nodes and weights on [-1, 1]
  var GL_X = [-0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
               0.1834346424956498,  0.5255324099163290,  0.7966664774136267,  0.9602898564975363];
  var GL_W = [ 0.1012285362903763,  0.2223810344533745,  0.3137066458778873,  0.3626837833783620,
               0.3626837833783620,  0.3137066458778873,  0.2223810344533745,  0.1012285362903763];

  function integrate(f, a, b, panels) {
    panels = panels || 64;
    var h = (b - a) / panels, sum = 0;
    for (var i = 0; i < panels; i++) {
      var x0 = a + i * h, mid = x0 + h / 2, half = h / 2;
      for (var j = 0; j < 8; j++) sum += GL_W[j] * f(mid + half * GL_X[j]);
    }
    return sum * (h / 2);
  }

  // ∫_0^z dz' / E(z')
  function comovingIntegral(cosmo, z) {
    return integrate(function (zp) { return 1 / efunc(cosmo, zp); }, 0, z, 96);
  }

  // ∫_z1^z2 dz' / ((1+z') E(z'))  — substitution u = ln(1+z') to handle z → ∞
  function timeIntegral(cosmo, z1, z2) {
    var u1 = Math.log(1 + z1);
    var u2 = isFinite(z2) ? Math.log(1 + z2) : Math.log(1 + 1e12);
    return integrate(function (u) {
      var z = Math.exp(u) - 1;
      return 1 / efunc(cosmo, z);
    }, u1, u2, 128);
  }

  function hubbleDistanceMpc(cosmo) { return C_KM_S / cosmo.H0; }

  /** Comoving distance [Mpc] */
  function comovingDistanceMpc(cosmo, z) {
    return hubbleDistanceMpc(cosmo) * comovingIntegral(cosmo, z);
  }

  /** Lookback time [Gyr] */
  function lookbackTimeGyr(cosmo, z) {
    return cosmo.hubbleTimeGyr * timeIntegral(cosmo, 0, z);
  }

  /** Age of the Universe at redshift z [Gyr] */
  function ageGyr(cosmo, z) {
    return cosmo.hubbleTimeGyr * timeIntegral(cosmo, z, Infinity);
  }

  function mpcToGly(mpc) { return mpc * MPC_IN_GLYR; }

  /** All derived quantities for a redshift */
  function compute(cosmo, z) {
    var dc = comovingDistanceMpc(cosmo, z);
    var tl = lookbackTimeGyr(cosmo, z);
    var age0 = ageGyr(cosmo, 0);
    return {
      z: z,
      scaleFactor: 1 / (1 + z),
      lookbackGyr: tl,
      ageAtEmissionGyr: age0 - tl,
      ageNowGyr: age0,
      comovingMpc: dc,
      comovingGpc: dc / 1000,
      comovingGly: mpcToGly(dc),
      // distance travelled by light = c × lookback time (in Gly, numerically = Gyr)
      lightTravelGly: tl,
      // proper distance at emission = comoving / (1+z)
      properAtEmissionGly: mpcToGly(dc) / (1 + z),
      luminosityGpc: dc * (1 + z) / 1000,
      angularDiameterGpc: dc / (1 + z) / 1000
    };
  }

  var api = {
    DEFAULTS: DEFAULTS,
    makeCosmology: makeCosmology,
    efunc: efunc,
    comovingDistanceMpc: comovingDistanceMpc,
    lookbackTimeGyr: lookbackTimeGyr,
    ageGyr: ageGyr,
    mpcToGly: mpcToGly,
    compute: compute
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PDECosmology = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
