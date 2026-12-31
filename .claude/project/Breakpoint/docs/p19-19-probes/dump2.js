const loadFast = require('./fast.js');
const { ev } = loadFast('base.js');
const out = ev(`(() => { const res = []; for (const id in ATTACKS) { const m = ATTACKS[id]; if (m.ctx || m.type !== 'strike' || ['lunge','crouch'].some((x)=>id.startsWith(x)) ) res.push({ id, name: m.name, ctx: m.ctx, tier: m.tier, h: m.h, startup: m.startup, active: m.active, recovery: m.recovery, dmg: m.dmg, stam: m.stam, type: m.type }); } return JSON.stringify(res); })()`);
for (const r of JSON.parse(out)) console.log(JSON.stringify(r));
console.log(ev('JSON.stringify(Object.keys(ATTACKS).length)'));
console.log(ev('JSON.stringify(Object.keys(ATTACKS).filter(k=>!ATTACKS[k].ctx && ATTACKS[k].type!=="strike").join(","))'));
console.log(ev('JSON.stringify(ROSTER.map(r=>r.moveStyle).filter(Boolean).length)'));
