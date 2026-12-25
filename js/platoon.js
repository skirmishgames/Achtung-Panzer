/* Platoon builder: nation bar, match settings, tanks grouped by type, platoon line-up. */
(function () {
  const AP = window.AP, h = AP.h;
  const STARS = { low: [3, 3, 4, 4, 4, 5], medium: [4, 5, 5, 6, 6, 7], high: [6, 6, 7, 7, 8, 9] };
  const CLASS_STARS = [4, 5, 5, 6, 6, 7];
  AP.starsFor = (calibre, roll) => STARS[calibre][roll - 1];

  /* Vehicle types, in the order they are shown. Derived from the name and traits. */
  const TYPES = [
    ['light', 'Light tanks', 'light'], ['medium', 'Medium tanks', 'medium'], ['heavy', 'Heavy and infantry tanks', 'heavy'],
    ['spg', 'Assault guns and self-propelled guns', 'spg'], ['td', 'Tank destroyers', 'td'], ['car', 'Cars, half-tracks and trucks', 'car']
  ];
  const SHORT = { light: 'Light', medium: 'Medium', heavy: 'Heavy', spg: 'SP guns', td: 'Destroyers', car: 'Cars' };
  AP.typeOf = function (t) {
    const n = t.name.toLowerCase(), tr = t.traits;
    if (/pantherturm/.test(n)) return 'td';
    if (/tank destroyer|panzerj|jagd|flak/.test(n)) return 'td';
    if (/self.propelled|assault gun|howitzer|sturmpanzer|semovente|priest|wespe/.test(n)) return 'spg';
    if (tr.includes('Wheeled') || tr.includes('Half-track') || tr.includes('Softskin') || /armoured car|scout car|truck|half-track/.test(n)) return 'car';
    if (/heavy|infantry|churchill|assault tank|jumbo|matilda|valentine/.test(n)) return 'heavy';
    if (/medium|cruiser|sherman|crocodile|comet|cromwell|carro comando/.test(n)) return 'medium';
    if (/light|tankette|amphibious|fast tank|stuart|chaffee|t-70|vickers|tks|t-13|t-15/.test(n)) return 'light';
    if (/flamethrow/.test(n)) return t.cls <= 1 ? 'light' : 'medium';
    return t.cls <= 1 ? 'light' : t.cls <= 3 ? 'medium' : 'heavy';
  };

  function blank(from) { return { id: AP.uid(), name: 'New platoon', nation: from ? from.nation : 'German', mode: from ? from.mode : 'points', limit: from ? from.limit : 50, date: from ? from.date : '', tanks: [] }; }
  const list = () => AP.store.get('platoons', []);
  let S = null;

  function init() {
    const l = list();
    const cur = AP.store.get('curPlatoon', null);
    S = l.find(p => p.id === cur) || l[0] || null;
    if (!S) { S = blank(); persist(); }
  }
  function persist() {
    const l = list(); const i = l.findIndex(p => p.id === S.id);
    if (i >= 0) l[i] = S; else l.push(S);
    AP.store.set('platoons', l); AP.store.set('curPlatoon', S.id);
  }
  AP.platoons = { list, save: p => { const l = list(); const i = l.findIndex(x => x.id === p.id); if (i >= 0) l[i] = p; else l.push(p); AP.store.set('platoons', l); } };

  const calOf = t => (S.mode === 'class' ? 'medium' : t.calibre);
  const tankCost = t => { const d = AP.tankById(t.tankId); return S.mode === 'class' ? d.cls : d.crew[t.calibre]; };
  const starsOf = t => (t.roll ? (S.mode === 'class' ? CLASS_STARS[t.roll - 1] : STARS[calOf(t)][t.roll - 1]) : null);
  const spentOf = t => ['cmd', 'gun', 'drv'].reduce((a, k) => a + AP.GRADE_COST[t.crew[k]], 0);
  AP.platoonCalc = { tankCost, starsOf, spentOf };
  const unit = () => (S.mode === 'class' ? 'Class' : 'pts');

  function totals() {
    const used = S.tanks.reduce((a, t) => a + tankCost(t), 0);
    return { used, left: S.limit - used, count: S.tanks.length };
  }

  function warnings() {
    const w = [];
    const t = totals();
    if (t.left < 0) w.push('Over the ' + (S.mode === 'class' ? 'Class' : 'points') + ' limit by ' + (-t.left) + '.');
    S.tanks.forEach(x => {
      const d = AP.tankById(x.tankId), label = d.name + (x.tid ? ' (' + x.tid + ')' : '');
      if (x.roll && spentOf(x) > starsOf(x)) w.push(label + ': spends ' + spentOf(x) + ' Stars but only has ' + starsOf(x) + '.');
      if (S.date && AP.dateIndex(d.date) > AP.dateIndex(S.date)) w.push(label + ' is not in service by ' + S.date + '.');
    });
    const sup = S.tanks.filter(x => AP.tankById(x.tankId).traits.includes('Support')).length;
    if (sup > 1) w.push('Only one tank with the Support trait is allowed in a mission (p. 56).');
    return w;
  }

  /* View state. Not saved, apart from the type, sort and mobile tab. */
  let type = AP.store.get('platType', 'all'), sort = AP.store.get('platSort', 'cost'), q = '', flash = null;
  let mobileView = AP.store.get('platView', 'list');
  const open = new Set();

  const save = () => { persist(); AP.rerender(); };

  function addTank(tankId, calibre) {
    const uid = AP.uid();
    const used = S.tanks.map(t => Number(t.tid) || 0);
    S.tanks.push({ uid, tankId, calibre: S.mode === 'class' ? 'medium' : calibre, roll: null, crew: { cmd: 'green', gun: 'green', drv: 'green' }, tid: String(Math.max(0, ...used) + 1), name: '', smoke: 1, smokeRoll: null });
    flash = uid; save(); flash = null;
    const d = AP.tankById(tankId);
    AP.toast('Added ' + d.name + (S.mode === 'class' ? '' : ' (' + AP.calibreLabel(calibre) + ')') + '. ' + totals().used + ' of ' + S.limit + ' ' + unit() + '.');
  }

  /* Switching nation never throws tanks away: go to that nation's platoon, or start one. */
  function pickNation(n) {
    if (n === S.nation) return;
    q = ''; type = 'all';
    const other = list().filter(p => p.nation === n && p.id !== S.id).pop();
    if (!S.tanks.length && !other) { S.nation = n; save(); return; }
    if (!S.tanks.length) { AP.store.set('platoons', list().filter(p => p.id !== S.id)); }
    if (other) { S = other; save(); return; }
    S = blank(S); S.nation = n; S.name = n + ' platoon'; save();
    AP.toast('Started a ' + AP.NATION_LABEL[n] + ' platoon. Your other platoon is saved.');
  }

  function sel(opts, val, onchange, attrs) {
    const s = h('select', Object.assign({ onchange: e => onchange(e.target.value) }, attrs || {}));
    opts.forEach(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; const op = h('option', { value: v }, l); if (String(v) === String(val)) op.selected = true; s.append(op); });
    return s;
  }
  /* Segmented control: a row of buttons with one pressed. */
  function seg(label, opts, val, onpick, cls) {
    return h('div', { class: 'seg ' + (cls || ''), role: 'group', 'aria-label': label },
      opts.map(([v, l, title]) => h('button', { type: 'button', class: String(v) === String(val) ? 'on' : '', 'aria-pressed': String(v) === String(val) ? 'true' : 'false', title: title || null, onclick: () => onpick(v) }, l)));
  }

  function nationBar() {
    const owned = AP.tanksOwned();
    const nations = AP.NATIONS.filter(n => AP.nationsOwned().includes(n) || n === S.nation);
    const saved = {}; list().forEach(p => { if (p.tanks.length) saved[p.nation] = true; });
    return h('nav', { class: 'nations', 'aria-label': 'Choose a nation', 'data-keep-x': 'nations' }, nations.map(n => {
      const b = h('button', { type: 'button', class: 'nat' + (n === S.nation ? ' on' : ''), 'aria-pressed': n === S.nation ? 'true' : 'false', onclick: () => pickNation(n) },
        AP.nationBadge(n),
        h('span', { class: 'nat-name' }, n === 'British' ? 'Britain' : n === 'Soviet' ? 'Soviet Union' : AP.NATION_LABEL[n]),
        h('span', { class: 'nat-sub' }, owned.filter(t => t.nation === n).length + ' vehicles' + (saved[n] ? ', saved platoon' : '')));
      b.style.setProperty('--nat', AP.NATION_COLOUR[n]);
      return b;
    }));
  }

  function matchBar() {
    const limit = h('input', { type: 'number', min: 1, value: S.limit, class: 'num', 'aria-label': 'Limit', onchange: e => { S.limit = Math.max(1, Number(e.target.value) || 1); save(); } });
    const presets = S.mode === 'class' ? [6, 8, 10] : [50, 75, 100];
    return h('div', { class: 'matchbar' },
      h('div', { class: 'mb-item' }, h('span', { class: 'mb-lab' }, 'Build by'),
        seg('Build method', [['points', 'Points', 'Standard method (p. 8)'], ['class', 'Class', 'A Touch of Class, the quick method (p. 10)']], S.mode, v => {
          if (v === S.mode) return;
          S.mode = v; S.tanks.forEach(t => { if (v === 'class') t.calibre = 'medium'; t.roll = null; });
          S.limit = v === 'class' ? 8 : 50; save();
        })),
      h('div', { class: 'mb-item' }, h('span', { class: 'mb-lab' }, S.mode === 'class' ? 'Class limit' : 'Points limit'),
        h('div', { class: 'mb-row' }, seg('Common limits', presets.map(n => [n, String(n)]), S.limit, v => { S.limit = v; save(); }), limit)),
      h('label', { class: 'mb-item' }, h('span', { class: 'mb-lab' }, 'Battle date'),
        sel([['', 'Any date']].concat(AP.DATE_OPTIONS.map(d => [d, d])), S.date, v => { S.date = v; save(); }, { title: 'Hides vehicles not yet in service and sets the Special Ammunition modifier' })));
  }

  function fileBar() {
    const l = list();
    const exportIt = () => AP.download(S.name.replace(/\W+/g, '-') + '.json', JSON.stringify({ apType: 'platoon', data: S }, null, 1));
    return h('details', { class: 'files', open: open.has('files') || null, ontoggle: e => { if (e.target.open) open.add('files'); else open.delete('files'); } },
      h('summary', null, 'Saved platoons (' + l.length + ')'),
      h('div', { class: 'toolbar' },
        sel(l.map(p => [p.id, p.name + ' (' + p.nation + ', ' + p.tanks.length + ')']), S.id, v => { AP.store.set('curPlatoon', v); init(); AP.rerender(); }, { 'aria-label': 'Open a saved platoon' }),
        h('button', { class: 'btn small', onclick: () => { S = blank(S); save(); } }, 'New'),
        h('button', { class: 'btn small', onclick: () => { S = JSON.parse(JSON.stringify(S)); S.id = AP.uid(); S.name += ' copy'; save(); } }, 'Duplicate'),
        h('button', { class: 'btn small', onclick: () => {
          if (!confirm('Delete "' + S.name + '"?')) return;
          AP.store.set('platoons', list().filter(p => p.id !== S.id)); AP.store.set('curPlatoon', null); init(); AP.rerender();
        } }, 'Delete'),
        h('button', { class: 'btn small', onclick: exportIt }, 'Export'),
        h('button', { class: 'btn small', onclick: () => AP.pickFile(o => { const p = o.data || o; if (!Array.isArray(p.tanks)) { AP.toast('Not a platoon file.'); return; } p.id = AP.uid(); S = p; save(); }) }, 'Import')));
  }

  const nv = v => (v == null ? '–' : v);
  function vehicle(t, count, left) {
    const g = AP.gunFor(t), g2 = AP.gun2For(t);
    const front = t.turret.front != null && t.turret.front !== t.hull.front ? nv(t.hull.front) + ' / ' + t.turret.front : nv(t.hull.front != null ? t.hull.front : t.turret.front);
    const stat = (label, value, title) => h('div', { title: title || null }, h('dt', null, label), h('dd', null, value));
    const buy = (cal, label, cost) => h('button', { type: 'button', class: 'buy' + (cost > left ? ' dear' : ''), title: cost > left ? 'Takes you over the limit' : null, 'aria-label': 'Add ' + t.name + ', ' + label + ', ' + cost + ' ' + unit(), onclick: () => addTank(t.id, cal) }, h('span', null, label), h('b', null, cost));
    return h('article', { class: 'veh' + (count ? ' picked' : '') },
      h('button', { type: 'button', class: 'veh-head', title: 'Show the full Datacard', onclick: () => AP.showTank(t.id) },
        AP.silFor(t),
        h('span', { class: 'veh-name' }, t.name),
        count ? h('span', { class: 'veh-count', title: count + ' in your platoon' }, '×' + count) : null),
      h('div', { class: 'veh-tags' },
        h('span', null, t.date === 'Start' ? 'From the start' : t.date), h('span', null, 'Class ' + t.cls),
        AP.bookOf(t) !== 'AP' ? h('span', { class: 'bk' }, AP.bookOf(t)) : null,
        t.traits.length ? h('span', { class: 'veh-traits' }, t.traits.join(', ')) : null),
      h('dl', { class: 'veh-stats' },
        stat('Move', AP.fmtSpeed(t.speed)),
        stat(t.turret.front != null && t.turret.front !== t.hull.front ? 'Front hull / turret' : 'Front armour', front),
        stat('Gun pen', g ? AP.splitPen(g.penShort).main + ' / ' + AP.splitPen(g.penLong).main : '–', 'Penetration at short / long range, without Special Ammunition')),
      h('div', { class: 'veh-gun' }, t.gun ? t.gun + (g2 ? ' and ' + t.gun2 : '') : 'No main gun'),
      h('div', { class: 'veh-buy' }, S.mode === 'class'
        ? buy('medium', 'Add', t.cls)
        : AP.CALIBRES.map(c => buy(c, AP.calibreLabel(c), t.crew[c]))));
  }

  function inService() {
    const di = S.date ? AP.dateIndex(S.date) : Infinity;
    return AP.tanksOwned().filter(t => t.nation === S.nation && AP.dateIndex(t.date) <= di);
  }

  function results() {
    const all = inService();
    const needle = q.trim().toLowerCase();
    const found = all.filter(t => !needle || (t.name + ' ' + t.gun + ' ' + (t.gun2 || '') + ' ' + t.traits.join(' ')).toLowerCase().includes(needle));
    const cost = t => (S.mode === 'class' ? t.cls : t.crew.medium);
    const by = { cost: (a, b) => cost(a) - cost(b) || a.name.localeCompare(b.name), date: (a, b) => AP.dateIndex(a.date) - AP.dateIndex(b.date) || cost(a) - cost(b), name: (a, b) => a.name.localeCompare(b.name) };
    found.sort(by[sort] || by.cost);
    const counts = {}; S.tanks.forEach(t => { counts[t.tankId] = (counts[t.tankId] || 0) + 1; });
    const left = totals().left;
    /* A search looks across every type, so nothing hides behind the selected tab. */
    const groups = TYPES.filter(([k]) => needle || type === 'all' || type === k).map(([k, label]) => [k, label, found.filter(t => AP.typeOf(t) === k)]).filter(g => g[2].length);
    if (!groups.length) return h('p', { class: 'empty' }, needle ? 'Nothing matches "' + q + '". Try a gun, such as 75mm, or a trait.' : 'Nothing of this type is in service. Change the battle date or pick another type.');
    return h('div', null, groups.map(([k, label, rows]) => h('section', { class: 'vgroup', 'data-type': k },
      h('h3', null, label, h('span', null, rows.length)),
      h('div', { class: 'vgrid' }, rows.map(t => vehicle(t, counts[t.id] || 0, left))))));
  }

  function catalogue() {
    const all = inService();
    const n = {}; all.forEach(t => { const k = AP.typeOf(t); n[k] = (n[k] || 0) + 1; });
    if (type !== 'all' && !n[type]) type = 'all';
    const tab = (k, label, icon, count) => h('button', { type: 'button', class: 'vtab' + (type === k ? ' on' : ''), 'aria-pressed': type === k ? 'true' : 'false', disabled: !count, onclick: () => { type = k; q = ''; AP.store.set('platType', k); AP.rerender(); } },
      icon ? AP.silSvg(icon) : null, h('span', null, label), h('small', null, count || 0));
    const out = h('div', { class: 'results' }, results());
    return h('section', { class: 'cat', 'aria-label': 'Vehicles' },
      h('div', { class: 'vtabs', 'data-keep-x': 'vtabs' }, tab('all', 'All', null, all.length), TYPES.map(([k, , icon]) => tab(k, SHORT[k], icon, n[k]))),
      h('div', { class: 'findrow' },
        h('input', { id: 'pq', type: 'search', 'aria-label': 'Search vehicles', placeholder: 'Search name or gun', value: q, oninput: e => { q = e.target.value; out.replaceChildren(results()); } }),
        h('label', { class: 'inl' }, 'Sort', sel([['cost', 'Cheapest first'], ['date', 'Oldest first'], ['name', 'Name']], sort, v => { sort = v; AP.store.set('platSort', v); AP.rerender(); }))),
      out);
  }

  function crewRow(t, k, label) {
    return h('div', { class: 'crew-row' }, h('span', null, label),
      seg(label + ' grade', [['green', 'Green', '1 Star'], ['trained', 'Trained', '2 Stars'], ['veteran', 'Veteran', '3 Stars']], t.crew[k], v => { t.crew[k] = v; save(); }));
  }

  function slot(t, i) {
    const d = AP.tankById(t.tankId), st = starsOf(t), sp = spentOf(t);
    const isOpen = open.has(t.uid);
    const toggle = () => { if (isOpen) open.delete(t.uid); else open.add(t.uid); AP.rerender(); };
    const roll = () => { t.roll = AP.d6(); save(); AP.toast('Rolled ' + t.roll + ': ' + starsOf(t) + ' Crew Grade Stars.'); };
    const crewText = ['cmd', 'gun', 'drv'].map(k => AP.gradeLabel(t.crew[k]));
    return h('li', { class: 'slot' + (t.uid === flash ? ' flash' : '') + (st != null && sp > st ? ' over' : ''), 'data-uid': t.uid },
      h('div', { class: 'slot-top' },
        h('span', { class: 'slot-id', title: 'Tank ID' }, t.tid || (i + 1)),
        AP.silFor(d),
        h('button', { type: 'button', class: 'link slot-name', onclick: () => AP.showTank(d.id, { calibre: calOf(t), crew: t.crew, tid: t.tid, name: t.name, smoke: t.smoke }) }, d.name, t.name ? h('em', null, ' "' + t.name + '"') : null),
        h('b', { class: 'slot-pts' }, tankCost(t) + ' ' + unit()),
        h('button', { type: 'button', class: 'slot-x', 'aria-label': 'Remove ' + d.name, title: 'Remove', onclick: () => { S.tanks.splice(i, 1); open.delete(t.uid); save(); } }, '×')),
      h('div', { class: 'slot-line' },
        h('button', { type: 'button', class: 'slot-crew', 'aria-expanded': isOpen ? 'true' : 'false', onclick: toggle },
          (S.mode === 'class' ? '' : AP.calibreLabel(t.calibre) + ' calibre. ') + 'Crew: ' + (crewText.every(x => x === crewText[0]) ? 'all ' + crewText[0] : crewText.join(', ')), h('u', null, isOpen ? 'Done' : 'Edit')),
        st == null
          ? h('button', { type: 'button', class: 'btn small rollbtn', onclick: roll }, 'Roll Stars')
          : h('span', { class: 'starline' + (sp > st ? ' bad' : ''), title: sp + ' of ' + st + ' Stars spent', 'aria-label': sp + ' of ' + st + ' Stars spent' },
              Array.from({ length: Math.max(st, sp) }, (_, k) => h('i', { class: k >= st ? 'x' : k < sp ? 'f' : '' }, '★')))),
      isOpen ? h('div', { class: 'slot-edit' },
        S.mode === 'points' ? h('div', { class: 'crew-row' }, h('span', null, 'Calibre'),
          seg('Crew calibre', AP.CALIBRES.map(c => [c, AP.calibreLabel(c) + ' ' + d.crew[c]]), t.calibre, v => { if (v !== t.calibre) { t.calibre = v; t.roll = null; } save(); })) : null,
        crewRow(t, 'cmd', 'Commander'), crewRow(t, 'gun', 'Gunner'), crewRow(t, 'drv', 'Driver'),
        h('div', { class: 'crew-row' }, h('span', null, 'Stars (D6)'),
          h('div', { class: 'mb-row' },
            h('input', { type: 'number', min: 1, max: 6, class: 'num', 'aria-label': 'Your D6 roll', placeholder: 'D6', value: t.roll || '', onchange: e => { const x = Number(e.target.value); t.roll = x >= 1 && x <= 6 ? Math.round(x) : null; save(); } }),
            h('button', { type: 'button', class: 'btn small', onclick: roll }, t.roll ? 'Reroll' : 'Roll'),
            h('span', { class: 'hint' }, st == null ? 'Type your own roll or press Roll.' : st + ' Stars, ' + sp + ' spent'))),
        h('div', { class: 'crew-row' }, h('span', null, 'Tank ID'), h('input', { type: 'text', maxlength: 3, class: 'num', 'aria-label': 'Tank ID', value: t.tid, onchange: e => { t.tid = e.target.value; save(); } })),
        h('div', { class: 'crew-row' }, h('span', null, 'Nickname'), h('input', { type: 'text', 'aria-label': 'Nickname', value: t.name, onchange: e => { t.name = e.target.value; save(); } })),
        t.crew.cmd === 'veteran' ? h('div', { class: 'crew-row' }, h('span', null, 'Smoke'),
          h('div', { class: 'mb-row' }, h('button', { type: 'button', class: 'btn small', onclick: () => { t.smokeRoll = AP.d6(); t.smoke = t.smokeRoll >= 4 ? 2 : 1; save(); } }, 'Roll for a second grenade'),
            h('span', { class: 'hint' }, t.smokeRoll ? 'Rolled ' + t.smokeRoll + ': ' + t.smoke + ' token' + (t.smoke > 1 ? 's' : '') : '4+ on a D6'))) : null) : null);
  }

  function gauge() {
    const t = totals();
    const pct = Math.max(0, Math.min(100, t.used / S.limit * 100));
    return h('div', { class: 'gauge' + (t.left < 0 ? ' over' : '') },
      h('div', { class: 'gauge-num' }, h('b', null, t.used), h('span', null, 'of ' + S.limit + ' ' + (S.mode === 'class' ? 'Class' : 'points')),
        h('em', null, t.left < 0 ? (-t.left) + ' over' : t.left + ' left')),
      h('div', { class: 'meter' }, h('i', { style: 'width:' + pct + '%' })));
  }

  function platoon() {
    const w = warnings(), n = S.tanks.length;
    const unrolled = S.tanks.filter(t => !t.roll);
    return h('section', { class: 'platoon', id: 'roster', 'aria-label': 'Your platoon', 'data-keep': 'panel' },
      h('input', { class: 'pl-name', type: 'text', 'aria-label': 'Platoon name', value: S.name, onchange: e => { S.name = e.target.value || 'Platoon'; save(); } }),
      gauge(),
      w.length ? h('ul', { class: 'warns' }, w.map(x => h('li', null, x))) : null,
      n ? h('ol', { class: 'slots' }, S.tanks.map(slot))
        : h('p', { class: 'empty' }, 'No tanks yet. Press Low, Medium or High on a vehicle to add it with that crew.'),
      unrolled.length > 1 ? h('button', { class: 'btn', onclick: () => { unrolled.forEach(t => { t.roll = AP.d6(); }); save(); } }, 'Roll Stars for all ' + unrolled.length) : null,
      n ? h('div', { class: 'toolbar' },
        h('button', { class: 'btn primary', onclick: () => printSheet() }, 'Print platoon sheet'),
        h('button', { class: 'btn', onclick: () => { AP.store.set('pending', S); AP.go('campaign'); } }, 'Start a campaign')) : null,
      fileBar());
  }

  function printSheet() {
    const t = totals();
    AP.print(h('div', { class: 'pr-sheet' },
      h('h1', null, S.name),
      h('p', null, AP.NATION_LABEL[S.nation] + '  |  ' + (S.mode === 'class' ? 'Class ' : 'Points ') + t.used + ' of ' + S.limit + (S.date ? '  |  ' + S.date : '')),
      h('table', { class: 'data' },
        h('thead', null, h('tr', null, ['ID', 'Tank', 'Cl', 'Calibre', S.mode === 'class' ? 'Class' : 'Pts', 'Commander', 'Gunner', 'Driver', 'Stars', 'Smoke'].map(x => h('th', null, x)))),
        h('tbody', null, S.tanks.map(x => { const d = AP.tankById(x.tankId); return h('tr', null,
          h('td', null, x.tid), h('td', null, d.name + (x.name ? ' "' + x.name + '"' : '')), h('td', null, d.cls), h('td', null, AP.calibreLabel(calOf(x))), h('td', null, tankCost(x)),
          h('td', null, AP.gradeLabel(x.crew.cmd)), h('td', null, AP.gradeLabel(x.crew.gun)), h('td', null, AP.gradeLabel(x.crew.drv)), h('td', null, (starsOf(x) || '?') + ' (' + spentOf(x) + ')'), h('td', null, x.smoke)); })))), 'portrait');
  }

  function special() {
    const box = h('section', { class: 'card' }, h('h2', null, 'Special Ammunition'));
    if (!AP.text) { box.append(h('p', { class: 'hint' }, 'Special Ammunition availability is set by a table on p. 14 of the rulebook.')); return box; }
    const T = AP.text.specialAmmo, ci = T.cols.indexOf(S.date);
    const cap = S.tanks.filter(t => { const g = AP.gunFor(AP.tankById(t.tankId)); return g && g.special; }).length;
    box.append(h('p', { class: 'hint' }, T.note + ' (p. ' + T.page + ')'));
    if (ci < 0) { box.append(h('p', null, 'Set a battle date from Early \'43 to Mid \'45 in Setup to roll for Special Ammunition.')); return box; }
    const mod = T.rows[S.nation === 'US' ? 'US' : S.nation][ci];
    if (mod == null) { box.append(h('p', null, 'No Special Ammunition is available to the ' + AP.NATION_LABEL[S.nation] + ' in ' + S.date + '.')); return box; }
    const allGreen = S.tanks.length && S.tanks.every(t => t.crew.cmd === 'green');
    S.sp = S.sp || {};
    const res = S.sp.roll ? AP.clamp(S.sp.roll + mod, 0, 99) : null;
    box.append(
      h('p', null, 'Modifier for ' + S.date + ': ', h('b', null, (mod >= 0 ? '+' : '') + mod), allGreen ? '. Every Commander is Green, so roll two dice and keep the worst.' : '. Roll one die, or two and keep the best if you have an Ace Commander.'),
      h('div', { class: 'toolbar' },
        h('label', { class: 'inl' }, 'D6 result ', h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: S.sp.roll || '', onchange: e => { const n = Number(e.target.value); S.sp.roll = n >= 1 && n <= 6 ? n : null; persist(); AP.rerender(); } })),
        h('button', { class: 'btn small', onclick: () => { S.sp.roll = allGreen ? Math.min(AP.d6(), AP.d6()) : AP.d6(); persist(); AP.rerender(); } }, 'Roll')),
      res != null ? h('p', null, 'Special Ammunition tokens: ', h('b', null, res), '. Max two per tank. ' + cap + ' tank' + (cap === 1 ? '' : 's') + ' in this platoon can fire it.') : null);
    return box;
  }

  AP.showTank = function (id, opts) {
    const t = AP.tankById(id);
    AP.modal(t.name, h('div', null, AP.datacard(t, opts || {}),
      h('p', { class: 'hint' }, AP.bookOf(t) === 'IC' ? 'Stats from the Iron Coffins Tank Data charts (IC p. ' + t.page + ') and Weapon Data (IC pp. 64-65, core p. 106).' : 'Stats from the Tank Data charts (pp. 102-105) and Weapon Data (p. 106).')), { wide: true });
  };

  AP.addView('platoon', root => {
    init();
    const tt = totals();
    const goto = v => { mobileView = v; AP.store.set('platView', v); AP.rerender(); window.scrollTo(0, 0); };
    const tab = (v, label, sub) => h('button', { class: 'mt-btn' + (mobileView === v ? ' on' : '') + (v === 'platoon' && flash ? ' bump' : ''), onclick: () => goto(v) }, h('b', null, label), h('span', null, sub));
    root.append(h('div', { class: 'plat-page mv-' + mobileView },
      h('h1', null, 'Platoon builder'),
      nationBar(), matchBar(),
      h('div', { class: 'plat-grid' }, catalogue(), platoon()),
      S.tanks.length ? special() : null),
      h('div', { class: 'mobile-tabs' },
        tab('list', 'Vehicles', AP.NATION_LABEL[S.nation]),
        tab('platoon', 'Platoon (' + tt.count + ')', tt.used + ' of ' + S.limit + ' ' + unit())));
    /* Keep the chosen nation in view on narrow screens. */
    requestAnimationFrame(() => {
      const bar = root.querySelector('.nations'), on = bar && bar.querySelector('.on');
      if (on && (on.offsetLeft + on.offsetWidth > bar.scrollLeft + bar.clientWidth || on.offsetLeft < bar.scrollLeft)) bar.scrollLeft = on.offsetLeft - 12;
    });
  });
})();
