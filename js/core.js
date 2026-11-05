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

  AP.NATIONS = ['British', 'German', 'US', 'Soviet'];
  AP.NATION_LABEL = { British: 'Britain and the Commonwealth', German: 'Germany', US: 'USA', Soviet: 'The Soviet Union' };
  AP.RADIO_KEY = { British: 'British', German: 'German', US: 'USA', Soviet: 'Soviet Union' };

  /* Dates: "Start", "Early '41" ... Index = year*3 + period. */
  AP.dateIndex = function (s) {
    const m = /^(Early|Mid|Late) '(\d\d)$/.exec(s || '');
    if (!m) return 0;
    return (1900 + Number(m[2])) * 3 + { Early: 0, Mid: 1, Late: 2 }[m[1]];
  };
  AP.DATE_OPTIONS = (function () {
    const out = [];
    for (let y = 41; y <= 45; y++) for (const p of ['Early', 'Mid', 'Late']) { if (y === 45 && p === 'Late') continue; out.push(p + " '" + y); }
    return out;
  })();

  AP.tankById = id => AP.tanks.find(t => t.id === id);
  AP.gunFor = function (tank) {
    if (!tank || !tank.gun) return null;
    return AP.weapons.find(w => w.gun === tank.gun) || null;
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
  AP.pageRef = p => h('span', { class: 'pg', title: 'Rulebook page' }, 'p. ' + p);

  /* Which book section holds a page? */
  AP.sectionFor = function (page) {
    const n = parseInt(String(page), 10);
    const s = AP.sections.find(x => n >= x.from && n <= x.to);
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
    const keep = {};
    root.querySelectorAll('[data-keep]').forEach(e => { keep[e.dataset.keep] = e.scrollTop; });
    root.innerHTML = '';
    view(root);
    root.querySelectorAll('[data-keep]').forEach(e => { if (keep[e.dataset.keep] != null) e.scrollTop = keep[e.dataset.keep]; });
    window.scrollTo(0, y);
  };
  window.addEventListener('hashchange', render);
  window.addEventListener('DOMContentLoaded', () => {
    const v = document.getElementById('ver');
    if (v && AP.version) v.textContent = AP.version;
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
    render();
  });
})();
