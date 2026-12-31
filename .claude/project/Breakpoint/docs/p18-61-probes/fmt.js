// usage: node fmt.js : prints the markdown of the before / after tables from res-b0.jsonl (today) and res-F.jsonl (decided)
const fs = require('fs');
const load = (tag) => fs.readFileSync(__dirname + '/res-' + tag + '.jsonl', 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse);
const b = load('b0'), f = load(process.argv[2] || 'F');
const get = (rows, script, d, en, hp) => rows.find((r) => r.script === script && r.difficulty === d && r.enemies === en && (r.hp || 1) === hp);
const D = ['easy', 'normal', 'hard', 'expert'];
const fix = (x) => String(x);
const set = (name, en, hp) => {
  const lines = [];
  const row = (label, fn) => lines.push('  | ' + label + ' | ' + D.map((d) => fn(d)).join(' | ') + ' |');
  row(name + ': Press under 25 %', (d) => fix(get(b, 'press', d, en, hp).lowPct) + ' > **' + fix(get(f, 'press', d, en, hp).lowPct) + '**');
  row(name + ': Mash under 25 %', (d) => fix(get(b, 'mash', d, en, hp).lowPct) + ' > **' + fix(get(f, 'mash', d, en, hp).lowPct) + '**');
  row(name + ': Mash empty', (d) => fix(get(b, 'mash', d, en, hp).emptyPct) + ' > ' + fix(get(f, 'mash', d, en, hp).emptyPct));
  row(name + ': dps Press \\| Mash', (d) => fix(get(b, 'press', d, en, hp).dps) + ' \\| ' + fix(get(b, 'mash', d, en, hp).dps) + ' > **' + fix(get(f, 'press', d, en, hp).dps) + ' \\| ' + fix(get(f, 'mash', d, en, hp).dps) + '**');
  row(name + ': fight seconds Press \\| Mash (a match)', (d) => fix(get(b, 'press', d, en, hp).fightSeconds) + ' \\| ' + fix(get(b, 'mash', d, en, hp).fightSeconds) + ' > ' + fix(get(f, 'press', d, en, hp).fightSeconds) + ' \\| ' + fix(get(f, 'mash', d, en, hp).fightSeconds));
  row(name + ': win % Press \\| Mash', (d) => fix(get(b, 'press', d, en, hp).winPct) + ' \\| ' + fix(get(b, 'mash', d, en, hp).winPct) + ' > ' + fix(get(f, 'press', d, en, hp).winPct) + ' \\| ' + fix(get(f, 'mash', d, en, hp).winPct));
  row(name + ': average stamina Press \\| Mash (% of tank)', (d) => fix(get(b, 'press', d, en, hp).avgStamPct) + ' \\| ' + fix(get(b, 'mash', d, en, hp).avgStamPct) + ' > ' + fix(get(f, 'press', d, en, hp).avgStamPct) + ' \\| ' + fix(get(f, 'mash', d, en, hp).avgStamPct));
  return lines.join('\n');
};
console.log('| Fight (today > decided) | Easy | Normal | Hard | Expert |\n  |---|---|---|---|---|');
console.log(set('F1 long duel', 0, 2));
console.log(set('F2 brawl 1v3', 3, 1));
console.log(set('F0 short duel (info)', 0, 1));
// verdicts
const verdict = [];
for (const [name, en, hp] of [['F1', 0, 2], ['F2', 3, 1]]) for (const d of D) {
  const p = get(f, 'press', d, en, hp), m = get(f, 'mash', d, en, hp);
  verdict.push(name + ' ' + d + ': Press ' + (p.lowPct >= 5 && p.lowPct <= 15 ? 'ok' : 'NO') + ' ' + p.lowPct + ', Mash ' + (m.lowPct >= 50 ? 'ok' : 'NO') + ' ' + m.lowPct + ', dps ' + (m.dps < p.dps ? 'ok' : 'NO') + ' ' + m.dps + ' < ' + p.dps);
}
console.log('\n' + verdict.join('\n'));
