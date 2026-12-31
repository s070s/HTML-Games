// usage: node gsum.js <baseTag> <tag> -- the Press and Mash script cells of res-<baseTag>.jsonl against res-<tag>.jsonl (win %, under-25 % share, dps, taken per second, fight seconds)
const fs = require('fs');
const load = (t) => fs.readFileSync(__dirname + '/res-' + t + '.jsonl', 'utf8').trim().split('\n').filter((l) => l[0] === '{').map(JSON.parse);
const [a, b] = process.argv.slice(2), A = load(a), B = load(b);
const key = (r) => r.script + ':' + r.difficulty + ':' + r.enemies + ':' + r.hp;
const rows = [];
for (const r of A) {
  const o = B.find((x) => key(x) === key(r));
  if (!o) continue;
  rows.push({ cell: key(r), n: r.seeds, win: r.winPct + ' > ' + o.winPct, dWin: o.winPct - r.winPct, low: r.lowPct + ' > ' + o.lowPct, dps: r.dps + ' > ' + o.dps, taken: r.takenPerSec + ' > ' + o.takenPerSec, sec: r.fightSeconds + ' > ' + o.fightSeconds });
}
console.log(rows.map((x) => `${x.cell.padEnd(18)} n ${x.n} win% ${x.win.padEnd(10)} (${x.dWin >= 0 ? '+' : ''}${x.dWin}) under25% ${x.low.padEnd(12)} dps ${x.dps.padEnd(12)} taken/s ${x.taken.padEnd(12)} sec ${x.sec}`).join('\n'));
console.log('max |win change| =', Math.max(...rows.map((x) => Math.abs(x.dWin))));
