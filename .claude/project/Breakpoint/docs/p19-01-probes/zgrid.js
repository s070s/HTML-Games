// usage: node zgrid.js <tag> <game.js> <seeds> [from=1]  -- KAI against KAI at Hard (SimRunner defaults: Warehouse, even damage, 60 s rounds, 2 wins), one JSON line per fight into zres-<tag>.jsonl
// env DIFF (default hard), HP (hpScale), A / B (fighter ids, default kai), ARENAS=1 (ring, hazards, items on; the level ARENA_ORDER[seed % 8], as the P18-52 seat check)
const fs = require('fs');
const loadFast = require('./fast.js');
const [tag, gamePath, seedsArg, fromArg] = process.argv.slice(2);
const { ev } = loadFast(gamePath);
const seeds = +seedsArg, from = +(fromArg || 1), diff = process.env.DIFF || 'hard';
const out = __dirname + '/zres-' + tag + '.jsonl';
fs.writeFileSync(out, '');
const t0 = Date.now();
for (let seed = from; seed < from + seeds; seed++) {
  const opts = { playerId: process.env.A || 'kai', opponentId: process.env.B || 'kai', seed, difficulty: diff };
  if (process.env.HP) opts.hpScale = +process.env.HP; // the Free Fight Health rule (0.5, 1, 1.5, 2)
  const extra = process.env.ARENAS ? `, arenaId: ARENA_ORDER[${seed} % ARENA_ORDER.length], ring: true, ringOut: true, hazards: true, items: true` : '';
  const r = ev(`(() => { globalThis.__zlog = []; globalThis.__zgain = [0,0,0]; const r = SimRunner.run(Object.assign(${JSON.stringify(opts)}${extra})); return { winner: r.winner, seconds: r.seconds, ticks: r.ticks, rounds: r.rounds, wins: r.wins, error: r.error, log: (globalThis.__zlog || []).slice(), gain: (globalThis.__zgain || []).slice() }; })()`);
  if (r.error) throw new Error(r.error);
  r.seed = seed;
  fs.appendFileSync(out, JSON.stringify(r) + '\n');
}
console.log('zgrid', tag, seeds, 'seeds', Date.now() - t0, 'ms');
