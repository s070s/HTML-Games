// node entry-tables.js <before-tag> <after-tag>  -> markdown tables for the Appendix C entry
const { load } = require('./tab16.js');
const [bt, at] = process.argv.slice(2);
const B = load(bt), A = load(at);
const f = (x) => (+x).toFixed(1);
const pair = (b, a, fmt = f) => fmt(b) + ' > ' + fmt(a);
const NAMES = { press: 'Press', skill: 'Skilled', mash: 'Mash', ai: 'CPU (KAI as the CPU)' };
const out = [];
out.push('TABLE 1: share of the fight in each band, % (KAI, 1v1 long duel F1 = Health Double, 200 seeds; today > decided)');
out.push('| Script | Diff | Winded | Tired | Spent | Empty | under 25 % | CPU foe under 25 % |');
out.push('|---|---|---|---|---|---|---|---|');
for (const sc of ['press', 'skill', 'mash', 'ai']) for (const d of ['easy', 'normal', 'hard']) {
  const b = B[`${sc}:${d}:F1`], a = A[`${sc}:${d}:F1`]; if (!b || !a) continue;
  const lo = (r, i) => r.bandPct[i][2] + r.bandPct[i][3] + r.bandPct[i][4];
  out.push(`| ${NAMES[sc]} | ${d} | ${pair(b.bandPct[0][1], a.bandPct[0][1])} | ${pair(b.bandPct[0][2], a.bandPct[0][2])} | ${pair(b.bandPct[0][3], a.bandPct[0][3])} | ${pair(b.bandPct[0][4], a.bandPct[0][4])} | **${pair(lo(b, 0), lo(a, 0))}** | ${pair(lo(b, 1), lo(a, 1))} |`);
}
out.push('');
out.push('TABLE 2: damage per second dealt by KAI in each band (Fresh / Winded / Tired / Spent), F1, 200 seeds; today > decided');
out.push('| Script | Diff | Fresh | Winded | Tired | Spent | all bands | damage taken a second |');
out.push('|---|---|---|---|---|---|---|---|');
for (const sc of ['press', 'skill', 'mash']) for (const d of ['easy', 'hard']) {
  const b = B[`${sc}:${d}:F1`], a = A[`${sc}:${d}:F1`]; if (!b || !a) continue;
  out.push(`| ${NAMES[sc]} | ${d} | ${[0, 1, 2, 3].map((i) => pair(b.bandDps[0][i], a.bandDps[0][i], (x) => (+x).toFixed(1))).join(' | ')} | ${pair(b.dps, a.dps, (x) => (+x).toFixed(2))} | ${pair(b.takenPerSec, a.takenPerSec, (x) => (+x).toFixed(2))} |`);
}
out.push('');
out.push('TABLE 3: win % of the script (200 seeds; today > decided), and damage dealt : taken');
out.push('| Fight | Script | Easy | Normal | Hard |');
out.push('|---|---|---|---|---|');
for (const ft of ['F0', 'F1', 'A3']) for (const sc of ['press', 'skill', 'mash', 'ai']) {
  const cells = ['easy', 'normal', 'hard'].map((d) => { const b = B[`${sc}:${d}:${ft}`], a = A[`${sc}:${d}:${ft}`]; return b && a ? `${b.winPct} > ${a.winPct} (${(b.dmgSum / b.takenSum).toFixed(2)} > ${(a.dmgSum / a.takenSum).toFixed(2)})` : '-'; });
  out.push(`| ${ft} | ${NAMES[sc]} | ${cells.join(' | ')} |`);
}
out.push('');
out.push('TABLE 4: empty-handed moves a minute and fight length (F1)');
out.push('| Script | Diff | empty-handed moves a min | fight s |');
out.push('|---|---|---|---|');
for (const sc of ['mash']) for (const d of ['easy', 'normal', 'hard']) {
  const b = B[`${sc}:${d}:F1`], a = A[`${sc}:${d}:F1`]; if (!b || !a) continue;
  const rate = (r) => (r.emptyMoves / (r.fightSeconds * r.seeds / 60));
  out.push(`| ${NAMES[sc]} | ${d} | ${pair(rate(b), rate(a))} | ${pair(b.fightSeconds, a.fightSeconds)} |`);
}
console.log(out.join('\n'));
