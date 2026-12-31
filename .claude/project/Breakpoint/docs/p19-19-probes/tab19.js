// usage: node tab19.js <tagBefore> <tagAfter> [equal]   prints the before > after table of the 200-seed cells; with "equal" only says whether every field but ms is identical
const fs = require('fs');
const [t0, t1, mode] = process.argv.slice(2);
const load = (tag) => { const rows = []; for (const part of ['duel', 'arc']) { const file = __dirname + '/res-' + tag + '-' + part + '.jsonl'; if (!fs.existsSync(file)) continue; for (const l of fs.readFileSync(file, 'utf8').trim().split('\n')) if (l && l !== 'DONE') rows.push(JSON.parse(l)); } return rows; };
const dedupe = (rows) => { const seen = new Set(); return rows.filter((r) => { const k = (r.enemies ? 'A3' : r.hp === 2 ? 'F1' : 'F0') + ' ' + r.script; if (seen.has(k)) return false; seen.add(k); return true; }); };
const A = dedupe(load(t0)), B = dedupe(load(t1));
const name = (r) => (r.enemies ? 'A3' : r.hp === 2 ? 'F1' : 'F0') + ' ' + r.script;
if (mode === 'equal') {
  let same = 0, diff = 0;
  for (const a of A) { const b = B.find((x) => name(x) === name(a)); if (!b) continue; const strip = (r) => JSON.stringify(Object.assign({}, r, { ms: 0 })); if (strip(a) === strip(b)) same++; else { diff++; console.log('DIFF', name(a)); } }
  console.log(t0, 'vs', t1, 'cells identical', same, 'different', diff);
  process.exit(0);
}
const share = (r) => +(100 * (r.chgDmg[0] + r.chgDmg[1]) / Math.max(1, r.dmgSum + r.takenSum)).toFixed(2);
console.log('| cell | win % | dps (dealt) | taken/s | fight s | charges set (p / foes) | released L1 / L2 (p) | charged hits (p) | charged share of all damage % |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const b of B) {
  const a = A.find((x) => name(x) === name(b));
  const f = (g) => (a ? g(a) + ' > ' : '') + g(b);
  console.log('| ' + name(b) + ' | ' + f((r) => r.winPct) + ' | ' + f((r) => r.dps) + ' | ' + f((r) => r.takenPerSec) + ' | ' + f((r) => r.fightSeconds) + ' | ' + b.chg[0] + ' / ' + b.chg[1] + ' | ' + b.chgRel[0][1] + ' / ' + b.chgRel[0][2] + ' | ' + (b.chgHit[0][0] + b.chgHit[0][1]) + ' | ' + f(share) + ' |');
}
