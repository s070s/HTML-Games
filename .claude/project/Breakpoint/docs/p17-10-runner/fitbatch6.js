// usage: node fitbatch6.js <out file>   the same combos with only the keys STYLE_TECH allows (no yaw, brol, rdrop, pitch); palm without drop
const fs = require('fs');
const { spawnSync } = require('child_process');
const flat = (spec) => { const o = {}; for (const k in spec) { if (Array.isArray(spec[k])) spec[k].forEach((v, i) => { o[k + i] = v; }); else o[k] = spec[k]; } return o; };
const PUNCH_T = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'arm0', 'arm1', 'arm2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2'];
const KICK_T = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'pivot', 'leg0', 'leg1', 'leg2', 'base0', 'base1', 'base2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2', 'sw0', 'sw1', 'sw2'];
const jobs = [
  { style: 'muaythai', key: 'roundThai', rows: ['heavy_roundhouse'], params: KICK_T, found: { drop: -0.25, fwd: 0.125, leg: [0, 0.15, 0] } },
  { style: 'kravmaga', key: 'straight', rows: ['jab'], params: PUNCH_T, found: { front: [-0.2, -0.175, -0.1], arm: [0, -0.125, 0], drop: -0.175, twist: 0.2 } },
  { style: 'kravmaga', key: 'parry', rows: ['parry_strike'], params: PUNCH_T },
  { style: 'hapkido', spec: 'palm', rows: ['cross'], params: PUNCH_T.filter((p) => p !== 'drop') },
];
for (const job of jobs) for (const seed of [11, 22, 33]) {
  const cfg = Object.assign({ steps: [0.2, 0.1, 0.05, 0.025], stopAtOk: true, random: 500, sigma: 0.12, seed }, job);
  if (job.found) cfg.preset = flat(job.found);
  delete cfg.found;
  const r = spawnSync('node', ['fitsway.js', JSON.stringify(cfg)], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
  fs.appendFileSync(process.argv[2], '== ' + job.style + ' ' + (job.spec || job.key) + ' seed ' + seed + '\n' + (r.stdout || '') + (r.stderr || '') + '\n');
  if (/final margin 0\.0[1-9]\d* hit 0\.000/.test(r.stdout || '')) break;
}
fs.appendFileSync(process.argv[2], 'ALLDONE\n');
