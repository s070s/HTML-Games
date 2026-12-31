const loadFast = require('./fast.js');
const { ev } = loadFast('cand-chk.js');
console.log(ev(`(() => {
  const saved = Events.handlers; Events.handlers = {};
  const m = new MatchSim({ mode: 'free', playerId: 'kai', opponentId: 'mara', countdown: false, timer: 0, seed: 3, evenDamage: true });
  const a = m.fighters[0], d = m.fighters[1], out = [];
  try {
    const hit = (perf) => Combat.blockHit({ att: a, def: d, mv: ATTACKS.jab }, m, perf);
    d.momentum = 0;
    for (let i = 0; i < 3; i++) { d.age += 40; hit(true); out.push('perfect' + (i + 1) + ': beat ' + d.beat + ' momentum ' + d.momentum); }
    Combat.momentum(a, d, 5); out.push('after a hit: beat ' + d.beat + ' momentum ' + d.momentum.toFixed(1));
    d.age += 40; hit(true); d.age += 200; hit(true); out.push('after a 200-tick gap: beat ' + d.beat);
    out.push('inc ' + JSON.stringify(globalThis.__inc));
  } finally { m.dispose(); Events.handlers = saved; }
  return out.join('\\n');
})()`));
