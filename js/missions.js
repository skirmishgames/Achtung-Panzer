/* Missions lookup. Summaries and page numbers only. Set-up, special rules, victory points and
   reserves are in the rulebook, so players need the book at the table. */
(function () {
  const AP = window.AP, h = AP.h;
  let cur = AP.store.get('mission', 0);

  const BASE = [
    { n: 1, name: 'Armoured Clash', page: 70 }, { n: 2, name: 'Block Clearing', page: 71 }, { n: 3, name: 'Breakthrough!', page: 72 },
    { n: 4, name: 'Hold the Bridge', page: 73 }, { n: 5, name: 'Outflanked', page: 74 }, { n: 6, name: 'Big Game Hunting', page: 75 }
  ];
  const GUIDE = [
    ['Setting up the table', 66], ['Base Edge', 67], ['Elapsed Time', 67], ['Reserves', 68],
    ['Automatic victory and drawn missions', 68], ['Withdrawing', 69], ['Mission options: fog, snow or mud, night, captured tanks', 76]
  ];

  function missions() {
    const sum = AP.text && AP.text.missions && AP.text.missions.list;
    return BASE.map(m => Object.assign({}, m, sum ? { summary: (sum.find(x => x.n === m.n) || {}).summary } : {}));
  }

  AP.addView('missions', root => {
    const list = missions();
    const pick = n => { cur = n; AP.store.set('mission', n); AP.rerender(); };
    const roll = (label, fn) => h('button', { class: 'btn', onclick: () => { const r = AP.d6(); const n = fn(r); pick(n); AP.toast(label + ' ' + r + ': mission ' + n); } }, label === 'Rolled' ? 'Roll mission (D6)' : 'Roll campaign mission');
    root.append(
      h('h1', null, 'Missions'),
      h('p', { class: 'hint' }, 'A summary of each mission. The set-up, special rules, victory points and reserves are in the rulebook, so keep it handy.'),
      h('div', { class: 'toolbar' },
        roll('Rolled', r => r),
        roll('Campaign roll', r => (r <= 2 ? 1 : r - 1)),
        h('span', { class: 'hint' }, 'Rolls pick a mission for you. Agree with your opponent first if you would rather choose.')),
      h('div', { class: 'mlist' }, list.map(m => h('section', { class: 'card mcard' + (cur === m.n ? ' picked' : '') },
        h('h2', null, h('span', { class: 'stepn' }, m.n), m.name, h('span', { class: 'pg' }, 'rulebook p. ' + m.page)),
        m.summary ? h('p', null, m.summary) : h('p', { class: 'hint' }, 'See the rulebook, p. ' + m.page + '.')))),
      AP.hasBook('IC') && AP.icBattles ? h('section', { class: 'card' },
        h('h2', null, 'Iron Coffins historical battles', AP.pageRef('22-42', 'IC')),
        h('p', { class: 'hint' }, 'Each battle has its own set-up, forces and victory conditions in the book. The notes are general history, not book text.'),
        h('table', { class: 'data narrow' }, h('thead', null, h('tr', null, h('th', null, 'Battle'), h('th', null, 'Setting'), h('th', null, 'Page'))),
          h('tbody', null, AP.icBattles.map(b => h('tr', null, h('td', null, b[0]), h('td', { class: 'hint' }, b[2] || ''), h('td', null, AP.pageRef(b[1], 'IC'))))))) : null,
      h('section', { class: 'card' },
        h('h2', null, 'Rules that apply to every mission'),
        h('p', { class: 'hint' }, 'Look these up in the rulebook:'),
        h('table', { class: 'data narrow' }, h('tbody', null, GUIDE.map(g => h('tr', null, h('td', null, g[0]), h('td', null, 'p. ' + g[1])))))));
  });
})();
