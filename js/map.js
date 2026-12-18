/* Present-Day Explorer — interactive maps (plain JavaScript + SVG, no external libraries)
 *  1. All-sky map: Mollweide projection of equatorial coordinates (J2000).
 *  2. Distance view: radial plot, angle = right ascension, radius = distance,
 *     with a slider/animation from "when the light left" (proper distance at
 *     emission) to "today" (comoving distance).
 *  Labels on both maps are placed automatically with collision avoidance.
 */
(function () {
  'use strict';

  var APP = window.PDE_APP;
  var OBJECTS = APP.objects;
  var COSMO = APP.cosmology;
  var fmt = APP.fmt, esc = APP.esc;
  var SVGNS = 'http://www.w3.org/2000/svg';
  var D2R = Math.PI / 180;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // ===================== label collision helpers =====================
  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return !(a.x + a.w + pad <= b.x || b.x + b.w + pad <= a.x || a.y + a.h + pad <= b.y || b.y + b.h + pad <= a.y);
  }
  function overlapArea(a, b, pad) {
    pad = pad || 0;
    var w = Math.min(a.x + a.w + pad, b.x + b.w + pad) - Math.max(a.x - pad, b.x - pad);
    var h = Math.min(a.y + a.h + pad, b.y + b.h + pad) - Math.max(a.y - pad, b.y - pad);
    return (w > 0 && h > 0) ? w * h : 0;
  }
  function boxHitsCircle(b, cx, cy, r) {
    var nx = Math.max(b.x, Math.min(cx, b.x + b.w));
    var ny = Math.max(b.y, Math.min(cy, b.y + b.h));
    return (nx - cx) * (nx - cx) + (ny - cy) * (ny - cy) < r * r;
  }
  /** segments p1-p2 and p3-p4 intersect? */
  function segIntersect(p1, p2, p3, p4) {
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var d1 = cross(p3, p4, p1), d2 = cross(p3, p4, p2), d3 = cross(p1, p2, p3), d4 = cross(p1, p2, p4);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  function segHitsRect(p1, p2, b) {
    var inside = function (p) { return p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h; };
    if (inside(p1) || inside(p2)) return true;
    var c = [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]];
    for (var i = 0; i < 4; i++) if (segIntersect(p1, p2, c[i], c[(i + 1) % 4])) return true;
    return false;
  }

  // ===================== all-sky map =====================
  var SKY = { cx: 450, cy: 236, R: 212, built: false, selected: null, narrow: null };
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

  function skyIsNarrow() {
    var w = el('skymap').clientWidth;
    return w > 0 && w < 560;
  }

  function buildSky() {
    var svg = el('skymap');
    svg.innerHTML = '';
    var narrow = skyIsNarrow();
    SKY.narrow = narrow;
    var FS = narrow ? 19 : 13;       // label font size (SVG units)
    var GRIDFS = narrow ? 15 : 11;

    // soft glow behind the sky
    var defs = svgEl('defs');
    var rg = svgEl('radialGradient', { id: 'sky-glow', cx: '50%', cy: '45%', r: '60%' });
    rg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#141c44' }));
    rg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#070b1d' }));
    defs.appendChild(rg);
    svg.appendChild(defs);

    // outline
    var outline = [];
    for (var d = -90; d <= 90; d += 1) outline.push(skyXY(0.0001, d));
    var left = [];
    for (var d2 = 90; d2 >= -90; d2 -= 1) left.push(skyXY(359.9999, d2));
    var pts = outline.concat(left).map(function (p) { return p[0].toFixed(2) + ',' + p[1].toFixed(2); });
    svg.appendChild(svgEl('path', { d: 'M' + pts.join('L') + 'Z', fill: 'url(#sky-glow)', stroke: '#3a4578', 'stroke-width': 1.5 }));

    var obstacles = []; // fixed text boxes (grid labels, galactic centre) that object labels should avoid

    // grid
    var grid = svgEl('g', { id: 'sky-grid-layer' });
    for (var ra = 0; ra < 360; ra += 30) {
      var line = [];
      for (var dd = -90; dd <= 90; dd += 2) line.push([ra, dd]);
      skyPolyline(line, { stroke: '#2a3466', 'stroke-width': 1 }).forEach(function (p) { grid.appendChild(p); });
      var lab = skyXY(ra, 0);
      var t = svgEl('text', { x: lab[0], y: lab[1] + (narrow ? 19 : 16), fill: '#8d97c7', 'font-size': GRIDFS, 'text-anchor': 'middle' }, (ra / 15) + 'h');
      grid.appendChild(t);
    }
    for (var dec = -60; dec <= 60; dec += 30) {
      var pl = [];
      for (var rr = 0; rr <= 360; rr += 2) pl.push([rr, dec]);
      skyPolyline(pl, { stroke: dec === 0 ? '#46528f' : '#2a3466', 'stroke-width': dec === 0 ? 1.4 : 1 }).forEach(function (p) { grid.appendChild(p); });
      var dl = skyXY(0.0001, dec);
      grid.appendChild(svgEl('text', { x: dl[0] + 6, y: dl[1] + 4, fill: '#8d97c7', 'font-size': GRIDFS }, (dec > 0 ? '+' : '') + dec + '°'));
    }
    svg.appendChild(grid);

    // Milky Way plane
    var gal = svgEl('g', { id: 'sky-galactic-layer' });
    var gp = [];
    for (var l = 0; l <= 360; l += 1) gp.push(galacticToEquatorial(l, 0));
    skyPolyline(gp, { stroke: '#d7a6ff', 'stroke-width': 2, 'stroke-dasharray': '6 4', opacity: 0.8 }).forEach(function (p) { gal.appendChild(p); });
    var gc = galacticToEquatorial(0, 0);
    var gcxy = skyXY(gc[0], gc[1]);
    gal.appendChild(svgEl('text', { x: gcxy[0] + 8, y: gcxy[1] - 8, fill: '#d7a6ff', 'font-size': GRIDFS }, 'Galactic centre'));
    svg.appendChild(gal);

    // objects
    var layer = svgEl('g', { id: 'sky-objects' });
    var leaders = svgEl('g', { id: 'sky-leaders' });
    svg.appendChild(leaders);
    var markers = [];
    OBJECTS.forEach(function (o) {
      var xy = skyXY(o.ra, o.dec);
      markers.push({ id: o.id, x: xy[0], y: xy[1] });
      var g = svgEl('g', { 'class': 'sky-obj', tabindex: 0, role: 'button', 'data-id': o.id,
        'aria-label': o.name + ', z = ' + o.zLabel + ', ' + o.coords });
      g.appendChild(svgEl('circle', { cx: xy[0], cy: xy[1], r: narrow ? 18 : 14, fill: 'transparent' }));
      g.appendChild(svgEl('circle', { 'class': 'halo', cx: xy[0], cy: xy[1], r: narrow ? 14 : 12, fill: APP.zColor(o.z), opacity: 0.18 }));
      g.appendChild(svgEl('circle', { 'class': 'marker', cx: xy[0], cy: xy[1], r: narrow ? 8.5 : 7, fill: APP.zColor(o.z), stroke: '#fff', 'stroke-width': 1.2 }));
      g.appendChild(svgEl('text', { 'class': 'sky-label', 'data-label': o.id, x: xy[0] + 12, y: xy[1] + 4, fill: '#eef1ff', 'font-size': FS, 'text-anchor': 'start' }, o.shortName));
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
    var lg = svgEl('g', { id: 'sky-legend' });
    svg.appendChild(lg);

    el('sky-grid').onchange = function () { grid.style.display = this.checked ? '' : 'none'; };
    el('sky-galactic').onchange = function () { gal.style.display = this.checked ? '' : 'none'; };
    grid.style.display = el('sky-grid').checked ? '' : 'none';
    gal.style.display = el('sky-galactic').checked ? '' : 'none';

    layoutSky(narrow, FS, GRIDFS, markers);
    SKY.built = true;
    highlight(SKY.selected);
    renderSkyInfo(SKY.selected || APP.state.id);
  }

  /** Place sky labels without overlaps and crop the viewBox so the map fills the card width. */
  function layoutSky(narrow, FS, GRIDFS, markers) {
    var svg = el('skymap');
    var labels = Array.prototype.slice.call(svg.querySelectorAll('.sky-label'));
    var fixed = [];
    Array.prototype.forEach.call(svg.querySelectorAll('#sky-grid-layer text, #sky-galactic-layer text'), function (t) {
      var b = t.getBBox();
      fixed.push({ x: b.x, y: b.y, w: b.width, h: b.height });
    });

    // measure labels
    var items = labels.map(function (t) {
      var id = t.getAttribute('data-label');
      var m = markers.filter(function (k) { return k.id === id; })[0];
      t.setAttribute('x', m.x + 12); t.setAttribute('y', m.y + 4); t.setAttribute('text-anchor', 'start');
      var b = t.getBBox();
      return { id: id, t: t, m: m, w: b.width, h: b.height, box: null };
    });

    // candidate slots around each marker: 16 directions × several distances
    var mr = narrow ? 9 : 7.5;
    function candidates(it) {
      var out = [];
      var dists = narrow ? [16, 26, 38, 52, 68, 86] : [13, 22, 32, 44, 58, 74];
      dists.forEach(function (dd, di) {
        for (var k = 0; k < 16; k++) {
          var a = -k * Math.PI / 8; // start to the right, go counter-clockwise
          // prefer right/left horizontal first
          var ang = (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          var ux = Math.cos(ang), uy = Math.sin(ang);
          var anchor = ux > 0.35 ? 'start' : (ux < -0.35 ? 'end' : 'middle');
          var px = it.m.x + ux * (dd + mr), py = it.m.y + uy * (dd + mr);
          var bx = anchor === 'start' ? px : (anchor === 'end' ? px - it.w : px - it.w / 2);
          var by = py - it.h / 2;
          if (anchor === 'middle') by = uy < 0 ? py - it.h : py;
          out.push({ x: bx, y: by, w: it.w, h: it.h, anchor: anchor, px: px, py: py, dist: dd, rank: di * 16 + k });
        }
      });
      return out;
    }
    items.forEach(function (it) { it.cands = candidates(it); });

    // place the most constrained labels first (those with neighbours nearby)
    var order = items.slice().sort(function (a, b) {
      function near(it) { return markers.filter(function (m) { return m.id !== it.id && Math.hypot(m.x - it.m.x, m.y - it.m.y) < 120; }).length; }
      return near(b) - near(a);
    });
    var placed = [];
    var gap = 3;
    order.forEach(function (it) {
      var best = null, bestScore = Infinity;
      for (var i = 0; i < it.cands.length; i++) {
        var c = it.cands[i];
        var score = c.rank;
        var bad = 0;
        placed.forEach(function (p) { if (rectsOverlap(c, p.box, gap)) bad += 1000; });
        markers.forEach(function (m) { if (boxHitsCircle(c, m.x, m.y, mr + 3)) bad += 1000; });
        fixed.forEach(function (f) { if (rectsOverlap(c, f, 1)) bad += 40; });
        // leader lines should not cross other labels
        placed.forEach(function (p) { if (segHitsRect([it.m.x, it.m.y], [c.px, c.py], p.box)) bad += 200; });
        if (placed.some(function (p) { return p.leader && segIntersect([it.m.x, it.m.y], [c.px, c.py], p.leader[0], p.leader[1]); })) bad += 200;
        score += bad;
        if (score < bestScore) { bestScore = score; best = c; }
        if (bad === 0 && c.rank > 40) break;
      }
      it.box = best;
      it.leader = best.dist > (narrow ? 20 : 16) ? [[it.m.x, it.m.y], [best.px, best.py]] : null;
      placed.push(it);
    });

    var leaders = el('sky-leaders');
    leaders.innerHTML = '';
    items.forEach(function (it) {
      var b = it.box;
      var tx = b.anchor === 'start' ? b.x : (b.anchor === 'end' ? b.x + b.w : b.x + b.w / 2);
      // baseline: vertically centred text
      it.t.setAttribute('x', tx.toFixed(1));
      it.t.setAttribute('y', (b.y + b.h * 0.78).toFixed(1));
      it.t.setAttribute('text-anchor', b.anchor);
      if (it.leader) {
        // stop the leader at the label edge
        var ex = b.anchor === 'start' ? b.x - 2 : (b.anchor === 'end' ? b.x + b.w + 2 : b.x + b.w / 2);
        var ey = b.y + b.h / 2;
        var dx = ex - it.m.x, dy = ey - it.m.y, L = Math.hypot(dx, dy) || 1;
        leaders.appendChild(svgEl('line', { x1: (it.m.x + dx / L * (mr + 2)).toFixed(1), y1: (it.m.y + dy / L * (mr + 2)).toFixed(1), x2: ex.toFixed(1), y2: ey.toFixed(1),
          stroke: '#6b76ad', 'stroke-width': 1, 'data-leader': it.id }));
      }
    });

    // bounds of everything drawn
    var minX = SKY.cx - SKY.R, maxX = SKY.cx + SKY.R, minY = SKY.cy - SKY.R, maxY = SKY.cy + SKY.R;
    function addBox(b) { minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.w); minY = Math.min(minY, b.y); maxY = Math.max(maxY, b.y + b.h); }
    Array.prototype.forEach.call(svg.querySelectorAll('#sky-grid-layer text, #sky-galactic-layer text, .sky-label'), function (t) {
      var b = t.getBBox(); addBox({ x: b.x, y: b.y, w: b.width, h: b.height });
    });

    // legend
    var lg = el('sky-legend');
    lg.innerHTML = '';
    var pad = 12;
    var lx, ly, legendH;
    if (narrow) {
      // legend below the map, left aligned
      lx = minX; ly = maxY + 44; legendH = 30;
    } else {
      lx = minX; ly = maxY + 40; legendH = 30;
    }
    var scale = narrow ? 1.45 : 1;
    lg.appendChild(svgEl('text', { x: lx, y: ly - 8 * scale, fill: '#aab3d6', 'font-size': GRIDFS }, 'Redshift'));
    for (var i = 0; i <= 60; i++) {
      var z = 2 + 13 * i / 60;
      lg.appendChild(svgEl('rect', { x: lx + i * 3 * scale, y: ly, width: 3.2 * scale, height: 8 * scale, fill: APP.zColor(z) }));
    }
    [2, 5, 8, 11, 14].forEach(function (z) {
      lg.appendChild(svgEl('text', { x: lx + (z - 2) / 13 * 180 * scale, y: ly + 22 * scale, fill: '#aab3d6', 'font-size': GRIDFS - 1, 'text-anchor': 'middle' }, String(z)));
    });
    var lgb = lg.getBBox();
    maxY = Math.max(maxY, lgb.y + lgb.height);

    svg.setAttribute('viewBox', [(minX - pad).toFixed(1), (minY - pad).toFixed(1), (maxX - minX + 2 * pad).toFixed(1), (maxY - minY + 2 * pad).toFixed(1)].join(' '));
  }

  function highlight(id) {
    Array.prototype.forEach.call(document.querySelectorAll('#sky-objects .sky-obj'), function (g) {
      var m = g.querySelector('.marker');
      var base = SKY.narrow ? 8.5 : 7;
      var on = g.dataset.id === id || g.dataset.id === SKY.selected;
      m.setAttribute('r', on ? base + 3 : base);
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
      (o.hook ? '<p class="hook">' + esc(o.hook) + '</p>' : '') +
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
  var DIST = {
    cx: 500, cy: 410, R: 290, maxGly: 36, t: 1, built: false, selected: null,
    raf: null, narrow: null, playFrom: 0, playStart: null, duration: 6500, holdUntil: 0, ended: false,
    sizes: {}
  };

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

  function distIsNarrow() {
    var w = el('distmap').clientWidth;
    return w > 0 && w < 560;
  }

  function buildDistance() {
    var svg = el('distmap');
    svg.innerHTML = '';
    var narrow = distIsNarrow();
    DIST.narrow = narrow;
    var FS = narrow ? 21 : 13;

    var defs = svgEl('defs');
    var rg = svgEl('radialGradient', { id: 'dist-glow', cx: '50%', cy: '50%', r: '50%' });
    rg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#1a2150', 'stop-opacity': 0.9 }));
    rg.appendChild(svgEl('stop', { offset: '70%', 'stop-color': '#0b1026', 'stop-opacity': 0.6 }));
    rg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#060913', 'stop-opacity': 0 }));
    defs.appendChild(rg);
    var mg = svgEl('radialGradient', { id: 'mw-glow', cx: '50%', cy: '50%', r: '50%' });
    mg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fff4d0' }));
    mg.appendChild(svgEl('stop', { offset: '40%', 'stop-color': '#ffc857' }));
    mg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#ffc857', 'stop-opacity': 0 }));
    defs.appendChild(mg);
    svg.appendChild(defs);

    svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: DIST.R * 1.02, fill: 'url(#dist-glow)' }));
    DIST.ringLabels = [];
    for (var g = 5; g <= DIST.maxGly; g += 5) {
      var rr = DIST.R * g / DIST.maxGly;
      svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: rr, fill: 'none', stroke: g === 35 ? '#3a4578' : '#26305c', 'stroke-width': 1, 'stroke-dasharray': g === 35 ? '' : '2 5' }));
      var t = svgEl('text', { 'class': 'ring-label', x: DIST.cx + 5, y: DIST.cy - rr - 5, fill: '#8d97c7', 'font-size': FS }, g + ' Gly');
      svg.appendChild(t);
    }
    for (var h = 0; h < 24; h += 3) {
      var p = polar(h * 15, DIST.maxGly);
      svg.appendChild(svgEl('line', { x1: DIST.cx, y1: DIST.cy, x2: p[0], y2: p[1], stroke: '#1b2347', 'stroke-width': 1 }));
      var lp = polar(h * 15, DIST.maxGly + (narrow ? 2.2 : 1.6));
      svg.appendChild(svgEl('text', { 'class': 'hour-label', x: lp[0], y: lp[1] + FS * 0.35, fill: '#8d97c7', 'font-size': FS, 'text-anchor': 'middle' }, h + 'h'));
    }
    svg.appendChild(svgEl('g', { id: 'dist-objects' }));
    // centre: Milky Way
    svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: narrow ? 26 : 22, fill: 'url(#mw-glow)', opacity: 0.55 }));
    svg.appendChild(svgEl('circle', { cx: DIST.cx, cy: DIST.cy, r: narrow ? 8 : 6, fill: '#ffd166' }));
    svg.appendChild(svgEl('text', { id: 'mw-label', x: DIST.cx + 12, y: DIST.cy + FS + 8, fill: '#ffd166', 'font-size': FS, 'font-weight': 600 }, 'Milky Way'));
    DIST.built = true;

    if (!DIST.bound) {
      var slider = el('epoch-slider');
      slider.addEventListener('input', function () { stopPlay(); DIST.ended = false; setEpoch(Number(slider.value) / 1000); updatePlayLabel(); });
      el('epoch-emission').addEventListener('click', function () { stopPlay(); DIST.ended = false; setEpoch(0); updatePlayLabel(); });
      el('epoch-today').addEventListener('click', function () { stopPlay(); DIST.ended = false; setEpoch(1); updatePlayLabel(); });
      el('epoch-play').addEventListener('click', function () { DIST.raf ? stopPlay() : playExpansion(false); });
      el('dist-light').addEventListener('change', updateDistance);
      DIST.bound = true;
    }
    updateDistance();
    updatePlayLabel();
    renderDistInfo(DIST.selected || APP.state.id);
  }

  function setEpoch(t) {
    DIST.t = Math.max(0, Math.min(1, t));
    el('epoch-slider').value = String(Math.round(DIST.t * 1000));
    updateDistance();
  }

  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /** Play the expansion from "when the light left" to today (replays if already finished). */
  function playExpansion(restart) {
    if (restart || DIST.t >= 0.9995) setEpoch(0);
    DIST.ended = false;
    if (reduceMotion) { setEpoch(1); DIST.ended = true; updatePlayLabel(); return; }
    el('epoch-play').textContent = '❚❚ Pause';
    DIST.playFrom = DIST.t;
    DIST.playStart = null;
    function step(ts) {
      if (DIST.playStart === null) DIST.playStart = ts;
      var dur = DIST.duration * (1 - DIST.playFrom);
      var u = dur <= 0 ? 1 : Math.min(1, (ts - DIST.playStart) / dur);
      var t = DIST.playFrom + (1 - DIST.playFrom) * easeInOutCubic(u);
      setEpoch(t);
      if (u < 1) { DIST.raf = requestAnimationFrame(step); }
      else { DIST.raf = null; DIST.ended = true; updatePlayLabel(); }
    }
    DIST.raf = requestAnimationFrame(step);
  }
  function stopPlay() {
    if (DIST.raf) cancelAnimationFrame(DIST.raf);
    DIST.raf = null;
    updatePlayLabel();
  }
  function updatePlayLabel() {
    var b = el('epoch-play');
    if (!b) return;
    b.textContent = DIST.raf ? '❚❚ Pause' : (DIST.t >= 0.9995 ? '↻ Replay expansion' : '▶ Play expansion');
  }

  function updateDistance() {
    var layer = el('dist-objects');
    if (!layer) return;
    layer.innerHTML = '';
    var narrow = DIST.narrow;
    var FS = narrow ? 21 : 13.5;
    var mr = narrow ? 9 : 7;
    var showLight = el('dist-light').checked;
    var items = [];

    OBJECTS.forEach(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      var dEmit = c.properAtEmissionGly;
      var rNow = radiusGly(o, c);
      var pE = polar(o.ra, dEmit), pT = polar(o.ra, c.comovingGly), pN = polar(o.ra, rNow);
      // track from emission to today
      layer.appendChild(svgEl('line', { x1: pE[0], y1: pE[1], x2: pT[0], y2: pT[1], stroke: '#3a4578', 'stroke-width': 2 }));
      layer.appendChild(svgEl('circle', { cx: pE[0], cy: pE[1], r: narrow ? 4.5 : 3.2, fill: '#ffb067' }));
      layer.appendChild(svgEl('circle', { cx: pT[0], cy: pT[1], r: narrow ? 7 : 5.5, fill: 'none', stroke: '#4fd8ff', 'stroke-width': 1.6 }));
      if (showLight) {
        var pL = polar(o.ra, c.lightTravelGly);
        var k = narrow ? 7 : 5;
        layer.appendChild(svgEl('path', { d: 'M' + (pL[0] - k) + ',' + (pL[1] - k) + 'l' + 2 * k + ',' + 2 * k + 'M' + (pL[0] + k) + ',' + (pL[1] - k) + 'l' + (-2 * k) + ',' + 2 * k, stroke: '#d7a6ff', 'stroke-width': 1.6 }));
      }
      var sel = DIST.selected === o.id;
      var g = svgEl('g', { 'class': 'dist-obj', tabindex: 0, role: 'button', 'data-id': o.id, 'aria-label': o.name + ', shown at ' + fmt(rNow, 2) + ' billion light-years' });
      g.appendChild(svgEl('circle', { cx: pN[0], cy: pN[1], r: narrow ? 18 : 13, fill: 'transparent' }));
      g.appendChild(svgEl('circle', { cx: pN[0], cy: pN[1], r: (sel ? mr + 2 : mr) + (narrow ? 7 : 6), fill: APP.zColor(o.z), opacity: sel ? 0.35 : 0.18 }));
      g.appendChild(svgEl('circle', { 'class': 'marker', cx: pN[0], cy: pN[1], r: sel ? mr + 2 : mr, fill: APP.zColor(o.z), stroke: sel ? '#ffd166' : '#fff', 'stroke-width': sel ? 3 : 1.2 }));
      var txt = svgEl('text', { 'class': 'dist-label', 'data-label': o.id, x: pN[0], y: pN[1], fill: sel ? '#ffe1a1' : '#eef1ff', 'font-size': FS, 'text-anchor': 'start' }, o.shortName);
      g.addEventListener('mouseenter', function (e) { showTip('dist-tip', o, e); });
      g.addEventListener('mousemove', function (e) { moveTip('dist-tip', e); });
      g.addEventListener('mouseleave', function () { hideTip('dist-tip'); });
      g.addEventListener('focus', function () { showTipFor('dist-tip', o, g); });
      g.addEventListener('blur', function () { hideTip('dist-tip'); });
      g.addEventListener('click', function () { hideTip('dist-tip'); DIST.selected = o.id; updateDistance(); renderDistInfo(o.id); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); DIST.selected = o.id; updateDistance(); renderDistInfo(o.id); } });
      layer.appendChild(g);
      items.push({ o: o, g: g, txt: txt, p: pN, r: rNow });
    });

    placeDistLabels(items, FS, mr);
    updateHud();
    renderDistTable();
  }

  /**
   * Label placement for the radial view. Each label gets candidate positions around its marker
   * (8 directions × growing distance). Labels are placed one by one, most crowded first; then a few
   * relaxation passes try to shorten leader lines. Obstacles: other labels, all markers, ring/hour
   * labels, the Milky Way label, and leader lines.
   */
  function placeDistLabels(items, FS, mr) {
    var svg = el('distmap');
    var key = (FS) + '';
    var fixed = [];
    Array.prototype.forEach.call(svg.querySelectorAll('.ring-label, .hour-label, #mw-label'), function (t) {
      var b = t.getBBox(); fixed.push({ x: b.x - 2, y: b.y - 2, w: b.width + 4, h: b.height + 4 });
    });
    var vb = svg.viewBox.baseVal;
    var bounds = { x0: vb.x + 4, y0: vb.y + 4, x1: vb.x + vb.width - 4, y1: vb.y + vb.height - 4 };

    items.forEach(function (it) {
      var sk = key + it.o.id;
      if (!DIST.sizes[sk]) {
        it.txt.setAttribute('x', 0); it.txt.setAttribute('y', 0); it.txt.setAttribute('text-anchor', 'start');
        svg.appendChild(it.txt); // ensure measurable
        var b = it.txt.getBBox();
        DIST.sizes[sk] = { w: b.width, h: b.height, dy: b.y + b.height }; // dy: baseline offset from top? unused
        it.g.appendChild(it.txt);
      }
      it.w = DIST.sizes[sk].w; it.h = DIST.sizes[sk].h;
      if (it.txt.parentNode !== it.g) it.g.appendChild(it.txt);
    });

    var gapPx = narrowGap(FS);
    function cands(it) {
      var out = [];
      var base = Math.atan2(it.p[1] - DIST.cy, it.p[0] - DIST.cx); // outward direction
      var dists = [mr + FS * 0.55, mr + FS * 1.3, mr + FS * 2.2, mr + FS * 3.4, mr + FS * 4.8, mr + FS * 6.4];
      var order = [0, -1, 1, -2, 2, -3, 3, 4]; // outward first, then sideways, then inward
      dists.forEach(function (dd, di) {
        order.forEach(function (k, ki) {
          var a = base + k * Math.PI / 4;
          var ux = Math.cos(a), uy = Math.sin(a);
          var anchor = ux > 0.35 ? 'start' : (ux < -0.35 ? 'end' : 'middle');
          var px = it.p[0] + ux * dd, py = it.p[1] + uy * dd;
          var bx = anchor === 'start' ? px + 2 : (anchor === 'end' ? px - it.w - 2 : px - it.w / 2);
          var by;
          if (anchor === 'middle') by = uy < 0 ? py - it.h : py;
          else by = py - it.h / 2;
          out.push({ x: bx, y: by, w: it.w, h: it.h, anchor: anchor, rank: di * 10 + ki, dd: dd });
        });
      });
      return out;
    }
    items.forEach(function (it) { it.cands = cands(it); });

    function leaderEnds(it, c) {
      // from marker edge to closest point on label box
      var tx = Math.max(c.x, Math.min(it.p[0], c.x + c.w));
      var ty = Math.max(c.y, Math.min(it.p[1], c.y + c.h));
      var dx = tx - it.p[0], dy = ty - it.p[1], L = Math.hypot(dx, dy) || 1;
      return [[it.p[0] + dx / L * (mr + 2), it.p[1] + dy / L * (mr + 2)], [tx, ty], L];
    }

    function cost(it, c, others) {
      var pen = 0;
      if (c.x < bounds.x0 || c.y < bounds.y0 || c.x + c.w > bounds.x1 || c.y + c.h > bounds.y1) pen += 5000;
      others.forEach(function (q) {
        if (q === it || !q.box) return;
        if (rectsOverlap(c, q.box, gapPx)) pen += 3000 + overlapArea(c, q.box, gapPx);
      });
      items.forEach(function (q) {
        if (boxHitsCircle(c, q.p[0], q.p[1], mr + 3)) pen += q === it ? 3000 : 2500;
      });
      if (boxHitsCircle(c, DIST.cx, DIST.cy, 12)) pen += 2500;
      fixed.forEach(function (f) { if (rectsOverlap(c, f, 1)) pen += 600; });
      var le = leaderEnds(it, c);
      if (le[2] > mr + 6) {
        others.forEach(function (q) {
          if (q === it || !q.box) return;
          if (segHitsRect(le[0], le[1], q.box)) pen += 400;
          if (q.leader && segIntersect(le[0], le[1], q.leader[0], q.leader[1])) pen += 300;
        });
      }
      return pen + c.rank * 3;
    }

    var crowd = items.slice().sort(function (a, b) {
      function n(it) { return items.filter(function (q) { return q !== it && Math.hypot(q.p[0] - it.p[0], q.p[1] - it.p[1]) < 8 * FS; }).length; }
      return n(b) - n(a);
    });
    crowd.forEach(function (it) {
      var best = null, bs = Infinity;
      for (var i = 0; i < it.cands.length; i++) {
        var s = cost(it, it.cands[i], items);
        if (s < bs) { bs = s; best = it.cands[i]; }
      }
      it.box = best;
    });
    function refreshLeaders() {
      items.forEach(function (it) { var le = leaderEnds(it, it.box); it.leader = le[2] > mr + FS * 0.9 ? [le[0], le[1]] : null; });
    }
    refreshLeaders();
    for (var pass = 0; pass < 3; pass++) {
      var changed = false;
      items.forEach(function (it) {
        var cur = cost(it, it.box, items);
        var best = it.box, bs = cur;
        for (var i = 0; i < it.cands.length; i++) {
          var s = cost(it, it.cands[i], items);
          if (s < bs - 1e-6) { bs = s; best = it.cands[i]; }
        }
        if (best !== it.box) { it.box = best; changed = true; refreshLeaders(); }
      });
      if (!changed) break;
    }
    refreshLeaders();

    items.forEach(function (it) {
      var b = it.box;
      var tx = b.anchor === 'start' ? b.x : (b.anchor === 'end' ? b.x + b.w : b.x + b.w / 2);
      it.txt.setAttribute('x', tx.toFixed(1));
      it.txt.setAttribute('y', (b.y + b.h * 0.79).toFixed(1));
      it.txt.setAttribute('text-anchor', b.anchor);
      if (it.leader) {
        it.g.insertBefore(svgEl('line', { 'class': 'dist-leader', x1: it.leader[0][0].toFixed(1), y1: it.leader[0][1].toFixed(1), x2: it.leader[1][0].toFixed(1), y2: it.leader[1][1].toFixed(1),
          stroke: '#6b76ad', 'stroke-width': 1 }), it.txt);
      }
    });
  }
  function narrowGap(FS) { return FS > 16 ? 4 : 3; }

  function updateHud() {
    var t = DIST.t;
    var epoch = t <= 0.0005 ? 'When the light left' : (t >= 0.9995 ? 'Today' : 'Expanding…');
    el('epoch-label').textContent = t <= 0.0005 ? 'when the light left each object'
      : t >= 0.9995 ? 'today'
      : 'expansion progress ' + fmt(t * 100, 0) + '% (in log scale factor)';
    if (el('hud-epoch')) {
      el('hud-epoch').textContent = epoch;
      el('hud-progress').textContent = fmt(t * 100, 0) + '%';
      // scale of the Universe relative to today, for the selected object (a = 1/(1+z) at emission)
      var o = APP.byId(DIST.selected || APP.state.id);
      var a = scaleNow(1 / (1 + o.z));
      el('hud-scale').textContent = fmt(a, 2) + '× · ' + o.shortName;
    }
    el('epoch-emission').setAttribute('aria-pressed', String(t <= 0.0005));
    el('epoch-today').setAttribute('aria-pressed', String(t >= 0.9995));
  }

  function renderDistTable() {
    var tb = document.querySelector('#dist-table tbody');
    var html = OBJECTS.map(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      return '<tr><td><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button></td>' +
        '<td>' + esc(o.zLabel) + '</td>' +
        '<td>' + fmt(c.properAtEmissionGly, 2) + '</td>' +
        '<td>' + fmt(c.lightTravelGly, 2) + '</td>' +
        '<td>' + fmt(c.comovingGly, 2) + '</td>' +
        '<td>' + fmt(radiusGly(o, c), 2) + '</td></tr>';
    }).join('');
    tb.innerHTML = html;
    var cards = el('dist-cards');
    if (cards) {
      cards.innerHTML = OBJECTS.map(function (o) {
        var c = PDECosmology.compute(COSMO, o.z);
        return '<li class="ocard"><div class="ocard-top"><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button><span class="muted small">z = ' + esc(o.zLabel) + '</span></div>' +
          '<div class="ocard-grid">' +
          '<div><small>At emission</small><b>' + fmt(c.properAtEmissionGly, 2) + '</b> <small>Gly</small></div>' +
          '<div><small>Light travel</small><b>' + fmt(c.lightTravelGly, 2) + '</b> <small>Gly</small></div>' +
          '<div><small>Today</small><b>' + fmt(c.comovingGly, 2) + '</b> <small>Gly</small></div>' +
          '</div><p class="pred-line">Shown at this epoch: <strong>' + fmt(radiusGly(o, c), 2) + ' Gly</strong></p></li>';
      }).join('');
    }
    Array.prototype.forEach.call(document.querySelectorAll('#dist-table button, #dist-cards button'), function (b) {
      b.addEventListener('click', function () { DIST.selected = b.dataset.id; updateDistance(); renderDistInfo(b.dataset.id); });
    });
  }

  function renderDistInfo(id) {
    var box = el('dist-info');
    var o = APP.byId(id);
    var c = PDECosmology.compute(COSMO, o.z);
    box.innerHTML = '<h3>' + esc(o.name) + '</h3>' +
      (o.hook ? '<p class="hook">' + esc(o.hook) + '</p>' : '') +
      '<dl class="kv compact">' +
      '<div><dt>Proper distance at emission</dt><dd>' + fmt(c.properAtEmissionGly, 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Light-travel distance</dt><dd>' + fmt(c.lightTravelGly, 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Comoving distance today</dt><dd>' + fmt(c.comovingGly, 2) + ' <small>billion ly</small></dd></div>' +
      '<div><dt>Expansion factor</dt><dd>' + fmt(1 + o.z, 2) + '× <small>1 + z</small></dd></div>' +
      '<div><dt>Shown at this epoch</dt><dd>' + fmt(radiusGly(o, c), 2) + ' <small>billion ly</small></dd></div>' +
      '</dl>' +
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
    if (which === 'sky') { if (!SKY.built || SKY.narrow !== skyIsNarrow()) buildSky(); }
    if (which === 'distance') {
      if (!DIST.built || DIST.narrow !== distIsNarrow()) { DIST.sizes = {}; buildDistance(); } else updateDistance();
    }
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

  var rt = null;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (APP.state.view !== 'map') return;
      if (APP.state.map === 'sky' && SKY.built && SKY.narrow !== skyIsNarrow()) buildSky();
      if (APP.state.map === 'distance' && DIST.built && DIST.narrow !== distIsNarrow()) { DIST.sizes = {}; buildDistance(); }
    }, 150);
  });

  window.PDEMap = {
    show: showMap,
    mollweide: mollweide,
    galacticToEquatorial: galacticToEquatorial,
    setEpoch: setEpoch,
    playExpansion: playExpansion,
    stopPlay: stopPlay,
    state: { sky: SKY, dist: DIST }
  };

  if (APP.state.view === 'map') showMap(APP.state.map);
})();
