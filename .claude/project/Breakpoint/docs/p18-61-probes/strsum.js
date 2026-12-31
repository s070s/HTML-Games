const fs = require('fs');
const D = ['easy', 'normal', 'hard', 'expert'];
const L = (t) => { try { return fs.readFileSync(__dirname + '/res-' + t + '.jsonl', 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse); } catch (e) { return null; } };
const g = (rows, s, d, en, hp) => rows.find((r) => r.script === s && r.difficulty === d && r.enemies === en && (r.hp || 1) === hp);
for (const t of process.argv.slice(2)) {
  const rows = L(t);
  if (!rows) { console.log(t, 'pending'); continue; }
  let pOk = 0, mOk = 0, dOk = 0, n = 0;
  for (const [en, hp] of [[0, 2], [3, 1]]) for (const d of D) {
    const p = g(rows, 'press', d, en, hp), m = g(rows, 'mash', d, en, hp);
    if (!p || !m) continue;
    n++; if (p.lowPct >= 5 && p.lowPct <= 15) pOk++; if (m.lowPct >= 50) mOk++; if (m.dps < p.dps) dOk++;
  }
  const s = (en, hp) => D.map((d) => { const r = g(rows, 'string', d, en, hp) || g(rows, 'string46', d, en, hp); return r ? r.lowPct : '-'; }).join('/');
  console.log(t.padEnd(6), 'targets (of ' + n + '): Press', pOk, 'Mash', mOk, 'dps', dOk, '| string under 25 % F1', s(0, 2), 'F2', s(3, 1));
}
