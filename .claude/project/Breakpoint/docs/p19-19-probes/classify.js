const data = JSON.parse(require('fs').readFileSync('moves-base.json','utf8'));
const rules = { 'all >=9': r=>r.startup>=9, 'tier>=2 >=9': r=>r.tier>=2&&r.startup>=9, 'tier>=2 >=10': r=>r.tier>=2&&r.startup>=10, 'DECIDED tier>=2 >=11': r=>r.tier>=2&&r.startup>=11, 'tier3 only': r=>r.tier===3, 'tier3 >=11':r=>r.tier===3&&r.startup>=11 };
let total=0; const cnt={}; const per={};
for (const e of data) for (const r of e.rows) { total++; for (const k in rules) if (rules[k](r)) { cnt[k]=(cnt[k]||0)+1; (per[k]=per[k]||{})[e.style]=(per[k][e.style]||0)+1; } }
console.log('positions', total); console.log(cnt);
console.log('decided per style', JSON.stringify(per['DECIDED tier>=2 >=11']));
// distinct moves (by id) chargeable under decided
const ids=new Set(); for (const e of data) for (const r of e.rows) if (rules['DECIDED tier>=2 >=11'](r)) ids.add(e.style+'/'+r.id);
console.log('distinct style/move', ids.size);
// excluded tier>=2 positions with startup 9-10
for (const e of data) for (const r of e.rows) if (r.tier>=2 && r.startup<11 && r.startup>=9) console.log('excluded 9-10:', e.style, r.keys, r.name, r.startup, 't'+r.tier);
// first presses
let first=0; for (const e of data) for (const r of e.rows) if (r.keys.length===1) first++;
console.log('single-press positions', first, 'max startup', Math.max(...data.flatMap(e=>e.rows.filter(r=>r.keys.length===1).map(r=>r.startup))));
