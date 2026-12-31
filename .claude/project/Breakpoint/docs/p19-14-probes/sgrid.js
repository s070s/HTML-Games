// usage: node sgrid.js <tag> <game.js> <seeds> [from=1]   env A, B = fighter ids (default kai; kai_sway = KAI's body with the Sway), DIFF (default hard)
// The seat band as P19-01 measured it: SimRunner.run (both seats get the same default CPU controller; Warehouse, even damage, 60 s rounds, best of 3). Appends one JSON line per cell to sres-<tag>.jsonl
const fs = require('fs');
const loadFast = require('./fast.js');
const [tag, gamePath, seedsArg, fromArg] = process.argv.slice(2);
const { ev } = loadFast(gamePath);
ev("if (!ROSTER_BY_ID.kai_sway) ROSTER_BY_ID.kai_sway = Object.assign({}, ROSTER_BY_ID.kai, { id: 'kai_sway', name: 'KAIS', defense: 'sway' });");
const seeds = +seedsArg, from = +(fromArg || 1), diff = process.env.DIFF || 'hard';
const a = process.env.A || 'kai', b = process.env.B || 'kai';
const wins = [0, 0], draws = [0], seconds = [];
for (let seed = from; seed < from + seeds; seed++) {
  const r = ev(`(() => { const r = SimRunner.run({ playerId: ${JSON.stringify(a)}, opponentId: ${JSON.stringify(b)}, seed: ${seed}, difficulty: ${JSON.stringify(diff)} }); return { winner: r.winner, seconds: r.seconds, error: r.error }; })()`);
  if (r.error) throw new Error(r.error);
  if (r.winner === 0 || r.winner === 1) wins[r.winner]++; else draws[0]++;
  seconds.push(r.seconds);
}
const line = { tag, a, b, diff, from, seeds, seat0: wins[0], seat1: wins[1], draws: draws[0], meanSeconds: +(seconds.reduce((x, y) => x + y, 0) / seeds).toFixed(1) };
fs.appendFileSync(__dirname + '/sres-' + tag + '.jsonl', JSON.stringify(line) + '\n');
console.log(JSON.stringify(line));
