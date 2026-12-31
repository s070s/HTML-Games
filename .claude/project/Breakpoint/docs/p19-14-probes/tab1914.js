// usage: node tab1914.js <before-tag> <after-tag> [dir=.]   markdown tables from res-<tag>-<part>.jsonl (tags such as base, cand; parts hard-<script>, arcH-<script>)
const fs = require('fs');
const [bt, at, dir = __dirname] = process.argv.slice(2);
const load = (tag) => {
  const out = {};
  for (const f of fs.readdirSync(dir)) {
    const m = new RegExp('^res-' + tag + '-(hard|arcH|easy|norm|arcE|duel|arc)(-[a-z0-9]+)?\\.jsonl$').exec(f);
    if (!m) continue;
    for (const line of fs.readFileSync(dir + '/' + f, 'utf8').split('\n')) {
      if (!line.startsWith('{')) continue;
      const r = JSON.parse(line);
      out[`${r.script}:${r.difficulty}:${r.enemies ? 'A3' : r.hp === 2 ? 'F1' : 'F0'}`] = r;
    }
  }
  return out;
};
const B = load(bt), A = load(at);
const NAMES = { press: 'Press', skill: 'Skilled', mash: 'Mash', ai: 'CPU (KAI as the CPU)', chg1: 'Charge L1 (string, K held)', chg2: 'Charge (String, last press held to level 2)', pause: 'Pause (P, wait 30, K)', string: 'String (P P K)' };
const pair = (b, a, fmt = (x) => (+x).toFixed(1)) => (b === undefined || a === undefined ? '-' : fmt(b) + ' > ' + fmt(a));
const ratio = (r) => (r.dmgSum / Math.max(1, r.takenSum)).toFixed(2);
const out = [];
out.push('**Table 1: win %** of the script, damage dealt : taken in brackets (Hard, 200 seeds a cell, seeds 1 to 200; today > candidate; for Charge and Pause, today plays the same presses as the plain String and Pause)');
out.push('');
out.push('| Fight | Script | Hard |');
out.push('|---|---|---|');
for (const ft of ['F0', 'F1', 'A3']) for (const sc of ['press', 'skill', 'mash', 'ai', 'chg1', 'chg2', 'pause']) {
  const b = B[`${sc}:hard:${ft}`], a = A[`${sc}:hard:${ft}`]; if (!b || !a) continue;
  out.push(`| ${ft} | ${NAMES[sc]} | ${b.winPct} > ${a.winPct} (${ratio(b)} > ${ratio(a)}) |`);
}
out.push('');
out.push('**Table 2: damage a second** dealt by the script, damage taken a second, fight length in seconds (same cells; today > candidate)');
out.push('');
out.push('| Fight | Script | dps | taken/s | fight s |');
out.push('|---|---|---|---|---|');
for (const ft of ['F0', 'F1', 'A3']) for (const sc of ['press', 'skill', 'mash', 'ai', 'chg1', 'chg2', 'pause']) {
  const b = B[`${sc}:hard:${ft}`], a = A[`${sc}:hard:${ft}`]; if (!b || !a) continue;
  out.push(`| ${ft} | ${NAMES[sc]} | ${pair(b.dps, a.dps, (x) => (+x).toFixed(2))} | ${pair(b.takenPerSec, a.takenPerSec, (x) => (+x).toFixed(2))} | ${pair(b.fightSeconds, a.fightSeconds)} |`);
}
out.push('');
out.push('**Table 3: the new moves in those fights** (candidate only; the first number of a pair is fighter 0 = the script or KAI, the second every foe; "released" counts the charges that reached level 1 and level 2, the rest were hit or let go early)');
out.push('');
out.push('| Fight | Script | set 0 / 1 | released L1 L2 (0) | released L1 L2 (foe) | delayed 0 / 1 | charged hits 0 / 1 | delayed hits 0 / 1 | cancels |');
out.push('|---|---|---|---|---|---|---|---|---|');
for (const ft of ['F0', 'F1', 'A3']) for (const sc of ['press', 'skill', 'mash', 'ai', 'chg1', 'chg2', 'pause']) {
  const a = A[`${sc}:hard:${ft}`]; if (!a || !a.chg) continue;
  const n = a.seeds;
  out.push(`| ${ft} | ${NAMES[sc]} | ${a.chg[0]} / ${a.chg[1]} | ${a.chgRel[0][1]} ${a.chgRel[0][2]} | ${a.chgRel[1][1]} ${a.chgRel[1][2]} | ${a.delayed[0]} / ${a.delayed[1]} | ${a.chgHit[0][0] + a.chgHit[0][1]} / ${a.chgHit[1][0] + a.chgHit[1][1]} | ${a.delHit[0]} / ${a.delHit[1]} | ${a.cancel[0]} / ${a.cancel[1]} |`);
}
out.push('');
out.push('**Table 4: the Mash script at every level** (win %, damage a second dealt and taken, fight length; today > candidate)');
out.push('');
out.push('| Fight | Level | win % | dps | taken/s | fight s |');
out.push('|---|---|---|---|---|---|');
for (const ft of ['F0', 'F1', 'A3']) for (const d of ['easy', 'normal', 'hard']) {
  const b = B['mash:' + d + ':' + ft], a = A['mash:' + d + ':' + ft]; if (!b || !a) continue;
  out.push('| ' + ft + ' | ' + d + ' | ' + b.winPct + ' > ' + a.winPct + ' | ' + pair(b.dps, a.dps, (x) => (+x).toFixed(2)) + ' | ' + pair(b.takenPerSec, a.takenPerSec, (x) => (+x).toFixed(2)) + ' | ' + pair(b.fightSeconds, a.fightSeconds) + ' |');
}
console.log(out.join('\n'));
