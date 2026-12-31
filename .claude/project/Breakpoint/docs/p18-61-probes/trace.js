// usage: node trace.js <game.js> <script> <difficulty> <enemies> <seed> : stamina trace per half second of one fight
const fs = require('fs');
const loadFast = require('./fast.js');
const [gamePath, script, difficulty, enemiesArg, seedArg] = process.argv.slice(2);
const { ev } = loadFast(gamePath);
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const res = ev(`(() => {
  const PL = globalThis.PL, cfg = { script: ${JSON.stringify(script)}, difficulty: ${JSON.stringify(difficulty)}, enemies: ${+enemiesArg}, seed: ${+seedArg} };
  const saved = Events.handlers; Events.handlers = {};
  const m = PL.mk(cfg), out = [];
  try {
    m.controllers[0] = PL.scripted(cfg.script === 'mash' ? PL.mash() : PL.press(cfg.seed));
    const p = m.fighters[0], foe = m.fighters[1];
    const stat = {};
    for (let t = 0; t < 60 * 40 && m.phase !== 'matchEnd'; t++) {
      m.step();
      if (m.phase === 'waiting') { m.startRound(); continue; }
      stat[p.state] = (stat[p.state] || 0) + 1;
      if (t % 30 === 0) out.push([ (t / 60).toFixed(1), p.state, Math.round(100 * p.stam / p.maxStam), Math.round(p.hp), foe.state, Math.round(foe.hp), m.phase ].join(' '));
    }
    out.push(JSON.stringify(stat));
  } finally { m.dispose(); Events.handlers = saved; }
  return out;
})()`);
console.log(res.join('\n'));
