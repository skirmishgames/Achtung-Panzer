/* Rules index lookup. Page numbers are the printed page numbers in the rulebook. */
(function () {
  const AP = window.AP, h = AP.h;
  const state = { q: '' };

  function pageChips(pages, book) {
    return pages.map(p => h('span', { class: 'pg', title: AP.sectionFor(p, book) }, (book && book !== 'AP' ? book + ' ' : '') + p));
  }
  const key = e => e.term.replace(/^Table: /, '').toLowerCase();

  AP.addView('rules', root => {
    const q = state.q.trim().toLowerCase();
    const matches = AP.bookIndex.filter(AP.inOwned).filter(e => !q || e.term.toLowerCase().includes(q) || e.pages.some(p => p === q)).sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    const letters = Array.from(new Set(matches.map(e => e.term.replace(/^Table: /, '')[0].toUpperCase())));
    let last = '';
    const rows = [];
    matches.forEach(e => {
      const L = e.term.replace(/^Table: /, '')[0].toUpperCase();
      if (!q && L !== last) { last = L; rows.push(h('h3', { class: 'letter', id: 'L' + L }, L)); }
      rows.push(h('div', { class: 'idx-row' },
        h('span', { class: 'term' }, e.term, AP.bookOf(e) !== 'AP' ? h('span', { class: 'bk', title: AP.bookLabel(AP.bookOf(e)) }, AP.bookOf(e)) : null),
        h('span', { class: 'pgs' }, pageChips(e.pages, AP.bookOf(e))),
        h('span', { class: 'sect' }, AP.sectionFor(e.pages[0], AP.bookOf(e)))));
    });
    root.append(
      h('h1', null, 'Rules index'),
      h('p', { class: 'hint' }, 'The rulebook index, searchable. Page numbers match the printed page numbers in the book. Iron Coffins entries are marked IC. Hover a page for its section.'),
      h('div', { class: 'toolbar' },
        h('input', { id: 'rq', type: 'search', placeholder: 'Search a rule, trait or term', value: state.q, oninput: e => { state.q = e.target.value; AP.rerender(); const i = AP.$('#rq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }),
        h('span', { class: 'hint' }, matches.length + ' entries')),
      !q ? h('div', { class: 'letters' }, letters.map(L => h('a', { href: '#/rules', onclick: e => { e.preventDefault(); const t = document.getElementById('L' + L); if (t) t.scrollIntoView({ behavior: 'smooth' }); } }, L))) : null,
      h('div', { class: 'idx' }, rows.length ? rows : h('p', null, 'Nothing found. Try a shorter word.')),
      h('section', { class: 'card' }, h('h2', null, 'Book sections'),
        h('table', { class: 'data narrow' }, h('thead', null, h('tr', null, h('th', null, 'Section'), h('th', null, 'Book'), h('th', null, 'Pages'))),
          h('tbody', null, AP.sections.filter(AP.inOwned).map(s => h('tr', null, h('td', null, s.name), h('td', null, AP.bookOf(s) === 'AP' ? 'Core' : 'IC'), h('td', null, s.from === s.to ? s.from : s.from + '–' + s.to)))))));
  });
})();
