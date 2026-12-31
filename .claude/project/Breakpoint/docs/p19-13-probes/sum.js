// usage: node sum.js [-s F0|F1|F2] <tag> [tag ...]   prints the criteria table of res-<tag>-*.jsonl (Hard). Shape -s picks hp/enemies of the script cells (default F0 = 0 enemies, hp 1).
const fs = require('fs');
const args = process.argv.slice(2);
let shape = 'F0';
if (args[0] === '-s') { shape = args[1]; args.splice(0, 2); }
const [en, hp] = { F0: [0, 1], F1: [0, 2], F2: [3, 1] }[shape];
const read = (tag, part) => {
  const f = __dirname + '/res-' + tag + '-' + part + '.jsonl';
  if (!fs.existsSync(f)) return [];
  return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse);
};
const pick = (rows, script, e = en, h = hp) => rows.find((r) => r.script === script && r.enemies === e && (r.hp || 1) === h);
const pct = (x, n) => +(100 * x / n).toFixed(0);
const rows = [];
for (const tag of args) {
  const sw = read(tag, shape === 'F0' ? 'sw' : 'fsw'), blk = read(tag, shape === 'F0' ? 'blk' : 'fblk'), hm = shape === 'F0' ? read(tag, 'holdmash') : [], sm = shape === 'F0' ? read(tag, 'swmash') : [];
  const ab = read(tag, 'ai-bs')[0], as = read(tag, 'ai-sb')[0], ss = read(tag, 'ai-ss')[0];
  const w = (r) => (r ? r.winPct : '-');
  const skS = pick(sw, 'skill'), skB = pick(blk, 'skill');
  const rate = (r, key) => (r ? r[key][0] / (r.fightSeconds * r.seeds / 60) : 0);
  const okB = skB ? skB.dBlock[0] / (skB.fightSeconds * skB.seeds / 60) : 0, okS = skS ? (skS.dSway[0]) / (skS.fightSeconds * skS.seeds / 60) : 0;
  const share = okB + okS ? pct(okB, okB + okS) : '-';
  const n = ab ? ab.seeds : 0;
  const w0 = (r) => Math.round(r.winPct * r.seeds / 100);
  const blockWins = ab && as ? w0(ab) + as.win1 : 0, swayWins = ab && as ? ab.win1 + w0(as) : 0;
  const blockShare = ab && as ? pct(blockWins, blockWins + swayWins) : '-';
  const seat0 = ab && as ? pct(w0(ab) + w0(as), blockWins + swayWins) : '-';
  const mirror = ss ? pct(w0(ss), w0(ss) + ss.win1) : '-';
  const draws = ab && as && ss ? [ab, as, ss].reduce((n, r) => n + r.seeds - w0(r) - r.win1, 0) : '-';
  const hs = pick(sw, 'swhold');
  rows.push({
    tag, 'SwPress': w(pick(sw, 'swpress')), 'SwHold': w(hs), 'Hold': w(pick(sw, 'hold')), 'HoldOnly': w(pick(sw, 'holdonly')), 'HO slip%': (() => { const h = pick(sw, 'holdonly'); return h ? pct(h.dSway[0], h.dSway[0] + h.dBroke[0] + h.hitsOn[0]) : '-'; })(), 'PressSw': w(pick(sw, 'press')), 'BlkPress': w(pick(blk, 'press')),
    'Mash': w(pick(blk, 'mash')), 'MashSw': w(pick(sm, 'mash')), 'Hold>Mash': hm ? w(pick(hm, 'hold')) : '-', 'SwP>Mash': hm ? w(pick(hm, 'swpress')) : '-',
    'SkB': w(skB), 'SkS': w(skS), 'okB/min': +okB.toFixed(1), 'okS/min': +okS.toFixed(1), 'defShare': share, 'AIblk': blockShare, 'seat0': seat0, 'mirror0': mirror, 'draws': draws,
    'low25P': pick(blk, 'press') ? pick(blk, 'press').lowPct : '-', 'low25SwP': pick(sw, 'swpress') ? pick(sw, 'swpress').lowPct : '-', 'hitsAuto': hs ? hs.dAuto[0] : '-', 'HO hit/s': (() => { const h = pick(sw, 'holdonly'); return h ? +(h.hitsOn[0] / h.fightSeconds / h.seeds * 60).toFixed(2) : '-'; })(), 'low25Hold': pick(sw, 'hold') ? pick(sw, 'hold').lowPct : '-',
  });
}
console.log('shape ' + shape);
console.table(rows);
