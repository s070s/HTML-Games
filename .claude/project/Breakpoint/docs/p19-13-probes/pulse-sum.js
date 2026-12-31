// usage: node pulse-sum.js  : the Pulse rows of every res-<tag>-pulse.jsonl
const fs = require('fs');
for (const f of fs.readdirSync(__dirname).filter((x) => /^res-.*-pulse\.jsonl$/.test(x)).sort()) for (const l of fs.readFileSync(__dirname + '/' + f, 'utf8').split('\n').filter((x) => x[0] === '{')) {
  const r = JSON.parse(l);
  console.log(f.slice(4, -12).padEnd(8), r.script.padEnd(9), r.difficulty.padEnd(7), 'win', String(r.winPct).padStart(3), 'low25', String(r.lowPct).padStart(5), 'secs', String(r.fightSeconds).padStart(6), 'slipped', String(r.dSway[0]).padStart(5), 'byHold', String(r.dAuto[0]).padStart(5), 'failed', String(r.dBroke[0]).padStart(4), 'hits/min', String(Math.round(r.hitsOn[0] / r.fightSeconds / r.seeds * 60)).padStart(3), 'slip%', Math.round(100 * r.dSway[0] / Math.max(1, r.dSway[0] + r.dBroke[0] + r.hitsOn[0])));
}
