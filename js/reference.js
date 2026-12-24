/* Quick reference: tables, tank data, weapon data, traits */
(function () {
  const AP = window.AP, h = AP.h;
  let tab = AP.store.get('refTab', 'turn');
  const tanksState = { q: '', nation: '', cls: '', sort: 'name', dir: 1 };

  function box(title, page, ...kids) {
    return h('section', { class: 'card ref' }, h('h3', null, title, page ? AP.pageRef(page) : null), kids);
  }
  function tbl(cols, rows, cls) {
    return h('table', { class: 'data ' + (cls || '') },
      cols ? h('thead', null, h('tr', null, cols.map(c => h('th', null, c)))) : null,
      h('tbody', null, rows.map(r => h('tr', null, r.map(c => h('td', null, c))))));
  }

  /* Ordered by when you need it: the turn, then shooting, then crew checks, then pre-game set-up. */
  const FALLBACK = {
    turn: [['Turn sequence: initiative, action and admin phases', 'pp. 18-23'], ['Movement commands', 'pp. 24-27'], ['Tactical actions', 'pp. 26-36']],
    shoot: [['Fire Main Gun: ammunition, targeting, range', 'pp. 36-39'], ['Hit location', 'p. 40'], ['Penetration and damage', 'pp. 42-43'], ['Tank destruction', 'p. 43']],
    crew: [['Crew test', 'p. 16'], ['Radio check', 'p. 20'], ['Button Up!', 'p. 47'], ['Veteran perks', 'p. 11']],
    build: [['Crew Grade Stars', 'p. 9'], ['A Touch of Class method', 'p. 10'], ['Special Ammunition', 'p. 14']]
  };
  function fallback(key) {
    return h('section', { class: 'card' },
      h('p', null, 'These are in the rulebook. The full quick reference table is on p. 107.'),
      h('table', { class: 'data narrow' }, h('tbody', null, FALLBACK[key].map(r => h('tr', null, h('td', null, r[0]), h('td', null, r[1]))))));
  }
  function step(n, title, page, ...kids) {
    const span = n && n.span; if (span) n = n.n;
    return h('section', { class: 'card ref step' + (span ? ' span' : '') },
      h('h3', null, h('span', { class: 'stepn' }, n), title, page ? AP.pageRef(page) : null), kids);
  }
  function lead(text) { return h('p', { class: 'hint when' }, text); }

  function turnTab() {
    const T = AP.text; if (!T) return fallback('turn');
    const roman = ['1', '2', '3'];
    return h('div', null,
      lead('Use this during play. Each turn runs left to right: initiative, three action phases, then admin.'),
      h('div', { class: 'flow' }, T.turn.map((p, i) => step(roman[i], p.name.replace(/^[IVX]+\.\s*/, ''), p.page, h('ol', null, p.steps.map(x => h('li', null, x)))))),
      h('h2', { class: 'sec' }, 'In each action phase, every tank gets one of each'),
      h('div', { class: 'cols2' },
        step('A', 'Movement command', T.movementPage, tbl(null, T.movement)),
        step('B', 'Tactical action', 26, T.tactical.map(g => h('div', null, h('b', null, g.group), h('div', { class: 'chips' }, g.items.map(i => h('span', { class: 'chipref' }, i[0], AP.pageRef(i[1])))))))));
  }

  function shootTab() {
    const T = AP.text; if (!T) return fallback('shoot');
    return h('div', null,
      lead('Use this each time a tank fires its main gun. Work down the steps in order.'),
      h('div', { class: 'flow wide' },
        step(1, 'Can it fire?', T.firing.page,
          h('b', null, 'You need all of these'), h('ul', null, T.firing.prereq.map(x => h('li', null, x)))),
        step(2, 'Fire and hit', 36,
          h('ol', null, T.firing.steps.slice(0, 2).map(x => h('li', null, x[0] + ' ', AP.pageRef(x[1])))),
          h('p', { class: 'hint' }, 'Hit numbers and penetration by gun are in the Guns tab. Tank armour is in the Tanks tab.')),
        step(3, 'Hit location', T.hitLocation.page, tbl(T.hitLocation.cols, T.hitLocation.rows)),
        step(4, 'Penetration', T.penetration.page, tbl(['Total Penetration value', 'Result'], T.penetration.rows)),
        step(5, 'Tank destruction', T.destruction.page, tbl(T.destruction.cols, T.destruction.rows))));
  }

  function crewTab() {
    const T = AP.text; if (!T) return fallback('crew');
    return h('div', null,
      lead('Checks that come up during play, in the order they usually do: radio at the start of a turn, crew tests when something goes wrong, Button Up! when a Commander is hit.'),
      h('div', { class: 'cols2' },
        step({ n: 1, span: true }, 'Radio check', T.radio.page, tbl(['Nation'].concat(T.radio.cols), T.radio.rows), h('p', { class: 'hint' }, T.radio.note)),
        step(2, 'Crew test', T.crewTest.page, tbl(['Crew Grade', 'Passes on'], T.crewTest.rows), h('p', { class: 'hint' }, T.crewTest.note)),
        step(3, 'Button Up!', T.buttonUp.page, tbl(['D6', 'Result'], T.buttonUp.rows)),
        step(4, 'Veteran perks', 11, tbl(null, Object.entries(T.veteranPerks)))));
  }

  function buildTab() {
    const T = AP.text; if (!T) return fallback('build');
    return h('div', null,
      lead('Use this when building a platoon, before the first turn. The Platoon page does these rolls for you.'),
      h('div', { class: 'cols2' },
        step(1, 'Crew Grade Stars', T.crewStars.page, tbl(T.crewStars.cols, T.crewStars.rows),
          h('p', { class: 'hint' }, 'Token cost: ' + T.tokenCost.map(c => c[0] + ' ' + AP.stars(c[1])).join(', ') + '. Three tokens per tank.')),
        step(2, 'A Touch of Class method', T.classMethod.page, h('p', null, T.classMethod.note), tbl(['Class', 'Description'], T.classMethod.classes)),
        step({ n: 3, span: true }, 'Special Ammunition', T.specialAmmo.page,
          h('div', { class: 'tablewrap' }, tbl([''].concat(T.specialAmmo.cols), Object.entries(T.specialAmmo.rows).map(([n, r]) => [n].concat(r.map(v => v == null ? '–' : (v > 0 ? '+' + v : String(v))))))),
          h('p', { class: 'hint' }, T.specialAmmo.note))));
  }

  function tanks() {
    const s = tanksState;
    const cols = [['name', 'Tank'], ['nation', 'Nation'], ['book', 'Book'], ['date', 'Date'], ['cls', 'Cl'], ['speed', 'Spd'], ['hullDown', 'HD'], ['closeAssault', 'CA'], ['spot', 'Spot'], ['aim', 'Aim'],
      ['hf', 'H F'], ['hs', 'H S'], ['tf', 'T F'], ['ts', 'T S'], ['rg', 'RG'], ['ed', 'ED'], ['traits', 'Traits'], ['high', 'High'], ['medium', 'Med'], ['low', 'Low'], ['gun', 'Gun']];
    const val = (t, k) => ({ hf: t.hull.front, hs: t.hull.side, tf: t.turret.front, ts: t.turret.side, rg: t.runningGear, ed: t.engineDeck, traits: t.traits.join(', '), high: t.crew.high, medium: t.crew.medium, low: t.crew.low, date: AP.dateIndex(t.date), book: AP.bookOf(t) === 'AP' ? 'Core' : 'IC p. ' + t.page })[k] ?? t[k];
    const show = (t, k) => { if (k === 'gun') return (t.gun || '–') + (t.gun2 ? ' + ' + t.gun2 : ''); const v = k === 'date' ? t.date : val(t, k); return v == null ? '–' : (k === 'speed' ? v + '"' : v); };
    const pool = AP.tanksOwned();
    let rows = pool.filter(t => (!s.nation || t.nation === s.nation) && (!s.cls || String(t.cls) === s.cls) && (!s.q || (t.name + ' ' + t.gun + ' ' + (t.gun2 || '') + ' ' + t.traits.join(' ')).toLowerCase().includes(s.q.toLowerCase())));
    rows.sort((a, b) => { const x = val(a, s.sort) ?? -1, y = val(b, s.sort) ?? -1; return (x < y ? -1 : x > y ? 1 : 0) * s.dir; });
    return h('div', null,
      h('div', { class: 'toolbar' },
        h('input', { id: 'tq', type: 'search', 'aria-label': 'Search tanks', placeholder: 'Search tanks, guns, traits', value: s.q, oninput: e => { s.q = e.target.value; AP.rerender(); const i = AP.$('#tq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }),
        h('select', { 'aria-label': 'Nation', onchange: e => { s.nation = e.target.value; AP.rerender(); } }, h('option', { value: '' }, 'All nations'), AP.nationsOwned().map(n => h('option', { value: n, selected: s.nation === n }, n))),
        h('select', { 'aria-label': 'Class', onchange: e => { s.cls = e.target.value; AP.rerender(); } }, h('option', { value: '' }, 'All Classes'), [1, 2, 3, 4, 5].map(n => h('option', { value: String(n), selected: s.cls === String(n) }, 'Class ' + n))),
        h('span', { class: 'hint' }, rows.length + ' of ' + pool.length + '. Click a name for its Datacard. Hull and turret armour are front/side. RG running gear, ED engine deck. Crew columns are points by calibre.')),
      h('div', { class: 'tablewrap tall' }, h('table', { class: 'data sticky' },
        h('thead', null, h('tr', null, cols.map(([k, l]) => h('th', { class: 'sortable' + (s.sort === k ? ' on' : ''), onclick: () => { if (s.sort === k) s.dir = -s.dir; else { s.sort = k; s.dir = 1; } AP.rerender(); } }, l + (s.sort === k ? (s.dir > 0 ? ' ▲' : ' ▼') : ''))))),
        h('tbody', null, rows.map(t => h('tr', null, cols.map(([k]) => h('td', null, k === 'name' ? h('button', { class: 'link', onclick: () => AP.showTank(t.id) }, t.name) : show(t, k)))))))));
  }

  function guns() {
    const pen = s => { const p = AP.splitPen(s); return h('span', null, p.main, p.special ? h('span', { class: 'sp' }, ' (' + p.special + ')') : null); };
    const mark = b => b ? '✓' : '';
    return h('div', null,
      h('p', { class: 'hint' }, 'Red penetration in brackets is Special Ammunition. HE value is the armour check for HE hits. * means long range fire must use Snap Fire. (core p. 106' + (AP.hasBook('IC') ? ', IC pp. 64-65' : '') + ')'),
      h('div', { class: 'tablewrap tall' }, h('table', { class: 'data sticky' },
        h('thead', null, h('tr', null, ['Gun', 'Book', 'Type', 'Hit short', 'Hit long', 'Pen short', 'Pen long', 'HE', 'AP', 'HE rnd', 'Special', 'Smoke'].map(x => h('th', null, x)))),
        h('tbody', null, AP.weaponsOwned().map(w => h('tr', null, h('td', null, w.gun), h('td', null, AP.bookOf(w) === 'AP' ? 'Core' : 'IC p. ' + w.page), h('td', null, w.type), h('td', null, w.hitShort), h('td', null, w.hitLong + (w.longSnapFire ? '*' : '')), h('td', null, pen(w.penShort)), h('td', null, pen(w.penLong)), h('td', null, w.heValue), h('td', null, mark(w.ap)), h('td', null, mark(w.he)), h('td', null, mark(w.special)), h('td', null, mark(w.smoke))))))));
  }

  const CORE_TRAITS = ['All Round', 'Cumbersome', 'Flamethrower', 'Half-track', 'Open-Topped', 'Pintle', 'Rear Gun', 'Schürzen', 'Scout', 'Stabiliser', 'Support', 'Turretless', 'Wheeled'];
  const IC_TRAITS = [['Buttoned', 6], ['Huge', 6], ['Hull Gun', 7], ['Immobile', 7], ['One-man Turret', 8], ['Softskin', 8], ['Twin Mount', 9]];
  const IC_OPTIONAL = [['Special Ammunition before 1943', 6], ['Dismounted Tank Crews', 10], ['Dug In Tanks', 11], ['Pantherturm', 11], ['Unreliable', 11]];

  function traits() {
    const T = AP.text;
    const count = n => AP.tanksOwned().filter(x => x.traits.includes(n)).length;
    const out = [];
    if (T) out.push(h('div', { class: 'cols2' }, T.traits.map(t => box(t.name, t.page, h('p', null, t.text), h('p', { class: 'hint' }, 'Tanks: ' + count(t.name) + ' in the data set')))));
    else out.push(h('section', { class: 'card' }, h('h3', null, 'Core rulebook traits', AP.pageRef('54-56')),
      h('p', { class: 'hint' }, 'The wording is in the rulebook. This lists the traits and how many tanks carry each.'),
      tbl(['Trait', 'Tanks'], CORE_TRAITS.map(n => [n, count(n)]), 'narrow')));
    if (AP.hasBook('IC')) {
      out.push(h('section', { class: 'card' }, h('h3', null, 'Iron Coffins traits', AP.pageRef('6-9', 'IC')),
        h('p', { class: 'hint' }, 'Used by the early war, French, Italian, Japanese and heavy late war tanks. Read the rule in the book before play.'),
        tbl(['Trait', 'Page', 'Tanks'], IC_TRAITS.map(([n, pg]) => [n, AP.pageRef(pg, 'IC'), count(n)]), 'narrow')));
      out.push(h('section', { class: 'card' }, h('h3', null, 'Iron Coffins optional tank rules', AP.pageRef('10-11', 'IC')),
        tbl(['Rule', 'Page'], IC_OPTIONAL.map(([n, pg]) => [n, AP.pageRef(pg, 'IC')]), 'narrow')));
    }
    return h('div', null, out);
  }

  const GROUPS = [
    ['During play', [['turn', 'Turn'], ['shoot', 'Shooting'], ['crew', 'Crew checks']]],
    ['Before the game', [['build', 'Platoon set-up']]],
    ['Look up', [['tanks', 'Tanks'], ['guns', 'Guns'], ['traits', 'Traits']]]
  ];
  const BODY = { turn: turnTab, shoot: shootTab, crew: crewTab, build: buildTab, tanks, guns, traits };

  AP.addView('reference', root => {
    if (!BODY[tab]) tab = 'turn';
    root.append(h('h1', null, 'Quick reference'),
      h('div', { class: 'refnav' }, GROUPS.map(([label, items]) => h('div', { class: 'refgrp' },
        h('span', { class: 'lab' }, label),
        h('div', { class: 'tabs' }, items.map(([k, l]) => h('button', { class: 'tab' + (tab === k ? ' on' : ''), onclick: () => { tab = k; AP.store.set('refTab', k); AP.rerender(); } }, l)))))),
      BODY[tab]());
  });
})();
