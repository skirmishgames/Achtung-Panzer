/* Core helpers: DOM builder, storage, dice, modal, router, shared data lookups. */
window.AP = window.AP || {};
(function () {
  const AP = window.AP;

  AP.$ = (s, r = document) => r.querySelector(s);
  AP.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  function add(el, kids) {
    for (const k of kids.flat(Infinity)) {
      if (k == null || k === false) continue;
      el.append(k.nodeType ? k : document.createTextNode(String(k)));
    }
  }
  AP.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'selected') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    add(el, kids);
    return el;
  };
  const h = AP.h;

  AP.store = {
    get(k, d) { try { const v = localStorage.getItem('ap.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ap.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  AP.uid = () => Math.random().toString(36).slice(2, 9);
  AP.d6 = () => 1 + Math.floor(Math.random() * 6);
  AP.clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  AP.NATIONS = ['British', 'German', 'US', 'Soviet', 'French', 'Italian', 'Japanese', 'Polish', 'Finnish', 'Hungarian', 'Belgian'];
  AP.NATION_LABEL = { British: 'Britain and the Commonwealth', German: 'Germany', US: 'USA', Soviet: 'The Soviet Union', French: 'France', Italian: 'Italy', Japanese: 'Japan', Polish: 'Poland', Finnish: 'Finland', Hungarian: 'Hungary', Belgian: 'Belgium' };
  AP.NATION_SHORT = { British: 'GB', German: 'DE', US: 'US', Soviet: 'SU', French: 'FR', Italian: 'IT', Japanese: 'JP', Polish: 'PL', Finnish: 'FI', Hungarian: 'HU', Belgian: 'BE' };
  AP.RADIO_KEY = { British: 'British', German: 'German', US: 'USA', Soviet: 'Soviet Union' };

  /* Books. Core tanks and guns carry no book field, so they count as the core rulebook. */
  AP.BOOKS = [
    { id: 'AP', short: 'Core', name: 'Achtung Panzer! rulebook' },
    { id: 'IC', short: 'Iron Coffins', name: 'Iron Coffins expansion' }
  ];
  AP.bookOf = x => (x && x.book) || 'AP';
  AP.owned = () => { const o = AP.store.get('books', null); const ok = Array.isArray(o) ? o.filter(b => AP.BOOKS.some(x => x.id === b)) : []; return ok.length ? ok : AP.BOOKS.map(b => b.id); };
  AP.setOwned = list => AP.store.set('books', list);
  AP.hasBook = id => AP.owned().includes(id);
  AP.inOwned = x => AP.hasBook(AP.bookOf(x));
  AP.tanksOwned = () => AP.tanks.filter(AP.inOwned);
  AP.weaponsOwned = () => AP.weapons.filter(AP.inOwned);
  AP.nationsOwned = () => AP.NATIONS.filter(n => AP.tanksOwned().some(t => t.nation === n));
  AP.bookLabel = id => (AP.BOOKS.find(b => b.id === id) || { short: id }).short;
  /* "p. 12" for the core book, "IC p. 12" for an expansion. */
  AP.refText = (page, book) => (book && book !== 'AP' ? book + ' ' : '') + 'p. ' + page;
  AP.fmtSpeed = v => (v == null ? '–' : v + '"');

  /* Dates: "Start", "Early '41" ... Index = year*3 + period. */
  AP.dateIndex = function (s) {
    const m = /^(Early|Mid|Late) '(\d\d)$/.exec(s || '');
    if (!m) return 0;
    return (1900 + Number(m[2])) * 3 + { Early: 0, Mid: 1, Late: 2 }[m[1]];
  };
  AP.DATE_OPTIONS = (function () {
    const out = ['Start'];
    for (let y = 40; y <= 45; y++) for (const p of ['Early', 'Mid', 'Late']) out.push(p + " '" + y);
    return out;
  })();

  AP.tankById = id => AP.tanks.find(t => t.id === id);
  AP.gunFor = function (tank) {
    if (!tank || !tank.gun) return null;
    return AP.weapons.find(w => w.gun === tank.gun) || null;
  };
  AP.gun2For = function (tank) {
    if (!tank || !tank.gun2) return null;
    return AP.weapons.find(w => w.gun === tank.gun2) || null;
  };
  AP.calibreKey = c => c; // 'low' | 'medium' | 'high'
  AP.CALIBRES = ['low', 'medium', 'high'];
  AP.calibreLabel = c => c.charAt(0).toUpperCase() + c.slice(1);
  AP.tankPoints = (tank, calibre) => tank.crew[calibre];
  AP.GRADES = ['green', 'trained', 'veteran'];
  AP.GRADE_COST = { green: 1, trained: 2, veteran: 3, ace: 0 };
  AP.gradeLabel = g => g.charAt(0).toUpperCase() + g.slice(1);
  AP.stars = n => '★'.repeat(n);

  /* Split "8 (11)" into main and special values. */
  AP.splitPen = function (s) {
    const m = /^(\S+)\s*(?:\((\d+)\))?$/.exec(String(s || '').trim());
    return m ? { main: m[1], special: m[2] || null } : { main: s, special: null };
  };

  /* Modal */
  AP.modal = function (title, body, opts) {
    opts = opts || {};
    const back = h('div', { class: 'modal-back', role: 'dialog', 'aria-modal': 'true', 'aria-label': title });
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); if (opts.onClose) opts.onClose(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    const box = h('div', { class: 'modal' + (opts.wide ? ' wide' : '') },
      h('div', { class: 'modal-head' }, h('h2', null, title), h('button', { class: 'btn small', onclick: close, 'aria-label': 'Close' }, 'Close')),
      h('div', { class: 'modal-body' }, body));
    back.append(box);
    back.addEventListener('mousedown', e => { if (e.target === back) close(); });
    document.addEventListener('keydown', onKey);
    document.body.append(back);
    return close;
  };

  AP.toast = function (msg) {
    const t = h('div', { class: 'toast', role: 'status' }, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 2600);
  };

  /* Print: render nodes into #print-root, call print, clean up. */
  AP.print = function (nodes, orientation) {
    const root = document.getElementById('print-root');
    root.innerHTML = '';
    root.dataset.orient = orientation || 'portrait';
    [].concat(nodes).forEach(n => root.append(n));
    document.body.classList.add('printing', 'print-' + (orientation || 'portrait'));
    const done = () => {
      document.body.classList.remove('printing', 'print-landscape', 'print-portrait');
      root.innerHTML = '';
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(() => { window.print(); }, 60);
  };

  AP.download = function (filename, text) {
    const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: filename });
    document.body.append(a); a.click(); a.remove();
  };
  AP.pickFile = function (cb) {
    const inp = h('input', { type: 'file', accept: 'application/json,.json' });
    inp.addEventListener('change', () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { cb(JSON.parse(r.result)); } catch (e) { AP.toast('That file is not valid JSON.'); } };
      r.readAsText(f);
    });
    inp.click();
  };

  /* Page reference chip */
  AP.pageRef = (p, book) => h('span', { class: 'pg', title: (book && book !== 'AP' ? 'Iron Coffins' : 'Rulebook') + ' page' }, AP.refText(p, book));

  /* Which book section holds a page? */
  AP.sectionFor = function (page, book) {
    const n = parseInt(String(page), 10);
    const b = book || 'AP';
    const s = AP.sections.find(x => (x.book || 'AP') === b && n >= x.from && n <= x.to);
    return s ? s.name : '';
  };

  /* Router */
  AP.views = {};
  AP.addView = (name, fn) => { AP.views[name] = fn; };
  AP.go = name => { location.hash = '#/' + name; };
  function render() {
    const name = (location.hash.replace(/^#\/?/, '').split(/[?\/]/)[0]) || 'home';
    const view = AP.views[name] || AP.views.home;
    const root = document.getElementById('view');
    root.innerHTML = '';
    AP.$$('nav a').forEach(a => a.classList.toggle('on', a.dataset.view === name));
    try { view(root); } catch (e) { console.error(e); root.append(h('p', { class: 'warn' }, 'Something went wrong drawing this page: ' + e.message)); }
    window.scrollTo(0, 0);
    document.title = 'Achtung Panzer! Tank Platoon Toolkit';
  }
  AP.rerender = function () {
    const y = window.scrollY;
    const name = (location.hash.replace(/^#\/?/, '').split(/[?\/]/)[0]) || 'home';
    const view = AP.views[name] || AP.views.home;
    const root = document.getElementById('view');
    const keep = {}, keepX = {};
    root.querySelectorAll('[data-keep-x]').forEach(e => { keepX[e.dataset.keepX] = e.scrollLeft; });
    root.querySelectorAll('[data-keep]').forEach(e => { keep[e.dataset.keep] = e.scrollTop; });
    root.innerHTML = '';
    view(root);
    root.querySelectorAll('[data-keep]').forEach(e => { if (keep[e.dataset.keep] != null) e.scrollTop = keep[e.dataset.keep]; });
    root.querySelectorAll('[data-keep-x]').forEach(e => { if (keepX[e.dataset.keepX] != null) e.scrollLeft = keepX[e.dataset.keepX]; });
    window.scrollTo(0, y);
  };
  /* "My books" picker: tanks, guns and index entries from books that are off are hidden. */
  AP.booksModal = function () {
    const cur = new Set(AP.owned());
    const boxes = AP.BOOKS.map(b => {
      const inp = h('input', { type: 'checkbox', checked: cur.has(b.id), onchange: () => {
        if (inp.checked) cur.add(b.id); else if (cur.size > 1) cur.delete(b.id); else { inp.checked = true; AP.toast('Keep at least one book on.'); return; }
        AP.setOwned(AP.BOOKS.map(x => x.id).filter(id => cur.has(id)));
        const lab = document.getElementById('books-lab'); if (lab) lab.textContent = AP.booksLabel();
        AP.rerender();
      } });
      return h('label', { class: 'chk' }, inp, h('span', null, h('b', null, b.name), h('br'), h('span', { class: 'hint' }, b.id === 'AP' ? 'Tanks, guns and rules from the core book.' : 'Early war, French, Italian, Japanese, Polish, Finnish, Hungarian and Belgian tanks, new traits and 20 historical battles.')));
    });
    AP.modal('My books', h('div', null, h('p', { class: 'hint' }, 'Switch off a book you do not own. It hides that book from every list. Saved platoons and campaigns keep their tanks.'), boxes));
  };
  AP.booksLabel = () => { const o = AP.owned(); return o.length === AP.BOOKS.length ? 'Books' : 'Books: ' + o.map(AP.bookLabel).join(', '); };
  window.addEventListener('hashchange', render);
  window.addEventListener('DOMContentLoaded', () => {
    const v = document.getElementById('ver');
    if (v && AP.version) v.textContent = AP.version;
    const bb = document.getElementById('books-btn');
    if (bb) { document.getElementById('books-lab').textContent = AP.booksLabel(); bb.addEventListener('click', AP.booksModal); }
    const sw = document.getElementById('theme-sw');
    if (sw) {
      const sync = () => sw.setAttribute('aria-checked', document.documentElement.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
      sync();
      sw.addEventListener('click', () => {
        const dark = document.documentElement.getAttribute('data-theme') !== 'dark';
        if (dark) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme');
        AP.store.set('theme', dark ? 'dark' : 'light');
        sync();
      });
    }
    /* Views pass null for optional blocks; the DOM would print "null". Drop those. */
    const view = document.getElementById('view');
    if (view) view.append = (...kids) => Element.prototype.append.apply(view, kids.flat(Infinity).filter(k => k != null && k !== false));
    render();
  });
})();
