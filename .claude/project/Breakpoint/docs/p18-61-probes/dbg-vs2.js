const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'hold1.js');
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const cfg = JSON.parse(process.argv[3]);
console.log(ev(`(() => {
  const PL = globalThis.PL, saved = Events.handlers; Events.handlers = {};
  const cfg = ${JSON.stringify(cfg)};
  const m = PL.mk(cfg);
  m.controllers[0] = PL.scripted(PL.hold(3)); m.controllers[1] = PL.scripted(PL.press(103));
  const p = m.fighters[0], tally = {}, st = {}; const orig = Combat.landHit.bind(Combat);
  Combat.landHit = (d, mm) => { if (d.def === p) { const k = d.def.state + ' ready=' + d.def.swayReady + ' held=' + d.def.prevDefend + ' mv=' + d.mv.id; tally[k] = (tally[k] || 0) + 1; } return orig(d, mm); };
  for (let t = 0; t < 1500 && m.phase !== 'matchEnd'; t++) { m.step(); if (m.phase === 'waiting') m.startRound(); st[p.state + (p.swayReady ? '*' : '')] = (st[p.state + (p.swayReady ? '*' : '')] || 0) + 1; }
  Combat.landHit = orig; m.dispose(); Events.handlers = saved;
  return JSON.stringify({ tally, st }, null, 1);
})()`));
