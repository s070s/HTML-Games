// usage: node grid.js <tag> <game.js> <seeds> [cells "press:easy:0,mash:easy:0,..."]   (one process, the game loaded once; appends one JSON line per cell to res-<tag>.jsonl)
// env PRELUDE=<file>: code evaluated in the game closure after pl.js; EXTRA / FOE as in cell.js
const fs = require('fs');
const loadFast = require('./fast.js');
const [tag, gamePath, seedsArg, cellsArg] = process.argv.slice(2);
const { ev } = loadFast(gamePath);
ev(fs.readFileSync(__dirname + '/pl.js', 'utf8'));
if (process.env.PRELUDE) ev(fs.readFileSync(process.env.PRELUDE, 'utf8'));
const seeds = +seedsArg, from = +(process.env.FROM || 1);
const all = [];
for (const [en, hp] of [[0, 2], [3, 1], [0, 1]]) for (const script of ['press', 'mash']) for (const d of ['easy', 'normal', 'hard', 'expert']) all.push([script, d, en, hp]);
const cells = cellsArg ? cellsArg.split(',').map((c) => { const [s, d, e, h] = c.split(':'); return [s, d, +e, +(h || 1)]; }) : all;
const out = __dirname + '/res-' + tag + '.jsonl';
for (const [script, difficulty, enemies, hp] of cells) {
  const rows = [], t0 = Date.now();
  for (let seed = from; seed < from + seeds; seed++) rows.push(ev(`globalThis.PL.fight(${JSON.stringify(Object.assign({ script, difficulty, enemies, seed, extra: Object.assign({}, process.env.EXTRA ? JSON.parse(process.env.EXTRA) : {}, hp !== 1 ? { hpScale: hp } : {}), foe: process.env.FOE || undefined }, process.env.CFG ? JSON.parse(process.env.CFG) : {}))})`));
  const sum = (f) => rows.reduce((a, r) => a + f(r), 0);
  const fight = sum((r) => r.fight), rounds = sum((r) => r.rounds || 1);
  const res = {
    script, difficulty, enemies, hp, seeds, fightSeconds: +(fight / 60 / seeds).toFixed(1),
    lowPct: +(100 * sum((r) => r.low) / Math.max(1, fight)).toFixed(1), emptyPct: +(100 * sum((r) => r.empty) / Math.max(1, fight)).toFixed(1), exhPct: +(100 * sum((r) => r.exh) / Math.max(1, fight)).toFixed(1),
    avgStamPct: +(100 * sum((r) => r.stamSum) / Math.max(1, fight)).toFixed(1),
    dps: +(sum((r) => r.dmg) / (fight / 60)).toFixed(2), takenPerSec: +(sum((r) => r.taken) / (fight / 60)).toFixed(2), pressesPerMin: +(sum((r) => r.presses) / (fight / 3600)).toFixed(1),
    winPct: +(100 * rows.filter((r) => r.winner === 0).length / seeds).toFixed(0),
    firstLowS: +(rows.filter((r) => r.firstLow >= 0).reduce((a, r) => a + r.firstLow, 0) / 60 / Math.max(1, rows.filter((r) => r.firstLow >= 0).length)).toFixed(1),
    boostsAll: +(sum((r) => r.boosts.reduce((a, b) => a + b, 0)) / (rounds * rows[0].fighters)).toFixed(2), boostsP0Round: +(sum((r) => r.boosts[0]) / rounds).toFixed(2),
    rounds: +(rounds / seeds).toFixed(2), hitsTaken: sum((r) => r.hitsTaken | 0), swayAll: sum((r) => r.swayAll | 0), swayBroke: sum((r) => r.swayBroke | 0), guardBroke: sum((r) => r.guardBroke | 0), takenSum: +sum((r) => r.taken).toFixed(0), dmgSum: +sum((r) => r.dmg).toFixed(0),
    incPerFR: Object.fromEntries(['dmg', 'perf', 'beat', 'chain'].map((k) => [k, +(sum((r) => (r.inc[k + '0'] || 0) + (r.inc[k + '1'] || 0)) / (rounds * Math.min(2, rows[0].fighters))).toFixed(1)])), beatBestMax: Math.max(...rows.map((r) => Math.max(...r.beatBest))),
    perfBlock: sum((r) => r.perfBlock[0]), perfSway: sum((r) => r.perfSway[0]), blocks: sum((r) => r.blocks[0]), sways: sum((r) => r.sways), broke: sum((r) => r.brokenGuard),
    spentPerSec: Object.fromEntries(['attack', 'block', 'sway', 'run', 'other'].map((k) => [k, +(sum((r) => r.spent[k]) / (fight / 60)).toFixed(2)])),
    dBlock: [0, 1].map((i) => sum((r) => r.dBlock[i])), dSway: [0, 1].map((i) => sum((r) => r.dSway[i])), dBroke: [0, 1].map((i) => sum((r) => r.dBroke[i])), dAuto: [0, 1].map((i) => sum((r) => r.dAuto[i])), dPerf: [0, 1].map((i) => sum((r) => r.dPerf[i])), hitsOn: [0, 1].map((i) => sum((r) => r.hitTaken2[i])), win0n: rows.filter((r) => r.winner === 0).length, win1: rows.filter((r) => r.winner === 1).length, matchSec: +(sum((r) => r.matchTicks || 0) / 60 / seeds).toFixed(1),
    bandPct: [0, 1].map((i) => [0, 1, 2, 3, 4].map((b) => +(100 * sum((r) => r.bt[i][b]) / Math.max(1, sum((r) => r.bt[i].reduce((x, y) => x + y, 0)))).toFixed(1))),
    bandDps: [0, 1].map((i) => [0, 1, 2, 3, 4].map((b) => +(sum((r) => r.bdealt[i][b]) / Math.max(1 / 60, sum((r) => r.bt[i][b]) / 60)).toFixed(2))),
    bandTakenPs: [0, 1].map((i) => [0, 1, 2, 3, 4].map((b) => +(sum((r) => r.btaken[i][b]) / Math.max(1 / 60, sum((r) => r.bt[i][b]) / 60)).toFixed(2))),
    bandHits: [0, 1].map((i) => [0, 1, 2, 3, 4].map((b) => sum((r) => r.bhits[i][b]))),
    bandTicks: [0, 1].map((i) => [0, 1, 2, 3, 4].map((b) => sum((r) => r.bt[i][b]))),
    emptyMoves: sum((r) => r.emptyMoves), stumbles: sum((r) => r.stumbles || 0),
    chg: [0, 1].map((i) => sum((r) => r.chg[i])), chgRel: [0, 1].map((i) => [0, 1, 2].map((l) => sum((r) => r.chgRel[i][l]))), delayed: [0, 1].map((i) => sum((r) => r.delayed[i])), chgHit: [0, 1].map((i) => [0, 1].map((l) => sum((r) => r.chgHit[i][l]))), chgDmg: [0, 1].map((i) => +sum((r) => r.chgDmg[i]).toFixed(0)), delHit: [0, 1].map((i) => sum((r) => r.delHit[i])), delDmg: [0, 1].map((i) => +sum((r) => r.delDmg[i]).toFixed(0)), cancel: [0, 1].map((i) => sum((r) => r.cancel[i])),
    ...(process.env.POS ? { pos: rows.reduce((o, r) => { for (const k in r.pos) o[k] = (o[k] | 0) + r.pos[k]; return o; }, {}), stylePlayer: JSON.parse(process.env.CFG || '{}').player } : {}),
    ms: Date.now() - t0,
  };
  fs.appendFileSync(out, JSON.stringify(res) + '\n');
}
fs.appendFileSync(out, 'DONE\n');
console.log('grid', tag, 'done');
