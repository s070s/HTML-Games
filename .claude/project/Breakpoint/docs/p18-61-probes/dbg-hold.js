const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'hold2.js');
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
console.log(ev(`(() => {
  const PL = globalThis.PL, saved = Events.handlers; Events.handlers = {};
  const m = PL.mk({ difficulty: 'hard', enemies: 0, seed: 3, player: 'kai_sway' }); m.controllers[0] = PL.scripted(PL.holdonly());
  const p = m.fighters[0], tally = {}; const orig = Combat.landHit.bind(Combat);
  Combat.landHit = (d, mm) => { if (d.def === p) { const k = d.def.state + ' ready=' + d.def.swayReady + ' ticks' + (d.def.stateTicks >= 12 ? 'ge12' : 'lt12') + ' auto=' + d.def.swayAuto + ' held=' + d.def.prevDefend + ' mv=' + d.mv.id; tally[k] = (tally[k] || 0) + 1; } return orig(d, mm); };
  for (let t = 0; t < 2400 && m.phase !== 'matchEnd'; t++) { m.step(); if (m.phase === 'waiting') m.startRound(); }
  Combat.landHit = orig; m.dispose(); Events.handlers = saved;
  return JSON.stringify(tally, null, 1);
})()`));
