// unit checks of the candidate model: node unit1914.js <game.js>
const fs = require('fs');
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'cand.js');
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
// a scripted fight: fighter 0 = KAI (kickboxer) follows `script(tick, f, it)`; fighter 1 stands still guarding nothing (scripted idle), set next to it
globalThis.RUN = (cfg) => ev(`(() => {
  const cfg = ${JSON.stringify(cfg)};
  const saved = Events.handlers; Events.handlers = {};
  const m = globalThis.PL.mk({ difficulty: 'hard', seed: 1, player: cfg.player || 'kai', foe: cfg.foe || 'mara' });
  const log = [];
  Events.on('chargeStart', (e) => log.push(['chargeStart', m.tick, e.f.index]));
  Events.on('chargeRelease', (e) => log.push(['chargeRelease', m.tick, e.f.index, e.level, e.mv.name]));
  Events.on('chargeCancel', (e) => log.push(['chargeCancel', m.tick, e.f.index]));
  Events.on('attackStart', (e) => log.push(['attackStart', m.tick, e.f.index, e.mv.name, e.mv.startup + '/' + e.mv.active + '/' + e.mv.recovery]));
  Events.on('hit', (e) => log.push(['hit', m.tick, e.att.index, e.mv.name, e.dmg, e.counter ? 'counter' : '']));
  try {
    const idle = { think(f, o, mm, it) { clearIntent(it); return it; }, reset() {} };
    m.controllers[1] = idle; m.fighters.forEach((f, i) => { f.cpu = false; });
    let started = false; const base0 = { tick: -1 };
    m.controllers[0] = { think(f, o, mm, it) { clearIntent(it); if (!started) return it; const t = m.tick - base0.tick; (new Function('t', 'f', 'it', 'o', cfg.script))(t, f, it, o); return it; }, reset() {} };
    for (let i = 0; i < 400 && m.phase !== 'fight'; i++) { m.step(); if (m.phase === 'waiting') m.startRound(); }
    const f0 = m.fighters[0], f1 = m.fighters[1];
    f0.x = 0; f0.z = 0; f1.x = 0; f1.z = 1.3; f0.yaw = 0; f1.yaw = Math.PI; f0.stam = f0.maxStam; f1.hp = f1.maxHp = 9999;
    started = true; base0.tick = m.tick;
    for (let i = 0; i < (cfg.ticks || 200); i++) { m.step(); f0.stam = Math.max(f0.stam, cfg.keepStam ? f0.maxStam : 0); if (cfg.keepFoe) { f1.x = 0; f1.z = 1.3; } }
    return { log, stam: f0.stam };
  } finally { m.dispose(); Events.handlers = saved; }
})()`);
const show = (title, r) => { console.log('== ' + title); for (const l of r.log) console.log('  ' + l.join(' ')); };
// cases: node unit1914.js <game.js> <cases.json>  [{title, script, ticks}]
const cases = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
for (const c of cases) show(c.title, RUN({ ticks: c.ticks || 140, keepStam: true, keepFoe: true, script: c.script, foe: c.foe, player: c.player }));
