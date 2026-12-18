/* Present-Day Explorer — interface logic (plain JavaScript, no framework) */
(function () {
  'use strict';

  var COSMO = PDECosmology.makeCosmology();
  var OBJECTS = PDE_OBJECTS.slice().sort(function (a, b) { return a.z - b.z; });
  var SOURCES = PDE_SOURCES;
  var AGE = PDECosmology.ageGyr(COSMO, 0);

  var TABS = ['past', 'today', 'present'];
  var state = { view: 'explorer', id: OBJECTS[0].id, tab: 'past', map: 'sky' };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  function basisBadge(p) {
    return p.basis === 'literature'
      ? '<span class="badge lit">based on the literature</span>'
      : '<span class="badge proto">prototype estimate</span>';
  }
  function ageText(gyr, html) {
    var small = function (t) { return html ? ' <small>' + t + '</small>' : ' ' + t; };
    return gyr < 1 ? fmt(gyr * 1000, 0) + small('million years') : fmt(gyr, 2) + small('billion years');
  }

  // redshift colour scale (shared with the map)
  function zColor(z) {
    var t = Math.max(0, Math.min(1, (z - 2) / 13));
    // from warm amber (low z) through gold to cyan and violet (high z)
    var stops = [[255, 176, 103], [255, 200, 87], [79, 216, 255], [183, 156, 255]];
    var x = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), f = x - i;
    var c = stops[i].map(function (v, k) { return Math.round(v + (stops[i + 1][k] - v) * f); });
    return 'rgb(' + c.join(',') + ')';
  }

  // ---------- catalog ----------
  function renderList() {
    var ul = el('object-list');
    ul.innerHTML = OBJECTS.map(function (o) {
      return '<li><button class="object-btn" data-id="' + o.id + '" aria-current="' + (o.id === state.id) + '" style="--zc:' + zColor(o.z) + '">' +
        '<span class="row"><span class="name">' + esc(o.name) + '</span><span class="z">z = ' + esc(o.zLabel) + '</span></span>' +
        '<span class="hook">' + esc(o.hook || o.summary) + '</span>' +
        '</button></li>';
    }).join('');
    Array.prototype.forEach.call(ul.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        selectObject(b.dataset.id);
        if (window.innerWidth <= 980) el('detail').scrollIntoView({ block: 'start' });
      });
    });
    scrollPillIntoView();
  }
  function scrollPillIntoView() {
    if (window.innerWidth > 980) return;
    var ul = el('object-list');
    var cur = ul.querySelector('[aria-current="true"]');
    if (!cur) return;
    var li = cur.parentElement;
    var left = li.offsetLeft - ul.offsetLeft - 16;
    if (left < ul.scrollLeft || left + li.offsetWidth > ul.scrollLeft + ul.clientWidth) {
      ul.scrollLeft = Math.max(0, left - 8);
    }
  }

  // ---------- object hero + Then → Today strip ----------
  function renderHero(o) {
    var col = zColor(o.z);
    el('obj-name').textContent = o.name;
    el('obj-type').textContent = o.type;
    el('obj-summary').textContent = o.summary;
    el('obj-hook').textContent = o.hook || '';
    var zp = el('obj-z');
    zp.textContent = 'z = ' + o.zLabel;
    zp.style.color = col;
    zp.style.borderColor = col;
    updateShareLinks(o);
  }

  function renderJourney(o, c) {
    var p = o.predictions[0];
    var dEmit = c.properAtEmissionGly;
    var factor = 1 + o.z;
    el('journey').innerHTML =
      '<li class="jcard j-then">' +
        '<span class="j-kicker"><span class="j-num">1</span>Then · light left</span>' +
        '<span class="j-big">' + fmt(c.lookbackGyr, 2) + '<small>billion years ago</small></span>' +
        '<p class="j-sub">The Universe was <strong>' + ageText(c.ageAtEmissionGyr, false) + '</strong> old (' + fmt(100 * c.ageAtEmissionGyr / AGE, 1) + '% of its present age).</p>' +
        '<button type="button" class="j-more" data-goto="past">See the observed data →</button>' +
      '</li>' +
      '<li class="jcard j-dist">' +
        '<span class="j-kicker"><span class="j-num">2</span>Distance · then → today</span>' +
        '<div class="j-distrow">' +
          '<span class="j-d then"><small>Then</small><b>' + fmt(dEmit, 2) + '</b></span>' +
          '<span class="j-arrow" aria-hidden="true">→</span>' +
          '<span class="j-d today"><small>Today</small><b>' + fmt(c.comovingGly, 2) + '</b></span>' +
        '</div>' +
        '<p class="j-sub">billion light-years (proper distance then → comoving distance today)</p>' +
        '<span class="j-factor">' + fmt(factor, 1) + '× farther today</span>' +
        '<button type="button" class="j-more" data-goto="today">Why distances differ →</button>' +
      '</li>' +
      '<li class="jcard j-state">' +
        '<span class="j-kicker"><span class="j-num">3</span>Likely state today</span>' +
        '<p class="j-state-text">' + esc(p.estimate) + '</p>' +
        '<div class="j-pills"><span class="badge ' + esc(p.confidence) + '">' + esc(p.confidence) + ' confidence</span>' + basisBadge(p) + '</div>' +
        '<button type="button" class="j-more" data-goto="present">See the reasoning →</button>' +
      '</li>';
    Array.prototype.forEach.call(el('journey').querySelectorAll('[data-goto]'), function (b) {
      b.addEventListener('click', function () {
        setTab(b.dataset.goto);
        document.querySelector('.tabs[aria-label="Object views"]').scrollIntoView({ block: 'start' });
      });
    });
  }

  // ---------- share ----------
  function objectUrl(o) {
    var base = location.href.split('#')[0];
    return base + '#' + o.id;
  }
  function shareText(o, c) {
    return o.name + ': ' + (o.hook || o.summary) + '\n\n' +
      'Its light left ' + fmt(c.lookbackGyr, 2) + ' billion years ago. Today it is ' + fmt(c.comovingGly, 1) +
      ' billion light-years away (' + fmt(1 + o.z, 1) + '× farther than when the light left).\n\n' +
      'Explore it in the Present-Day Explorer:';
  }
  function updateShareLinks(o) {
    var c = PDECosmology.compute(COSMO, o.z);
    el('share-x').href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(shareText(o, c)) +
      '&url=' + encodeURIComponent(objectUrl(o)) + '&hashtags=' + encodeURIComponent('Astronomy,JWST');
  }
  var shareTimer = null;
  function showShareStatus(msg) {
    var s = el('share-status');
    s.textContent = msg;
    s.classList.add('show');
    clearTimeout(shareTimer);
    shareTimer = setTimeout(function () { s.classList.remove('show'); }, 2200);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function copyShare() {
    var o = byId(state.id);
    var c = PDECosmology.compute(COSMO, o.z);
    var text = shareText(o, c) + ' ' + objectUrl(o);
    var done = function () { showShareStatus('Copied!'); };
    var fail = function () { showShareStatus(fallbackCopy(text) ? 'Copied!' : 'Copy failed'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else {
      fail();
    }
  }

  // ---------- panels ----------
  function renderPast(o, c) {
    var facts = o.observed.map(function (f) {
      return '<li><span class="flabel">' + esc(f.label) + '</span>' + esc(f.value) + '<br>' + srcLink(f.source) + '</li>';
    }).join('');
    return '<h3>How we see it (past)</h3>' +
      '<p class="panel-lead">The light we receive today left <strong>' + fmt(c.lookbackGyr, 2) + ' billion years ago</strong>, ' +
      'when the Universe was ' + fmt(c.ageAtEmissionGyr * 1000, 0) + ' million years old (' + fmt(100 * c.ageAtEmissionGyr / AGE, 1) + '% of its present age).</p>' +
      '<dl class="kv">' +
      '<div><dt>Redshift</dt><dd>z = ' + esc(o.zLabel) + '<small>' + esc(o.zKind) + '</small></dd></div>' +
      '<div><dt>Lookback time</dt><dd>' + fmt(c.lookbackGyr, 2) + ' <small>billion years</small></dd></div>' +
      '<div><dt>Age of the Universe at emission</dt><dd>' + ageText(c.ageAtEmissionGyr, true) + '</dd></div>' +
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
    var dEmit = c.properAtEmissionGly;
    var max = Math.max(c.comovingGly, 1);
    function row(label, v, color) {
      return '<div class="ladder-row"><span class="ladder-label">' + label + '</span>' +
        '<span class="ladder-track"><span class="ladder-fill" style="display:block;width:' + (100 * v / max).toFixed(1) + '%;background:' + color + '"></span></span>' +
        '<span class="ladder-val">' + fmt(v, 2) + ' <small>Gly</small></span></div>';
    }
    return '<h3>Where it is today</h3>' +
      '<div class="ladder" role="img" aria-label="Distance comparison: ' + fmt(dEmit, 2) + ' billion light-years when the light left, ' +
        fmt(c.lightTravelGly, 2) + ' light-travel distance, ' + fmt(c.comovingGly, 2) + ' comoving distance today.">' +
        row('When the light left (proper distance)', dEmit, '#ffb067') +
        row('Light-travel distance (c × lookback time)', c.lightTravelGly, '#ffc857') +
        row('Today (comoving distance)', c.comovingGly, '#4fd8ff') +
      '</div>' +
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
      return '<article class="pred">' +
        '<h4>' + esc(p.title) + '</h4>' +
        '<p class="estimate">' + esc(p.estimate) + '</p>' +
        '<dl>' +
        '<dt>Range</dt><dd>' + esc(p.range) + '</dd>' +
        '<dt>Confidence</dt><dd><span class="badge ' + esc(p.confidence) + '">' + esc(p.confidence) + '</span> &nbsp; ' + basisBadge(p) + '</dd>' +
        '<dt>Why</dt><dd>' + esc(p.reasoning) + '</dd>' +
        '</dl>' + srcList(p.sources) + '</article>';
    }).join('');
    return '<h3>What it might be like today</h3>' +
      '<p class="panel-lead">Probabilistic predictions of the state at z = 0. They are not observations: the present state of the object cannot be observed (see the notes on uncertainties).</p>' +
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
    var mobile = svg.clientWidth > 0 && svg.clientWidth < 520;
    var fs = mobile ? 17 : 12;
    var x0 = 40, x1 = 570, y = 66;
    var X = function (t) { return x0 + (x1 - x0) * t / AGE; };
    var tEmit = c.ageAtEmissionGyr;

    var defs = svgEl('defs');
    var grad = svgEl('linearGradient', { id: 'tl-grad', x1: 0, x2: 1, y1: 0, y2: 0 });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ffc857' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#4fd8ff' }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(svgEl('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: '#2a3466', 'stroke-width': 7, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('line', { x1: X(tEmit), y1: y, x2: X(AGE), y2: y, stroke: 'url(#tl-grad)', 'stroke-width': 7, 'stroke-linecap': 'round' }));
    for (var g = 0; g <= 13; g += 1) {
      svg.appendChild(svgEl('line', { x1: X(g), y1: y + 9, x2: X(g), y2: y + 14, stroke: '#5a659c' }));
      if (g % 2 === 1 && g !== 1) svg.appendChild(svgEl('text', { x: X(g), y: y + 29, fill: '#aab3d6', 'font-size': fs, 'text-anchor': 'middle' }, String(g)));
    }
    svg.appendChild(svgEl('text', { x: (x0 + x1) / 2, y: y + 52, fill: '#aab3d6', 'font-size': fs, 'text-anchor': 'middle' }, 'Age of the Universe (billion years)'));

    svg.appendChild(svgEl('circle', { cx: X(0), cy: y, r: 5, fill: '#b79cff' }));
    svg.appendChild(svgEl('text', { x: X(0) - 4, y: y + 29, fill: '#b79cff', 'font-size': fs, 'text-anchor': 'start' }, 'Big Bang'));
    svg.appendChild(svgEl('circle', { cx: X(tEmit), cy: y, r: 9, fill: '#ffc857', stroke: '#fff', 'stroke-width': 1.5 }));
    var anchor = X(tEmit) > 400 ? 'end' : 'middle';
    var lx = X(tEmit) + (anchor === 'end' ? 10 : 0);
    var lt = svgEl('text', { x: lx, y: y - 18, fill: '#ffc857', 'font-size': fs + 1, 'font-weight': 600, 'text-anchor': anchor }, 'Light left · ' + o.shortName);
    svg.appendChild(lt);
    var lb = lt.getBBox();
    if (lb.x < 2) lt.setAttribute('x', (lx + (2 - lb.x)).toFixed(1));
    svg.appendChild(svgEl('circle', { cx: X(AGE), cy: y, r: 9, fill: '#4fd8ff', stroke: '#fff', 'stroke-width': 1.5 }));
    svg.appendChild(svgEl('text', { x: X(AGE) + 8, y: y - 18, fill: '#4fd8ff', 'font-size': fs + 1, 'font-weight': 600, 'text-anchor': 'end' }, 'Today (' + fmt(AGE, 2) + ')'));

    el('timeline-desc').textContent = 'Timeline: the light of ' + o.name + ' left when the Universe was ' +
      fmt(tEmit * 1000, 0) + ' million years old, ' + fmt(c.lookbackGyr, 2) + ' billion years ago; today the Universe is ' + fmt(AGE, 2) + ' billion years old.';
  }

  function renderDistBars(o, c) {
    var svg = el('distbars');
    svg.innerHTML = '';
    var mobile = svg.clientWidth > 0 && svg.clientWidth < 520;
    var fs = mobile ? 17 : 13;
    var x0 = mobile ? 200 : 190, x1 = 520;
    var max = 35;
    var W = function (v) { return (x1 - x0) * v / max; };
    var rows = [
      { label: 'Light travel', v: c.lightTravelGly, color: '#ffc857' },
      { label: 'Comoving today', v: c.comovingGly, color: '#4fd8ff' }
    ];
    rows.forEach(function (r, i) {
      var y = 22 + i * 42;
      svg.appendChild(svgEl('text', { x: x0 - 10, y: y + 17, fill: '#eef1ff', 'font-size': fs, 'text-anchor': 'end' }, r.label));
      svg.appendChild(svgEl('rect', { x: x0, y: y, width: x1 - x0, height: 24, rx: 6, fill: '#151c3d' }));
      svg.appendChild(svgEl('rect', { x: x0, y: y, width: Math.max(2, W(r.v)), height: 24, rx: 6, fill: r.color }));
      svg.appendChild(svgEl('text', { x: x0 + W(r.v) + 6, y: y + 17, fill: '#eef1ff', 'font-size': fs - 1, 'font-weight': 600 }, fmt(r.v, 1)));
    });
    for (var t = 0; t <= max; t += 10) {
      var xx = x0 + W(t);
      svg.appendChild(svgEl('line', { x1: xx, y1: 104, x2: xx, y2: 109, stroke: '#5a659c' }));
      svg.appendChild(svgEl('text', { x: xx, y: 123, fill: '#aab3d6', 'font-size': fs - 1, 'text-anchor': 'middle' }, String(t)));
    }
    svg.appendChild(svgEl('text', { x: x1, y: 14, fill: '#aab3d6', 'font-size': fs - 1, 'text-anchor': 'end' }, 'billion light-years'));
    el('distbars-desc').textContent = 'Comparison for ' + o.name + ': light-travel distance ' + fmt(c.lightTravelGly, 2) +
      ' billion light-years, comoving distance today ' + fmt(c.comovingGly, 2) + ' billion light-years.';
  }

  // ---------- overview table + mobile cards ----------
  var sortState = { key: 'z', dir: 'asc' };
  function overviewRows() {
    var rows = OBJECTS.map(function (o) {
      var c = PDECosmology.compute(COSMO, o.z);
      return { o: o, c: c, name: o.name, z: o.z, lookback: c.lookbackGyr, comoving: c.comovingGly };
    });
    var k = sortState.key, dir = sortState.dir === 'desc' ? -1 : 1;
    rows.sort(function (a, b) {
      if (k === 'name') return dir * a.name.localeCompare(b.name);
      return dir * (a[k] - b[k]);
    });
    return rows;
  }
  function renderOverview() {
    var rows = overviewRows();
    var tb = document.querySelector('#overview-table tbody');
    tb.innerHTML = rows.map(function (r) {
      var o = r.o, c = r.c, p = o.predictions[0];
      return '<tr><td><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button></td>' +
        '<td>' + esc(o.zLabel) + '</td><td>' + esc(o.type) + '</td>' +
        '<td>' + fmt(c.lookbackGyr, 2) + '</td><td>' + fmt(c.comovingGly, 2) + '</td>' +
        '<td>' + esc(p.estimate) + (p.basis !== 'literature' ? ' <span class="badge proto">prototype estimate</span>' : '') + '</td>' +
        '<td><span class="badge ' + esc(p.confidence) + '">' + esc(p.confidence) + '</span></td></tr>';
    }).join('');
    var cards = el('overview-cards');
    cards.innerHTML = rows.map(function (r) {
      var o = r.o, c = r.c, p = o.predictions[0];
      return '<li class="ocard">' +
        '<div class="ocard-top"><button class="linklike" data-id="' + o.id + '">' + esc(o.name) + '</button><span class="z-pill" style="color:' + zColor(o.z) + ';border-color:' + zColor(o.z) + '">z = ' + esc(o.zLabel) + '</span></div>' +
        '<p class="hook">' + esc(o.hook || '') + '</p>' +
        '<div class="ocard-grid">' +
          '<div><small>Lookback</small><b>' + fmt(c.lookbackGyr, 2) + '</b> <small>Gyr ago</small></div>' +
          '<div><small>Today</small><b>' + fmt(c.comovingGly, 2) + '</b> <small>Gly</small></div>' +
          '<div><small>Expansion</small><b>' + fmt(1 + o.z, 1) + '×</b> <small>farther</small></div>' +
        '</div>' +
        '<p class="pred-line"><strong>Likely today:</strong> ' + esc(p.estimate) + '</p>' +
        '<div class="pills"><span class="badge ' + esc(p.confidence) + '">' + esc(p.confidence) + ' confidence</span>' + basisBadge(p) + '</div>' +
        '</li>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#overview-table button[data-id], #overview-cards button[data-id]'), function (b) {
      b.addEventListener('click', function () { openObject(b.dataset.id); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sort-btn'), function (b) {
      if (b.dataset.sort === sortState.key) b.setAttribute('data-dir', sortState.dir); else b.removeAttribute('data-dir');
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.sort-btn'), function (b) {
    b.addEventListener('click', function () {
      var k = b.dataset.sort;
      if (sortState.key === k) sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
      else { sortState.key = k; sortState.dir = 'asc'; }
      renderOverview();
    });
  });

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
    if (h === '#explorer') { state.view = 'explorer'; return; }
    m = /^#([\w-]+)(?:\/(past|today|present))?$/.exec(h);
    if (m && byId(m[1])) { state.view = 'explorer'; state.id = m[1]; if (m[2]) state.tab = m[2]; }
  }

  function applyView() {
    var isMap = state.view === 'map';
    el('explorer-view').hidden = isMap;
    el('map-view').hidden = !isMap;
    el('view-explorer').setAttribute('aria-pressed', String(!isMap));
    el('view-map').setAttribute('aria-pressed', String(isMap));
    document.body.classList.toggle('is-map', isMap);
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
    el('detail').scrollIntoView({ block: 'start' });
  }

  function render() {
    var o = byId(state.id);
    var c = PDECosmology.compute(COSMO, o.z);
    renderHero(o, c);
    renderJourney(o, c);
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
  el('view-map').addEventListener('click', function () { state.view = 'map'; render(); el('map-view').scrollIntoView({ block: 'start' }); });
  el('brand-link').addEventListener('click', function (e) { e.preventDefault(); state.view = 'explorer'; render(); window.scrollTo({ top: 0 }); });
  el('hero-explore').addEventListener('click', function () {
    state.view = 'explorer'; render();
    el('catalog').scrollIntoView({ block: 'start' });
  });
  el('hero-expand').addEventListener('click', function () {
    state.view = 'map'; state.map = 'distance'; render();
    el('map-view').scrollIntoView({ block: 'start' });
    if (window.PDEMap) window.PDEMap.playExpansion(true);
  });
  el('share-btn').addEventListener('click', copyShare);

  var resizeTimer = null, lastMobile = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var m = el('timeline').clientWidth < 520;
      if (m !== lastMobile) { lastMobile = m; var o = byId(state.id), c = PDECosmology.compute(COSMO, o.z); renderTimeline(o, c); renderDistBars(o, c); }
    }, 150);
  });

  // ---------- starfield ----------
  (function starfield() {
    var cv = el('starfield');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var stars = [], W = 0, H = 0, dpr = 1, raf = null, t0 = performance.now();
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var n = Math.round(Math.min(260, W * H / 6500));
      stars = [];
      var seed = 1234567;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var i = 0; i < n; i++) {
        stars.push({ x: rnd() * W, y: rnd() * H, r: 0.4 + rnd() * 1.1, a: 0.25 + rnd() * 0.6, p: rnd() * Math.PI * 2, s: 0.3 + rnd() * 0.8,
          c: rnd() < 0.12 ? '190,215,255' : (rnd() < 0.1 ? '255,226,170' : '255,255,255') });
      }
      draw(0);
    }
    function draw(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(s.p + t * 0.0006 * s.s);
        var drift = reduceMotion ? 0 : (t * 0.000004 * s.s * H) % H;
        var y = (s.y + drift) % H;
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = 'rgb(' + s.c + ')';
        ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function loop(ts) { draw(ts - t0); raf = requestAnimationFrame(loop); }
    resize();
    window.addEventListener('resize', resize);
    if (!reduceMotion) raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', function () {
      if (reduceMotion) return;
      if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
      else if (!raf) raf = requestAnimationFrame(loop);
    });
  })();

  readHash();
  initTabs();
  renderOverview();
  render();
  lastMobile = el('timeline').clientWidth < 520;
  window.addEventListener('hashchange', function () { readHash(); render(); });

  // exposed for the map module and automated tests
  window.PDE_APP = {
    objects: OBJECTS, cosmology: COSMO, sources: SOURCES, state: state,
    fmt: fmt, esc: esc, zColor: zColor, byId: byId, openObject: openObject,
    setMap: function (m) { state.view = 'map'; state.map = m; updateHash(); },
    updateHash: updateHash
  };
})();
