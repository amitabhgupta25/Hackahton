(function () {
  'use strict';

  var FIELDS = [
    { id: 'goal',  label: "Goal, in today's money (₹)", min: 10000, max: 1000000000, step: 10000, def: 2500000, slider: false, echo: true },
    { id: 'years', label: 'Years until you need it',    min: 1,     max: 30,         step: 1,     def: 10,      slider: true },
    { id: 'ret',   label: 'Expected return a year (%)', min: 1,     max: 20,         step: 0.5,   def: 12,      slider: true },
    { id: 'infl',  label: 'Expected inflation a year (%)', min: 0,  max: 12,         step: 0.5,   def: 6,       slider: true },
    { id: 'saved', label: 'Already saved for this (₹)', min: 0,     max: 1000000000, step: 5000,  def: 0,       slider: false, echo: true },
    { id: 'step',  label: 'Raise your SIP every year by (%)', min: 0, max: 20,       step: 1,     def: 0,       slider: true }
  ];

  var PRESETS = [
    { name: 'Emergency fund', goal: 300000,   years: 3 },
    { name: 'Wedding',        goal: 1500000,  years: 8 },
    { name: 'Home down payment', goal: 2500000, years: 10 },
    { name: 'Retirement',     goal: 100000000, years: 25 }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var inputs = {};
  var ranges = {};
  var echoes = {};
  var presetButtons = [];

  // ---------- formatting ----------
  function inr(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }
  function trim(x) { return String(parseFloat(x.toFixed(2))); }
  function short(n) {
    if (n >= 1e7) return '₹' + trim(n / 1e7) + ' Cr';
    if (n >= 1e5) return '₹' + trim(n / 1e5) + ' L';
    return inr(n);
  }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  // ---------- build the form ----------
  function buildForm() {
    var host = $('fields');
    FIELDS.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'field';

      var label = document.createElement('label');
      label.htmlFor = 'in-' + f.id;
      label.textContent = f.label;
      wrap.appendChild(label);

      var row = document.createElement('div');
      row.className = 'row';

      var num = document.createElement('input');
      num.type = 'number';
      num.id = 'in-' + f.id;
      num.inputMode = 'decimal';
      num.min = f.min;
      num.max = f.max;
      num.step = f.step;
      num.value = f.def;
      row.appendChild(num);
      inputs[f.id] = num;

      if (f.slider) {
        var range = document.createElement('input');
        range.type = 'range';
        range.min = f.min;
        range.max = f.max;
        range.step = f.step;
        range.value = f.def;
        range.setAttribute('aria-label', f.label + ' slider');
        range.addEventListener('input', function () {
          num.value = range.value;
          clearPreset();
          render();
        });
        row.appendChild(range);
        ranges[f.id] = range;
      }
      wrap.appendChild(row);

      if (f.echo) {
        var echo = document.createElement('p');
        echo.className = 'echo';
        echo.id = 'echo-' + f.id;
        wrap.appendChild(echo);
        echoes[f.id] = echo;
      }

      num.addEventListener('input', function () {
        if (ranges[f.id]) ranges[f.id].value = num.value;
        clearPreset();
        render();
      });
      num.addEventListener('change', function () {
        num.value = read()[f.id]; // snap to the allowed range
        if (ranges[f.id]) ranges[f.id].value = num.value;
        render();
      });

      host.appendChild(wrap);
    });

    var pHost = $('presets');
    PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.name;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        setValue('goal', p.goal);
        setValue('years', p.years);
        presetButtons.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        render();
      });
      pHost.appendChild(b);
      presetButtons.push(b);
    });
    presetButtons[2].setAttribute('aria-pressed', 'true');
  }

  function clearPreset() {
    presetButtons.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
  }

  function setValue(id, v) {
    inputs[id].value = v;
    if (ranges[id]) ranges[id].value = v;
  }

  // Read every field, fall back to the default when empty, clamp to the allowed range.
  function read() {
    var out = {};
    FIELDS.forEach(function (f) {
      var v = parseFloat(inputs[f.id].value);
      if (!isFinite(v)) v = f.def;
      v = Math.min(f.max, Math.max(f.min, v));
      out[f.id] = v;
    });
    out.years = Math.round(out.years);
    return out;
  }

  // ---------- chart ----------
  var NICE = [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10];
  function niceMax(v) {
    var mag = Math.pow(10, Math.floor(Math.log10(v)));
    for (var i = 0; i < NICE.length; i++) {
      if (NICE[i] * mag >= v) return NICE[i] * mag;
    }
    return 10 * mag;
  }

  function drawChart(rows, years) {
    // Size the drawing to its container so labels stay readable on phones.
    var W = Math.max(300, Math.round($('chart').parentNode.clientWidth || 640));
    var H = W < 520 ? 270 : 320;
    $('chart').setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var m = { l: 62, r: 18, t: 14, b: 34 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var top = 0;
    rows.forEach(function (r) { top = Math.max(top, r.corpus, r.invested, r.goalCost); });
    var yMax = niceMax(top * 1.02);
    var x = function (yr) { return m.l + (yr / years) * iw; };
    var y = function (v) { return m.t + ih - (v / yMax) * ih; };

    var svg = '';
    for (var i = 0; i <= 4; i++) {
      var val = (yMax / 4) * i, py = y(val);
      svg += '<line class="grid-line" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + py + '" y2="' + py + '"/>';
      svg += '<text x="' + (m.l - 8) + '" y="' + (py + 4) + '" text-anchor="end">' + (val === 0 ? '₹0' : short(val)) + '</text>';
    }
    var every = years <= 6 ? 1 : years <= 12 ? 2 : 5;
    for (var yr = 0; yr <= years; yr += every) {
      svg += '<text x="' + x(yr) + '" y="' + (H - 10) + '" text-anchor="middle">' + (yr === 0 ? 'Now' : 'Yr ' + yr) + '</text>';
    }
    if (years % every !== 0) {
      svg += '<text x="' + x(years) + '" y="' + (H - 10) + '" text-anchor="middle">Yr ' + years + '</text>';
    }

    function path(key) {
      return rows.map(function (r, i) { return (i ? 'L' : 'M') + x(r.year).toFixed(1) + ' ' + y(r[key]).toFixed(1); }).join(' ');
    }
    svg += '<path d="' + path('goalCost') + '" fill="none" stroke="#b86c00" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>';
    svg += '<path d="' + path('invested') + '" fill="none" stroke="#8794a8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
    svg += '<path d="' + path('corpus') + '" fill="none" stroke="#2346d4" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>';
    var last = rows[rows.length - 1];
    svg += '<circle cx="' + x(last.year) + '" cy="' + y(last.corpus) + '" r="5" fill="#2346d4" stroke="#fff" stroke-width="2"/>';
    $('chart').innerHTML = svg;
  }

  // ---------- render ----------
  function render() {
    var s = read();
    if (echoes.goal) echoes.goal.textContent = '= ' + short(s.goal);
    if (echoes.saved) echoes.saved.textContent = s.saved > 0 ? '= ' + short(s.saved) : 'Leave at 0 if you are starting from scratch.';

    var p = Planner.plan(s);
    var rows = Planner.schedule(s, p.sip);
    var last = rows[rows.length - 1];
    var yrs = plural(s.years, 'year');

    // headline
    $('headline').textContent = short(s.goal) + ' today will cost ' + short(p.target) + ' in ' + yrs + '.';
    $('subline').textContent = p.sip > 0
      ? 'Inflation at ' + trim(s.infl) + '% a year adds ' + short(p.target - s.goal) + ' to the price. Here is what it takes to be ready.'
      : 'Your existing savings already grow past that price, so you do not need a SIP for this goal.';

    // answer card
    if (p.sip > 0) {
      $('answer-label').textContent = 'Start a monthly SIP of';
      $('sip').textContent = inr(p.sip);
      $('sip-note').textContent = s.step > 0
        ? 'Raise it by ' + trim(s.step) + '% each year for ' + yrs + '.'
        : 'Keep it going for ' + yrs + '.';
    } else {
      $('answer-label').textContent = 'Monthly SIP needed';
      $('sip').textContent = '₹0';
      $('sip-note').textContent = 'Your ' + short(s.saved) + ' already covers it.';
    }
    var invested = p.invested;
    var growth = Math.max(0, last.corpus - invested);
    var total = invested + growth;
    $('f-invested').textContent = short(invested);
    $('f-growth').textContent = short(growth);
    $('f-corpus').textContent = short(last.corpus);
    var pct = total > 0 ? (invested / total) * 100 : 100;
    $('split').innerHTML = '<span class="put" style="width:' + pct.toFixed(2) + '%"></span><span class="grow" style="width:' + (100 - pct).toFixed(2) + '%"></span>';
    $('split').setAttribute('aria-label', 'Of your final ' + short(last.corpus) + ', ' + Math.round(pct) + '% is money you put in and ' + Math.round(100 - pct) + '% is growth.');

    // chart
    drawChart(rows, s.years);
    $('chart-desc').textContent = 'Your corpus grows from ' + short(rows[0].corpus) + ' to ' + short(last.corpus) +
      ' while the goal price rises from ' + short(s.goal) + ' to ' + short(last.goalCost) + ' over ' + yrs + '.';
    $('year-rows').innerHTML = rows.map(function (r) {
      return '<tr><td>' + (r.year === 0 ? 'Now' : 'Year ' + r.year) + '</td><td>' + inr(r.invested) + '</td><td>' + inr(r.corpus) + '</td><td>' + inr(r.goalCost) + '</td></tr>';
    }).join('');

    // delay table
    var maxDelay = Math.min(3, s.years - 1);
    var dt = Planner.delayTable(s, maxDelay);
    var labels = ['Today', 'In 1 year', 'In 2 years', 'In 3 years'];
    $('delay-rows').innerHTML = dt.map(function (r) {
      var extra = r.delay === 0 ? '–' : '<span class="worse">+' + inr(r.extra) + ' (+' + Math.round(r.extraPct) + '%)</span>';
      return '<tr' + (r.delay === 0 ? ' class="now"' : '') + '><td>' + labels[r.delay] + '</td><td>' + inr(r.sip) + '</td><td>' + extra + '</td></tr>';
    }).join('');
    var lastDelay = dt[dt.length - 1];
    if (p.sip === 0) {
      $('delay-lead').textContent = 'Your savings already cover this goal, so waiting costs nothing here.';
    } else if (dt.length > 1) {
      $('delay-lead').innerHTML = 'The goal date does not move. Starting ' + (lastDelay.delay === 1 ? '1 year' : lastDelay.delay + ' years') +
        ' later means <strong>' + inr(lastDelay.extra) + ' more every month</strong>, or ' + Math.round(lastDelay.extraPct) + '% higher.';
    } else {
      $('delay-lead').textContent = 'With only one year to go there is no room to compare start dates.';
    }
  }

  buildForm();
  setValue('goal', PRESETS[2].goal);
  setValue('years', PRESETS[2].years);
  render();

  var lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth !== lastWidth) { lastWidth = window.innerWidth; render(); }
  });
})();
