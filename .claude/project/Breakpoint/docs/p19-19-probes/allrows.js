const loadFast = require('./fast.js');
const { ev } = loadFast('on.js');
const out = ev(`(() => { const res = []; for (const style of MOVE_STYLE_IDS) { const t = stringsFor(style, false); for (const keys in t.stand) { const id = stringRow(keys, false, t)[keys.length-1]; const p = moveFor(style, id); const named = keys === MOVE_STYLE[style].charge.at; const rows = named ? MOVE_STYLE[style].charge.rows : P1919.rowsFor(style, p); if (!rows) continue; res.push({ style, keys, named, tier: p.tier, plain: [p.name, p.dmg, p.stam], l1: [rows[0].dmg, rows[0].xstam, rows[0].gb, rows[0].kind], l2: [rows[1].dmg, rows[1].xstam, rows[1].gb, rows[1].kind, rows[1].tier] }); } } return JSON.stringify(res); })()`);
const d = JSON.parse(out); console.log('rows', d.length);
const mx = (f) => Math.max(...d.map(f)), mn = (f) => Math.min(...d.map(f));
console.log('L1 dmg', mn(r=>r.l1[0]), mx(r=>r.l1[0]), 'L2 dmg', mn(r=>r.l2[0]), mx(r=>r.l2[0]), 'xstam L1', mn(r=>r.l1[1]), mx(r=>r.l1[1]), 'xstam L2', mn(r=>r.l2[1]), mx(r=>r.l2[1]));
const bykind={}; for (const r of d) { const k = r.l2[3]; bykind[k]=(bykind[k]||0)+1; } console.log('L2 kinds', bykind);
console.log('tier2 rows', d.filter(r=>r.tier===2).length, 'L1 gb of tier 2', d.filter(r=>r.tier===2&&r.l1[2]).length, 'L2 gb', d.filter(r=>r.tier===2&&r.l2[2]).length);
console.log('named among', d.filter(r=>r.named).length);
const mxr = d.reduce((a,b)=>b.l2[0]>a.l2[0]?b:a); console.log('max L2', JSON.stringify(mxr));
console.log('plain max', mx(r=>r.plain[1]));
// total stamina for a full L2 charge, max
console.log('max total stam L2', mx(r=>r.plain[2]+r.l2[1]));
