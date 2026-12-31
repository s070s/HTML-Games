// usage: node tab16.js <mode> <tag> [tag2 ...]   modes: bands | dps | win | brief | cmp
// loads res-<tag>-*.jsonl (and res-<tag>B-*.jsonl: the second chain of the same tag)
const fs = require('fs');
const load = (tag) => {
  const m = {};
  for (const f of fs.readdirSync(__dirname)) {
    const mt = /^res-(.+?)-(duel-[a-z]+|arc|arcE|arcP|scrA|hard-[a-z]+|easy-[a-z]+|[a-z0-9]+)\.jsonl$/.exec(f);
    if (!mt || (mt[1] !== tag && mt[1] !== tag + 'B')) continue;
    for (const l of fs.readFileSync(__dirname + '/' + f, 'utf8').split('\n')) {
      if (!l.startsWith('{')) continue;
      const r = JSON.parse(l);
      const fight = (mt[2].startsWith('arc') || mt[2] === 'scrA') ? 'A3' : r.enemies === 3 ? 'F2' : r.hp === 2 ? 'F1' : 'F0';
      m[r.script + ':' + r.difficulty + ':' + fight] = r;
    }
  }
  return m;
};
module.exports = { load };
if (require.main === module) {
  const [mode, ...tags] = process.argv.slice(2);
  const SC = ['press', 'skill', 'mash', 'ai'], DF = ['easy', 'normal', 'hard'], FT = ['F1', 'F0', 'A3'];
  const data = Object.fromEntries(tags.map((t) => [t, load(t)]));
  const f1 = (x) => (x === undefined ? '-' : (+x).toFixed(1));
  for (const t of tags) {
    console.log('\n### ' + t + ' (' + mode + ')');
    if (mode === 'bands') console.log('| fight | script | diff | win % | fight s | Winded | Tired | Spent | Empty | under 25 % | foe W / T / S / E |\n|---|---|---|---|---|---|---|---|---|---|---|');
    if (mode === 'dps') console.log('| fight | script | diff | dps Fresh / Winded / Tired / Spent | taken per s Fresh / Winded / Tired / Spent | dps all | taken all |\n|---|---|---|---|---|---|---|');
    if (mode === 'win') console.log('| fight | script | diff | win % | dmg dealt / taken | hits taken / min | fight s |\n|---|---|---|---|---|---|---|');
    for (const ft of FT) for (const sc of SC) for (const d of DF) {
      const r = data[t][sc + ':' + d + ':' + ft];
      if (!r) continue;
      const bp = r.bandPct[0], fp = r.bandPct[1];
      if (mode === 'bands') console.log(`| ${ft} | ${sc} | ${d} | ${r.winPct} | ${r.fightSeconds} | ${f1(bp[1])} | ${f1(bp[2])} | ${f1(bp[3])} | ${f1(bp[4])} | ${f1(bp[2] + bp[3] + bp[4])} | ${f1(fp[1])} / ${f1(fp[2])} / ${f1(fp[3])} / ${f1(fp[4])} |`);
      if (mode === 'dps') console.log(`| ${ft} | ${sc} | ${d} | ${r.bandDps[0].slice(0, 4).map(f1).join(' / ')} | ${r.bandTakenPs[0].slice(0, 4).map(f1).join(' / ')} | ${r.dps} | ${r.takenPerSec} |`);
      if (mode === 'win') console.log(`| ${ft} | ${sc} | ${d} | ${r.winPct} | ${(r.dmgSum / Math.max(1, r.takenSum)).toFixed(2)} | ${(r.hitsTaken / (r.fightSeconds * r.seeds / 60)).toFixed(1)} | ${r.fightSeconds} |`);
    }
  }
  if (mode === 'cmp') {
    // one line per cell: win % and under-25 % of each tag
    console.log('| cell | ' + tags.map((t) => t + ' win / <25 % / dealt:taken').join(' | ') + ' |\n|---|' + tags.map(() => '---|').join(''));
    const keys = new Set(); for (const t of tags) for (const k of Object.keys(data[t])) keys.add(k);
    const order = (k) => { const [sc, d, ft] = k.split(':'); return FT.indexOf(ft) * 100 + SC.indexOf(sc) * 10 + DF.indexOf(d); };
    for (const k of [...keys].sort((a, b) => order(a) - order(b))) {
      console.log(`| ${k} | ` + tags.map((t) => { const r = data[t][k]; return r ? `${r.winPct} / ${f1(r.bandPct[0][2] + r.bandPct[0][3] + r.bandPct[0][4])} / ${(r.dmgSum / Math.max(1, r.takenSum)).toFixed(2)}` : '-'; }).join(' | ') + ' |');
    }
  }
}
