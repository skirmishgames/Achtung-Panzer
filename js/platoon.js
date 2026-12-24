/* Platoon builder */
(function () {
  const AP = window.AP, h = AP.h;
  const STARS = { low: [3, 3, 4, 4, 4, 5], medium: [4, 5, 5, 6, 6, 7], high: [6, 6, 7, 7, 8, 9] };
  const CLASS_STARS = [4, 5, 5, 6, 6, 7];
  AP.starsFor = (calibre, roll) => STARS[calibre][roll - 1];

  function blank() { return { id: AP.uid(), name: 'New platoon', nation: 'German', mode: 'points', limit: 50, date: '', tanks: [] }; }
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
      if (!x.roll) w.push(label + ': roll for Crew Grade Stars.');
      else if (spentOf(x) > starsOf(x)) w.push(label + ': spends ' + spentOf(x) + ' Stars but only has ' + starsOf(x) + '.');
    });
    const sup = S.tanks.filter(x => AP.tankById(x.tankId).traits.includes('Support')).length;
    if (sup > 1) w.push('Only one tank with the Support trait is allowed in a mission (p. 56).');
    return w;
  }

  let justAdded = null, setupOpen = false, justAddedFlag = false;
  let mobileView = AP.store.get('platView', 'list');
  const collapsed = new Set();
  function addTank(tankId, calibre) {
    const uid = AP.uid();
    S.tanks.push({ uid, tankId, calibre: S.mode === 'class' ? 'medium' : calibre, roll: null, crew: { cmd: 'green', gun: 'green', drv: 'green' }, tid: String(S.tanks.length + 1), name: '', smoke: 1, smokeRoll: null });
    persist(); justAdded = uid; justAddedFlag = true; AP.rerender(); justAdded = null; justAddedFlag = false;
    const el = document.querySelector('[data-uid="' + uid + '"]');
    if (el && window.innerWidth > 900) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const d = AP.tankById(tankId);
    AP.toast('Added ' + d.name + (S.mode === 'class' ? '' : ' (' + AP.calibreLabel(calibre) + ')') + '. ' + S.tanks.length + ' in platoon.');
  }

  function sel(opts, val, onchange, cls) {
    const s = h('select', { class: cls || '', onchange: e => onchange(e.target.value) });
    opts.forEach(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; const op = h('option', { value: v }, l); if (String(v) === String(val)) op.selected = true; s.append(op); });
    return s;
  }

  function header() {
    const l = list();
    return h('div', { class: 'toolbar plat-hdr' },
      h('label', { class: 'inl' }, 'Platoon ', sel(l.map(p => [p.id, p.name]), S.id, v => { AP.store.set('curPlatoon', v); init(); AP.rerender(); })),
      h('button', { class: 'btn', onclick: () => { S = blank(); persist(); AP.rerender(); } }, 'New'),
      h('button', { class: 'btn', onclick: () => { S = JSON.parse(JSON.stringify(S)); S.id = AP.uid(); S.name += ' copy'; persist(); AP.rerender(); } }, 'Duplicate'),
      h('button', { class: 'btn', onclick: () => {
        if (!confirm('Delete "' + S.name + '"?')) return;
        const l2 = list().filter(p => p.id !== S.id); AP.store.set('platoons', l2); AP.store.set('curPlatoon', null); init(); AP.rerender();
      } }, 'Delete'),
      h('span', { class: 'sp-grow' }),
      h('button', { class: 'btn', onclick: () => AP.download(S.name.replace(/\W+/g, '-') + '.json', JSON.stringify({ apType: 'platoon', data: S }, null, 1)) }, 'Export'),
      h('button', { class: 'btn', onclick: () => AP.pickFile(o => { const p = o.data || o; if (!p.tanks) { AP.toast('Not a platoon file.'); return; } p.id = AP.uid(); S = p; persist(); AP.rerender(); }) }, 'Import'));
  }

  function setup() {
    const nationSel = sel(AP.NATIONS.filter(n => AP.nationsOwned().includes(n) || n === S.nation).map(n => [n, AP.NATION_LABEL[n]]), S.nation, v => {
      if (S.tanks.length && !confirm('Changing nation clears the tanks in this platoon. Continue?')) { AP.rerender(); return; }
      S.nation = v; S.tanks = []; persist(); AP.rerender();
    });
    const limit = h('input', { type: 'number', min: 1, value: S.limit, class: 'num', onchange: e => { S.limit = Math.max(1, Number(e.target.value) || 1); persist(); AP.rerender(); } });
    const open = !!setupOpen;
    const summary = AP.NATION_LABEL[S.nation] + ', ' + (S.mode === 'class' ? 'Class limit ' : 'points limit ') + S.limit + (S.date ? ', ' + S.date : ', any date');
    return h('details', { class: 'card setup', open: open || null, ontoggle: e => { setupOpen = e.target.open; } },
      h('summary', null, h('b', null, 'Setup: '), summary, h('span', { class: 'hint' }, '  (click to change nation, limit, date)')),
      h('div', { class: 'grid2' },
        h('label', null, 'Platoon name', h('input', { type: 'text', value: S.name, onchange: e => { S.name = e.target.value || 'Platoon'; persist(); AP.rerender(); } })),
        h('label', null, 'Nation', nationSel),
        h('label', null, 'Build method', sel([['points', 'Points (standard)'], ['class', 'Class (quick, "A Touch of Class")']], S.mode, v => {
          S.mode = v; S.tanks.forEach(t => { t.calibre = v === 'class' ? 'medium' : t.calibre; t.roll = null; });
          if (v === 'class' && S.limit > 20) S.limit = 8; if (v === 'points' && S.limit < 20) S.limit = 50; persist(); AP.rerender();
        })),
        h('label', null, S.mode === 'class' ? 'Total Class limit' : 'Points limit', limit,
          S.mode === 'points' ? h('span', { class: 'presets' }, [50, 75, 100].map(n => h('button', { class: 'btn small', onclick: () => { S.limit = n; persist(); AP.rerender(); } }, n))) : null),
        h('label', null, 'Battle date (optional)', sel([['', 'Any date']].concat(AP.DATE_OPTIONS.map(d => [d, d])), S.date, v => { S.date = v; persist(); AP.rerender(); }),
          h('span', { class: 'hint' }, 'Hides tanks that are not yet in service. Also sets the Special Ammunition modifier.'))),
      h('p', { class: 'hint' }, S.mode === 'points'
        ? 'About 50 points a side is an hour of play. Campaigns suggest 75 points, 3 to 4 tanks, at least half with Low calibre crews. (p. 8, p. 80)'
        : 'Pick tanks up to an agreed total Class. All crews are Medium calibre. (p. 10)'));
  }

  function picker() {
    const q = (picker.q || '').toLowerCase();
    const di = S.date ? AP.dateIndex(S.date) : 99999;
    const rows = AP.tanksOwned().filter(t => t.nation === S.nation && AP.dateIndex(t.date) <= di && (!q || (t.name + ' ' + t.gun + ' ' + (t.gun2 || '') + ' ' + t.traits.join(' ')).toLowerCase().includes(q)));
    const n = {}; S.tanks.forEach(t => { n[t.tankId] = (n[t.tankId] || 0) + 1; });
    const addBtn = (t, c) => h('button', { class: 'btn small add cal', title: 'Add ' + t.name + ' with ' + c + ' calibre crew (' + t.crew[c] + ' points)', onclick: () => addTank(t.id, c) }, h('span', null, AP.calibreLabel(c)), h('b', null, t.crew[c]));
    const row = t => {
      const c = n[t.id] || 0;
      const nv = v => (v == null ? '–' : v);
      const armour = (t.turret.front != null ? 'T' + t.turret.front + '/' + nv(t.turret.side) + ' ' : '') + 'H' + nv(t.hull.front) + '/' + nv(t.hull.side);
      return h('div', { class: 'pick-row' + (c ? ' added' : '') },
        h('div', { class: 'pk-main' },
          h('div', { class: 'pk-name' }, AP.silFor(t), h('button', { class: 'link', onclick: () => AP.showTank(t.id) }, t.name), AP.bookOf(t) !== 'AP' ? h('span', { class: 'bk', title: AP.bookLabel(AP.bookOf(t)) }, AP.bookOf(t)) : null, c ? h('span', { class: 'inplat' }, '✓ ' + (c > 1 ? c + ' in platoon' : 'In platoon')) : null),
          h('div', { class: 'pk-meta' }, [t.date, 'Class ' + t.cls, AP.fmtSpeed(t.speed), armour, (t.gun || 'No gun') + (t.gun2 ? ' + ' + t.gun2 : ''), t.traits.join(', ')].filter(Boolean).join('  |  '))),
        h('div', { class: 'pk-add' }, S.mode === 'class'
          ? h('button', { class: 'btn small add', onclick: () => addTank(t.id, 'medium') }, 'Add (Class ' + t.cls + ')')
          : AP.CALIBRES.map(c2 => addBtn(t, c2))));
    };
    return h('section', { class: 'card pick-card' },
      h('h2', null, 'Tanks', h('span', { class: 'hint' }, rows.length + ' available. Tap a number to add with that crew calibre (the number is its points cost).')),
      h('div', { class: 'toolbar' },
        h('input', { type: 'search', placeholder: 'Search by name, gun or trait', value: picker.q || '', oninput: e => { picker.q = e.target.value; AP.rerender(); const i = AP.$('#pq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, id: 'pq' })),
      h('div', { class: 'pick-list', 'data-keep': 'picklist' }, rows.length ? rows.map(row) : h('p', { class: 'hint' }, 'No tanks match.')));
  }

  function tankCard(t, i) {
    const d = AP.tankById(t.tankId), st = starsOf(t), sp = spentOf(t);
    const roll = h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: t.roll || '', placeholder: 'D6', onchange: e => { const n = Number(e.target.value); t.roll = n >= 1 && n <= 6 ? Math.round(n) : null; persist(); AP.rerender(); } });
    const grade = k => sel(['green', 'trained', 'veteran'].map(g => [g, AP.gradeLabel(g) + ' ' + AP.stars(AP.GRADE_COST[g])]), t.crew[k], v => { t.crew[k] = v; persist(); AP.rerender(); });
    const vetCmd = t.crew.cmd === 'veteran';
    const closed = collapsed.has(t.uid);
    const status = st == null ? 'roll Stars' : st + ' Stars, spent ' + sp;
    return h('article', { class: 'tank-card' + (t.uid === justAdded ? ' flash' : ''), 'data-uid': t.uid },
      h('div', { class: 'tc-head' },
        h('span', { class: 'tc-n' }, t.tid || (i + 1)), AP.silFor(d),
        h('button', { class: 'link big', onclick: () => AP.showTank(d.id, { calibre: calOf(t), crew: t.crew, tid: t.tid, name: t.name, smoke: t.smoke }) }, d.name),
        h('span', { class: 'pts' }, tankCost(t) + (S.mode === 'class' ? ' Class' : ' pts')),
        h('span', { class: 'sp-grow' }),
        h('button', { class: 'btn small', onclick: () => { if (closed) collapsed.delete(t.uid); else collapsed.add(t.uid); AP.rerender(); } }, closed ? 'Edit crew' : 'Hide'),
        h('button', { class: 'btn small', onclick: () => { S.tanks.splice(i, 1); collapsed.delete(t.uid); persist(); AP.rerender(); } }, 'Remove')),
      closed ? h('div', { class: 'tc-meta' }, (S.mode === 'class' ? 'Medium' : AP.calibreLabel(t.calibre)) + ' crew  |  ' + status + '  |  ' + ['cmd', 'gun', 'drv'].map(k => AP.gradeLabel(t.crew[k])).join(' / ')) : null,
      closed ? null : h('div', { class: 'tc-meta' }, d.date + '  |  Class ' + d.cls + '  |  ' + AP.fmtSpeed(d.speed) + '  |  ' + (d.gun || 'No gun') + (d.gun2 ? ' + ' + d.gun2 : '') + (d.traits.length ? '  |  ' + d.traits.join(', ') : '')),
      closed ? null : h('div', { class: 'grid4' },
        S.mode === 'points' ? h('label', null, 'Crew calibre', sel(AP.CALIBRES.map(c => [c, AP.calibreLabel(c) + ' (' + d.crew[c] + ')']), t.calibre, v => { t.calibre = v; t.roll = null; persist(); AP.rerender(); })) : h('div', null, h('span', { class: 'lab' }, 'Crew calibre'), 'Medium'),
        h('label', null, 'Stars roll (D6)', h('span', { class: 'rollrow' }, roll, h('button', { class: 'btn small', onclick: () => { t.roll = AP.d6(); persist(); AP.rerender(); } }, 'Roll'))),
        h('div', null, h('span', { class: 'lab' }, 'Crew Grade Stars'), h('b', { class: 'big' }, st == null ? '?' : st), st != null ? h('span', { class: sp > st ? 'bad' : 'ok' }, '  spent ' + sp) : null),
        h('label', null, 'Tank ID', h('input', { type: 'text', class: 'num sm', maxlength: 3, value: t.tid, onchange: e => { t.tid = e.target.value; persist(); AP.rerender(); } }))),
      closed ? null : h('div', { class: 'grid4' },
        h('label', null, 'Commander', grade('cmd')), h('label', null, 'Gunner', grade('gun')), h('label', null, 'Driver', grade('drv')),
        h('label', null, 'Name (optional)', h('input', { type: 'text', value: t.name, onchange: e => { t.name = e.target.value; persist(); AP.rerender(); } }))),
      (vetCmd && !closed) ? h('div', { class: 'hint' }, 'Veteran Commander: roll a D6 for an extra Smoke Grenade token (4+). ',
        h('button', { class: 'btn small', onclick: () => { t.smokeRoll = AP.d6(); t.smoke = t.smokeRoll >= 4 ? 2 : 1; persist(); AP.rerender(); } }, 'Roll'),
        t.smokeRoll ? ' Rolled ' + t.smokeRoll + ': ' + t.smoke + ' Smoke Grenade token' + (t.smoke > 1 ? 's' : '') + '.' : '') : null);
  }

  function roster() {
    const tt = totals(), w = warnings();
    const pct = Math.max(0, Math.min(100, Math.round(tt.used / S.limit * 100)));
    return h('section', { class: 'card plat-panel', id: 'roster', 'data-keep': 'panel' },
      h('div', { class: 'pp-head' },
        h('h2', null, 'Your platoon', h('span', { class: 'hint' }, tt.count + (tt.count === 1 ? ' tank' : ' tanks'))),
        h('div', { class: 'totals' },
          h('div', null, h('span', { class: 'lab' }, S.mode === 'class' ? 'Class used' : 'Points used'), h('b', { class: tt.left < 0 ? 'bad' : '' }, tt.used + ' / ' + S.limit)),
          h('div', null, h('span', { class: 'lab' }, 'Remaining'), h('b', { class: tt.left < 0 ? 'bad' : '' }, tt.left))),
        h('div', { class: 'meter' + (tt.left < 0 ? ' over' : '') }, h('i', { style: 'width:' + pct + '%' }))),
      w.length ? h('ul', { class: 'warns' }, w.map(x => h('li', null, x))) : (S.tanks.length ? h('p', { class: 'ok' }, 'Platoon is legal.') : null),
      S.tanks.length ? S.tanks.map(tankCard) : h('p', { class: 'empty' }, 'No tanks yet. Add one from the list on the left.'),
      S.tanks.length ? h('div', { class: 'toolbar' },
        h('button', { class: 'btn primary', onclick: () => printSheet() }, 'Print platoon sheet'),
        h('button', { class: 'btn', onclick: () => { AP.store.set('pending', S); AP.go('campaign'); } }, 'Start a campaign'),
        h('button', { class: 'btn', onclick: () => AP.download(S.name.replace(/\W+/g, '-') + '.json', JSON.stringify({ apType: 'platoon', data: S }, null, 1)) }, 'Export')) : null);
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
    const tab = (v, label, sub, bump) => h('button', { class: 'mt-btn' + (mobileView === v ? ' on' : '') + (bump ? ' bump' : ''), onclick: () => goto(v) }, h('b', null, label), h('span', null, sub));
    root.append(h('div', { class: 'plat-page mv-' + mobileView }, h('h1', null, 'Platoon builder'), header(), setup(),
      h('div', { class: 'plat-grid mv-' + mobileView }, picker(), roster()),
      special()),
      h('div', { class: 'mobile-tabs' },
        tab('list', 'Tanks', 'add to platoon'),
        tab('platoon', 'Platoon (' + tt.count + ')', tt.used + ' / ' + S.limit + (S.mode === 'class' ? ' Class' : ' pts'), justAddedFlag)));
  });
})();
