// usage: node metro-sum.js  : the Metro / Pulse rows of every res-<tag>-metro.jsonl, one line per tag, with hits taken a minute (and the win % of the bodies that attack)
const fs = require('fs');
for (const f of fs.readdirSync(__dirname).filter((x) => /^res-.*-metro\.jsonl$/.test(x)).sort()) {
  const tag = f.slice(4, -12), parts = [];
  for (const l of fs.readFileSync(__dirname + '/' + f, 'utf8').split('\n').filter((x) => x[0] === '{')) {
    const r = JSON.parse(l);
    parts.push(r.script + ' ' + (r.script.includes('only') ? '' : 'w' + r.winPct + ' ') + Math.round(r.hitsOn[0] / r.fightSeconds / r.seeds * 60) + '/min');
  }
  console.log(tag.padEnd(8), parts.join(' | '));
}
