const data = JSON.parse(require('fs').readFileSync('moves-base.json','utf8'));
for (const e of data) {
  console.log('## ' + e.style + ' (' + e.family + ') charge@' + e.charge + ' delay@' + e.delay);
  for (const r of e.rows) console.log('  ' + r.keys.padEnd(4) + r.name.padEnd(24) + 't' + r.tier + ' ' + r.h + ' ' + r.limb + ' ' + String(r.startup).padStart(2) + '/' + r.active + '/' + String(r.recovery).padStart(2) + ' dmg ' + String(r.dmg).padStart(4) + ' stam ' + String(r.stam).padStart(5) + ' reach ' + r.reach + ' ' + r.kind + ' ' + r.type);
}
