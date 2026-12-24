/* Datacard renderer. Original layout carrying the same fields as the printed Datacards. */
(function () {
  const AP = window.AP, h = AP.h;
  const dash = v => (v == null ? '–' : v);

  AP.datacard = function (tank, opts) {
    opts = opts || {};
    const w = AP.gunFor(tank);
    const cal = opts.calibre || null;
    const crew = opts.crew || {};
    const pen = s => { const p = AP.splitPen(s); return h('span', null, p.main, p.special ? h('span', { class: 'sp' }, ' (' + p.special + ')') : null); };
    const role = (label, key) => {
      const g = crew[key];
      return h('div', { class: 'dc-crew' },
        h('div', { class: 'dc-lab' }, label),
        h('div', { class: 'dc-val' }, g ? (AP.gradeLabel(g) + (AP.GRADE_COST[g] ? ' ' + AP.stars(AP.GRADE_COST[g]) : '')) : 'Crew Grade'));
    };
    const traits = (tank.traits || []).concat(opts.extraTraits || []);
    const ammoFor = g => g ? [
      g.ap ? h('div', { class: 'am ap' }, 'AP') : null,
      g.he ? h('div', { class: 'am he' }, 'HE' + (g.heValue && g.heValue !== '–' ? ' (' + g.heValue + ')' : '')) : null,
      g.special ? h('div', { class: 'am spc' }, 'Special') : null,
      g.smoke ? h('div', { class: 'am sm' }, 'Smoke') : null
    ] : [];
    const w2 = AP.gun2For(tank);
    const kind2 = tank.gun2Kind === 'twin' ? 'Twin mount' : 'Hull gun';
    const gunBlock = (name, g, label) => h('div', { class: 'dc-gunrow' },
      g ? h('table', { class: 'dc-t gun' },
        h('thead', null,
          h('tr', null, h('th', { colspan: 3 }, (label ? label + ': ' : '') + name + ' (' + g.type + ')')),
          h('tr', { class: 'sub' }, h('th', null, 'Range'), h('th', null, 'D6 to hit'), h('th', null, 'Penetration'))),
        h('tbody', null,
          h('tr', null, h('td', null, 'Short 0\"–18\"'), h('td', null, g.hitShort), h('td', null, pen(g.penShort))),
          h('tr', null, h('td', null, 'Long >18\"'), h('td', null, g.hitLong + (g.longSnapFire ? '*' : '')), h('td', null, pen(g.penLong))))) :
        h('div', { class: 'dc-t gun nogun' }, 'No main gun'),
      h('div', { class: 'dc-ammo' }, ammoFor(g)));
    const alt = tank.alt || null;
    const tgt = (label, k) => h('tr', null, h('td', null, label), h('td', null, dash(tank[k]), alt && alt[k] != null ? h('span', { class: 'sp' }, ' / ' + alt[k] + '*') : null));
    const smokeN = opts.smoke || 1;
    const el = h('div', { class: 'dc nation-' + tank.nation.toLowerCase() },
      h('div', { class: 'dc-top' },
        h('div', { class: 'dc-id' }, h('span', null, 'Tank ID'), h('i', { class: 'ring' }, opts.tid || '')),
        h('div', { class: 'dc-name' }, AP.silFor(tank), h('div', { class: 'dc-n' }, tank.name), opts.name ? h('div', { class: 'dc-nick' }, opts.name) : null),
        h('div', { class: 'dc-class' }, h('span', null, 'Class'), h('b', null, tank.cls))),
      h('div', { class: 'dc-chips' },
        h('div', { class: 'chip' }, h('span', null, 'Speed'), h('b', null, AP.fmtSpeed(tank.speed))),
        h('div', { class: 'chip' }, h('span', null, 'Hull down'), h('b', null, dash(tank.hullDown))),
        h('div', { class: 'chip' }, h('span', null, 'Close assault'), h('b', null, dash(tank.closeAssault))),
        h('div', { class: 'chip' }, h('span', null, tank.date))),
      h('div', { class: 'dc-grid' },
        h('div', { class: 'dc-left' },
          h('table', { class: 'dc-t calib' },
            h('thead', null, h('tr', null, h('th', { colspan: 2 }, 'Overall crew calibre'))),
            h('tbody', null, AP.CALIBRES.slice().reverse().map(c => h('tr', { class: cal === c ? 'sel' : '' }, h('td', null, AP.calibreLabel(c)), h('td', null, tank.crew[c] + ' pts'))))),
          role('Commander', 'cmd'), role('Gunner', 'gun'), role('Driver', 'drv'),
          h('div', { class: 'dc-cmd' }, h('span', null, 'Command'))),
        h('div', { class: 'dc-right' },
          h('div', { class: 'dc-armtar' },
            h('table', { class: 'dc-t arm' },
              h('thead', null, h('tr', null, h('th', null, 'Armour'), h('th', null, 'Front'), h('th', null, 'Side'))),
              h('tbody', null,
                h('tr', null, h('td', null, 'Turret'), h('td', null, dash(tank.turret.front)), h('td', null, dash(tank.turret.side))),
                h('tr', null, h('td', null, 'Hull'), h('td', null, dash(tank.hull.front)), h('td', null, dash(tank.hull.side))),
                h('tr', null, h('td', null, 'Running gear'), h('td', { colspan: 2 }, dash(tank.runningGear))),
                h('tr', null, h('td', null, 'Engine deck'), h('td', { colspan: 2 }, dash(tank.engineDeck))))),
            h('table', { class: 'dc-t tgt' },
              h('thead', null, h('tr', null, h('th', null, 'Targeting'), h('th', null, 'Dice'))),
              h('tbody', null,
                tgt('Spot', 'spot'), tgt('Aim', 'aim')))),
          gunBlock(tank.gun, w, w2 ? (tank.gun2Kind === 'twin' ? 'Main' : 'Turret') : ''),
          w2 ? gunBlock(tank.gun2, w2, kind2 + (tank.gun2Cumbersome ? ', Cumbersome' : '')) : null,
          (w && w.longSnapFire) || (w2 && w2.longSnapFire) ? h('div', { class: 'dc-foot' }, '* Long range fire must use Snap Fire.') : null,
          alt ? h('div', { class: 'dc-foot' }, '* Spot and Aim in red are for the ' + kind2.toLowerCase() + '.') : null,
          h('div', { class: 'dc-traits' }, h('span', null, 'Traits'), h('b', null, traits.length ? traits.join(', ') : '–')),
          h('div', { class: 'dc-bottom' },
            h('div', { class: 'dc-smoke' }, h('span', null, 'Smoke grenade'), h('div', null, Array.from({ length: smokeN }, () => h('i', { class: 'ring sm' })))),
            h('div', { class: 'dc-rack' },
              h('div', { class: 'box rack' }, h('em', null, 'Ammunition rack')),
              h('div', { class: 'box load' }, h('em', null, 'Load')),
              h('div', { class: 'box ready' }, h('em', null, 'Ready')))))));
    return el;
  };
})();
