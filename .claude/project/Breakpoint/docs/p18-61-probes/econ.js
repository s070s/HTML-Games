// usage: node econ.js <game.js> : drain and refill of one fighter, no fight pressure (idle punching bag whose health is refilled every tick), per difficulty edge
const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2]);
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
const res = ev(`(() => {
  const PL = globalThis.PL, out = {};
  const mkm = (difficulty) => new MatchSim({ mode: 'free', playerId: 'kai', opponentId: 'mara', arenaId: 'warehouse', countdown: false, timer: 0, seed: 5, winsNeeded: 9, difficulty, evenDamage: false });
  const run = (difficulty, script, label, ticks) => {
    const saved = Events.handlers; Events.handlers = {};
    const m = mkm(difficulty);
    try {
      m.controllers[0] = PL.scripted(script);
      m.controllers[1] = PL.scripted(() => {});
      const p = m.fighters[0], b = m.fighters[1];
      const t = { to50: -1, to25: -1, to10: -1, to0: -1 }, hist = [];
      let presses = 0;
      Events.on('attackStart', (e) => { if (e.f === p) presses++; });
      for (let k = 0; k < ticks; k++) {
        b.hp = b.maxHp; b.state = S.IDLE;
        m.step();
        if (m.phase === 'waiting') { m.startRound(); continue; }
        const f = p.stam / p.maxStam;
        if (t.to50 < 0 && f < 0.5) t.to50 = +(k / 60).toFixed(1);
        if (t.to25 < 0 && f < 0.25) t.to25 = +(k / 60).toFixed(1);
        if (t.to10 < 0 && f < 0.10) t.to10 = +(k / 60).toFixed(1);
        if (t.to0 < 0 && f <= 0.001) t.to0 = +(k / 60).toFixed(1);
        if (k % 600 === 599) hist.push(Math.round(100 * f));
      }
      return Object.assign(t, { pressesPerMin: +(presses / (ticks / 3600)).toFixed(0), every10s: hist.join(' ') });
    } finally { m.dispose(); Events.handlers = saved; }
  };
  for (const d of ['easy', 'normal', 'hard', 'expert']) {
    out['mash ' + d] = run(d, PL.mash(), 'mash', 3600);
    out['press-no-rest ' + d] = run(d, (() => { const s = PL.press(3); return (it, f, o, mm) => { s(it, f, o, mm); }; })(), 'press', 3600);
  }
  // refill: from empty, standing still / walking, no foe attacking
  const refill = (difficulty, how) => {
    const saved = Events.handlers; Events.handlers = {};
    const m = mkm(difficulty);
    try {
      m.controllers[0] = PL.scripted((it, f) => { if (how === 'walk') it.fwd = -1; if (how === 'guard') it.defend = true; });
      m.controllers[1] = PL.scripted(() => {});
      const p = m.fighters[0]; p.stam = 0; p.noRegen = 0;
      const t = { to25: -1, to50: -1, to100: -1 };
      m.fighters[1].x = 30; // far away
      for (let k = 0; k < 60 * 40; k++) {
        m.step();
        const f = p.stam / p.maxStam;
        if (t.to25 < 0 && f >= 0.25) t.to25 = +(k / 60).toFixed(1);
        if (t.to50 < 0 && f >= 0.5) t.to50 = +(k / 60).toFixed(1);
        if (t.to100 < 0 && f >= 0.999) { t.to100 = +(k / 60).toFixed(1); break; }
      }
      return t;
    } finally { m.dispose(); Events.handlers = saved; }
  };
  for (const d of ['easy', 'normal', 'hard', 'expert']) for (const how of ['stand', 'walk', 'guard']) out['refill ' + how + ' ' + d] = refill(d, how);
  return out;
})()`);
for (const k in res) console.log(k.padEnd(24), JSON.stringify(res[k]));
