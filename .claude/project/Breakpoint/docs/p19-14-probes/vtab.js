// usage: node vtab.js <seeds> <tag ...>   win % and dps of the CPU (ai), Press and Mash in the short (F0) and long (F1) duel at Hard for each variant game file, the first tag being the reference
const fs = require('fs');
const [seeds, ...tags] = process.argv.slice(2);
const get = (tag) => {
  const f = `res-v${seeds}${tag}-duel.jsonl`, o = {};
  if (!fs.existsSync(f)) return o;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l.startsWith('{')) continue; const r = JSON.parse(l); o[r.script + (r.hp === 2 ? 'F1' : 'F0')] = r; }
  return o;
};
const cells = ['aiF0', 'aiF1', 'pressF0', 'pressF1', 'mashF0', 'mashF1'];
console.log('| Variant | ' + cells.map((c) => c + ' win / dps').join(' | ') + ' | KAI-CPU delayed / charges set (F0) |');
console.log('|---|' + cells.map(() => '---|').join('') + '---|');
for (const tag of tags) {
  const o = get(tag);
  const f = (c) => (o[c] ? o[c].winPct + ' / ' + o[c].dps : '-');
  const ai = o.aiF0;
  console.log(`| ${tag} | ${cells.map(f).join(' | ')} | ${ai && ai.delayed ? ai.delayed[0] + ' / ' + ai.chg[0] : '-'} |`);
}
