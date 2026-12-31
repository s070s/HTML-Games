const fs = require('fs');
const D = ['easy', 'normal', 'hard', 'expert'];
const L = (t) => { try { return fs.readFileSync(__dirname + '/res-' + t + '.jsonl', 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse); } catch (e) { return null; } };
const games = process.argv.slice(2);
const row = (rows, s) => D.map((d) => { const r = rows && rows.find((x) => x.script === s && x.difficulty === d); return r ? r : null; });
console.log('game      | Sway-Press win% | Block-Press win% | dodges(Sway-Press) | AI Block-vs-Sway: Block wins % (seat A, seat B->Block, mean) | Block share');
for (const g of games) {
  const swp = row(L('r3-' + g + '-swp'), 'swpress'), blk = row(L('r3-' + g + '-blk'), 'press'), A = row(L('r3-' + g + '-abA'), 'ai'), B = row(L('r3-' + g + '-abB'), 'ai');
  const f = (a, k) => a.map((r) => (r ? r[k] : '-')).join('/');
  const share = D.map((d, i) => (A[i] && B[i] ? ((A[i].winPct + (100 - B[i].winPct)) / 2).toFixed(0) : '-')).join('/');
  console.log(g.padEnd(9), '|', f(swp, 'winPct'), '|', f(blk, 'winPct'), '|', f(swp, 'swayAll'), '|', f(A, 'winPct'), '+', D.map((d, i) => (B[i] ? 100 - B[i].winPct : '-')).join('/'), '|', share);
}
