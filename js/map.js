/* Present-Day Explorer — interactive maps (plain JavaScript + SVG, no external libraries)
 *  1. All-sky map: Mollweide projection of equatorial coordinates (J2000).
 *  2. Distance view: radial plot, angle = right ascension, radius = distance,
 *     with a slider/animation from "when the light left" (proper distance at
 *     emission) to "today" (comoving distance).
 */
(function () {
  'use strict';

  var APP = window.PDE_APP;
  var OBJECTS = APP.objects;
  var COSMO = APP.cosmology;
  var fmt = APP.fmt, esc = APP.esc;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var D2R = Math.PI / 180;

  function el(id) { return document.getElementById(id); }
  function svgEl(name, attrs, text) {
    var e = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  // ===================== projections =====================

  /** Mollweide projection. lon in degrees within [-180, 180], lat in degrees. Returns [x, y] with x in [-2√2, 2√2], y in [-√2, √2]. */
  function mollweide(lon, lat) {
    var phi = lat * D2R, lambda = lon * D2R;
    var theta = phi;
    if (Math.abs(Math.abs(lat) - 90) > 1e-9) {
      for (var i = 0; i < 30; i++) {
        var d = -(2 * theta + Math.sin(2 * theta) - Math.PI * Math.sin(phi)) / (2 + 2 * Math.cos(2 * theta));
        theta += d;
        if (Math.abs(d) < 1e-12) break;
      }
    } else {
      theta = phi > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    var s2 = Math.SQRT2;
    return [(2 * s2 / Math.PI) * lambda * Math.cos(theta), s2 * Math.sin(theta)];
  }

  /** Equatorial -> plot longitude: RA increases to the left, centred on RA = 180°. */
  function raToLon(ra) {
    var lon = 180 - ra;
    while (lon > 180) lon -= 360;
    while (lon < -180) lon += 360;
    return lon;
  }

  /** Galactic (l, b) -> equatorial (RA, Dec), J2000. IAU convention: NGP at RA 192.85948°, Dec 27.12825°, l of NCP = 122.93192°. */
  function galacticToEquatorial(l, b) {
    var raNGP = 192.85948 * D2R, decNGP = 27.12825 * D2R, lNCP = 122.93192 * D2R;
    l *= D2R; b *= D2R;
    var sinDec = Math.sin(b) * Math.sin(decNGP) + Math.cos(b) * Math.cos(decNGP) * Math.cos(lNCP - l);
    var dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    var y = Math.cos(b) * Math.sin(lNCP - l);
    var x = Math.sin(b) * Math.cos(decNGP) - Math.cos(b) * Math.sin(decNGP) * Math.cos(lNCP - l);
    var ra = raNGP + Math.atan2(y, x);
    ra = ra / D2R; while (ra < 0) ra += 360; while (ra >= 360) ra -= 360;
    return [ra, dec / D2R];
  }

  // ===================== all-sky map =====================
  var SKY = { cx: 450, cy: 232, R: 212, built: false, selected: null };
  function skyXY(ra, dec) {
    var p = mollweide(raToLon(ra), dec);
    return [SKY.cx + p[0] * SKY.R / (2 * Math.SQRT2), SKY.cy - p[1] * SKY.R / Math.SQRT2];
  }

  function skyPolyline(points, attrs) {
    // split segments that jump across the map edge
    var paths = [], cur = [], prevX = null;
    points.forEach(function (pt) {
      var xy = skyXY(pt[0], pt[1]);
      if (prevX !== null && Math.abs(xy[0] - prevX) > SKY.R) { paths.push(cur); cur = []; }
      cur.push(xy[0].toFixed(2) + ',' + xy[1].toFixed(2));
      prevX = xy[0];
    });
    if (cur.length) paths.push(cur);
    return paths.map(function (p) {
      var a = { d: 'M' + p.join('L'), fill: 'none' };
      Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; });
      return svgEl('path', a);
    });
  }

  function buildSky() {
    var svg = el('skymap');
    svg.innerHTML = '';
    // outline
    var outline = [];
    for (var d = -90; d <= 90; d += 1) outline.push(skyXY(0.0001, d));
    var left = [];
    for (var d2 = 90; d2 >= -90; d2 -= 1) left.push(skyXY(359.9999, d2));
    var pts = outline.concat(left).map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); });
    svg.appendChild(svgEl('path', { d: 'M' + pts.join('L') + 'Z', fill: '#0a0f26', stroke: '#3a4578', 'stroke-width': 1.5 }));

    // grid
    var grid = svgEl('g', { id: 'sky-grid-layer' });
    for (var ra = 0; ra < 360; ra += 30) {
      var line = [];
      for (var dd = -90; dd <= 90; dd += 2) line.push([ra, dd]);
      skyPolyline(line, { stroke: '#2a3466', 'stroke-width': 1 }).forEach(function (p) { grid.appendChild(p); });
      var lab = skyXY(ra, 0);
      var labY = skyXY(ra === 0 ? 0.0001 : ra, 0)[1];
      grid.appendChild(svgEl('text', { x: lab[0], y: labY + 16, fill: '#8d97c7', 'font-size': 11, 'text-anchor': 'middle' }, (ra / 15) + 'h'));
    }
    for (var dec = -60; dec <= 60; dec += 30) {
      var pl = [];
      for (var rr = 0; rr <= 360; rr += 2) pl.push([rr, dec]);
      skyPolyline(pl, { stroke: dec === 0 ? '#46528f' : '#2a3466', 'stroke-width': dec === 0 ? 1.4 : 1 }).forEach(function (p) { grid.appendChild(p); });
      var dl = skyXY(0.0001, dec);
      grid.appendChild(svgEl('text', { x: dl[0] + 6, y: dl[1] + 4, fill: '#8d97c7', 'font-size': 11 }, (dec > 0 ? '+' : '') + dec + '°'));
    }
    svg.appendChild(grid);

    // Milky Way plane
    var gal = svgEl('g', { id: 'sky-galactic-layer' });
    var gp = [];
    for (var l = 0; l <= 360; l += 1) gp.push(galacticToEquatorial(l, 0));
    skyPolyline(gp, { stroke: '#f0a6ff', 'stroke-width': 2, 'stroke-dasharray': '6 4', opacity: 0.8 }).forEach(function (p) { gal.appendChild(p); });
    var gc = galacticToEquatorial(0, 0);
    var gcxy = skyXY(gc[0], gc[1]);
    gal.appendChild(svgEl('text', { x: gcxy[0] + 8, y: gcxy[1] - 8, fill: '#f0a6ff', 'font-size': 11 }, 'Galactic centre'));
    svg.appendChild(gal);

    // objects
    var layer = svgEl('g', { id: 'sky-objects' });
    // label offsets to avoid overlaps of close pairs (GOODS-South, SPT/J0313)
    var offsets = {
      gs9209: [12, -12, 'start'], gsz14: [12, 14, 'start'],
      spt0311: [-12, 16, 'end'], j0313: [12, -10, 'start'],
      uhz1: [12, 4, 'start'], momz14: [12, -8, 'start'], gnz11: [12, -6, 'start'],
      ton618: [12, 4, 'start'], j1342: [12, 4, 'start'], mgb2016: [-12, 4, 'end']
    };
    OBJECTS.forEach(function (o) {
      var xy = skyXY(o.ra, o.dec);
      var g = svgEl('g', { 'class': 'sky-obj', tabindex: 0, role: 'button', 'data-id': o.id,
        'aria-label': o.name + ', z = ' + o.zLabel + ', ' + o.coords });
      g.appendChild(svgEl('circle', { cx: xy[0], cy: xy[1], r: 14, fill: 'transparent' }));
      g.appendChild(svgEl('circle', { 'class': 'marker', cx: xy[0], cy: xy[1], r: 7, fill: APP.zColor(o.z), stroke: '#fff', 'stroke-width': 1.2 }));
      var off = offsets[o.id] || [12, 4, 'start'];
      g.appendChild(svgEl('text', { x: xy[0] + off[0], y: xy[1] + off[1], fill: '#e8ecff', 'font-size': 12, 'text-anchor': off[2] }, o.shortName));
      g.addEventListener('mouseenter', function (e) { showTip('sky-tip', o, e); highlight(o.id); });
      g.addEventListener('mousemove', function (e) { moveTip('sky-tip', e); });
      g.addEventListener('mouseleave', function () { hideTip('sky-tip'); });
      g.addEventListener('focus', function () { showTipFor('sky-tip', o, g); highlight(o.id); });
      g.addEventListener('blur', function () { hideTip('sky-tip'); });
      g.addEventListener('click', function () { hideTip('sky-tip'); selectSky(o.id); });
      g.addEventListener('dblclick', function () { APP.openObject(o.id); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectSky(o.id); }
      });
      layer.appendChild(g);
    });
    svg.appendChild(layer);

    // colour legend
    var lg = svgEl('g', {});
    var lx = 20, ly = 440;
    lg.appendChild(svgEl('text', { x: lx, y: ly - 8, fill: '#a3abd1', 'font-size': 11 }, 'Redshift'));
    for (var i = 0; i <= 60; i++) {
      var z = 2 + 13 * i / 60;
      lg.appendChild(svgEl('rect', { x: lx + i * 3, y: ly, width: 3.2, height: 8, fill: APP.zColor(z) }));
    }
    [2, 5, 8, 11, 14].forEach(function (z) {
      lg.appendChild(svgEl('text', { x: lx + (z - 2) / 13 * 180, y: ly + 22, fill: '#a3abd1', 'font-size': 10, 'text-anchor': 'middle' }, String(z)));
    });
    svg.appendChild(lg);

    el('sky-grid').addEventListener('change', function () { grid.style.display = this.checked ? '' : 'none'; });
    el('sky-galactic').addEventListener('change', function () { gal.style.display = this.checked ? '' : 'none'; });
    SKY.built = true;
    renderSkyInfo(SKY.selected || APP.state.id);
  }

  function highlight(id) {
    Array.prototype.forEach.call(document.querySelectorAll('#sky-objects .sky-obj'), function (g) {
      var m = g.querySelector('.marker');
      var on = g.dataset.id === id || g.dataset.id === SKY.selected;
      m.setAttribute('r', on ? 10 : 7);
      m.setAttribute('stroke', g.dataset.id === SKY.selected ? '#ffd166' : '#fff');
      m.setAttribute('stroke-width', g.dataset.id === SKY.selected ? 3 : 1.2);
    });
  }

  function selectSky(id) {
    SKY.selected = id;
    highlight(id);
    renderSkyInfo(id);
  }

  function infoHtml(o) {
    var c = PDECosmology.compute(COSMO, o.z);
    var src = APP.sources[o.coordsSource];
    return '<h3>' + esc(o.name) + '</h3>' +
      '<p class="obj-type">' + esc(o.type) + '</p>' +
      '<dl class="kv compact">' +
      '<div><dt>Redshift</dt><dd>z = ' + esc(o.zLabel) + '</dd></div>' +
      '<div><dt>Lookback time</dt><dd>' + fmt(c.lookbackGyr, 2) + ' <small>billion years</small></dd></div>' +
      '<div><dt>Comoving distance today</dt><dd>' + fmt(c.comovingGly, 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Position (J2000)</dt><dd style="font-size:.9rem">' + esc(o.coords) + '<small>RA ' + fmt(o.ra, 4) + '°, Dec ' + fmt(o.dec, 4) + '°</small></dd></div>' +
      '</dl>' +
      '<p class="src">Coordinates: <a href="' + esc(src.url) + '" target="_blank" rel="noopener noreferrer">' + esc(src.label) + '</a></p>' +
      '<p><button class="small-btn" data-open="' + o.id + '">Open ' + esc(o.name) + ' in the Explorer</button></p>';
  }

  function bindOpen(container) {
    Array.prototype.forEach.call(container.querySelectorAll('button[data-open]'), function (b) {
      b.addEventListener('click', function () { APP.openObject(b.dataset.open); });
    });
  }

  function renderSkyInfo(id) {
    var box = el('sky-info');
    var o = APP.byId(id);
    box.innerHTML = (SKY.selected ? '' : '<p class="muted small">Hover or select a marker to see the object.</p>') + infoHtml(o);
    bindOpen(box);
  }

  // tooltip helpers
  function tipHtml(o) {
    var c = PDECosmology.compute(COSMO, o.z);
    return '<strong>' + esc(o.name) + '</strong><br>z = ' + esc(o.zLabel) + ' · ' + fmt(c.lookbackGyr, 2) + ' Gyr ago<br>' + esc(o.coords);
  }
  function showTip(tipId, o, e) {
    var t = el(tipId);
    t.innerHTML = tipHtml(o);
    t.hidden = false;
    moveTip(tipId, e);
  }
  function moveTip(tipId, e) {
    var t = el(tipId);
    var wrap = t.parentElement.getBoundingClientRect();
    var x = e.clientX - wrap.left + 14, y = e.clientY - wrap.top + 14;
    if (x + t.offsetWidth > wrap.width) x = e.clientX - wrap.left - t.offsetWidth - 10;
    t.style.left = Math.max(0, x) + 'px';
    t.style.top = Math.max(0, y) + 'px';
  }
  function showTipFor(tipId, o, g) {
    var t = el(tipId);
    t.innerHTML = tipHtml(o);
    t.hidden = false;
    var wrap = t.parentElement.getBoundingClientRect();
    var r = g.getBoundingClientRect();
    t.style.left = Math.min(wrap.width - t.offsetWidth, Math.max(0, r.left - wrap.left + 16)) + 'px';
    t.style.top = Math.max(0, r.top - wrap.top + 16) + 'px';
  }
  function hideTip(tipId) { el(tipId).hidden = true; }

  // ===================== distance view =====================
  var DIST = { cx: 380, cy: 380, R: 320, maxGly: 36, t: 1, built: false, selected: null, timer: null };

  function scaleNow(aEmit) {
    // interpolate the scale factor in log from a at emission to 1
    return Math.exp(Math.log(aEmit) + (Math.log(1) - Math.log(aEmit)) * DIST.t);
  }
  function radiusGly(o, c) {
    return c.comovingGly * scaleNow(1 / (1 + o.z));
  }

  function polar(ra, rGly) {
    var ang = ra * D2R;
    var r = DIST.R * rGly / DIST.maxGly;
    // RA increases counter-clockwise, 0h to the right (standard polar view)
    return [DIST.cx + r * Math.cos(ang), DIST.cy - r * Math.sin(ang)];
  }

  function buildDistance() {
    var svg = el('distmap');
    svg.innerHTML = '';
    for (var g = 5; g <= DIST.maxGly; g += 5) {
      var rr = DIST.R * g / DIST.maxGly;
      svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: rr, fill: 'none', stroke: '#2a3466', 'stroke-width': 1 }));
      svg.appendChild(svgEl('text', { x: DIST.cx + 4, y: DIST.cy - rr - 4, fill: '#8d97c7', 'font-size': 11 }, g + ' Gly'));
    }
    for (var h = 0; h < 24; h += 3) {
      var p = polar(h * 15, DIST.maxGly);
      svg.appendChild(svgEl('line', { x1: DIST.cx, y1: DIST.cy, x2: p[0], y2: p[1], stroke: '#1f2850', 'stroke-width': 1 }));
      var lp = polar(h * 15, DIST.maxGly * 1.06);
      svg.appendChild(svgEl('text', { x: lp[0], y: lp[1] + 4, fill: '#8d97c7', 'font-size': 11, 'text-anchor': 'middle' }, h + 'h'));
    }
    svg.appendChild(svgEl('g', { id: 'dist-objects' }));
    // centre: Milky Way
    svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: 6, fill: '#ffd166' }));
    svg.appendChild(svgEl('text', { x: DIST.cx + 10, y: DIST.cy + 16, fill: '#ffd166', 'font-size': 12 }, 'Milky Way'));
    DIST.built = true;

    var slider = el('epoch-slider');
    slider.addEventListener('input', function () { stopPlay(); DIST.t = Number(slider.value) / 1000; updateDistance(); });
    el('epoch-emission').addEventListener('click', function () { stopPlay(); setEpoch(0); });
    el('epoch-today').addEventListener('click', function () { stopPlay(); setEpoch(1); });
    el('epoch-play').addEventListener('click', function () { DIST.timer ? stopPlay() : startPlay(); });
    el('dist-light').addEventListener('change', updateDistance);
    updateDistance();
    renderDistInfo(DIST.selected || APP.state.id);
  }

  function setEpoch(t) {
    DIST.t = t;
    el('epoch-slider').value = String(Math.round(t * 1000));
    updateDistance();
  }

  function startPlay() {
    if (DIST.t >= 1) setEpoch(0);
    el('epoch-play').textContent = '❚❚ Pause';
    var last = null;
    function step(ts) {
      if (last === null) last = ts;
      var dt = (ts - last) / 6000; // 6 s for the full expansion
      last = ts;
      var t = Math.min(1, DIST.t + dt);
      setEpoch(t);
      if (t < 1) DIST.timer = requestAnimationFrame(step); else stopPlay();
    }
    DIST.timer = requestAnimationFrame(step);
  }
  function stopPlay() {
    if (DIST.timer) cancelAnimationFrame(DIST.timer);
    DIST.timer = null;
    el('epoch-play').textContent = '▶ Play expansion';
  }

  function updateDistance() {
    var layer = el('dist-objects');
    if (!layer) return;
    layer.innerHTML = '';
    var showLight = el('dist-light').checked;
    var offsets = { gsz14: 14, gs9209: -8, spt0311: 14, j0313: -8, j1342: 14, j0313b: 0 };
    OBJECTS.forEach(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      var dEmit = c.comovingGly / (1 + o.z);
      var rNow = radiusGly(o, c);
      var pE = polar(o.ra, dEmit), pT = polar(o.ra, c.comovingGly), pN = polar(o.ra, rNow);
      // track from emission to today
      layer.appendChild(svgEl('line', { x1: pE[0], y1: pE[1], x2: pT[0], y2: pT[1], stroke: '#3a4578', 'stroke-width': 2 }));
      layer.appendChild(svgEl('circle', { cx: pE[0], cy: pE[1], r: 3, fill: '#ff9f6b' }));
      layer.appendChild(svgEl('circle', { cx: pT[0], cy: pT[1], r: 5, fill: 'none', stroke: '#7cc7ff', 'stroke-width': 1.5 }));
      if (showLight) {
        var pL = polar(o.ra, c.lightTravelGly);
        layer.appendChild(svgEl('path', { d: 'M' + (pL[0] - 5) + ',' + (pL[1] - 5) + 'l10,10M' + (pL[0] + 5) + ',' + (pL[1] - 5) + 'l-10,10', stroke: '#f0a6ff', 'stroke-width': 1.6 }));
      }
      var g = svgEl('g', { 'class': 'dist-obj', tabindex: 0, role: 'button', 'data-id': o.id, 'aria-label': o.name + ', shown at ' + fmt(rNow, 2) + ' billion light-years' });
      g.appendChild(svgEl('circle', { cx: pN[0], cy: pN[1], r: 13, fill: 'transparent' }));
      g.appendChild(svgEl('circle', { 'class': 'marker', cx: pN[0], cy: pN[1], r: DIST.selected === o.id ? 9 : 7, fill: APP.zColor(o.z), stroke: DIST.selected === o.id ? '#ffd166' : '#fff', 'stroke-width': DIST.selected === o.id ? 3 : 1.2 }));
      var lab = polar(o.ra, Math.min(DIST.maxGly * 1.0, rNow + 1.2));
      var anchor = Math.cos(o.ra * D2R) < -0.2 ? 'end' : (Math.cos(o.ra * D2R) > 0.2 ? 'start' : 'middle');
      g.appendChild(svgEl('text', { x: lab[0], y: lab[1] + (offsets[o.id] || 4), fill: '#e8ecff', 'font-size': 12, 'text-anchor': anchor }, o.shortName));
      g.addEventListener('mouseenter', function (e) { showTip('dist-tip', o, e); });
      g.addEventListener('mousemove', function (e) { moveTip('dist-tip', e); });
      g.addEventListener('mouseleave', function () { hideTip('dist-tip'); });
      g.addEventListener('focus', function () { showTipFor('dist-tip', o, g); });
      g.addEventListener('blur', function () { hideTip('dist-tip'); });
      g.addEventListener('click', function () { hideTip('dist-tip'); DIST.selected = o.id; updateDistance(); renderDistInfo(o.id); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); DIST.selected = o.id; updateDistance(); renderDistInfo(o.id); } });
      layer.appendChild(g);
    });

    var label = DIST.t <= 0.0005 ? 'when the light left each object'
      : DIST.t >= 0.9995 ? 'today'
      : 'expansion progress ' + fmt(DIST.t * 100, 0) + '% (in log scale factor)';
    el('epoch-label').textContent = label;
    renderDistTable();
  }

  function renderDistTable() {
    var tb = document.querySelector('#dist-table tbody');
    tb.innerHTML = OBJECTS.map(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      return '<tr><td><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button></td>' +
        '<td>' + esc(o.zLabel) + '</td>' +
        '<td>' + fmt(c.comovingGly / (1 + o.z), 2) + '</td>' +
        '<td>' + fmt(c.lightTravelGly, 2) + '</td>' +
        '<td>' + fmt(c.comovingGly, 2) + '</td>' +
        '<td>' + fmt(radiusGly(o, c), 2) + '</td></tr>';
    }).join('');
    Array.prototype.forEach.call(tb.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { DIST.selected = b.dataset.id; updateDistance(); renderDistInfo(b.dataset.id); });
    });
  }

  function renderDistInfo(id) {
    var box = el('dist-info');
    var o = APP.byId(id);
    var c = PDECosmology.compute(COSMO, o.z);
    box.innerHTML = '<h3>' + esc(o.name) + '</h3>' +
      '<dl class="kv compact">' +
      '<div><dt>Proper distance at emission</dt><dd>' + fmt(c.comovingGly / (1 + o.z), 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Light-travel distance</dt><dd>' + fmt(c.lightTravelGly, 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Comoving distance today</dt><dd>' + fmt(c.comovingGly, 2) + ' <small>billion ly</small></dd></div>' +
      '</dl>' +
      '<ul class="legend small">' +
      '<li><span class="lg-dot" style="background:#ff9f6b"></span> position when the light left</li>' +
      '<li><span class="lg-ring"></span> position today (comoving)</li>' +
      '<li><span class="lg-cross">✕</span> light-travel distance</li>' +
      '</ul>' +
      '<p class="muted small">Distances are drawn along the line of sight; the angle is the right ascension only, so the plot shows distance, not the true 3D position.</p>' +
      '<p><button class="small-btn" data-open="' + o.id + '">Open ' + esc(o.name) + ' in the Explorer</button></p>';
    bindOpen(box);
  }

  // ===================== map tabs =====================
  var MAPTABS = ['sky', 'distance'];
  function showMap(which) {
    if (MAPTABS.indexOf(which) < 0) which = 'sky';
    MAPTABS.forEach(function (m) {
      var on = m === which;
      var b = el('maptab-' + m);
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      el('mappanel-' + m).hidden = !on;
    });
    if (which === 'sky' && !SKY.built) buildSky();
    if (which === 'distance') { if (!DIST.built) buildDistance(); else updateDistance(); }
    APP.setMap(which);
  }

  MAPTABS.forEach(function (m, i) {
    var b = el('maptab-' + m);
    b.addEventListener('click', function () { showMap(m); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        var j = (i + 1) % MAPTABS.length;
        showMap(MAPTABS[j]);
        el('maptab-' + MAPTABS[j]).focus();
      }
    });
  });

  window.PDEMap = {
    show: showMap,
    mollweide: mollweide,
    galacticToEquatorial: galacticToEquatorial,
    setEpoch: setEpoch,
    state: { sky: SKY, dist: DIST }
  };

  if (APP.state.view === 'map') showMap(APP.state.map);
})();
