// usage: node fighters1919.js <game.js>   for every standing position of the 16 styles whose table startup is 9 or 10 (the moves a base-startup rule of 9 or 10 would add), at how many of the 10 speed values (1..10, any custom fighter) and of the 32 presets the move's own startup (round(base x atkSpeed x lead 0.94 | rear 1.04), fresh tank) is 9 or more, i.e. the move would charge (runtime guard CHARGE_MIN_STARTUP 9)
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'basem.js');
const out = JSON.parse(ev(`(() => { const res = { rows: [], presets: ROSTER.map((r) => ({ id: r.id, speed: normalizeAttrs(r.attrs).speed, style: r.moveStyle })) };
  for (const style of MOVE_STYLE_IDS) { const t = stringsFor(style, false); for (const keys in t.stand) { const p = moveFor(style, stringRow(keys, false, t)[keys.length - 1]); res.rows.push({ style, keys, name: p.name, tier: p.tier, startup: p.startup, limb: p.limb, type: p.type }); } }
  return JSON.stringify(res); })()`));
const own = (base, speed, limb) => Math.max(2, Math.round(base * (1.125 - speed * 0.025) * (limb[0] === 'L' ? 0.94 : 1.04)));
const summary = {};
for (const r of out.rows) {
  if (r.startup < 9 || r.startup > 10) continue;
  const speeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((s) => own(r.startup, s, r.limb) >= 9).length;
  const presets = out.presets.filter((p) => p.style === r.style).length; // presets that use this style's rows (own style only)
  const presetCharge = out.presets.filter((p) => p.style === r.style && own(r.startup, p.speed, r.limb) >= 9).length;
  const key = 'base ' + r.startup + ' tier ' + r.tier;
  const s = (summary[key] = summary[key] || { positions: 0, speedsMin: 99, speedsMax: -1, presets: 0, presetCharge: 0 });
  s.positions++; s.speedsMin = Math.min(s.speedsMin, speeds); s.speedsMax = Math.max(s.speedsMax, speeds); s.presets += presets; s.presetCharge += presetCharge;
}
console.log(JSON.stringify(summary, null, 1));
// the decided rule: base 11 at the quickest body
let minOwn = 99; for (const r of out.rows) if (r.tier >= 2 && r.startup >= 11) minOwn = Math.min(minOwn, own(r.startup, 10, r.limb));
console.log('decided rule: the smallest own startup of any chargeable position, speed 10:', minOwn);
