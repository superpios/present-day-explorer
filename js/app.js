/* Present-Day Explorer — interface logic (plain JavaScript, no framework) */
(function () {
  'use strict';

  var COSMO = PDECosmology.makeCosmology();
  var OBJECTS = PDE_OBJECTS.slice().sort(function (a, b) { return a.z - b.z; });
  var SOURCES = PDE_SOURCES;
  var AGE = PDECosmology.ageGyr(COSMO, 0);

  var TABS = ['past', 'today', 'present'];
  var state = { view: 'explorer', id: OBJECTS[0].id, tab: 'past', map: 'sky' };

  // ---------- utilities ----------
  function fmt(x, d) {
    return Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function srcLink(key) {
    var s = SOURCES[key];
    if (!s) return '';
    return '<span class="src">Source: <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a></span>';
  }
  function srcList(keys) {
    if (!keys || !keys.length) return '<span class="src muted">No specific source: general reasoning of the prototype.</span>';
    return '<span class="src">Sources: ' + keys.map(function (k) {
      var s = SOURCES[k];
      return '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + '</a>';
    }).join(' · ') + '</span>';
  }
  function byId(id) { return OBJECTS.filter(function (o) { return o.id === id; })[0]; }
  function el(id) { return document.getElementById(id); }
  function confLabel(c) { return c; }

  // redshift colour scale (shared with the map)
  function zColor(z) {
    var t = Math.max(0, Math.min(1, (z - 2) / 13));
    // from warm orange (low z) through gold to blue (high z)
    var stops = [[255, 159, 107], [255, 209, 102], [124, 199, 255], [183, 156, 255]];
    var x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
    var c = stops[i].map(function (v, k) { return Math.round(v + (stops[i + 1][k] - v) * f); });
    return 'rgb(' + c.join(',') + ')';
  }

  // ---------- catalog ----------
  function renderList() {
    var ul = el('object-list');
    ul.innerHTML = OBJECTS.map(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      return '<li><button class="object-btn" data-id="' + o.id + '" aria-current="' + (o.id === state.id) + '">' +
        '<span class="name">' + esc(o.name) + '</span>' +
        '<span class="meta">z = ' + esc(o.zLabel) + ' · ' + fmt(c.lookbackGyr, 2) + ' billion years ago</span>' +
        '</button></li>';
    }).join('');
    Array.prototype.forEach.call(ul.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { selectObject(b.dataset.id); });
    });
  }

  // ---------- panels ----------
  function renderPast(o, c) {
    var facts = o.observed.map(function (f) {
      return '<li><span class="flabel">' + esc(f.label) + '</span>' + esc(f.value) + '<br>' + srcLink(f.source) + '</li>';
    }).join('');
    var ageThen = c.ageAtEmissionGyr < 1
      ? fmt(c.ageAtEmissionGyr * 1000, 0) + ' <small>million years</small>'
      : fmt(c.ageAtEmissionGyr, 2) + ' <small>billion years</small>';
    return '<h3>How we see it (past)</h3>' +
      '<p class="muted">The light we receive today left <strong>' + fmt(c.lookbackGyr, 2) + ' billion years ago</strong>, ' +
      'when the Universe was ' + fmt(c.ageAtEmissionGyr * 1000, 0) + ' million years old (' + fmt(100 * c.ageAtEmissionGyr / AGE, 1) + '% of its present age).</p>' +
      '<dl class="kv">' +
      '<div><dt>Redshift</dt><dd>z = ' + esc(o.zLabel) + '<small>' + esc(o.zKind) + '</small></dd></div>' +
      '<div><dt>Lookback time</dt><dd>' + fmt(c.lookbackGyr, 2) + ' <small>billion years</small></dd></div>' +
      '<div><dt>Age of the Universe at emission</dt><dd>' + ageThen + '</dd></div>' +
      '<div><dt>Scale factor at emission</dt><dd>a = ' + fmt(c.scaleFactor, 4) + '<small>1/(1+z)</small></dd></div>' +
      '<div><dt>Type</dt><dd style="font-size:.95rem">' + esc(o.type) + '</dd></div>' +
      '<div><dt>Position (J2000)</dt><dd style="font-size:.95rem">' + esc(o.coords) + '<small>' + srcLink(o.coordsSource) + '</small></dd></div>' +
      '</dl>' +
      '<h4>Observed properties</h4>' +
      '<ul class="facts">' + facts + '</ul>' +
      '<div class="callout"><strong>Gravitational lensing:</strong> ' + esc(o.lensing) + '</div>' +
      (o.observedNotes ? '<p class="muted small">' + esc(o.observedNotes) + '</p>' : '');
  }

  function renderToday(o, c) {
    var ratio = c.comovingGly / c.lightTravelGly;
    var dEmit = c.comovingGly / (1 + o.z);
    return '<h3>Where it is today</h3>' +
      '<dl class="kv">' +
      '<div><dt>Comoving distance today</dt><dd>' + fmt(c.comovingGly, 2) + ' <small>billion light-years</small></dd><dd><small>' + fmt(c.comovingGpc, 3) + ' Gpc (' + fmt(c.comovingMpc, 0) + ' Mpc)</small></dd></div>' +
      '<div><dt>Light-travel distance</dt><dd>' + fmt(c.lightTravelGly, 2) + ' <small>billion light-years (= c × lookback time)</small></dd></div>' +
      '<div><dt>Proper distance at emission</dt><dd>' + fmt(dEmit, 2) + ' <small>billion light-years (= comoving / (1+z))</small></dd></div>' +
      '<div><dt>Ratio comoving / light travel</dt><dd>' + fmt(ratio, 2) + '×</dd></div>' +
      '<div><dt>Luminosity distance</dt><dd>' + fmt(c.luminosityGpc, 1) + ' <small>Gpc</small></dd></div>' +
      '</dl>' +
      '<div class="explain">' +
      '<p><strong>Why are the distances different?</strong> The <em>light-travel distance</em> (' + fmt(c.lightTravelGly, 2) +
      ' billion light-years) is simply the time the light took to reach us, multiplied by the speed of light. ' +
      'While the light was travelling, however, space kept expanding: distances stretched by a factor 1 + z = ' + fmt(1 + o.z, 2) + '. ' +
      'The <em>comoving distance today</em> (' + fmt(c.comovingGly, 2) + ' billion light-years) accounts for this expansion and tells how far away, ' +
      'on the "grid" that expands with the Universe, the object\'s location is today. That is why it is larger than the lookback time expressed in light-years, ' +
      'and can exceed 13.8 billion light-years without violating relativity: the object did not move faster than light, space itself stretched.</p>' +
      '<p class="muted small">When the light left, the proper distance of the object was the comoving distance divided by (1 + z), i.e. about ' +
      fmt(dEmit, 2) + ' billion light-years. The <a href="#map/distance">distance view of the map</a> animates this expansion.</p>' +
      '</div>' +
      '<p class="muted small">Distances are computed with the Planck 2018 cosmology adopted by the prototype. Position: ' + esc(o.coords) + '.</p>';
  }

  function renderPresent(o) {
    var cards = o.predictions.map(function (p) {
      var basis = p.basis === 'literature'
        ? '<span class="badge lit">based on the literature</span>'
        : '<span class="badge proto">prototype estimate</span>';
      return '<article class="pred">' +
        '<h4>' + esc(p.title) + '</h4>' +
        '<p class="estimate">' + esc(p.estimate) + '</p>' +
        '<dl>' +
        '<dt>Range</dt><dd>' + esc(p.range) + '</dd>' +
        '<dt>Confidence</dt><dd><span class="badge ' + esc(p.confidence) + '">' + esc(confLabel(p.confidence)) + '</span> &nbsp; ' + basis + '</dd>' +
        '<dt>Why</dt><dd>' + esc(p.reasoning) + '</dd>' +
        '</dl>' + srcList(p.sources) + '</article>';
    }).join('');
    return '<h3>What it might be like today</h3>' +
      '<p class="muted">Probabilistic predictions of the state at z = 0. They are not observations: the present state of the object cannot be observed (see the notes on uncertainties).</p>' +
      cards;
  }

  // ---------- SVG charts ----------
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, text) {
    var e = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }

  function renderTimeline(o, c) {
    var svg = el('timeline');
    svg.innerHTML = '';
    var x0 = 40, x1 = 570, y = 62;
    var X = function (t) { return x0 + (x1 - x0) * t / AGE; };
    var tEmit = c.ageAtEmissionGyr;

    svg.appendChild(svgEl('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: '#3a4578', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('line', { x1: X(tEmit), y1: y, x2: X(AGE), y2: y, stroke: '#ff9f6b', 'stroke-width': 6, 'stroke-linecap': 'round', opacity: .85 }));
    for (var g = 0; g <= 13; g += 1) {
      svg.appendChild(svgEl('line', { x1: X(g), y1: y + 8, x2: X(g), y2: y + 13, stroke: '#5a659c' }));
      if (g % 2 === 1 || g === 0) svg.appendChild(svgEl('text', { x: X(g), y: y + 27, fill: '#a3abd1', 'font-size': 11, 'text-anchor': 'middle' }, String(g)));
    }
    svg.appendChild(svgEl('text', { x: (x0 + x1) / 2, y: y + 48, fill: '#a3abd1', 'font-size': 11, 'text-anchor': 'middle' }, 'Age of the Universe (billion years)'));

    svg.appendChild(svgEl('circle', { cx: X(0), cy: y, r: 5, fill: '#b79cff' }));
    svg.appendChild(svgEl('text', { x: X(0), y: y - 30, fill: '#b79cff', 'font-size': 11, 'text-anchor': 'start' }, 'Big Bang'));
    svg.appendChild(svgEl('circle', { cx: X(tEmit), cy: y, r: 8, fill: '#ffd166', stroke: '#fff', 'stroke-width': 1.5 }));
    var anchor = X(tEmit) > 420 ? 'end' : 'middle';
    svg.appendChild(svgEl('text', { x: X(tEmit), y: y - 16, fill: '#ffd166', 'font-size': 12, 'text-anchor': anchor }, 'Light emitted · ' + o.shortName));
    svg.appendChild(svgEl('circle', { cx: X(AGE), cy: y, r: 8, fill: '#7cc7ff', stroke: '#fff', 'stroke-width': 1.5 }));
    svg.appendChild(svgEl('text', { x: X(AGE), y: y - 16, fill: '#7cc7ff', 'font-size': 12, 'text-anchor': 'end' }, 'Today (' + fmt(AGE, 2) + ')'));

    el('timeline-desc').textContent = 'Timeline: the light of ' + o.name + ' left when the Universe was ' +
      fmt(tEmit * 1000, 0) + ' million years old, ' + fmt(c.lookbackGyr, 2) + ' billion years ago; today the Universe is ' + fmt(AGE, 2) + ' billion years old.';
  }

  function renderDistBars(o, c) {
    var svg = el('distbars');
    svg.innerHTML = '';
    var x0 = 190, x1 = 520;
    var max = 35;
    var W = function (v) { return (x1 - x0) * v / max; };
    var rows = [
      { label: 'Light travel', v: c.lightTravelGly, color: '#ff9f6b' },
      { label: 'Comoving today', v: c.comovingGly, color: '#7cc7ff' }
    ];
    rows.forEach(function (r, i) {
      var y = 22 + i * 42;
      svg.appendChild(svgEl('text', { x: x0 - 10, y: y + 16, fill: '#e8ecff', 'font-size': 13, 'text-anchor': 'end' }, r.label));
      svg.appendChild(svgEl('rect', { x: x0, y: y, width: x1 - x0, height: 24, rx: 5, fill: '#1b2350' }));
      svg.appendChild(svgEl('rect', { x: x0, y: y, width: Math.max(2, W(r.v)), height: 24, rx: 5, fill: r.color }));
      svg.appendChild(svgEl('text', { x: x0 + W(r.v) + 6, y: y + 17, fill: '#e8ecff', 'font-size': 12 }, fmt(r.v, 1)));
    });
    for (var t = 0; t <= max; t += 10) {
      var xx = x0 + W(t);
      svg.appendChild(svgEl('line', { x1: xx, y1: 104, x2: xx, y2: 109, stroke: '#5a659c' }));
      svg.appendChild(svgEl('text', { x: xx, y: 122, fill: '#a3abd1', 'font-size': 11, 'text-anchor': 'middle' }, String(t)));
    }
    svg.appendChild(svgEl('text', { x: x1, y: 14, fill: '#a3abd1', 'font-size': 11, 'text-anchor': 'end' }, 'billion light-years'));
    el('distbars-desc').textContent = 'Comparison for ' + o.name + ': light-travel distance ' + fmt(c.lightTravelGly, 2) +
      ' billion light-years, comoving distance today ' + fmt(c.comovingGly, 2) + ' billion light-years.';
  }

  // ---------- overview table ----------
  function renderOverview() {
    var tb = document.querySelector('#overview-table tbody');
    tb.innerHTML = OBJECTS.map(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      var p = o.predictions[0];
      return '<tr><td><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button></td>' +
        '<td>' + esc(o.zLabel) + '</td><td>' + esc(o.type) + '</td>' +
        '<td>' + fmt(c.lookbackGyr, 2) + '</td><td>' + fmt(c.comovingGly, 2) + '</td>' +
        '<td>' + esc(p.estimate) + (p.basis !== 'literature' ? ' <span class="badge proto">prototype estimate</span>' : '') + '</td>' +
        '<td><span class="badge ' + esc(p.confidence) + '">' + esc(p.confidence) + '</span></td></tr>';
    }).join('');
    Array.prototype.forEach.call(tb.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { openObject(b.dataset.id); });
    });
  }

  // ---------- tabs ----------
  function setTab(tab, focus) {
    state.tab = tab;
    TABS.forEach(function (t) {
      var b = el('tab-' + t), p = el('panel-' + t);
      var on = t === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      p.hidden = !on;
    });
    if (focus) el('tab-' + tab).focus();
    updateHash();
  }
  function initTabs() {
    TABS.forEach(function (t, i) {
      var b = el('tab-' + t);
      b.addEventListener('click', function () { setTab(t); });
      b.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % TABS.length;
        if (e.key === 'ArrowLeft') j = (i + TABS.length - 1) % TABS.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = TABS.length - 1;
        if (j !== null) { e.preventDefault(); setTab(TABS[j], true); }
      });
    });
  }

  // ---------- views and hash ----------
  function hashString() {
    if (state.view === 'map') return '#map/' + state.map;
    return '#' + state.id + '/' + state.tab;
  }
  function updateHash() {
    var h = hashString();
    // replaceState can fail on file:// in some browsers: ignore in that case
    try { if (location.hash !== h) history.replaceState(null, '', h); } catch (e) { /* ignored */ }
  }
  function readHash() {
    var h = location.hash || '';
    var m = /^#map(?:\/(sky|distance))?$/.exec(h);
    if (m) { state.view = 'map'; if (m[1]) state.map = m[1]; return; }
    m = /^#([\w-]+)(?:\/(past|today|present))?$/.exec(h);
    if (m && byId(m[1])) { state.view = 'explorer'; state.id = m[1]; if (m[2]) state.tab = m[2]; }
  }

  function applyView() {
    var isMap = state.view === 'map';
    el('explorer-view').hidden = isMap;
    el('map-view').hidden = !isMap;
    el('view-explorer').setAttribute('aria-pressed', String(!isMap));
    el('view-map').setAttribute('aria-pressed', String(isMap));
    if (isMap && window.PDEMap) window.PDEMap.show(state.map);
  }

  function selectObject(id) {
    state.id = id;
    render();
  }
  function openObject(id, tab) {
    state.view = 'explorer';
    state.id = id;
    if (tab) state.tab = tab;
    render();
    applyView();
    el('detail').scrollIntoView();
  }

  function render() {
    var o = byId(state.id);
    var c = PDECosmology.compute(COSMO, o.z);
    el('obj-name').textContent = o.name;
    el('obj-type').textContent = o.type;
    el('obj-summary').textContent = o.summary;
    el('panel-past').innerHTML = renderPast(o, c);
    el('panel-today').innerHTML = renderToday(o, c);
    el('panel-present').innerHTML = renderPresent(o);
    renderTimeline(o, c);
    renderDistBars(o, c);
    renderList();
    setTab(state.tab);
    applyView();
    document.title = (state.view === 'map' ? 'Map' : o.name) + ' · Present-Day Explorer';
  }

  el('view-explorer').addEventListener('click', function () { state.view = 'explorer'; render(); });
  el('view-map').addEventListener('click', function () { state.view = 'map'; render(); el('map-view').scrollIntoView(); });

  readHash();
  initTabs();
  renderOverview();
  render();
  window.addEventListener('hashchange', function () { readHash(); render(); });

  // exposed for the map module and automated tests
  window.PDE_APP = {
    objects: OBJECTS, cosmology: COSMO, sources: SOURCES, state: state,
    fmt: fmt, esc: esc, zColor: zColor, byId: byId, openObject: openObject,
    setMap: function (m) { state.view = 'map'; state.map = m; updateHash(); },
    updateHash: updateHash
  };
})();
