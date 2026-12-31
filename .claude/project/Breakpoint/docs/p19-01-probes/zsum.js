// usage: node zsum.js <tag> [baseTag]  -- summary of zres-<tag>.jsonl (and the paired change against zres-<baseTag>.jsonl on the same seeds)
const fs = require('fs');
const load = (t) => fs.readFileSync(__dirname + '/zres-' + t + '.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
const [tag, baseTag] = process.argv.slice(2);
const L = load(tag), n = L.length, ZN = ['head', 'body', 'legs'];
const pct = (k) => +(100 * k / n).toFixed(1);
const fights = L.filter((r) => r.log.length > 0).length;
const per = [0, 1, 2].map((z) => L.filter((r) => r.log.some((e) => e.zone === z)).length);
const effects = L.reduce((a, r) => a + r.log.length, 0);
// the same effect twice inside 900 ticks: in the round's own ticks (rt), and in match ticks (tick) as a stricter reading
let sameRt = 0, sameTick = 0, anyRt = 0, minGapRt = 1e9, minGapTick = 1e9;
for (const r of L) for (const a of r.log) for (const b of r.log) {
  if (a === b || a.f !== b.f || b.tick <= a.tick) continue;
  const gapT = b.tick - a.tick, gapR = a.round === b.round ? b.tick - a.tick : 1e9;
  if (gapR < 1e9) { anyRt++; minGapRt = Math.min(minGapRt, gapR); }
  minGapTick = Math.min(minGapTick, gapT);
  if (a.zone === b.zone && gapR < 900) sameRt++;
  if (a.zone === b.zone && gapT < 900) sameTick++;
}
const seat0 = pct(L.filter((r) => r.winner === 0).length), seat1 = pct(L.filter((r) => r.winner === 1).length);
const secs = L.map((r) => r.seconds), mean = secs.reduce((a, b) => a + b, 0) / n, med = secs.slice().sort((a, b) => a - b)[n >> 1];
const perFighter = L.reduce((a, r) => a + new Set(r.log.map((e) => e.f)).size, 0) / (2 * n);
// who wins the fights where only one fighter was hit by effects: the victim (an effect that snowballs would give the victim a low share)
let one = 0, victimWins = 0; for (const r of L) { const who = new Set(r.log.map((e) => e.f)); if (who.size === 1) { one++; if (r.winner === [...who][0]) victimWins++; } }
let vb = 0, flip = 0; if (baseTag) { const B0 = load(baseTag); for (let i = 0; i < n; i++) { const who = new Set(L[i].log.map((e) => e.f)); if (who.size !== 1) continue; if (B0[i].winner === [...who][0]) vb++; if (L[i].winner !== B0[i].winner) flip++; } }
const roundsAll = L.reduce((a, r) => a + r.rounds, 0), roundsWith = L.reduce((a, r) => a + new Set(r.log.map((e) => e.round)).size, 0);
const out = { roundsWithEffectPct: +(100 * roundsWith / roundsAll).toFixed(1), roundsPerFight: +(roundsAll / n).toFixed(2), victimWinShareBaseSameSeeds: baseTag && one ? +(100 * vb / one).toFixed(1) : null, winnerFlippedInOneSided: flip, victimWinShare: one ? +(100 * victimWins / one).toFixed(1) : null, oneSidedFights: one, tag, n, fightsWithEffect: pct(fights), headFights: pct(per[0]), bodyFights: pct(per[1]), legsFights: pct(per[2]), effectsPerFight: +(effects / n).toFixed(2), fightersHit: +(100 * perFighter).toFixed(1), seat0Win: seat0, seat1Win: seat1, meanSec: +mean.toFixed(2), medSec: med, ticksMean: +(L.reduce((a, r) => a + r.ticks, 0) / n).toFixed(0), sameEffectInside900_round: sameRt, sameEffectInside900_matchTicks: sameTick, pairsOfEffectsSameRound: anyRt, minGapRound: minGapRt === 1e9 ? null : minGapRt, gainPerFight: [0,1,2].map((k)=>+(L.reduce((a,r)=>a+r.gain[k],0)/n).toFixed(1)), minGapMatch: minGapTick === 1e9 ? null : minGapTick };
if (baseTag) {
  const B = load(baseTag), bm = B.reduce((a, r) => a + r.seconds, 0) / B.length;
  out.vsBase = { meanSecChangePct: +(100 * (mean - bm) / bm).toFixed(2), medianBase: B.slice().map((r) => r.seconds).sort((a, b) => a - b)[B.length >> 1], seat0Base: +(100 * B.filter((r) => r.winner === 0).length / B.length).toFixed(1), fightsIdentical: L.filter((r, i) => r.winner === B[i].winner && r.ticks === B[i].ticks).length };
}
console.log(JSON.stringify(out));
