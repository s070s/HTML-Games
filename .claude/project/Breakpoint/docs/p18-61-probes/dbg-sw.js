const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2]);
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const tot = { dodges: 0, hits: 0, illegal: 0 };
for (let seed = 1; seed <= 6; seed++) {
  const r = ev(`(() => { const d0 = Diag.illegalTransitions; const r = globalThis.PL.fight({ script: 'swpress', difficulty: 'hard', enemies: 0, seed: ${seed}, player: 'kai_sway', extra: {} }); return { s: r.swayAll | 0, h: r.hitsTaken | 0, i: Diag.illegalTransitions - d0 }; })()`);
  tot.dodges += r.s; tot.hits += r.h; tot.illegal += r.i;
}
console.log(process.argv[2], JSON.stringify(tot));
