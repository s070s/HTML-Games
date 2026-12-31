const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'base.js');
const out = ev(`(() => {
  const res = [];
  for (const style of MOVE_STYLE_IDS) {
    const t = stringsFor(style, false);
    const ms = MOVE_STYLE[style];
    const entry = { style, family: ms.family, charge: ms.charge.at, delay: ms.delay.at, maxSteps: undefined, rows: [] };
    for (const keys in t.stand) {
      const ids = stringRow(keys, false, t);
      const id = ids[keys.length - 1], mv = moveFor(style, id);
      entry.rows.push({ keys, id, name: mv.name, tier: mv.tier, h: mv.h, limb: mv.limb, startup: mv.startup, active: mv.active, recovery: mv.recovery, dmg: mv.dmg, stam: mv.stam, reach: mv.reach, kind: mv.kind, type: mv.type, push: mv.push, hitstun: mv.hitstun, step: mv.step });
    }
    res.push(entry);
  }
  return JSON.stringify(res);
})()`);
require('fs').writeFileSync('moves-basem.json', out);
const data = JSON.parse(out);
for (const e of data) { console.log(e.style, e.family, 'charge', e.charge, 'delay', e.delay, 'n', e.rows.length); }
