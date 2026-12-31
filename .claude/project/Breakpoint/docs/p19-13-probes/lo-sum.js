// usage: node lo-sum.js <tag> [tag ...] : the Easy and Normal rows (res-<tag>-losw / lobl): win % and hits taken a minute, one line per script and level
const fs = require('fs');
const rows = (tag, part) => { const f = __dirname + '/res-' + tag + '-' + part + '.jsonl'; return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter((l) => l[0] === '{').map(JSON.parse) : []; };
const tags = process.argv.slice(2);
const out = {};
for (const tag of tags) for (const r of rows(tag, 'losw').concat(rows(tag, 'lobl'))) {
  const key = r.script + ' ' + r.difficulty;
  const hits = Math.round(r.hitsOn[0] / r.fightSeconds / r.seeds * 60), slip = Math.round(100 * r.dSway[0] / Math.max(1, r.dSway[0] + r.dBroke[0] + r.hitsOn[0]));
  (out[key] = out[key] || {})[tag] = 'win ' + r.winPct + ' / ' + hits + '/min' + (r.script === 'holdonly' ? ' / slip ' + slip + '%' : '');
}
for (const key of Object.keys(out).sort()) console.log(key.padEnd(16), tags.map((t) => (t + ': ' + (out[key][t] || '-')).padEnd(34)).join(''));
