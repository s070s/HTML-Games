// counts the dodges made by the prepared hold (auto) against the taps, per script, on a hold build
const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'hold1.js');
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
for (const script of ['swhold', 'swpress', 'hold']) for (const difficulty of ['hard', 'expert']) {
  const r = ev(`(() => {
    const orig = Combat.swayHit.bind(Combat); let auto = 0, tap = 0;
    Combat.swayHit = (d, m) => { if (d.def === m.fighters[0]) { if (d.auto) auto++; else tap++; } return orig(d, m); };
    try { for (let seed = 1; seed <= 12; seed++) globalThis.PL.fight({ script: ${JSON.stringify(script)}, difficulty: ${JSON.stringify(difficulty)}, enemies: 0, seed, player: 'kai_sway', extra: {} }); } finally { Combat.swayHit = orig; }
    return { auto, tap };
  })()`);
  console.log(script.padEnd(8), difficulty.padEnd(7), 'hold dodges', r.auto, 'tap dodges', r.tap);
}
