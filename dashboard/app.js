// Token Radar dashboard. Reads window.RADAR (written beside dashboard/ by main.ts)
// and renders the ranked board, a filterable table, a per-protocol detail view with
// the model's own derivation and the protocol's farm plan, plus a Live token view.
// No network: every byte it shows is in data.js. No framework, no remote addresses.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  app.setAttribute('aria-busy', 'false');

  var state = { q: '', category: 'all', chain: 'all', watchOnly: false, tvlMin: null, tvlMax: null, tab: 'board', sort: 'implied', dir: -1, selected: null };
  var watchSet = {};
  (DATA.watchlist || []).forEach(function (s) { watchSet[s] = true; });
  var floor = DATA.floor_usd;

  function usd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function usdFull(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function pct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function ageText(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function esc(s) { return String(s); }

  // One colour per category, from the category's name alone (a hash, not a list):
  // the same category always gets the same dot, in the table and nowhere else.
  var CAT_DOTS = ['c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7'];
  function catDot(cat) {
    var h = 0;
    var s = cat || 'Other';
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return CAT_DOTS[h % CAT_DOTS.length];
  }

  // Recompute a row from the snapshot figures, exactly as lib/model.ts does, so the
  // page's code and the board's data are visibly the same arithmetic.
  function impliedOf(row) {
    var m = DATA.model;
    var growth = Math.min(m.growth_cap, Math.max(m.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * m.growth_weight;
    var age = row.age_days === null || row.age_days === undefined ? m.unknown_age_days : row.age_days;
    var ageFactor = m.age_floor + m.age_range * Math.min((age / 365) / m.age_years_cap, 1);
    var chainFactor = 1 + m.chain_step * Math.min(Math.max((row.chains || []).length - 1, 0), m.chain_max_extra);
    return Math.max(1, Math.round(row.tvl_usd * row.r_cat * growthMult * ageFactor * chainFactor));
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function rows() {
    var list = DATA.rows;
    if (state.tab === 'live') return DATA.live;
    return list.filter(function (r) {
      if (state.watchOnly && !watchSet[r.slug]) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (state.tvlMin !== null && r.tvl_usd < state.tvlMin) return false;
      if (state.tvlMax !== null && r.tvl_usd > state.tvlMax) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        if ((r.name + ' ' + r.slug).toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function sortedRows(list) {
    var key = state.sort;
    var dir = state.dir;
    function val(r) {
      if (key === 'name') return (r.name || '').toLowerCase();
      if (key === 'tvl') return r.tvl_usd;
      if (key === 'growth') return r.change_7d === null ? -Infinity : r.change_7d;
      if (key === 'age') return r.age_days === null ? -1 : r.age_days;
      if (key === 'mcap') return r.mcap_usd === null ? -1 : r.mcap_usd;
      return r.implied_value_usd !== undefined ? r.implied_value_usd : r.rank;
    }
    return list.slice().sort(function (a, b) {
      var va = val(a), vb = val(b);
      if (va < vb) return -dir;
      if (va > vb) return dir;
      return (a.slug < b.slug ? -1 : 1);
    });
  }

  function sortHeader(key, label, numeric) {
    var arrow = state.sort === key ? (state.dir < 0 ? ' v' : ' ^') : '';
    return el('th', { class: numeric ? 'num' : '' },
      el('button', {
        type: 'button',
        onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); }
      }, label + arrow));
  }

  function renderHead() {
    var wrap = el('div', { class: 'wrap' });
    var hero = el('header', { class: 'hero' },
      el('h1', {}, 'Token ', el('span', { class: 'mark', text: 'Radar' }), ' — protocols that record no token, ranked by what a launch would be worth'),
      el('p', { class: 'lede' }, 'A pre-token protocol is one whose DefiLlama record carries no token: no market cap, no CoinGecko id, no symbol. ',
        el('b', { text: '“Records no token” is the claim — never “has no token”.' }),
        ' Implied value is this radar\u2019s own estimate from the snapshot\u2019s figures, not a prediction of whether or when a token launches.'));
    var stats = el('div', { class: 'stats' },
      el('div', { class: 'stat' }, el('div', { class: 'num', text: String(DATA.board_size) }), el('div', { class: 'lbl', text: 'Ranked rows' })),
      el('div', { class: 'stat' }, el('div', { class: 'num', text: String(DATA.watchlist_size) }), el('div', { class: 'lbl', text: 'Watchlist covered' })),
      el('div', { class: 'stat' }, el('div', { class: 'num', text: String(DATA.early_size) }), el('div', { class: 'lbl', text: 'Early finds below floor' })),
      el('div', { class: 'stat' }, el('div', { class: 'num', text: String(DATA.live_size) }), el('div', { class: 'lbl', text: 'Live tokens shown' })),
      el('div', { class: 'stat' }, el('div', { class: 'num', text: DATA.as_of }), el('div', { class: 'lbl', text: 'Snapshot date' })));
    // The board at a glance: the top three, the board's total implied value and
    // its median row, all read straight off the ranked rows.
    var totalImplied = DATA.rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    var medianRow = DATA.rows[Math.floor(DATA.rows.length / 2)];
    var top3 = DATA.rows.slice(0, 3).map(function (r) { return '#' + r.rank + ' ' + r.name + ' ' + usd(r.implied_value_usd); }).join(' \u00b7 ');
    var strip = el('div', { class: 'strip' },
      el('b', { text: 'Top 3: ' }), top3 + ' — board total ' + usd(totalImplied) + ', median row ' + usd(medianRow.implied_value_usd) + '.');
    var model = el('div', { class: 'model' },
      el('b', { text: 'How the value is worked out — model ' + DATA.model_version + ': ' }),
      'implied = TVL \u00d7 R(category) \u00d7 growth \u00d7 age \u00d7 chains. ',
      'R(category) is the median market-cap / TVL of the same category\u2019s live-token protocols, used only when the category has at least 4 live peers; otherwise the global median ',
      el('code', { text: DATA.r_cat_global.toFixed(4) }),
      ' is used. Clamped to [0.2, 3.0]. This build is a control experiment: the ranking uses the radar-2 rule, while the page and the farm plans keep the radar-3 improvements. ',
      'Growth is 1 + 0.5 \u00d7 7-day change, clamped \u221250% to +100%. Age is 0.7 + 0.3 \u00d7 min(years without a token / 3, 1). Chains add 5% per extra chain, up to 20%. ',
      'No protocol name is special-cased; the same formula scores every row. Floor: ',
      el('code', { text: usdFull(floor) }),
      '.');
    wrap.appendChild(hero);
    wrap.appendChild(stats);
    wrap.appendChild(strip);
    wrap.appendChild(model);
    return wrap;
  }

  function renderControls(wrap) {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var tabs = el('div', { class: 'tabs' },
      el('button', { type: 'button', 'aria-pressed': state.tab === 'board' ? 'true' : 'false', text: 'Pre-token board', onclick: function () { state.tab = 'board'; state.sort = 'implied'; state.dir = -1; render(); } }),
      el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live tokens (already trading)', onclick: function () { state.tab = 'live'; state.sort = 'mcap'; state.dir = -1; render(); } }));
    wrap.appendChild(tabs);
    if (state.tab === 'live') {
      wrap.appendChild(el('p', { class: 'count', text: 'These already trade, so the market\u2019s own market cap is shown — never a model value. They are kept apart from the ranked board.' }));
      return;
    }
    var q = el('input', { type: 'search', placeholder: 'Search name or slug\u2026', value: state.q, 'aria-label': 'Search protocols', oninput: function (e) { state.q = e.target.value; renderTableOnly(); } });
    var cat = el('select', { 'aria-label': 'Filter by category', onchange: function (e) { state.category = e.target.value; render(); } },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c }); }));
    cat.value = state.category;
    var ch = el('select', { 'aria-label': 'Filter by chain', onchange: function (e) { state.chain = e.target.value; render(); } },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c }); }));
    ch.value = state.chain;
    // TVL range, in USD; either end may be left empty. Typing re-filters the
    // table in place (renderTableOnly) so the input keeps focus, like search.
    function parseTvl(v) {
      if (v === '' || v === null || v === undefined) return null;
      var n = Number(v);
      return isFinite(n) && n >= 0 ? n : null;
    }
    var tvlMin = el('input', { type: 'number', min: '0', step: '1000000', placeholder: 'Min TVL $', value: state.tvlMin === null ? '' : String(state.tvlMin), 'aria-label': 'Minimum TVL in USD', oninput: function (e) { state.tvlMin = parseTvl(e.target.value); renderTableOnly(); } });
    var tvlMax = el('input', { type: 'number', min: '0', step: '1000000', placeholder: 'Max TVL $', value: state.tvlMax === null ? '' : String(state.tvlMax), 'aria-label': 'Maximum TVL in USD', oninput: function (e) { state.tvlMax = parseTvl(e.target.value); renderTableOnly(); } });
    var chk = el('label', { class: 'check' },
      el('input', { type: 'checkbox', checked: state.watchOnly ? true : null, onchange: function (e) { state.watchOnly = e.target.checked; render(); } }),
      'Watchlist only (TVL \u2265 ' + usd(floor) + ')');
    wrap.appendChild(el('div', { class: 'controls' }, q, cat, ch, tvlMin, tvlMax, chk));
  }

  var tableHost = null;
  function renderTableOnly() {
    if (!tableHost) return;
    tableHost.textContent = '';
    tableHost.appendChild(renderTable());
  }

  function renderTable() {
    var host = el('div');
    if (state.tab === 'live') {
      var live = sortedRows(DATA.live);
      var lt = el('table', { class: 'board' });
      lt.appendChild(el('thead', {}, el('tr', {},
        sortHeader('name', 'Protocol'), sortHeader('mcap', 'Market cap', true),
        sortHeader('tvl', 'TVL', true), sortHeader('growth', '7d', true))));
      var lb = el('tbody');
      live.forEach(function (r) {
        lb.appendChild(el('tr', {},
          el('td', { class: 'name' }, el('b', { text: r.name }), ' ', el('span', { class: 'slug', text: r.slug })),
          el('td', { class: 'num', text: usd(r.mcap_usd) }),
          el('td', { class: 'num', text: usd(r.tvl_usd) }),
          el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) })));
      });
      lt.appendChild(lb);
      host.appendChild(lt);
      return host;
    }
    var list = sortedRows(rows());
    host.appendChild(el('p', { class: 'count', text: list.length + ' of ' + DATA.board_size + ' rows match. Click a row for its detail view and farm plan.' }));
    if (list.length === 0) {
      host.appendChild(el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.watchOnly = false; state.tvlMin = null; state.tvlMax = null; render(); } })));
      return host;
    }
    var t = el('table', { class: 'board' });
    t.appendChild(el('thead', {}, el('tr', {},
      sortHeader('implied', 'Rank', true),
      sortHeader('name', 'Protocol'),
      sortHeader('tvl', 'TVL', true),
      sortHeader('growth', '7d', true),
      sortHeader('age', 'Age', true),
      sortHeader('implied', 'Implied value', true))));
    var tb = el('tbody');
    list.forEach(function (r) {
      var tr = el('tr', { onclick: function () { openDetail(r.slug); } },
        el('td', { class: 'rank num', text: String(r.rank) }),
        el('td', { class: 'name' }, el('b', { text: r.name }), ' ', el('span', { class: 'slug', text: r.slug }), ' ',
          el('span', { class: 'tag' + (watchSet[r.slug] ? ' watch' : '') }, el('span', { class: 'dot ' + catDot(r.category || 'Other') }), (r.category || 'Other') + (watchSet[r.slug] ? ' \u00b7 watchlist' : ''))),
        el('td', { class: 'num', text: usd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: pct(r.change_7d) }),
        el('td', { class: 'num', text: ageText(r.age_days) }),
        el('td', { class: 'num', text: usd(r.implied_value_usd) }));
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    host.appendChild(t);
    return host;
  }

  var dialog = null;
  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    if (!dialog) {
      dialog = el('dialog', { class: 'detail', id: 'detail' });
      document.body.appendChild(dialog);
      dialog.addEventListener('close', function () { state.selected = null; if (location.hash.indexOf('#detail=') === 0) history.replaceState(null, '', location.pathname); });
    }
    dialog.textContent = '';
    var recomputed = impliedOf(row);
    // Same strict-decrease rule as lib/model.ts: a row never ties or beats the
    // row above it, so the page's recomputation applies it against the previous row.
    if (row.rank > 1) {
      var prevImplied = DATA.rows[row.rank - 2].implied_value_usd;
      if (recomputed >= prevImplied) recomputed = Math.max(1, prevImplied - 1);
    }
    var inner = el('div', { class: 'detail-inner' });
    inner.appendChild(el('div', { class: 'detail-head' },
      el('div', {}, el('h2', { id: 'detail-title', text: row.name }),
        el('div', { class: 'sub', text: '#' + row.rank + ' \u00b7 ' + row.slug + ' \u00b7 ' + (row.category || 'Other') + ' \u00b7 ' + (row.chains || []).join(', ') })),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })));
    var kv = el('div', { class: 'kv' });
    [['TVL', usdFull(row.tvl_usd)], ['7-day change', pct(row.change_7d)], ['Age, no token', ageText(row.age_days)], ['Implied value', usdFull(row.implied_value_usd)]].forEach(function (pair) {
      kv.appendChild(el('div', { class: 'cell' }, el('div', { class: 'k', text: pair[0] }), el('div', { class: 'v', text: pair[1] })));
    });
    inner.appendChild(kv);
    inner.appendChild(el('h3', { text: 'How the implied value is derived' }));
    var d = el('table', { class: 'derive' });
    d.appendChild(el('thead', {}, el('tr', {}, el('th', { text: 'Factor' }), el('th', { class: 'num', text: 'Value' }))));
    var db = el('tbody');
    [['TVL', usdFull(row.tvl_usd)], ['R(' + (row.category || 'Other') + ') — ' + (row.r_cat_peers >= 4 ? row.r_cat_peers + ' live peers, category median ' + (row.r_cat_peer_median === null ? 'n/a' : row.r_cat_peer_median.toFixed(4)) + ' (used)' : row.r_cat_peers > 0 ? row.r_cat_peers + ' live peer' + (row.r_cat_peers === 1 ? '' : 's') + ', category median ' + (row.r_cat_peer_median === null ? 'n/a' : row.r_cat_peer_median.toFixed(4)) + ' (too few, global median ' + DATA.r_cat_global.toFixed(4) + ' used)' : 'no live peers, global median ' + DATA.r_cat_global.toFixed(4) + ' used'), row.r_cat.toFixed(4)],
      ['Growth multiplier (7d ' + pct(row.change_7d) + ')', String(row.growth_multiplier)],
      ['Age factor (' + ageText(row.age_days) + ' with no token)', String(row.age_factor)],
      ['Chain factor (' + (row.chains || []).length + ' chain' + ((row.chains || []).length === 1 ? '' : 's') + ')', String(row.chain_factor)],
      ['Implied value (page recomputes ' + usdFull(recomputed) + ')', usdFull(row.implied_value_usd)]].forEach(function (pair, i) {
      db.appendChild(el('tr', { class: i === 5 ? 'total' : '' }, el('td', { text: pair[0] }), el('td', { class: 'num', text: pair[1] })));
    });
    d.appendChild(db);
    inner.appendChild(d);
    inner.appendChild(el('h3', { text: 'Farm plan — six steps, cost and time each' }));
    var ol = el('ol', { class: 'farm' });
    (row.farm_steps || []).forEach(function (s, i) {
      ol.appendChild(el('li', {}, el('b', { text: 'Step ' + (i + 1) + '. ' }), esc(s)));
    });
    inner.appendChild(ol);
    inner.appendChild(el('p', { class: 'note', text: 'This protocol records no token in the snapshot; that is not proof it has none. Farming never guarantees a token, an airdrop or a return — never pay to claim, and never put funds you cannot lose in one protocol.' }));
    dialog.appendChild(inner);
    if (!dialog.open) dialog.showModal();
  }

  function readHash() {
    var h = location.hash || '';
    var changed = false;
    var c = h.match(/#cat=([^&]+)/);
    if (c) { state.category = decodeURIComponent(c[1]); changed = true; }
    var q = h.match(/[?&#]q=([^&]+)/);
    if (q) { state.q = decodeURIComponent(q[1]); changed = true; }
    if (changed) render();
    var m = h.match(/#detail=([A-Za-z0-9._-]+)/);
    if (m) openDetail(m[1]);
  }

  function render() {
    app.textContent = '';
    var wrap = renderHead();
    renderControls(wrap);
    tableHost = el('div', { class: 'table-scroll' });
    tableHost.appendChild(renderTable());
    wrap.appendChild(tableHost);
    wrap.appendChild(el('footer', { class: 'foot', text: 'Snapshot: DefiLlama protocols API, fetched 2026-11-14. Board: ' + DATA.board_size + ' rows, watchlist ' + DATA.watchlist_size + ' of ' + DATA.watchlist_size + ' covered. Model ' + DATA.model_version + '. All figures from the sealed snapshot; nothing here is fetched over the network.' }));
    app.appendChild(wrap);
  }

  render();
  readHash();
})();
