// usage: node screen.js   : the 60-seed search table (Hard, F0) as Markdown, one row per candidate. base = S60 (Sway cells) with the Block cells of results/screen60.
const fs = require('fs');
const read = (tag, part, dir = __dirname) => { const f = dir + '/res-' + tag + '-' + part + '.jsonl'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => l[0] === '{').map(JSON.parse) : []; };
const cell = (rows, script) => rows.find((r) => r.script === script && r.enemies === 0 && (r.hp || 1) === 1 && r.difficulty === 'hard');
const perMin = (r) => (r ? Math.round(r.hitsOn[0] / r.fightSeconds / r.seeds * 60) : '-');
const w = (r) => (r ? r.winPct : '-');
const hold = __dirname + '/results/screen60';
const rows = [
  ['today (main 5525a99)', 'S60', 'base', ''],
  ['B: every slip x 1.5', 'B15'], ['B: every slip x 2', 'B2'], ['B: every slip x 3', 'B3'], ['B: every slip x 4', 'B4'], ['B: every slip x 6', 'B6'],
  ["B': hold slips x 2", 'BH2'], ["B': hold slips x 3", 'BH3'], ["B': hold slips x 4", 'BH4'], ["B': hold slips x 6", 'BH6'],
  ['A, renewed: window 12', 'A12'], ['A, renewed: window 18', 'A18'], ['A, renewed: window 24', 'A24'], ['A, renewed: window 30', 'A30'], ['A, renewed: window 40', 'A40'],
  ['A, press only: window 24, wait 60 after the expiry', 'T24c60'], ['A, press only: window 30, wait 60 after the expiry', 'T30c60'],
  ['A, press only: window 30, arm gap 60', 'R30g60'], ['**A, press only: window 30, arm gap 90 (decided)**', 'R30g90'], ['A, press only: window 30, arm gap 120', 'R30g120'], ['A, press only: window 24, arm gap 90', 'R24g90'],
];
console.log('| Candidate | Sway-Press | Sway-Hold | Hold | HoldOnly slipped | HoldOnly hits a min | Block-Press | Mash | Skilled Sway | Press under 25 % (Sway body) | stance dodges of Sway-Hold |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const [label, tag, blkTag] of rows) {
  const sw = read(tag, 'sw');
  const blk = blkTag ? read(blkTag, 'blk', hold) : read(tag, 'blk');
  const ho = cell(sw, 'holdonly');
  console.log(`| ${label} | ${w(cell(sw, 'swpress'))} | ${w(cell(sw, 'swhold'))} | ${w(cell(sw, 'hold'))} | ${ho ? Math.round(100 * ho.dSway[0] / Math.max(1, ho.dSway[0] + ho.dBroke[0] + ho.hitsOn[0])) + ' %' : '-'} | ${perMin(ho)} | ${w(cell(blk, 'press'))} | ${w(cell(blk, 'mash'))} | ${w(cell(sw, 'skill'))} | ${cell(sw, 'swpress') ? cell(sw, 'swpress').lowPct : '-'} | ${cell(sw, 'swhold') ? cell(sw, 'swhold').dAuto[0] : '-'} |`);
}
