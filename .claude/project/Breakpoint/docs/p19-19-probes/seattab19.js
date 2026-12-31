// usage: node seattab19.js <tag> [tag ...]   prints the seat band lines (Block mirror, Block v Sway) of sres-<tag>-1.jsonl
const fs = require('fs');
console.log('| game | pairing | seat 0 wins | seat 1 wins | draws | seat 0 share % | mean s | charged hits | charges set / released | charged share of damage % |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const tag of process.argv.slice(2)) {
  const file = __dirname + '/sres-' + tag + '-1.jsonl';
  if (!fs.existsSync(file)) { console.log('| ' + tag + ' | (missing) |'); continue; }
  for (const l of fs.readFileSync(file, 'utf8').trim().split('\n')) {
    const r = JSON.parse(l);
    console.log('| ' + tag + ' | ' + (r.b === 'kai' ? 'Block mirror' : 'Block v Sway') + ' | ' + r.seat0 + ' | ' + r.seat1 + ' | ' + r.draws + ' | ' + (100 * r.seat0 / (r.seat0 + r.seat1)).toFixed(1) + ' | ' + r.meanSeconds + ' | ' + r.chgHits + ' | ' + r.set + ' / ' + r.rel + ' | ' + r.chgSharePct + ' |');
  }
}
