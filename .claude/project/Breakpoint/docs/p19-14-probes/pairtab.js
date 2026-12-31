// usage: node pairtab.js <before.json> <after.json> [lo=40] [hi=60] [label=Hard]  -> the style-screen table of the entry (pooled win rate over the 15 opponents, before > after) from merge.js outputs
const fs = require('fs');
const [bf, af, loArg, hiArg, label = 'Hard'] = process.argv.slice(2);
const lo = +(loArg || 40), hi = +(hiArg || 60);
const B = JSON.parse(fs.readFileSync(bf, 'utf8')), A = JSON.parse(fs.readFileSync(af, 'utf8'));
const out = ['| Style | pooled win % at ' + label + ' (today > candidate) | change |', '|---|---|---|'];
const outside = [];
for (const s of Object.keys(B.pooled)) {
  const b = B.pooled[s], a = A.pooled[s], d = a - b;
  out.push(`| ${s} | ${b.toFixed(1)} > ${a.toFixed(1)}${a < lo || a > hi ? ' *' : ''} | ${d >= 0 ? '+' : ''}${d.toFixed(1)} |`);
  if (a < lo || a > hi) outside.push(s + ' ' + a.toFixed(1));
}
const big = Object.keys(B.pooled).filter((s) => Math.abs(A.pooled[s] - B.pooled[s]) > 6);
const worst = Object.keys(B.pooled).map((s) => [s, A.pooled[s] - B.pooled[s]]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
out.push('');
out.push(`N = ${A.N} games a pair, seeds 5001 to 5020, band ${lo} to ${hi}. Styles outside the band after the change (*): ${outside.length ? outside.join(', ') : 'none'}; today: ${Object.keys(B.pooled).filter((s) => B.pooled[s] < lo || B.pooled[s] > hi).map((s) => s + ' ' + B.pooled[s].toFixed(1)).join(', ') || 'none'}. Largest change: ${worst[0]} ${worst[1] >= 0 ? '+' : ''}${worst[1].toFixed(1)}; styles that moved by more than 6 points (two standard deviations of the screen): ${big.length ? big.join(', ') : 'none'}. Pairs whose rate is the same in both screens: ${Object.keys(B.pair).filter((k) => B.pair[k] === A.pair[k]).length} of ${Object.keys(B.pair).length}.`);
console.log(out.join('\n'));
