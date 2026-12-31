// usage: node usetab.js <use-lines.jsonl>  -> the CPU-use tables of the entry (from use1914.js lines)
const fs = require('fs');
const rows = fs.readFileSync(process.argv[2], 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
const diffs = ['easy', 'normal', 'hard', 'expert'];
const styles = [...new Set(rows.map((r) => r.style))];
const by = (d, s) => rows.find((r) => r.difficulty === d && r.style === s);
const avg = (list, f) => (list.reduce((a, r) => a + f(r), 0) / Math.max(1, list.length));
const out = [];
out.push('**Use per difficulty** (mean over the 16 styles; per fight minute of the style fighter; ' + rows[0].runs + ' fights a cell against KAI, BRUTUS and YUKI, 20 s rounds)');
out.push('');
out.push('| Level | strike starts a min | charges set a min | released level 1 | released level 2 | delayed moves a min | delayed share of strike starts % | charged hits (total) | delayed hits (total) | cancels |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
for (const d of diffs) {
  const l = rows.filter((r) => r.difficulty === d);
  const per = (r, k) => r[k];
  out.push(`| ${d} | ${avg(l, (r) => r.strikes / r.minutes).toFixed(1)} | ${avg(l, (r) => r.setPerMin).toFixed(2)} | ${avg(l, (r) => r.l1PerMin).toFixed(2)} | ${avg(l, (r) => r.l2PerMin).toFixed(2)} | ${avg(l, (r) => r.delayedPerMin).toFixed(2)} | ${avg(l, (r) => r.delayedShare).toFixed(1)} | ${l.reduce((a, r) => a + r.chgHits, 0)} | ${l.reduce((a, r) => a + r.delHits, 0)} | ${l.reduce((a, r) => a + r.cancel, 0)} |`);
}
out.push('');
out.push('**Use per style** (a fight minute: charges set / released (level 1 + level 2) / delayed moves; Normal, Hard, Expert; Easy plays none of them)');
out.push('');
out.push('| Style | Normal | Hard | Expert |');
out.push('|---|---|---|---|');
for (const s of styles) {
  const cell = (d) => { const r = by(d, s); return r ? `${r.setPerMin} / ${(r.l1PerMin + r.l2PerMin).toFixed(2)} / ${r.delayedPerMin}` : '-'; };
  out.push(`| ${s} | ${cell('normal')} | ${cell('hard')} | ${cell('expert')} |`);
}
const none = (d) => styles.filter((s) => { const r = by(d, s); return r && r.delayedPerMin === 0 && r.l1PerMin === 0 && r.l2PerMin === 0; });
out.push('');
out.push('Styles that played no new move at all in their ' + rows.find((r) => r.difficulty === 'normal').runs + ' fights: Easy ' + none('easy').length + ' of ' + styles.length + ' (by rule), Normal ' + (none('normal').join(', ') || 'none') + ', Hard ' + none('hard').length + ' of ' + styles.length + ', Expert ' + none('expert').length + ' of ' + styles.length + '.');
console.log(out.join('\n'));
