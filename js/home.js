/* Home page */
(function () {
  const AP = window.AP, h = AP.h;
  const cards = () => [
    ['platoon', 'Platoon builder', 'Pick tanks by nation and date, roll Crew Grade Stars, assign crew, and print a platoon sheet.'],
    ['reference', 'Quick reference', 'Turn sequence, tables, all ' + AP.tanksOwned().length + ' tanks, every gun and every trait.'],
    ['missions', 'Missions', 'A summary of each of the six missions' + (AP.hasBook('IC') ? ', plus the Iron Coffins battles,' : '') + ' with page references. You need the books for the details.'],
    ['rules', 'Rules index', 'Search the book index and jump to the right page.'],
    ['campaign', 'Campaign tracker', 'Roster, EPs, crew outcomes, reputation and a printable platoon roster.']
  ];
  AP.addView('home', root => {
    const nations = AP.nationsOwned();
    root.append(AP.hero(), h('h1', null, 'Achtung Panzer! toolkit'),
      h('p', { class: 'lead' }, 'Build a tank platoon, look up rules and missions, and run a campaign. Everything is saved in this browser. Export to keep a copy.'),
      h('div', { class: 'nrow', 'aria-label': 'Nations covered' }, nations.map(n => h('span', { class: 'ntag' }, AP.nationBadge(n), AP.NATION_LABEL[n]))),
      h('div', { class: 'tiles' }, cards().map(c => h('a', { class: 'tile', href: '#/' + c[0] }, AP.icon(c[0]), h('div', null, h('h2', null, c[1]), h('p', null, c[2]))))),
      AP.hasBook('IC') ? '' : h('p', { class: 'hint' }, 'Iron Coffins is switched off. Use Books at the top to turn it on.'),
      h('p', { class: 'hint' }, 'Page numbers refer to the printed page numbers in the Achtung Panzer! rulebook. You need the book to play. This is a fan project and is not affiliated with Warlord Games.'));
  });
})();
