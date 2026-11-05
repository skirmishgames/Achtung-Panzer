/* Home page */
(function () {
  const AP = window.AP, h = AP.h;
  const cards = [
    ['platoon', 'Platoon builder', 'Pick tanks by nation and date, roll Crew Grade Stars, assign crew, and print a platoon sheet.'],
    ['reference', 'Quick reference', 'Turn sequence, tables, all ' + 96 + ' tanks, every gun and every trait.'],
    ['missions', 'Missions', 'A summary of each of the six missions with page references. You need the rulebook for the details.'],
    ['rules', 'Rules index', 'Search the rulebook index and jump to the right page.'],
    ['campaign', 'Campaign tracker', 'Roster, EPs, crew outcomes, reputation and a printable platoon roster.']
  ];
  AP.addView('home', root => {
    root.append(h('h1', null, 'Achtung Panzer! toolkit'),
      h('p', { class: 'lead' }, 'Build a tank platoon, look up rules and missions, and run a campaign. Everything is saved in this browser. Export to keep a copy.'),
      h('div', { class: 'tiles' }, cards.map(c => h('a', { class: 'tile', href: '#/' + c[0] }, h('h2', null, c[1]), h('p', null, c[2])))),
      h('p', { class: 'hint' }, 'Page numbers refer to the printed page numbers in the Achtung Panzer! rulebook. You need the book to play. This is a fan project and is not affiliated with Warlord Games.'));
  });
})();
