/* About page: credits, scope, contact. */
(function () {
  const AP = window.AP, h = AP.h;
  AP.addView('about', root => {
    root.append(
      h('h1', null, 'About this tool'),
      h('section', { class: 'card' },
        h('p', null, 'A fan-made toolkit for ', h('b', null, 'Achtung Panzer!'), ' and its Iron Coffins expansion. It is not affiliated with or endorsed by Warlord Games.'),
        h('p', null, 'It holds names, stats and page numbers, not the rules text. You need the rulebook to play. Please buy the books and support the game.')),
      h('section', { class: 'card' }, h('h2', null, 'Credits'),
        h('p', null, 'Achtung Panzer! was designed by Mike Bradford and is published by Warlord Games. Iron Coffins was written by Mike Bradford and Roger Gerrish. The names Achtung Panzer!, Iron Coffins and Warlord Games belong to Warlord Games Ltd.'),
        h('p', null, 'All artwork on this site (tank silhouettes, icons, badges and the home banner) was drawn for it. None of it comes from the books, and it uses no publisher logos.')),
      h('section', { class: 'card' }, h('h2', null, 'Using it'),
        h('p', null, 'Platoons, campaigns and settings are saved in this browser only. There are no accounts and nothing is sent anywhere. Use Export to keep a copy or move to another device.'),
        h('p', null, 'Use ', h('b', null, 'Books'), ' at the top of the page to switch off Iron Coffins if you do not own it.')),
      h('section', { class: 'card' }, h('h2', null, 'Found a mistake?'),
        h('p', null, 'Tank and gun stats were typed from the books. Doubtful items are listed in the ',
          h('a', { href: 'https://github.com/skirmishgames/Achtung-Panzer/blob/main/CHECK-LOG.md', rel: 'noopener' }, 'check log'),
          '. If a figure does not match your book, email ', h('a', { href: 'mailto:skirmishgames.app@gmail.com' }, 'skirmishgames.app@gmail.com'), ' with the tank, the page and what the book says.')),
      h('section', { class: 'card' }, h('h2', null, 'Made by'),
        h('p', null, h('a', { href: 'https://boardgamegeek.com/profile/slyfoxbgg', rel: 'noopener' }, 'Ivan'), ' (slyfoxbgg on BoardGameGeek). Contact: ', h('a', { href: 'mailto:skirmishgames.app@gmail.com' }, 'skirmishgames.app@gmail.com'), '.'),
        h('p', { class: 'hint' }, 'Version ' + (AP.version || ''))));
  });
})();
