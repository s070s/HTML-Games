// usage: node vtab-md.js  -> the entry's table of CPU-use variants (100 seeds a cell, Hard), from res-v100<tag>-duel.jsonl
const fs = require('fs');
const get = (tag) => {
  const f = `res-v100${tag}-duel.jsonl`, o = {};
  if (!fs.existsSync(f)) return null;
  for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (!l.startsWith('{')) continue; const r = JSON.parse(l); o[r.script + (r.hp === 2 ? 'F1' : 'F0')] = r; }
  return o;
};
const rows = [
  ['base', 'today'],
  ['w4', 'the model with the CPU switched off from every new move (the noise floor of the model itself)'],
  ['p4', 'the decided rule as it was screened (the probe still drew one unused random number, see the noise point below): the CPU keeps any delayed pick its own decision reaches (Normal and up), never charges, never pauses on purpose'],
  ['p2', 'the same with the delayed pick kept by chance (0.3 / 0.6 / 0.8 by level, one `simRng` draw)'],
  ['p1', 'decided, and the delayed rows buffed (damage x 1.3, +3 / +2 stun, 1 tick quicker, they break a block)'],
  ['w0', 'the CPU charges (0.4 / 0.7 / 0.9 by level, the charged pick weighted 6 times in its chain draw, only against a guarding foe or one that has not struck for 20 ticks), no deliberate pause'],
  ['w2', 'the CPU pauses on purpose (a plan that stands and waits for the window), never charges, a delayed-key pick weighted 3 times'],
  ['z2', 'the CPU charges only against a foe that has guarded for 20 ticks, and pauses on purpose only against a blocking foe'],
  ['p3', 'no charge; a deliberate pause only against a blocking foe; the delayed rows buffed'],
  ['final', 'the first full model: charges as w0 and deliberate pauses as w2'],
];
console.log('| Variant | What the CPU does | CPU (KAI) win F0 / F1 | Press win F0 / F1 | Mash dps F0 / F1 |');
console.log('|---|---|---|---|---|');
for (const [tag, text] of rows) {
  const o = get(tag); if (!o) continue;
  const w = (s) => (o[s] ? o[s].winPct : '-');
  const d = (s) => (o[s] ? o[s].dps : '-');
  const name = tag === 'final' ? 'm1' : tag;
  console.log(`| ${name} | ${text} | ${w('aiF0')} / ${w('aiF1')} | ${w('pressF0')} / ${w('pressF1')} | ${d('mashF0')} / ${d('mashF1')} |`);
}
