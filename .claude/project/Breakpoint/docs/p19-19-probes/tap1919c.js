// tap1919c.js = tap1919b.js with two faults fixed: (1) the per-hold counts were printed but never filled; (2) the stamina was refilled every tick before it was read, so it could never differ: now the stamina left after every tick is logged before the refill; (3) a press made in a hit freeze was lost (the script only pressed on the exact tick): it now comes on the first tick after the freeze, as in the real game. The last line counts the runs in which a step before the last press charged.
// tap1919b.js = tap1919.js with the per-hold counts and a body speed switch. usage: node tap1919b.js <base.js> <cand.js>   env SPEED=<kai speed attribute, default as KAI 6; 10 = the quickest body (atkSpeed 0.875)> HOLDS=... 
// (original header follows)
// usage: node tap1919.js <base.js> <cand.js>   env HOLDS=1,2,...,8 (default), ALL=1 (hold every press; default holds every press), LAST=1 (only the last press held)
// "A tap stays a tap" at the sim for the extended rule: for each of the 16 styles and every standing position of its string table (P, K, PP, ... 12 or 6 positions), the presses are made one after the other with the gap
// max(6, H + 2) ticks (a button must be let go before it is pressed again) and EVERY press held for H ticks (H = 1 to 8, the measured tap length); the log of attack starts, hits and the stamina must equal the unpatched game's
// to the tick. HOLDS=60 shows the check can fail (the long hold charges, the logs differ).
const fs = require('fs');
const loadFast = require('./fast.js');
const [basePath, candPath] = process.argv.slice(2);
const A = loadFast(basePath), B = loadFast(candPath);
for (const g of [A, B]) g.ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const styles = A.ev('MOVE_STYLE_IDS');
const lastOnly = process.env.LAST === '1';
const code = (style, keys, hold, gap, foeZ) => `(() => {
  const saved = Events.handlers; Events.handlers = {};
  ROSTER_BY_ID.tap_${style} = Object.assign({}, ROSTER_BY_ID.kai, { id: 'tap_${style}', name: 'T', moveStyle: '${style}', defense: undefined${process.env.SPEED ? ', attrs: Object.assign({}, ROSTER_BY_ID.kai.attrs, { speed: ' + (+process.env.SPEED) + ' })' : ''} });
  const m = globalThis.PL.mk({ difficulty: 'hard', seed: 3, player: 'tap_${style}', foe: 'mara' });
  const log = [];
  Events.on('attackStart', (e) => log.push('a' + m.tick + ':' + e.f.index + ':' + e.mv.id));
  Events.on('hit', (e) => log.push('h' + m.tick + ':' + e.att.index + ':' + e.mv.id + ':' + e.dmg));
  Events.on('chargeStart', (e) => log.push('C' + m.tick + ':' + e.f.stringKeys));
  try {
    m.controllers[1] = { think(f, o, mm, it) { clearIntent(it); return it; }, reset() {} };
    let started = false, t0 = 0; const sent = [];
    const n = ${keys.length};
    m.controllers[0] = { think(f, o, mm, it) { clearIntent(it); if (!started) return it; const t = m.tick - t0;
      for (let i = 0; i < n; i++) {
        const at = 1 + ${gap} * i, k = ${JSON.stringify(keys)}[i];
        if (t >= at && !sent[i]) { sent[i] = true; it[k === 'P' ? 'punch' : 'kick'] = true; } // the first tick the game reads the seat at or after the press: a hit freeze reads nobody, and the real input keeps a press through it
        if (t >= at && t < at + ${hold} && (${lastOnly ? 'i === n - 1' : 'true'})) it[k === 'P' ? 'punchHeld' : 'kickHeld'] = true;
      }
      return it; }, reset() {} };
    for (let i = 0; i < 400 && m.phase !== 'fight'; i++) { m.step(); if (m.phase === 'waiting') m.startRound(); }
    const f0 = m.fighters[0], f1 = m.fighters[1];
    f0.x = 0; f0.z = 0; f1.x = 0; f1.z = ${foeZ}; f0.yaw = 0; f1.yaw = Math.PI; f1.hp = f1.maxHp = 9999;
    started = true; t0 = m.tick;
    for (let i = 0; i < 200; i++) { m.step(); if (f0.stam !== f0.maxStam) log.push('s' + m.tick + ':' + f0.stam.toFixed(4)); f0.stam = f0.maxStam; f1.x = 0; f1.z = ${foeZ}; }
    return log.join(',') + '|' + f0.stam.toFixed(2);
  } finally { m.dispose(); Events.handlers = saved; delete ROSTER_BY_ID.tap_${style}; }
})()`;
let wrongStep = 0; const wrongBy = {}; let total = 0, bad = 0, charged = 0; const perHold = {}, firstBad = {};
const keysList = ['P', 'K', 'PP', 'PK', 'KP', 'KK', 'PPP', 'PPK', 'PKP', 'KPP', 'KKP', 'KKK'];
const only = process.env.STYLES ? process.env.STYLES.split(',') : null;
for (const style of styles) {
  if (only && !only.includes(style)) continue;
  for (const keys of keysList) {
    if (!A.ev(`!!stringsFor(${JSON.stringify(style)}, false).stand[${JSON.stringify(keys)}]`)) continue;
    for (const hold of (process.env.HOLDS || '1,2,3,4,5,6,7,8').split(',').map(Number)) {
      const gap = process.env.GAP ? +process.env.GAP : Math.max(6, hold + 2);
      for (const foeZ of [1.3, 1.0]) { // 1.3 m: every step reaches; 1.0 m: the foe is close (the chain reaches different steps)
        const a = A.ev(code(style, keys, hold, gap, foeZ)), b = B.ev(code(style, keys, hold, gap, foeZ));
        { const cs = b.match(/C\d+:[PK]+/g) || []; if (cs.some((c) => c.split(':')[1].length < keys.length)) { wrongStep++; wrongBy[style + ' ' + keys] = 1; } }
        total++; const ph = (perHold[hold] = perHold[hold] || [0, 0, 0, 0]); ph[0]++; if (a !== b) ph[1]++; if (/C\d/.test(b)) ph[2]++; if (/C\d/.test(a)) ph[3]++; const pos = style + ' ' + keys; if (a !== b && !(firstBad[pos] <= hold)) firstBad[pos] = hold;
        if (/C\d/.test(b)) charged++;
        if (a !== b) { bad++; if (bad <= 12) console.log('MISMATCH', style, keys, 'hold', hold, 'foe', foeZ, '\n  base', a.slice(0, +(process.env.W || 160)), '\n  cand', b.slice(0, +(process.env.W || 160))); }
      }
    }
  }
}
console.log('per hold (ticks): runs / differ from base / charged in cand / charged in base', JSON.stringify(perHold)); console.log('earliest hold that differs, by position:', JSON.stringify(Object.entries(firstBad).reduce((o,[k,v])=>{(o[v]=o[v]||[]).push(k);return o;},{}))); console.log('tap check:', total, 'runs, mismatches', bad, 'runs that charged', charged); console.log('runs where a step before the last press charged:', wrongStep, Object.keys(wrongBy).join(', '));
