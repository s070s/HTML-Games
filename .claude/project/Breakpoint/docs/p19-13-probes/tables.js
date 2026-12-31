// usage: node tables.js   : the tables of the entry, built from res-*.jsonl (finalists: base, FA, FH, FB2 at 200 seeds; the 60-seed search in results/screen60 is read by sum.js)
const fs = require('fs');
const read = (tag, part) => { const f = __dirname + '/res-' + tag + '-' + part + '.jsonl'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => l[0] === '{').map(JSON.parse) : []; };
const cell = (rows, script, en = 0, hp = 1, diff = 'hard') => rows.find((r) => r.script === script && r.enemies === en && (r.hp || 1) === hp && r.difficulty === diff);
const perMin = (r) => (r ? Math.round(r.hitsOn[0] / r.fightSeconds / r.seeds * 60) : '-');
const w = (r) => (r ? r.winPct : '-');
const pct = (a, b) => (b ? Math.round(100 * a / b) : '-');
const tags = process.argv.slice(2).length ? process.argv.slice(2) : ['base', 'FA', 'FH', 'FB2'];
const win0 = (r) => (r ? (r.win0n !== undefined ? r.win0n : Math.round(r.winPct * r.seeds / 100)) : 0);

console.log('### F0 (Hard, 1v1 MARA, Health Normal), 200 seeds: win % of the script, hits taken a minute in brackets');
console.log('| Game | Sway-Press | Sway-Hold | Hold | HoldOnly: slipped / hits | Block-Press | Mash | Hold vs Mash script | Skilled Block / Sway: defences a min, Block share | Press under 25 % (Block / Sway body) |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const t of tags) {
  const sw = read(t, 'sw'), blk = read(t, 'blk'), hm = read(t, 'holdmash');
  const ho = cell(sw, 'holdonly'), skB = cell(blk, 'skill'), skS = cell(sw, 'skill');
  const okB = skB ? skB.dBlock[0] / (skB.fightSeconds * skB.seeds / 60) : 0, okS = skS ? skS.dSway[0] / (skS.fightSeconds * skS.seeds / 60) : 0;
  console.log(`| ${t} | ${w(cell(sw, 'swpress'))} (${perMin(cell(sw, 'swpress'))}) | ${w(cell(sw, 'swhold'))} (${perMin(cell(sw, 'swhold'))}) | ${w(cell(sw, 'hold'))} (${perMin(cell(sw, 'hold'))}) | ${ho ? pct(ho.dSway[0], ho.dSway[0] + ho.dBroke[0] + ho.hitsOn[0]) : '-'} % / ${perMin(ho)} | ${w(cell(blk, 'press'))} (${perMin(cell(blk, 'press'))}) | ${w(cell(blk, 'mash'))} | ${w(cell(hm, 'hold'))} | ${okB.toFixed(1)} / ${okS.toFixed(1)}, ${pct(okB, okB + okS)} % | ${cell(blk, 'press') ? cell(blk, 'press').lowPct : '-'} / ${cell(sw, 'swpress') ? cell(sw, 'swpress').lowPct : '-'} |`);
}
console.log('\n### AI against AI (Hard, evenDamage, 200 seeds a seat), wins of seat 0 / seat 1 / draws');
console.log('| Game | Block (seat 0) vs Sway: seat 0 / seat 1 / draws | Sway (seat 0) vs Block: seat 0 / seat 1 / draws | Block share | Seat 0 share | Sway mirror seat 0 |');
console.log('|---|---|---|---|---|---|');
for (const t of tags) {
  const ab = read(t, 'ai-bs')[0], as = read(t, 'ai-sb')[0], ss = read(t, 'ai-ss')[0];
  if (!ab || !as) { console.log(`| ${t} | - | - | - | - | - |`); continue; }
  const bw = win0(ab) + as.win1, sw = ab.win1 + win0(as), n = ab.seeds;
  console.log(`| ${t} | ${win0(ab)} / ${ab.win1} / ${n - win0(ab) - ab.win1} | ${win0(as)} / ${as.win1} / ${n - win0(as) - as.win1} | ${pct(bw, bw + sw)} % | ${pct(win0(ab) + win0(as), bw + sw)} % | ${ss ? pct(win0(ss), win0(ss) + ss.win1) : '-'} % (${ss ? win0(ss) : '-'} / ${ss ? ss.win1 : '-'}) |`);
}
console.log('\n### F1 (Hard, Health Double) and F2 (Hard, 3 CPU enemies), 200 seeds: win % (hits a minute)');
console.log('| Game | F1 Sway-Press | F1 Sway-Hold | F1 Hold | F1 HoldOnly hits | F1 Block-Press | F1 Mash | F2 Sway-Press | F2 Sway-Hold | F2 Hold | F2 HoldOnly hits | F2 Block-Press | F2 Mash |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const t of tags) {
  const sw = read(t, 'fsw'), blk = read(t, 'fblk'), sw1 = read(t, 'f1sw');
  if (!sw.length) continue;
  const f = (rows, s, en, hp) => { const r = cell(rows, s, en, hp); return r ? w(r) + ' (' + perMin(r) + ')' : '-'; };
  console.log(`| ${t} | ${f(sw1, 'swpress', 0, 2)} | ${f(sw1, 'swhold', 0, 2)} | ${f(sw1, 'hold', 0, 2)} | ${perMin(cell(sw1, 'holdonly', 0, 2))} | ${f(blk, 'press', 0, 2)} | ${f(blk, 'mash', 0, 2)} | ${f(sw, 'swpress', 3, 1)} | ${f(sw, 'swhold', 3, 1)} | ${f(sw, 'hold', 3, 1)} | ${perMin(cell(sw, 'holdonly', 3, 1))} | ${f(blk, 'press', 3, 1)} | ${f(blk, 'mash', 3, 1)} |`);
}

// the seat band through SimRunner.run (sres-<tag>-<from>.jsonl): one line per tag and seed range
const sres = (tag, from) => { const f = __dirname + '/sres-' + tag + '-' + from + '.jsonl'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => l[0] === '{').map(JSON.parse) : []; };
console.log('\n### Seat band and Block share through SimRunner.run (Hard, evenDamage, 200 fights a pairing; seat 0 = the first fighter named)');
console.log('| Game | Seeds | Block mirror: seat 0 | Block (seat 0) vs Sway: Block wins | Sway (seat 0) vs Block: Block wins | Block share | Seat 0 share, the four pairings | Sway mirror: seat 0 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const t of tags) for (const from of [1, 6001]) {
  const rows = sres(t, from), get = (a, b) => rows.find((r) => r.a === a && r.b === b);
  const bb = get('kai', 'kai'), bs = get('kai', 'kai_sway'), sb = get('kai_sway', 'kai'), ss = get('kai_sway', 'kai_sway');
  if (!bb || !bs || !sb || !ss) { console.log(`| ${t} | ${from} to ${from + 199} | - | - | - | - | - | - |`); continue; }
  const blockWins = bs.seat0 + sb.seat1, n = 400;
  console.log(`| ${t} | ${from} to ${from + 199} | ${pct(bb.seat0, 200)} % (${bb.seat0} / ${bb.seat1}) | ${bs.seat0} of 200 | ${sb.seat1} of 200 | ${pct(blockWins, n)} % | ${pct(bs.seat0 + sb.seat0 + bb.seat0 + ss.seat0, 800)} % | ${pct(ss.seat0, 200)} % (${ss.seat0} / ${ss.seat1}) |`);
}
