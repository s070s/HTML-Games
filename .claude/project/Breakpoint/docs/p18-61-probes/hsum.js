const fs=require('fs');
for (const t of process.argv.slice(2)) {
  let rows; try { rows = fs.readFileSync('res-'+t+'.jsonl','utf8').split('\n').filter(l=>l.startsWith('{')).map(JSON.parse); } catch(e){ console.log(t,'missing'); continue; }
  for (const r of rows) console.log(t.padEnd(8), r.script.padEnd(8), r.difficulty.padEnd(7), 'en', r.enemies, 'win%', String(r.winPct).padStart(3), 'dps', String(r.dps).padStart(5), 'takenPerSec', String(r.takenPerSec).padStart(5), 'low%', String(r.lowPct).padStart(5), 'empty%', String(r.emptyPct).padStart(5), 'dodges', r.swayAll, 'failed', r.swayBroke, 'hitsTaken', r.hitsTaken, 'guardBroke', r.guardBroke, 'fightS', r.fightSeconds);
}
