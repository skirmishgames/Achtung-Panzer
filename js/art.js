/* Original artwork: tank silhouettes, tile icons, nation badges and the home banner.
   All drawn for this site. Nothing here is taken from the books or from any publisher's logo or trade dress. */
(function () {
  const AP = window.AP;
  const NS = 'http://www.w3.org/2000/svg';
  const W = 128, H = 56;

  const wheels = (xs, y, r) => xs.map(x => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" stroke="var(--sil-cut, #f3f0e6)" stroke-width="1.4"/>').join('');
  const spread = (a, b, n) => Array.from({ length: n }, (_, i) => +(a + (b - a) * i / (n - 1)).toFixed(1));

  /* Side views, facing right. Each returns the inside of a 128 x 56 box, drawn in currentColor. */
  const SIL = {
    light: () =>
      '<rect x="14" y="38" width="90" height="12" rx="6"/>' +
      '<polygon points="16,40 20,29 90,29 104,40"/>' +
      '<polygon points="46,29 50,19 74,19 80,29"/><rect x="58" y="15.5" width="9" height="4" rx="1"/>' +
      '<rect x="78" y="22.4" width="26" height="2.6" rx="1"/>' +
      wheels(spread(23, 95, 5), 44.5, 4.2),
    medium: () =>
      '<rect x="10" y="37" width="98" height="14" rx="7"/>' +
      '<polygon points="12,39 17,27 98,27 112,39"/>' +
      '<polygon points="42,27 47,14 77,14 84,27"/><rect x="58" y="10" width="9" height="4.5" rx="1"/>' +
      '<rect x="82" y="18.6" width="38" height="3.2" rx="1"/><rect x="117" y="17.8" width="4.5" height="4.8" rx="1"/>' +
      wheels(spread(20, 98, 6), 44, 4.6),
    heavy: () =>
      '<rect x="8" y="36" width="104" height="16" rx="8"/>' +
      '<polygon points="10,38 12,24 102,24 114,38"/>' +
      '<polygon points="34,24 36,9 80,9 90,24"/><rect x="56" y="4.6" width="11" height="4.8" rx="1"/>' +
      '<rect x="88" y="14.6" width="36" height="4" rx="1"/><rect x="120" y="13.6" width="6" height="6" rx="1"/>' +
      wheels(spread(19, 101, 7), 44, 5),
    td: () =>
      '<rect x="10" y="37" width="98" height="14" rx="7"/>' +
      '<polygon points="12,39 14,29 30,16 76,16 98,29 112,39"/>' +
      '<rect x="88" y="21" width="36" height="3.4" rx="1"/><rect x="120" y="20.2" width="5" height="5" rx="1"/>' +
      wheels(spread(20, 98, 6), 44, 4.6),
    spg: () =>
      '<rect x="10" y="37" width="98" height="14" rx="7"/>' +
      '<polygon points="12,39 14,27 100,27 112,39"/>' +
      '<polygon points="38,27 40,12 92,12 96,27"/><polygon points="50,15 88,15 90,27 48,27" fill="var(--sil-cut, #f3f0e6)" opacity="0.28"/>' +
      '<rect x="92" y="16" width="26" height="5.8" rx="1.5"/>' +
      wheels(spread(20, 98, 6), 44, 4.6),
    cmd: () =>
      '<rect x="12" y="38" width="94" height="12" rx="6"/>' +
      '<polygon points="14,40 18,28 96,28 108,40"/>' +
      '<polygon points="40,28 44,14 84,14 90,28"/><rect x="62" y="9.5" width="9" height="4.5" rx="1"/><rect x="88" y="16" width="14" height="2.2" rx="1"/>' +
      wheels(spread(22, 96, 5), 44.5, 4.2),
    car: () =>
      '<polygon points="12,40 14,29 38,29 48,21 74,21 80,29 104,31 114,40"/>' +
      '<polygon points="52,21 55,13 71,13 74,21"/>' +
      '<rect x="70" y="15.6" width="22" height="2.6" rx="1"/>' +
      wheels([28, 46, 82, 100], 44, 7.5),
    half: () =>
      '<rect x="12" y="38" width="62" height="13" rx="6.5"/>' +
      '<polygon points="12,40 14,26 82,26 98,33 110,38 110,42 74,42"/>' +
      '<rect x="46" y="20" width="22" height="6"/><rect x="62" y="14" width="18" height="2.6" rx="1"/>' +
      wheels(spread(20, 66, 4), 44.5, 4) + wheels([98], 44, 7.2)
  };

  /* Pick a silhouette for a tank record. */
  AP.silKind = function (t) {
    const tr = t.traits || [], n = (t.name || '').toLowerCase();
    if (tr.includes('Wheeled') || tr.includes('Softskin')) return 'car';
    if (tr.includes('Half-track')) return 'half';
    if (tr.includes('Turretless') && !t.gun) return 'cmd';
    if (tr.includes('Turretless')) return /self propelled|assault gun|howitzer|support/i.test(n) || tr.includes('Support') ? 'spg' : 'td';
    if (/tank destroyer/.test(n) && !tr.includes('Support')) return 'td';
    if (/super heavy|heavy tank|heavy$/.test(n)) return 'heavy';
    if (/light tank|tankette|amphibious|scout/.test(n)) return 'light';
    return t.cls <= 1 ? 'light' : t.cls <= 3 ? 'medium' : 'heavy';
  };

  AP.silSvg = function (kind, cls) {
    const f = SIL[kind] || SIL.medium;
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false');
    el.setAttribute('class', 'sil ' + (cls || ''));
    el.innerHTML = '<g fill="currentColor">' + f() + '</g>';
    return el;
  };
  AP.silFor = (t, cls) => AP.silSvg(AP.silKind(t), cls);

  /* Nation badge: two letters in a coloured disc. Plain lettering only, no national insignia. */
  AP.NATION_COLOUR = { British: '#4a4a2c', German: '#3b4248', US: '#2f4a2f', Soviet: '#5a2a22', French: '#2f4560', Italian: '#3d5a45', Japanese: '#5b3a4a', Polish: '#5a4a3a', Finnish: '#3a5560', Hungarian: '#4a3f5a', Belgian: '#5a5030' };
  AP.nationBadge = function (n) {
    const el = AP.h('span', { class: 'nbadge', title: AP.NATION_LABEL[n] || n, 'aria-hidden': 'true' }, AP.NATION_SHORT[n] || n.slice(0, 2).toUpperCase());
    el.style.background = AP.NATION_COLOUR[n] || '#444';
    return el;
  };

  /* Tile icons, 40 x 40, stroked. */
  const ICONS = {
    platoon: () => '<g fill="currentColor">' + SIL.medium() + '</g>',
    reference: () => '<circle cx="20" cy="20" r="11" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="20" cy="20" r="2.4" fill="currentColor"/><path d="M20 3v9M20 28v9M3 20h9M28 20h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    missions: () => '<path d="M5 9l10-3 10 3 10-3v25l-10 3-10-3-10 3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 6v25M25 9v25" stroke="currentColor" stroke-width="2" opacity="0.55"/><path d="M28 14l3 5 3-5z" fill="currentColor"/>',
    rules: () => '<path d="M6 7h11c2 0 3 1 3 3v24c0-2-1-3-3-3H6zM34 7H23c-2 0-3 1-3 3v24c0-2 1-3 3-3h11z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 13h6M10 18h6M24 13h6M24 18h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    campaign: () => '<path d="M20 4l4.2 9.4 10.2 1-7.7 6.8 2.3 10L20 25.7 11 31.2l2.3-10L5.6 14.4l10.2-1z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M13 35l7 3 7-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    about: () => '<circle cx="20" cy="20" r="14" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M20 18v10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="20" cy="12.5" r="1.8" fill="currentColor"/>'
  };
  AP.icon = function (name, cls) {
    const el = document.createElementNS(NS, 'svg');
    el.setAttribute('viewBox', '0 0 40 40'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('focusable', 'false');
    el.setAttribute('class', 'tile-ico ' + (name === 'platoon' ? 'wide ' : '') + (cls || ''));
    if (name === 'platoon') el.setAttribute('viewBox', '0 0 128 56');
    el.innerHTML = (ICONS[name] || ICONS.about)();
    return el;
  };

  /* Home banner: a column of tanks on a ridge at dusk, with smoke and dust. */
  AP.hero = function () {
    const tank = (kind, x, y, w, op, cut) => '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + (w * H / W) + '" viewBox="0 0 ' + W + ' ' + H + '" style="color: var(--art-tank); --sil-cut: var(--' + (cut || 'art-hill2') + ')" opacity="' + op + '"><g fill="currentColor">' + SIL[kind]() + '</g></svg>';
    const svg = '<svg viewBox="0 0 1200 250" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A column of tanks crossing a ridge at dusk">' +
      '<defs><linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--art-sky1)"/><stop offset="1" stop-color="var(--art-sky2)"/></linearGradient>' +
      '<radialGradient id="hSun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="var(--art-sun)" stop-opacity="0.95"/><stop offset="1" stop-color="var(--art-sun)" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="1200" height="250" fill="url(#hSky)"/>' +
      '<circle cx="880" cy="150" r="150" fill="url(#hSun)"/><circle cx="880" cy="150" r="38" fill="var(--art-sun)" opacity="0.85"/>' +
      '<g stroke="var(--art-hill1)" stroke-width="2" opacity="0.5"><path d="M60 40h120M240 62h180M700 34h140M980 58h160"/></g>' +
      '<path d="M0 150 C120 128 220 140 330 132 S520 112 640 128 S860 150 980 130 S1130 120 1200 134 V250 H0z" fill="var(--art-hill1)"/>' +
      '<g fill="var(--art-hill2)" opacity="0.8"><path d="M120 134l8-30 8 30zM148 136l7-24 7 24zM1010 132l8-28 8 28zM1038 134l6-20 6 20z"/></g>' +
      '<path d="M0 188 C160 170 300 182 470 172 S760 160 920 176 S1120 184 1200 172 V250 H0z" fill="var(--art-hill2)"/>' +
      '<g fill="var(--art-smoke)" opacity="0.5"><ellipse cx="300" cy="104" rx="26" ry="10"/><ellipse cx="312" cy="86" rx="20" ry="9"/><ellipse cx="324" cy="70" rx="15" ry="7"/><ellipse cx="338" cy="56" rx="11" ry="5"/></g>' +
      '<g fill="var(--art-smoke)" opacity="0.34"><ellipse cx="250" cy="196" rx="70" ry="9"/><ellipse cx="520" cy="190" rx="80" ry="8"/><ellipse cx="800" cy="196" rx="70" ry="8"/></g>' +
      tank('heavy', 560, 78, 130, 0.55, 'art-hill1') + tank('medium', 380, 84, 150, 0.7, 'art-hill1') + tank('light', 730, 92, 100, 0.5, 'art-hill1') +
      tank('medium', 700, 114, 240, 1) + tank('td', 380, 130, 210, 1) + tank('heavy', 70, 120, 230, 1) +
      '</svg>';
    const wrap = AP.h('div', { class: 'hero', html: svg });
    return wrap;
  };

  /* Favicon, set once. */
  (function () {
    const fav = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 56"><rect width="128" height="56" rx="10" fill="#2f3820"/><g fill="#d9dcb0" transform="translate(4 6) scale(0.94)">' + SIL.medium().replace(/stroke="[^"]*"/g, 'stroke="#2f3820"') + '</g></svg>';
    const l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/svg+xml'; l.href = 'data:image/svg+xml,' + encodeURIComponent(fav);
    document.head.appendChild(l);
  })();
})();
