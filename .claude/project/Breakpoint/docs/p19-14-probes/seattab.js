// usage: node seattab.js  -> the seat band table of the entry from sres-<tag>-<from>.jsonl (tags base, final, stress; seeds 1 and 6001)
const fs = require('fs');
const tags = process.env.TAGS ? JSON.parse(process.env.TAGS) : [['base', 'today'], ['final', 'decided'], ['stress', 'stress model (the CPU charges and pauses on purpose)']]; // review round: TAGS='[["base","today"],["fin3","decided"],["stress3","stress model"],["final","decided (first form)"],["stress","stress (first form)"]]'
const froms = [1, 6001];
const get = (tag, from) => {
  const f = `sres-${tag}-${from}.jsonl`;
  if (!fs.existsSync(f)) return null;
  return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map(JSON.parse);
};
const names = { 'kai|kai': 'Block mirror', 'kai|kai_sway': 'Block (seat 0) vs Sway', 'kai_sway|kai': 'Sway (seat 0) vs Block', 'kai_sway|kai_sway': 'Sway mirror' };
const out = ['| Pairing (Hard, 200 fights each, seat 0 wins) | ' + tags.map(([, n]) => n + ' 1 to 200 / 6001 to 6200').join(' | ') + ' |', '|---|' + tags.map(() => '---|').join('')];
const rows = {};
for (const [tag] of tags) for (const from of froms) { const l = get(tag, from); if (l) for (const r of l) { (rows[r.a + '|' + r.b] = rows[r.a + '|' + r.b] || {})[tag + from] = r.seat0; } }
const total = {};
for (const key of Object.keys(names)) {
  const cells = tags.map(([tag]) => { const a = rows[key] && rows[key][tag + 1], b = rows[key] && rows[key][tag + 6001]; if (a !== undefined) total[tag + 1] = (total[tag + 1] || 0) + a; if (b !== undefined) total[tag + 6001] = (total[tag + 6001] || 0) + b; return (a === undefined ? '-' : a) + ' / ' + (b === undefined ? '-' : b); });
  out.push(`| ${names[key]} | ${cells.join(' | ')} |`);
}
out.push('| **seat 0 wins of 800 / 800** | ' + tags.map(([tag]) => `**${total[tag + 1] === undefined ? '-' : total[tag + 1]} = ${total[tag + 1] === undefined ? '-' : (total[tag + 1] / 8).toFixed(1)} % / ${total[tag + 6001] === undefined ? '-' : total[tag + 6001]} = ${total[tag + 6001] === undefined ? '-' : (total[tag + 6001] / 8).toFixed(1)} %**`).join(' | ') + ' |');
console.log(out.join('\n'));
