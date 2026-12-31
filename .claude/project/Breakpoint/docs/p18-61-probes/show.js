// usage: node show.js <tag> [tag2 ...]  : the Press / Mash grid of res-<tag>.jsonl against the two targets
const fs = require('fs');
for (const tag of process.argv.slice(2)) {
  const rows = fs.readFileSync(__dirname + '/res-' + tag + '.jsonl', 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse);
  const get = (script, diff, en, hp) => rows.find((r) => r.script === script && r.difficulty === diff && r.enemies === en && (r.hp || 1) === hp);
  console.log('== ' + tag + '   (Press: under25 5-15 | Mash: under25 >=50 and dps below Press)');
  console.log('fight  diff    | Press: low%  empty% dps  win% len(s) avg%  perf | Mash: low%  empty% dps  win% len(s) avg%  | P ok  M ok  dps ok');
  for (const [en, hp] of [[0, 2], [3, 1], [0, 1]]) for (const diff of ['easy', 'normal', 'hard', 'expert']) {
    const p = get('press', diff, en, hp), m = get('mash', diff, en, hp);
    if (!p || !m) continue;
    const pOk = p.lowPct >= 5 && p.lowPct <= 15, mOk = m.lowPct >= 50, dOk = m.dps < p.dps;
    const f = (x, w) => String(x).padStart(w);
    console.log(`${en ? '1v' + en : hp === 2 ? '1v1x2' : '1v1'}${hp === 2 || en ? '  ' : '   '}${diff.padEnd(7)} |       ${f(p.lowPct, 4)}  ${f(p.emptyPct, 5)} ${f(p.dps, 5)} ${f(p.winPct, 4)} ${f(p.fightSeconds, 6)} ${f(p.avgStamPct, 4)} ${f(p.perfBlock, 4)} |       ${f(m.lowPct, 4)}  ${f(m.emptyPct, 5)} ${f(m.dps, 5)} ${f(m.winPct, 4)} ${f(m.fightSeconds, 6)} ${f(m.avgStamPct, 4)}  |  ${pOk ? 'ok ' : 'NO '}  ${mOk ? 'ok ' : 'NO '}  ${dOk ? 'ok' : 'NO'}`);
  }
}
