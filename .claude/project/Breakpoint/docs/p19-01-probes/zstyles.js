// usage: node zstyles.js <tag> <game.js> <seeds> [from=2001] [difficulty=hard]  -- the 16 move styles on KAI's body, each against itself (AI v AI, Warehouse, even damage): share of fights with a zone effect, by zone
const fs = require('fs');
const loadFast = require('./fast.js');
const [tag, gamePath, seedsArg, fromArg, diffArg] = process.argv.slice(2);
const { ev } = loadFast(gamePath);
const seeds = +seedsArg, from = +(fromArg || 2001), diff = diffArg || 'hard';
const styles = ev('MOVE_STYLE_IDS');
ev(`for (const s of MOVE_STYLE_IDS) ROSTER_BY_ID['sp_' + s] = Object.assign({}, ROSTER_BY_ID.kai, { id: 'sp_' + s, name: s.toUpperCase(), moveStyle: s, defense: undefined });`);
const rows = [];
for (const s of styles) {
  let any = 0, z = [0, 0, 0], sec = 0, n = 0, seat0 = 0;
  for (let seed = from; seed < from + seeds; seed++) {
    const r = ev(`(() => { globalThis.__zlog = []; const r = SimRunner.run({ playerId: 'sp_${s}', opponentId: 'sp_${s}', seed: ${seed}, difficulty: '${diff}' }); return { winner: r.winner, seconds: r.seconds, log: (globalThis.__zlog || []).slice() }; })()`);
    n++; sec += r.seconds; if (r.winner === 0) seat0++;
    if (r.log.length) any++;
    for (const k of [0, 1, 2]) if (r.log.some((e) => e.zone === k)) z[k]++;
  }
  rows.push({ style: s, any: +(100 * any / n).toFixed(0), head: +(100 * z[0] / n).toFixed(0), body: +(100 * z[1] / n).toFixed(0), legs: +(100 * z[2] / n).toFixed(0), sec: +(sec / n).toFixed(1), seat0: +(100 * seat0 / n).toFixed(0) });
}
fs.writeFileSync(__dirname + '/zsty-' + tag + '.json', JSON.stringify({ tag, seeds, from, diff, rows }));
console.log(rows.map((r) => `${r.style.padEnd(14)} any ${String(r.any).padStart(3)} head ${String(r.head).padStart(3)} body ${String(r.body).padStart(3)} legs ${String(r.legs).padStart(3)} sec ${r.sec} seat0 ${r.seat0}`).join('\n'));
