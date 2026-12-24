/* Campaign tracker */
(function () {
  const AP = window.AP, h = AP.h;
  const C = () => (AP.text && AP.text.campaign) || null;
  const list = () => AP.store.get('campaigns', []);
  const ROLES = [['cmd', 'Commander'], ['gun', 'Gunner'], ['drv', 'Driver']];
  const ROLE_NAME = { cmd: 'Commander', gun: 'Gunner', drv: 'Driver' };
  const COND = [['undamaged', 'Undamaged'], ['hits', 'Took hits, still active'], ['crippled', 'Crippled and abandoned'], ['ko', 'Knocked out'], ['destroyed', 'Destroyed'], ['brewed', 'Destroyed and brewed up']];
  const COND_LABEL = Object.fromEntries(COND);
  const RESULTS = ['Fresh', 'Fatigued', 'Wounded', 'KIA'];
  let S = null, tab = 'roster';

  const sel = (opts, val, onchange, cls) => {
    const s = h('select', { class: cls || '', onchange: e => onchange(e.target.value) });
    opts.forEach(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; const op = h('option', { value: v }, l); if (String(v) === String(val)) op.selected = true; s.append(op); });
    return s;
  };
  const persist = () => { const l = list(); const i = l.findIndex(c => c.id === S.id); if (i >= 0) l[i] = S; else l.push(S); AP.store.set('campaigns', l); AP.store.set('curCampaign', S.id); };
  const init = () => { const l = list(), cur = AP.store.get('curCampaign', null); S = l.find(c => c.id === cur) || l[0] || null; };
  const newCrew = g => ({ name: '', grade: g || 'green', quirk: '', fatigued: false, wounded: false, vacant: false, advAt: -1 });
  const lead = () => S.tanks[0];
  const cmdr = () => (S.tanks[0] ? S.tanks[0].crew.cmd : null);
  const wins = () => S.battles.filter(b => b.result === 'win').length;
  const losses = () => S.battles.filter(b => b.result === 'loss').length;
  const decos = () => [2, 4, 6].filter(x => S.peak >= x);
  const refits = () => [3, 7].filter(x => S.peak >= x);

  function addRp(d, why) {
    S.rps = Math.max(0, S.rps + d); S.peak = Math.max(S.peak, S.rps);
    S.rpLog.push({ battle: S.battles.length, d, why });
  }
  function makeTank(tankId, calibre, grades, tid) {
    const g = grades || {};
    return { uid: AP.uid(), tankId, calibre: calibre || 'medium', tid: tid || String(S.tanks.length + 1), name: '', eps: 0, upgrades: [], kills: { low: 0, high: 0 }, damage: '',
      crew: { cmd: newCrew(g.cmd), gun: newCrew(g.gun), drv: newCrew(g.drv) } };
  }

  /* ---------- setup ---------- */
  function setupView(root) {
    const pending = AP.store.get('pending', null);
    const plats = AP.platoons.list();
    const f = { name: 'Campaign 1', nation: pending ? pending.nation : 'German', battles: '6', from: pending ? pending.id : '' };
    const platSel = h('select');
    const refill = () => {
      platSel.innerHTML = '';
      platSel.append(h('option', { value: '' }, 'Start with an empty roster'));
      plats.filter(p => p.nation === f.nation).forEach(p => platSel.append(h('option', { value: p.id, selected: p.id === f.from }, p.name + ' (' + p.tanks.length + ' tanks)')));
    };
    refill();
    platSel.addEventListener('change', e => { f.from = e.target.value; });
    root.append(h('h1', null, 'Campaign tracker'),
      h('section', { class: 'card' }, h('h2', null, 'Start a campaign'),
        C() ? h('p', { class: 'hint' }, C().advice + ' (p. ' + C().startPage + ')') : h('p', { class: 'hint' }, 'Campaign rules are on pp. 80-87 of the rulebook.'),
        h('div', { class: 'grid2' },
          h('label', null, 'Campaign name', h('input', { type: 'text', value: f.name, onchange: e => { f.name = e.target.value; } })),
          h('label', null, 'Nation', sel(AP.NATIONS.filter(n => AP.nationsOwned().includes(n) || n === f.nation).map(n => [n, AP.NATION_LABEL[n]]), f.nation, v => { f.nation = v; f.from = ''; refill(); })),
          h('label', null, 'Length', sel([['6', '6 battles (short)'], ['8', '8 battles'], ['10', '10 battles'], ['var', 'Variable ending (6 plus)']], f.battles, v => { f.battles = v; })),
          h('label', null, 'Starting platoon', platSel)),
        h('div', { class: 'toolbar' },
          h('button', { class: 'btn primary', onclick: () => {
            const p = plats.find(x => x.id === f.from);
            S = { id: AP.uid(), name: f.name, nation: f.nation, target: f.battles === 'var' ? 6 : Number(f.battles), variable: f.battles === 'var', opponent: '', oppRps: 0,
              rps: 0, peak: 0, rpLog: [], refitUsed: {}, influence: null, ace: { is: false, skills: [], dice: [] }, tanks: [], reserve: [], memorial: [], battles: [], quirkCount: null };
            if (p) p.tanks.forEach(t => S.tanks.push(makeTank(t.tankId, t.calibre, t.crew, t.tid)));
            S.tanks.forEach((t, i) => { t.tid = t.tid || String(i + 1); });
            AP.store.set('pending', null); persist(); AP.rerender();
          } }, 'Create campaign'),
          h('button', { class: 'btn', onclick: () => AP.pickFile(o => { const c = o.data || o; if (!c.tanks) { AP.toast('Not a campaign file.'); return; } c.id = AP.uid(); S = c; persist(); AP.rerender(); }) }, 'Import campaign'))));
  }

  /* ---------- header ---------- */
  function header() {
    const l = list();
    return h('div', null,
      h('div', { class: 'toolbar' },
        h('label', { class: 'inl' }, 'Campaign ', sel(l.map(c => [c.id, c.name]), S.id, v => { AP.store.set('curCampaign', v); init(); AP.rerender(); })),
        h('button', { class: 'btn', onclick: () => { S = null; AP.store.set('curCampaign', null); AP.rerender(); } }, 'New'),
        h('button', { class: 'btn', onclick: () => { if (!confirm('Delete campaign "' + S.name + '"? This cannot be undone.')) return; AP.store.set('campaigns', list().filter(c => c.id !== S.id)); AP.store.set('curCampaign', null); init(); AP.rerender(); } }, 'Delete'),
        h('span', { class: 'sp-grow' }),
        h('button', { class: 'btn', onclick: () => AP.download(S.name.replace(/\W+/g, '-') + '.json', JSON.stringify({ apType: 'campaign', data: S }, null, 1)) }, 'Export'),
        h('button', { class: 'btn', onclick: () => AP.pickFile(o => { const c = o.data || o; if (!c.tanks) { AP.toast('Not a campaign file.'); return; } c.id = AP.uid(); S = c; persist(); AP.rerender(); }) }, 'Import'),
        h('button', { class: 'btn primary', onclick: () => AP.print(printRoster(false), 'portrait') }, 'Print roster'),
        h('button', { class: 'btn', onclick: () => AP.print(printRoster(true), 'portrait') }, 'Blank roster'),
        h('button', { class: 'btn', onclick: () => AP.print(printLog(), 'portrait') }, 'Print battle log')),
      h('div', { class: 'strip' },
        h('div', null, h('span', { class: 'lab' }, 'Name'), h('input', { type: 'text', value: S.name, onchange: e => { S.name = e.target.value || 'Campaign'; persist(); AP.rerender(); } })),
        h('div', null, h('span', { class: 'lab' }, 'Battles'), h('b', null, S.battles.length + ' / ' + S.target + (S.variable ? '+' : ''))),
        h('div', null, h('span', { class: 'lab' }, 'Won / lost'), h('b', null, wins() + ' / ' + losses())),
        h('div', null, h('span', { class: 'lab' }, 'Your RPs'), h('b', null, S.rps)),
        h('div', null, h('span', { class: 'lab' }, 'Opponent RPs'), h('span', { class: 'rollrow' }, h('input', { type: 'number', min: 0, class: 'num sm', value: S.oppRps, onchange: e => { S.oppRps = Math.max(0, Number(e.target.value) || 0); persist(); AP.rerender(); } })))));
  }

  /* ---------- roster ---------- */
  function questName(q) { return q; }
  function quirkOptions(role, current) {
    const c = C();
    if (!c) return null;
    const used = new Set();
    S.tanks.forEach(t => ROLES.forEach(([k]) => { const q = t.crew[k].quirk; if (q && q !== current) used.add(q); }));
    return c.quirks.filter(q => (!q.role || q.role === ROLE_NAME[role]) && !used.has(q.name));
  }

  function crewRow(t, ti, role, label) {
    const m = t.crew[role], isLead = ti === 0 && role === 'cmd';
    if (m.vacant) {
      const pool = S.reserve.filter(r => S.battles.length >= r.returnAfter);
      return h('tr', { class: 'vacant' }, h('td', null, label), h('td', { colspan: 5 },
        h('b', null, 'Vacant '), h('button', { class: 'btn small', onclick: () => { Object.assign(m, newCrew('green'), { vacant: false }); persist(); AP.rerender(); } }, 'Green recruit (free)'),
        ' ', h('button', { class: 'btn small', disabled: t.eps < 1, title: 'Trained crew cost 1 EP. Replacements may not be Veteran.', onclick: () => { t.eps -= 1; Object.assign(m, newCrew('trained'), { vacant: false }); persist(); AP.rerender(); } }, 'Trained (1 EP)'),
        pool.length ? [' ', sel([['', 'From reserve pool']].concat(pool.map((r, i) => [i, r.name + ' (' + r.grade + ')'])), '', v => { if (v === '') return; const r = pool[Number(v)]; S.reserve.splice(S.reserve.indexOf(r), 1); Object.assign(m, newCrew(r.grade), { name: r.name, quirk: r.quirk || '', vacant: false }); persist(); AP.rerender(); })] : null));
    }
    const grades = isLead && m.grade === 'ace' ? ['green', 'trained', 'veteran', 'ace'] : ['green', 'trained', 'veteran'];
    const qs = isLead ? null : quirkOptions(role, m.quirk);
    const quirkCell = isLead ? h('span', { class: 'hint' }, 'none (Platoon Commander)')
      : (qs ? sel([['', '–']].concat(qs.map(q => [q.name, q.name + (q.role ? ' (' + q.role + ')' : '')])).concat(m.quirk && !qs.find(q => q.name === m.quirk) ? [[m.quirk, m.quirk]] : []), m.quirk, v => { m.quirk = v; persist(); AP.rerender(); })
        : h('input', { type: 'text', value: m.quirk, onchange: e => { m.quirk = e.target.value; persist(); } }));
    const canAdv = m.grade !== 'veteran' && m.grade !== 'ace' && m.advAt !== S.battles.length;
    return h('tr', null,
      h('td', null, label),
      h('td', null, h('input', { type: 'text', value: m.name, placeholder: 'Name', onchange: e => { m.name = e.target.value; persist(); } })),
      h('td', null, sel(grades.map(g => [g, AP.gradeLabel(g)]), m.grade, v => { m.grade = v; persist(); AP.rerender(); }, 'sm')),
      h('td', null, quirkCell),
      h('td', { class: 'c' }, h('input', { type: 'checkbox', checked: m.fatigued, onchange: e => { m.fatigued = e.target.checked; persist(); } })),
      h('td', { class: 'c' }, h('input', { type: 'checkbox', checked: m.wounded, onchange: e => { m.wounded = e.target.checked; persist(); } })),
      h('td', null, canAdv ? h('button', { class: 'btn small', onclick: () => advanceModal(t, role) }, 'Advance') : null));
  }

  function advanceModal(t, role) {
    const m = t.crew[role], next = m.grade === 'green' ? 'trained' : 'veteran', need = m.grade === 'green' ? 3 : 5;
    const out = h('div', { class: 'hint' });
    const done = (how) => { m.grade = next; m.advAt = S.battles.length; persist(); close(); AP.rerender(); AP.toast(m.name || ROLE_NAME[role] + ' advanced to ' + AP.gradeLabel(next) + (how ? ' (' + how + ')' : '')); };
    const roll = r => {
      if (r >= need) { done('rolled ' + r); }
      else { m.advAt = S.battles.length; persist(); out.textContent = 'Rolled ' + r + '. Needs ' + need + '+. No advance this time.'; }
    };
    const body = h('div', null,
      h('p', null, AP.gradeLabel(m.grade) + ' to ' + AP.gradeLabel(next) + ' needs ' + need + '+ on a D6, or 2 EPs for an automatic advance. One grade per mission. Fatigued crew must roll. Replacements need one battle first. (p. 84)'),
      m.fatigued ? h('p', { class: 'warn' }, 'This crew member is Fatigued and must roll.') : null,
      h('div', { class: 'toolbar' },
        h('button', { class: 'btn primary', onclick: () => roll(AP.d6()) }, 'Roll D6'),
        h('label', { class: 'inl' }, 'or enter result ', h('input', { type: 'number', min: 1, max: 6, class: 'num sm', onchange: e => { const n = Number(e.target.value); if (n >= 1 && n <= 6) roll(n); } })),
        h('button', { class: 'btn', disabled: t.eps < 2 || m.fatigued, onclick: () => { t.eps -= 2; done('2 EPs'); } }, 'Spend 2 EP (have ' + t.eps + ')')),
      out);
    const close = AP.modal('Advance crew grade', body);
  }

  function tankCard(t, ti) {
    const d = AP.tankById(t.tankId), c = C();
    const upg = c ? c.upgrades : null;
    return h('article', { class: 'tank-card' },
      h('div', { class: 'tc-head' },
        h('button', { class: 'link big', onclick: () => AP.showTank(d.id, { calibre: t.calibre, tid: t.tid, name: t.name, crew: { cmd: t.crew.cmd.grade, gun: t.crew.gun.grade, drv: t.crew.drv.grade } }) }, d.name),
        ti === 0 ? h('span', { class: 'badge' }, 'Platoon Commander') : null,
        h('span', { class: 'sp-grow' }),
        h('button', { class: 'btn small', onclick: () => { if (confirm('Remove this tank from the roster?')) { S.tanks.splice(ti, 1); persist(); AP.rerender(); } } }, 'Remove')),
      h('div', { class: 'grid4' },
        h('label', null, 'Tank ID', h('input', { type: 'text', class: 'num sm', maxlength: 3, value: t.tid, onchange: e => { t.tid = e.target.value; persist(); } })),
        h('label', null, 'Name', h('input', { type: 'text', value: t.name, onchange: e => { t.name = e.target.value; persist(); } })),
        h('div', null, h('span', { class: 'lab' }, 'EPs'), h('span', { class: 'stepper' }, h('button', { class: 'btn small', onclick: () => { t.eps = Math.max(0, t.eps - 1); persist(); AP.rerender(); } }, '-'), h('b', null, t.eps), h('button', { class: 'btn small', onclick: () => { t.eps++; persist(); AP.rerender(); } }, '+'))),
        h('div', null, h('span', { class: 'lab' }, 'Kills (lower / higher)'), h('span', { class: 'hint' }, t.kills.low + ' / ' + t.kills.high))),
      h('label', null, 'Last battle damage', h('input', { type: 'text', value: t.damage, onchange: e => { t.damage = e.target.value; persist(); } })),
      h('table', { class: 'data crew' },
        h('thead', null, h('tr', null, ['Role', 'Name', 'Grade', 'Quirk', 'Fatigued', 'Wounded', ''].map(x => h('th', null, x)))),
        h('tbody', null, ROLES.map(([k, l]) => crewRow(t, ti, k, l)))),
      h('details', null, h('summary', null, 'Upgrades (' + t.upgrades.length + ')', c ? AP.pageRef(c.upgradesPage) : AP.pageRef(85)),
        upg ? h('div', { class: 'checks' }, upg.map(u => h('label', { class: 'chk', title: u.text }, h('input', { type: 'checkbox', checked: t.upgrades.includes(u.name), onchange: e => {
          if (e.target.checked) { if (t.eps < 1) { e.target.checked = false; AP.toast('An upgrade costs 1 EP.'); return; } t.eps -= 1; t.upgrades.push(u.name); } else t.upgrades = t.upgrades.filter(x => x !== u.name);
          persist(); AP.rerender(); } }), u.name + (u.single ? ' (single use)' : '') + ' - ' + u.text)))
          : h('input', { type: 'text', placeholder: 'Upgrades, comma separated', value: t.upgrades.join(', '), onchange: e => { t.upgrades = e.target.value.split(',').map(x => x.trim()).filter(Boolean); persist(); } }),
        h('p', { class: 'hint' }, 'Each upgrade costs 1 EP, once per tank. Upgrades are lost with the tank.')));
  }

  function addTankRow() {
    const st = addTankRow.st || (addTankRow.st = {});
    const opts = AP.tanksOwned().filter(t => t.nation === S.nation);
    if (!opts.length) return h('p', { class: 'hint' }, 'No tanks for this nation in the books you have selected.');
    return h('div', { class: 'toolbar' },
      sel(opts.map(t => [t.id, t.name + ' (' + t.date + ')']), st.id || opts[0].id, v => { st.id = v; }),
      h('button', { class: 'btn', onclick: () => { S.tanks.push(makeTank(st.id || opts[0].id, 'medium')); persist(); AP.rerender(); } }, 'Add tank'));
  }

  function rosterTab() {
    const c = cmdr();
    const pool = S.reserve;
    return h('div', null,
      h('section', { class: 'card' }, h('h2', null, 'Platoon Commander'),
        c ? h('div', { class: 'grid4' },
          h('label', null, 'Name', h('input', { type: 'text', value: c.name, onchange: e => { c.name = e.target.value; persist(); } })),
          h('div', null, h('span', { class: 'lab' }, 'Grade'), h('b', null, AP.gradeLabel(c.grade))),
          h('div', null, h('span', { class: 'lab' }, 'Person of influence'), h('b', null, S.influence == null ? 'not rolled' : S.influence ? 'Yes' : 'No')),
          h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: c.fatigued, onchange: e => { c.fatigued = e.target.checked; persist(); } }), 'Fatigued')) : h('p', { class: 'hint' }, 'Add a tank. The first tank is the Platoon Commander tank.'),
        h('p', { class: 'hint' }, 'Decorations: ' + (decos().length ? decoNames().join(', ') : 'none yet') + '. Ace skills: ' + (S.ace.skills.length ? S.ace.skills.join(', ') : 'none') + '. See the Reputation tab.')),
      S.tanks.map(tankCard),
      h('section', { class: 'card' }, h('h3', null, 'Add a tank'), addTankRow()),
      h('section', { class: 'card' }, h('h3', null, 'Reserve crew pool'),
        pool.length ? h('ul', null, pool.map(r => h('li', null, r.name + ' (' + r.grade + ')' + (S.battles.length >= r.returnAfter ? ', ready' : ', wounded, available after battle ' + r.returnAfter)))) : h('p', { class: 'hint' }, 'Empty. Wounded crew appear here until they return.'),
        S.memorial.length ? h('p', { class: 'hint' }, 'Killed in action: ' + S.memorial.map(m => m.name + ' (' + m.tank + ')').join(', ')) : null));
  }

  /* ---------- reputation ---------- */
  function decoNames() {
    const c = C(); const col = { British: 1, US: 2, German: 3, Soviet: 4 }[S.nation];
    return decos().map(rp => c ? c.reputation.decorations.find(d => d[0] === rp)[col] : 'Decoration (' + rp + ' RPs)');
  }

  function reputationTab() {
    const c = C();
    const cells = [];
    for (let i = 0; i <= 8; i++) {
      const mark = [];
      if ([2, 4, 6].includes(i)) mark.push(h('span', { class: 'mk deco' + (S.peak >= i ? ' got' : ''), title: 'Decoration' }, '★'));
      if ([3, 7].includes(i)) mark.push(h('span', { class: 'mk refit' + (S.peak >= i ? ' got' : ''), title: 'Refit' }, 'R'));
      cells.push(h('div', { class: 'rp' + (S.rps === i ? ' here' : '') + (S.peak >= i ? ' reached' : '') }, h('div', { class: 'n' }, i), h('div', null, mark)));
    }
    const ex = S.rps > 8 ? S.rps - 8 : 0;
    const cm = cmdr();
    const aceReq = [
      ['Commander grade is Veteran', cm && cm.grade === 'veteran'],
      ['At least one decoration', decos().length > 0],
      ['Won the previous mission', S.battles.length && S.battles[S.battles.length - 1].result === 'win']];
    const eligible = aceReq.every(r => r[1]) && !S.ace.is;
    const aceNo = h('div', { class: 'hint' }, S.ace.dice.length ? 'Last roll: ' + S.ace.dice.join(', ') : '');
    return h('div', null,
      h('section', { class: 'card' }, h('h2', null, 'Reputation'),
        h('div', { class: 'rpchart' }, cells, h('div', { class: 'rp extra' }, h('div', { class: 'n' }, 'Extra'), h('div', null, ex || ''))),
        h('div', { class: 'toolbar' },
          h('span', { class: 'stepper' }, h('button', { class: 'btn small', onclick: () => { addRp(-1, 'manual'); persist(); AP.rerender(); } }, '-1 RP'), h('b', null, S.rps + ' RPs'), h('button', { class: 'btn small', onclick: () => { addRp(1, 'manual'); persist(); AP.rerender(); } }, '+1 RP')),
          h('span', { class: 'hint' }, 'Highest reached: ' + S.peak)),
        c ? h('ul', null, c.reputation.rules.map(r => h('li', null, r))) : h('p', { class: 'hint' }, 'Reputation rules are on p. 86 of the rulebook.')),
      h('section', { class: 'card' }, h('h3', null, 'Decorations and refits'),
        decos().length ? h('ul', null, decoNames().map(n => h('li', null, n))) : h('p', { class: 'hint' }, 'No decorations yet. They come at 2, 4 and 6 RPs.'),
        [3, 7].map(r => h('label', { class: 'chk' }, h('input', { type: 'checkbox', disabled: S.peak < r, checked: !!S.refitUsed[r], onchange: e => { S.refitUsed[r] = e.target.checked; persist(); } }),
          'Refit at ' + r + ' RPs ' + (S.peak >= r ? (S.refitUsed[r] ? '(used)' : '(available)') : '(not reached)'))),
        h('p', { class: 'hint' }, 'A refit lets you swap tanks for ones that cost more, and are up to one Class higher. Edit tanks in the Roster tab.')),
      h('section', { class: 'card' }, h('h3', null, 'Person of influence'),
        h('p', null, S.influence == null ? 'Not rolled yet. A 5 or 6 makes you a person of influence and you start with 1 RP.' : S.influence ? 'Yes. After each battle roll for a bonus or penalty (applied automatically when you record a battle).' : 'No.'),
        S.influence == null ? h('div', { class: 'toolbar' }, h('button', { class: 'btn', onclick: () => { const r = AP.d6(); S.influence = r >= 5; if (S.influence && S.battles.length === 0) addRp(1, 'person of influence'); persist(); AP.rerender(); AP.toast('Rolled ' + r + (r >= 5 ? ': person of influence' : ': not this time')); } }, 'Roll D6'),
          h('button', { class: 'btn', onclick: () => { S.influence = true; if (!S.battles.length) addRp(1, 'person of influence'); persist(); AP.rerender(); } }, 'Set: yes'), h('button', { class: 'btn', onclick: () => { S.influence = false; persist(); AP.rerender(); } }, 'Set: no')) : null),
      h('section', { class: 'card' }, h('h3', null, 'Ace status', c ? AP.pageRef(c.ace.page) : AP.pageRef(87)),
        S.ace.is ? h('p', { class: 'ok' }, 'You are an Ace Commander.') : h('div', null,
          h('ul', { class: 'plain' }, aceReq.map(r => h('li', { class: r[1] ? 'ok' : 'bad' }, (r[1] ? '✓ ' : '✗ ') + r[0]))),
          c ? h('p', { class: 'hint' }, c.ace.text) : null,
          h('div', { class: 'toolbar' },
            h('button', { class: 'btn', disabled: !eligible, onclick: () => { const dice = Array.from({ length: Math.max(1, S.rps) }, AP.d6); S.ace.dice = dice; if (dice.includes(6)) { S.ace.is = true; cm.grade = 'ace'; AP.toast('Ace status achieved.'); } else AP.toast('No 6. Try again after your next win.'); persist(); AP.rerender(); } }, 'Roll for Ace status (' + Math.max(1, S.rps) + ' dice)'),
            h('button', { class: 'btn small', onclick: () => { S.ace.is = true; cm.grade = 'ace'; persist(); AP.rerender(); } }, 'Set as Ace'))),
        aceNo,
        S.ace.is ? aceSkills() : null));
  }
  function aceSkills() {
    const c = C(); const allowed = decos().length;
    const wrap = h('div', null, h('h4', null, 'Ace skills (' + S.ace.skills.length + ' of ' + allowed + ')'));
    if (c) {
      wrap.append(h('div', { class: 'checks' }, c.aceSkills.map(a => h('label', { class: 'chk', title: a.text }, h('input', { type: 'checkbox', checked: S.ace.skills.includes(a.name), onchange: e => {
        if (e.target.checked) { if (S.ace.skills.length >= allowed) { e.target.checked = false; AP.toast('One Ace Skill per decoration.'); return; } S.ace.skills.push(a.name); } else S.ace.skills = S.ace.skills.filter(x => x !== a.name);
        persist(); AP.rerender(); } }), a.name + ' - ' + a.text))));
    } else wrap.append(h('input', { type: 'text', placeholder: 'Ace skills, comma separated (see p. 88)', value: S.ace.skills.join(', '), onchange: e => { S.ace.skills = e.target.value.split(',').map(x => x.trim()).filter(Boolean); persist(); } }));
    wrap.append(h('p', { class: 'hint' }, 'If an Ace tank is knocked out or destroyed the opponent scores 2 bonus VPs, 3 if it brews up.'));
    return wrap;
  }

  /* ---------- battles ---------- */
  function outcomeResult(cond, startFatigued, roll) {
    const c = C(); if (!c || !roll) return null;
    const row = c.crewOutcome.conditions.find(x => x.key === cond).rows[roll - 1];
    return row[startFatigued ? 1 : 0];
  }

  function recordModal() {
    const f = { mission: S.battles.length === 0 ? 1 : 1, result: 'win', notes: '', t: {} };
    S.tanks.forEach(t => { f.t[t.uid] = { cond: 'undamaged', low: 0, high: 0, rested: false }; });
    const M = AP.text ? AP.text.missions.list : [1, 2, 3, 4, 5, 6].map(n => ({ n, name: 'Mission ' + n }));
    const rows = S.tanks.map((t, i) => {
      const d = AP.tankById(t.tankId), x = f.t[t.uid];
      return h('tr', null, h('td', null, (t.tid || i + 1) + ' ' + d.name),
        h('td', null, sel(COND, x.cond, v => { x.cond = v; })),
        h('td', null, h('input', { type: 'number', min: 0, class: 'num sm', value: 0, onchange: e => { x.low = Math.max(0, Number(e.target.value) || 0); } })),
        h('td', null, h('input', { type: 'number', min: 0, class: 'num sm', value: 0, onchange: e => { x.high = Math.max(0, Number(e.target.value) || 0); } })),
        h('td', { class: 'c' }, h('input', { type: 'checkbox', onchange: e => { x.rested = e.target.checked; } })));
    });
    const body = h('div', null,
      h('div', { class: 'grid2' },
        h('label', null, 'Mission', sel(M.map(m => [m.n, m.n + '. ' + m.name]), f.mission, v => { f.mission = Number(v); })),
        h('label', null, 'Result for you', sel([['win', 'Won'], ['loss', 'Lost'], ['draw', 'Drawn']], f.result, v => { f.result = v; }))),
      h('label', null, 'Notes', h('input', { type: 'text', onchange: e => { f.notes = e.target.value; } })),
      h('div', { class: 'tablewrap' }, h('table', { class: 'data' },
        h('thead', null, h('tr', null, ['Tank', 'Condition at the end', 'Kills: equal or lower Class', 'Kills: higher Class', 'Rested'].map(x => h('th', null, x)))), h('tbody', null, rows))),
      h('p', { class: 'hint' }, 'EPs: 1 for taking part, 1 for being on the winning side, 1 per kill of equal or lower Class, 2 per kill of higher Class. Rested tanks earn nothing and their crews recover from Fatigue. (p. 82) A win gives you 1 RP. Add any other EPs by hand in the Roster tab.'),
      h('div', { class: 'toolbar' }, h('button', { class: 'btn primary', onclick: () => { commitBattle(f); close(); } }, 'Record battle')));
    const close = AP.modal('Record a battle', body, { wide: true });
  }

  function commitBattle(f) {
    const b = { n: S.battles.length + 1, mission: f.mission, result: f.result, notes: f.notes, tanks: {}, rep: [], pending: true, rolls: {}, recovery: {} };
    S.tanks.forEach(t => {
      const x = f.t[t.uid];
      const ep = x.rested ? 0 : 1 + (f.result === 'win' ? 1 : 0) + x.low + 2 * x.high;
      b.tanks[t.uid] = { cond: x.cond, low: x.low, high: x.high, rested: x.rested, ep, name: AP.tankById(t.tankId).name, tid: t.tid };
      t.eps += ep; t.kills.low += x.low; t.kills.high += x.high; t.damage = x.rested ? 'Rested' : COND_LABEL[x.cond];
      if (x.rested) ROLES.forEach(([k]) => { t.crew[k].fatigued = false; });
    });
    if (f.result === 'win') { addRp(1, 'win'); b.rep.push('+1 RP for the win'); }
    if (S.influence) {
      const r = AP.d6();
      if (f.result === 'win' && r >= 5) { addRp(1, 'influence'); b.rep.push('+1 RP influence (rolled ' + r + ')'); }
      else if (f.result === 'loss' && r <= 2) { addRp(-1, 'influence'); b.rep.push('-1 RP influence (rolled ' + r + ')'); }
      else b.rep.push('Influence roll ' + r + ': no change');
    }
    S.battles.push(b); persist(); AP.rerender();
  }

  function outcomesPanel(b) {
    const c = C(), rows = [];
    S.tanks.forEach((t, ti) => {
      const bt = b.tanks[t.uid]; if (!bt || bt.rested) return;
      ROLES.forEach(([k, l]) => {
        const m = t.crew[k]; if (m.vacant) return;
        const key = t.uid + k; const rec = b.rolls[key] || (b.rolls[key] = { start: m.fatigued, roll: null, result: null });
        const res = c ? outcomeResult(bt.cond, rec.start, rec.roll) : rec.result;
        const setRoll = n => { rec.roll = n; persist(); AP.rerender(); };
        rows.push(h('tr', null,
          h('td', null, (t.tid || ti + 1) + ' ' + l), h('td', null, m.name || '–'), h('td', null, rec.start ? 'Fatigued' : 'Fresh'), h('td', null, COND_LABEL[bt.cond]),
          c ? h('td', null, h('span', { class: 'rollrow' }, h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: rec.roll || '', onchange: e => { const n = Number(e.target.value); setRoll(n >= 1 && n <= 6 ? n : null); } }), h('button', { class: 'btn small', onclick: () => setRoll(AP.d6()) }, 'Roll'),
            rec.roll ? h('button', { class: 'btn small', title: 'Spend 1 EP to re-roll', disabled: t.eps < 1, onclick: () => { t.eps -= 1; setRoll(AP.d6()); } }, 'Re-roll (1 EP)') : null))
            : h('td', null, h('span', { class: 'hint' }, 'p. 83')),
          h('td', null, c ? (res ? h('b', null, res + (ti === 0 && k === 'cmd' && /Wounded|KIA/.test(res) ? ' (counts as Fatigued)' : '')) : '–')
            : sel([['', '?']].concat(RESULTS.map(r => [r, r])), rec.result || '', v => { rec.result = v || null; persist(); })),
          h('td', null, '')));
        rec.res = res;
      });
    });
    const rec = [];
    S.tanks.forEach((t, ti) => {
      const bt = b.tanks[t.uid]; if (!bt) return;
      if (bt.cond === 'crippled') {
        const r = b.recovery[t.uid] || (b.recovery[t.uid] = { roll: null });
        const col = b.result === 'win' ? 1 : 2;
        const row = c ? c.recovery.rows.find(x => { const [a, z] = x[0].split('-').map(Number); return r.roll >= a && r.roll <= z; }) : null;
        rec.push(h('div', { class: 'toolbar' }, h('b', null, (t.tid || ti + 1) + ' ' + bt.name + ': '), 'recovery roll ',
          h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: r.roll || '', onchange: e => { const n = Number(e.target.value); r.roll = n >= 1 && n <= 6 ? n : null; persist(); AP.rerender(); } }),
          h('button', { class: 'btn small', onclick: () => { r.roll = AP.d6(); persist(); AP.rerender(); } }, 'Roll'),
          row ? h('b', null, b.result === 'draw' ? ' ' + row[1] + ' if you won, ' + row[2] + ' if you lost (draw: agree)' : ' ' + row[col]) : (c ? null : h('span', { class: 'hint' }, ' see p. 85'))));
      } else if (['ko', 'destroyed', 'brewed'].includes(bt.cond)) {
        rec.push(h('div', null, h('b', null, (t.tid || ti + 1) + ' ' + bt.name + ': '), 'lost. A replacement of the same model joins for the next battle. Surviving crew move across. Upgrades are lost.'));
      }
    });
    const apply = () => {
      S.tanks.forEach((t, ti) => {
        const bt = b.tanks[t.uid]; if (!bt || bt.rested) return;
        ROLES.forEach(([k]) => {
          const m = t.crew[k]; const rc = b.rolls[t.uid + k]; if (m.vacant || !rc || !rc.res) return;
          let r = rc.res; const ast = r.endsWith('*'); r = r.replace('*', '');
          if (ti === 0 && k === 'cmd') { if (r === 'Wounded' || r === 'KIA') r = 'Fatigued'; if (ast) { addRp(1, 'heroic deed'); b.rep.push('+1 RP heroic deed'); } }
          if (r === 'Fresh') m.fatigued = false;
          else if (r === 'Fatigued') m.fatigued = true;
          else if (r === 'Wounded') { S.reserve.push({ name: m.name || ROLE_NAME[k], grade: m.grade === 'ace' ? 'veteran' : m.grade, quirk: m.quirk, returnAfter: b.n + 1 }); Object.assign(m, newCrew('green'), { vacant: true, wounded: false }); }
          else if (r === 'KIA') { S.memorial.push({ name: m.name || ROLE_NAME[k], tank: AP.tankById(t.tankId).name }); Object.assign(m, newCrew('green'), { vacant: true }); }
        });
        if (['ko', 'destroyed', 'brewed'].includes(bt.cond)) t.upgrades = [];
        const rv = b.recovery[t.uid];
        if (bt.cond === 'crippled' && rv && rv.roll && c) { const row = c.recovery.rows.find(x => { const [a, z] = x[0].split('-').map(Number); return rv.roll >= a && rv.roll <= z; }); if (row && row[b.result === 'win' ? 1 : 2] === 'Destroyed') t.upgrades = []; }
      });
      b.pending = false; persist(); AP.rerender();
    };
    return h('section', { class: 'card pending' }, h('h3', null, 'Battle ' + b.n + ': crew outcomes'),
      c ? h('ul', { class: 'hint' }, c.crewOutcome.notes.map(n => h('li', null, n))) : h('p', { class: 'hint' }, 'Look up each crew member on the Crew Outcome tables (p. 83) and pick the result.'),
      h('div', { class: 'tablewrap' }, h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Crew', 'Name', 'Started', 'Tank end state', 'D6', 'Result', ''].map(x => h('th', null, x)))), h('tbody', null, rows))),
      rec.length ? h('div', null, h('h4', null, 'Tank recovery'), rec) : null,
      h('div', { class: 'toolbar' }, h('button', { class: 'btn primary', onclick: apply }, 'Apply outcomes to the roster'), h('span', { class: 'hint' }, 'Wounded crew go to the reserve pool and return after the next battle. KIA leave the tank vacant.')));
  }

  function battlesTab() {
    const last = S.battles[S.battles.length - 1];
    const over = S.battles.length >= S.target;
    const c = C();
    return h('div', null,
      h('div', { class: 'toolbar' },
        h('button', { class: 'btn primary', disabled: !!(last && last.pending), onclick: () => { if (!S.tanks.length) { AP.toast('Add a tank first.'); return; } recordModal(); } }, 'Record a battle'),
        last && last.pending ? h('span', { class: 'hint' }, 'Apply the crew outcomes for battle ' + last.n + ' first.') : null,
        S.battles.length === 0 ? h('span', { class: 'hint' }, 'First battle: Armoured Clash (p. 70).') : null),
      last && last.pending ? outcomesPanel(last) : null,
      over ? h('section', { class: 'card' }, h('h3', null, S.variable ? 'Variable ending' : 'Campaign length reached'),
        S.variable && c ? h('p', null, c.ending.variable) : null,
        h('p', null, 'You have ' + S.rps + ' RPs. Opponent has ' + S.oppRps + '. ' + (S.rps > S.oppRps ? 'You lead.' : S.rps < S.oppRps ? 'Opponent leads.' : 'Tied. Most battles won decides it, then an extra battle.') + (c ? ' (p. ' + c.ending.page + ')' : ' (p. 87)')),
        h('div', { class: 'toolbar' }, h('button', { class: 'btn', onclick: () => { S.target += 1; persist(); AP.rerender(); } }, 'Play another battle'))) : null,
      h('section', { class: 'card' }, h('h3', null, 'Battle history'),
        S.battles.length ? h('table', { class: 'data' }, h('thead', null, h('tr', null, ['#', 'Mission', 'Result', 'Reputation', 'Notes'].map(x => h('th', null, x)))),
          h('tbody', null, S.battles.map(b => h('tr', null, h('td', null, b.n), h('td', null, b.mission + (AP.text ? '. ' + AP.text.missions.list[b.mission - 1].name : '')), h('td', null, { win: 'Won', loss: 'Lost', draw: 'Drawn' }[b.result]), h('td', null, b.rep.join('; ') || '–'), h('td', null, b.notes || ''))))) : h('p', { class: 'hint' }, 'No battles yet.'),
        S.battles.length ? h('div', { class: 'toolbar' }, h('button', { class: 'btn small', onclick: () => { if (confirm('Remove the last battle record? EPs, kills and RPs already awarded stay as they are. Fix them by hand.')) { S.battles.pop(); persist(); AP.rerender(); } } }, 'Remove last battle')) : null));
  }

  /* ---------- quirks ---------- */
  function quirksTab() {
    const c = C();
    if (!c) return h('section', { class: 'card' }, h('p', null, 'Quirks are on pp. 80-81 of the rulebook. Type them into the roster by hand.'));
    const q = S.quirkRoll || (S.quirkRoll = { tens: null, units: null });
    const score = q.tens && q.units ? q.tens * 10 + q.units : null;
    const hit = score ? c.quirks.find(x => score >= x.r[0] && score <= x.r[1]) : null;
    const nTanks = Math.min(4, S.tanks.length) || 1;
    const nr = S.quirkCount;
    return h('div', null,
      h('section', { class: 'card' }, h('h3', null, 'How many quirks?', AP.pageRef(c.quirkCount.page)),
        h('p', { class: 'hint' }, c.quirkRules),
        h('div', { class: 'toolbar' }, h('button', { class: 'btn', onclick: () => { const r = AP.d6(); S.quirkCount = { roll: r, n: c.quirkCount.rows[r - 1][nTanks] }; persist(); AP.rerender(); } }, 'Roll D6 (' + nTanks + ' tank' + (nTanks > 1 ? 's' : '') + ')'),
          nr ? h('b', null, 'Rolled ' + nr.roll + ': ' + nr.n + ' quirk' + (nr.n === 1 ? '' : 's')) : null)),
      h('section', { class: 'card' }, h('h3', null, 'Roll a quirk'),
        h('div', { class: 'toolbar' },
          h('button', { class: 'btn', onclick: () => { q.tens = AP.d6(); q.units = AP.d6(); persist(); AP.rerender(); } }, 'Roll tens then units'),
          h('label', { class: 'inl' }, 'Tens ', h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: q.tens || '', onchange: e => { q.tens = Number(e.target.value) || null; persist(); AP.rerender(); } })),
          h('label', { class: 'inl' }, 'Units ', h('input', { type: 'number', min: 1, max: 6, class: 'num sm', value: q.units || '', onchange: e => { q.units = Number(e.target.value) || null; persist(); AP.rerender(); } }))),
        hit ? h('p', null, h('b', null, score + ': ' + hit.name + (hit.role ? ' (' + hit.role + ')' : '')), ' ' + hit.text) : null),
      h('section', { class: 'card' }, h('h3', null, 'All quirks', AP.pageRef(81)),
        h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Roll', 'Quirk', 'Role', 'Effect'].map(x => h('th', null, x)))),
          h('tbody', null, c.quirks.map(x => h('tr', null, h('td', null, x.r[0] + '-' + x.r[1]), h('td', null, x.name), h('td', null, x.role || 'Any'), h('td', null, x.text)))))));
  }

  function refTab() {
    const c = C();
    if (!c) return h('section', { class: 'card' }, h('p', null, 'The Crew Outcome tables are on p. 83, Tank Recovery on p. 85, upgrades on p. 85, Reputation on p. 86.'));
    const cmap = c.crewOutcome;
    return h('div', { class: 'cols2' },
      cmap.conditions.map(cd => h('section', { class: 'card ref' }, h('h3', null, cd.name, AP.pageRef(cmap.page)),
        h('table', { class: 'data narrow' }, h('thead', null, h('tr', null, ['D6', 'Fresh', 'Fatigued'].map(x => h('th', null, x)))), h('tbody', null, cd.rows.map((r, i) => h('tr', null, h('td', null, i + 1), h('td', null, r[0]), h('td', null, r[1]))))))),
      h('section', { class: 'card ref' }, h('h3', null, 'Tank recovery', AP.pageRef(c.recovery.page)), h('table', { class: 'data narrow' }, h('thead', null, h('tr', null, c.recovery.cols.map(x => h('th', null, x)))), h('tbody', null, c.recovery.rows.map(r => h('tr', null, r.map(x => h('td', null, x)))))), h('p', { class: 'hint' }, c.recovery.note)),
      h('section', { class: 'card ref' }, h('h3', null, 'Experience points', AP.pageRef(82)), h('table', { class: 'data narrow' }, h('tbody', null, c.xp.map(r => h('tr', null, h('td', null, r[0]), h('td', null, r[1])))))),
      h('section', { class: 'card ref' }, h('h3', null, 'Crew rules', AP.pageRef(84)), c.crewRules.map(r => h('p', null, h('b', null, r[0] + '. '), r[1]))));
  }

  /* ---------- printing ---------- */
  function printRoster(blank) {
    const box = (label, val) => h('div', { class: 'pr-f' }, h('span', null, label), h('b', null, blank ? '' : val));
    const tanks = blank ? [0, 1, 2, 3].map(() => null) : S.tanks.slice(0, 6);
    const g = x => (blank || !x ? '' : AP.gradeLabel(x.grade) + (x.vacant ? ' (vacant)' : ''));
    const rep = h('div', { class: 'pr-rep' }, h('b', null, 'Reputation chart'), h('div', { class: 'pr-repcells' },
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => h('div', { class: (!blank && S.peak >= i ? 'got' : '') + (!blank && S.rps === i ? ' here' : '') }, h('span', null, i), [2, 4, 6].includes(i) ? h('i', null, '★') : [3, 7].includes(i) ? h('i', null, 'R') : ''))
        .concat([h('div', null, h('span', null, 'Extra'), (!blank && S.rps > 8) ? S.rps - 8 : '')])), h('small', null, '★ decoration, R refit'));
    const cmdr0 = !blank && S.tanks[0] ? S.tanks[0].crew.cmd : null;
    const out = h('div', { class: 'pr-roster' },
      h('h1', null, 'Platoon roster' + (blank ? '' : ': ' + S.name)),
      h('div', { class: 'pr-wl' }, h('b', null, 'Missions won / lost'), Array.from({ length: 10 }, (_, i) => h('div', null, blank || !S.battles[i] ? '' : ({ win: 'W', loss: 'L', draw: 'D' })[S.battles[i].result]))),
      h('div', { class: 'pr-block' }, h('h3', null, 'Platoon Commander'),
        h('div', { class: 'pr-row' }, box('Name', cmdr0 ? cmdr0.name : ''), box('Crew grade', cmdr0 ? AP.gradeLabel(cmdr0.grade) : ''), box('Person of influence?', S.influence == null ? '' : S.influence ? 'Yes' : 'No'), box('Fatigued?', cmdr0 && cmdr0.fatigued ? 'Yes' : '')),
        h('div', { class: 'pr-row' }, box('Decorations', blank ? '' : decoNames().join(', '))), h('div', { class: 'pr-row' }, box('Ace skills', blank ? '' : S.ace.skills.join(', ')))),
      h('div', { class: 'pr-block' }, rep),
      tanks.map((t, i) => {
        const d = t ? AP.tankById(t.tankId) : null;
        return h('div', { class: 'pr-block' },
          h('div', { class: 'pr-row' }, box('Tank', d ? d.name + (t.name ? ' "' + t.name + '"' : '') : ''), box('Tank ID', t ? t.tid : ''), box('EPs', t ? t.eps : '')),
          h('div', { class: 'pr-row' }, box('Upgrades', t ? t.upgrades.join(', ') : ''), box('Damage sustained', t ? t.damage : ''), box('Kills: equal or lower / higher', t ? t.kills.low + ' / ' + t.kills.high : '')),
          h('table', { class: 'data' }, h('thead', null, h('tr', null, ['Role', 'Name', 'Crew grade', 'Quirk', 'Fatigued?', 'Wounded?'].map(x => h('th', null, x)))),
            h('tbody', null, ROLES.map(([k, l]) => { const m = t ? t.crew[k] : null; return h('tr', null, h('td', null, l), h('td', null, m ? m.name : ''), h('td', null, g(m)), h('td', null, m ? m.quirk : ''), h('td', null, m && m.fatigued ? 'Yes' : ''), h('td', null, m && m.wounded ? 'Yes' : '')); }))),
          null);
      }),
      h('div', { class: 'pr-block' }, h('b', null, 'Reserve crew pool: '), blank ? '' : S.reserve.map(r => r.name + ' (' + r.grade + ')').join(', ')));
    return out;
  }
  function printLog() {
    return h('div', { class: 'pr-roster' }, h('h1', null, 'Battle log: ' + S.name),
      h('table', { class: 'data' }, h('thead', null, h('tr', null, ['#', 'Mission', 'Result', 'Tank results', 'Reputation', 'Notes'].map(x => h('th', null, x)))),
        h('tbody', null, S.battles.map(b => h('tr', null, h('td', null, b.n), h('td', null, b.mission), h('td', null, { win: 'Won', loss: 'Lost', draw: 'Drawn' }[b.result]),
          h('td', null, Object.values(b.tanks).map(t => t.tid + ' ' + COND_LABEL[t.cond] + ' (' + t.low + '/' + t.high + ' kills, +' + t.ep + ' EP)').join('; ')), h('td', null, b.rep.join('; ')), h('td', null, b.notes))))),
      h('p', null, 'Totals: ' + wins() + ' won, ' + losses() + ' lost. RPs ' + S.rps + '.'));
  }

  AP.addView('campaign', root => {
    init();
    if (AP.store.get('pending', null) && !S) { setupView(root); return; }
    if (!S) { setupView(root); return; }
    const tabs = [['roster', 'Roster'], ['rep', 'Reputation'], ['battles', 'Battles'], ['quirks', 'Quirks'], ['ref', 'Tables']];
    root.append(h('h1', null, 'Campaign tracker'), header(),
      h('div', { class: 'tabs' }, tabs.map(([k, l]) => h('button', { class: 'tab' + (tab === k ? ' on' : ''), onclick: () => { tab = k; AP.rerender(); } }, l))),
      tab === 'roster' ? rosterTab() : tab === 'rep' ? reputationTab() : tab === 'battles' ? battlesTab() : tab === 'quirks' ? quirksTab() : refTab());
  });
})();
