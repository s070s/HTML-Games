// usage: node tap1914.js <base.js> <cand.js>   "a tap stays a tap" at the sim: for every style and every standing string of its table, the presses 6 ticks apart with the last button held for 0, 3, 8 or 12 ticks
// (all of them released before the set tick, which is 12 to 17 ticks into the move) give the same attack starts, hits and stamina in the candidate as in today's game. Prints one line per mismatch and the count.
const fs = require('fs');
const loadFast = require('./fast.js');
const [basePath, candPath] = process.argv.slice(2);
const A = loadFast(basePath), B = loadFast(candPath);
for (const g of [A, B]) g.ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const styles = A.ev('MOVE_STYLE_IDS');
const code = (style, keys, hold) => `(() => {
  const saved = Events.handlers; Events.handlers = {};
  ROSTER_BY_ID.tap_${style} = Object.assign({}, ROSTER_BY_ID.kai, { id: 'tap_${style}', name: 'T', moveStyle: '${style}', defense: undefined });
  const m = globalThis.PL.mk({ difficulty: 'hard', seed: 3, player: 'tap_${style}', foe: 'mara' });
  const log = [];
  Events.on('attackStart', (e) => log.push('a' + m.tick + ':' + e.f.index + ':' + e.mv.id));
  Events.on('hit', (e) => log.push('h' + m.tick + ':' + e.att.index + ':' + e.mv.id + ':' + e.dmg));
  try {
    m.controllers[1] = { think(f, o, mm, it) { clearIntent(it); return it; }, reset() {} };
    let started = false, t0 = 0;
    m.controllers[0] = { think(f, o, mm, it) { clearIntent(it); if (!started) return it; const t = m.tick - t0, n = Math.floor((t - 1) / 6), at = 1 + 6 * n;
      if (t >= 1 && (t - 1) % 6 === 0 && n < ${keys.length}) { const k = ${JSON.stringify(keys)}[n]; it[k === 'P' ? 'punch' : 'kick'] = true; }
      const last = ${keys.length} - 1, lastAt = 1 + 6 * last;
      if (t >= lastAt && t < lastAt + ${hold}) { const k = ${JSON.stringify(keys)}[last]; it[k === 'P' ? 'punchHeld' : 'kickHeld'] = true; }
      return it; }, reset() {} };
    for (let i = 0; i < 400 && m.phase !== 'fight'; i++) { m.step(); if (m.phase === 'waiting') m.startRound(); }
    const f0 = m.fighters[0], f1 = m.fighters[1];
    f0.x = 0; f0.z = 0; f1.x = 0; f1.z = 1.3; f0.yaw = 0; f1.yaw = Math.PI; f1.hp = f1.maxHp = 9999;
    started = true; t0 = m.tick;
    for (let i = 0; i < 160; i++) { m.step(); f0.stam = f0.maxStam; f1.x = 0; f1.z = 1.3; }
    return log.join(',') + '|' + f0.stam.toFixed(2);
  } finally { m.dispose(); Events.handlers = saved; delete ROSTER_BY_ID.tap_${style}; }
})()`;
let total = 0, bad = 0, withCharge = 0;
const keysList = ['P', 'K', 'PP', 'PK', 'KP', 'KK', 'PPP', 'PPK', 'PKP', 'KPP', 'KKP', 'KKK'];
for (const style of styles) for (const keys of keysList) {
  if (!A.ev(`!!stringsFor(${JSON.stringify(style)}, false).stand[${JSON.stringify(keys)}]`)) continue;
  for (const hold of (process.env.HOLDS || "0,3,8,12").split(",").map(Number)) {
    const a = A.ev(code(style, keys, hold)), b = B.ev(code(style, keys, hold));
    total++;
    if (a !== b) { bad++; console.log('MISMATCH', style, keys, 'hold', hold, '\n  base', a.slice(0, 200), '\n  cand', b.slice(0, 200)); }
  }
}
console.log('tap check:', total, 'runs, mismatches', bad);
