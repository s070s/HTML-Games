const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'hold1.js');
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const cfg = JSON.parse(process.argv[3]);
console.log(ev(`(() => {
  const PL = globalThis.PL, saved = Events.handlers; Events.handlers = {};
  const cfg = ${JSON.stringify(cfg)};
  const m = PL.mk(cfg);
  const out = [m.fighters[0].id, m.fighters[0].defense, m.fighters[1].id, m.fighters[1].defense, JSON.stringify(m.cfg.evenDamage)];
  m.dispose(); Events.handlers = saved;
  const r = PL.fight(cfg);
  out.push(JSON.stringify({ swayAll: r.swayAll, hits: r.hitsTaken, winner: r.winner, dmg: r.dmg | 0, fight: r.fight }));
  return out.join(' | ');
})()`));
