// usage: node fitbatch3.js <out file> [styles]   fits the failing sway combos of the restored tables
const fs = require('fs');
const { spawnSync } = require('child_process');
const PUNCH = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'rdrop', 'pitch', 'arm0', 'arm1', 'arm2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2'];
const KICK = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'pivot', 'yaw', 'leg0', 'leg1', 'leg2', 'base0', 'base1', 'base2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2'];
const flat = (spec) => { const o = {}; for (const k in spec) { if (Array.isArray(spec[k])) spec[k].forEach((v, i) => { o[k + i] = v; }); else o[k] = spec[k]; } return o; };
const jobs = [
  { style: 'boxer', spec: 'bodyHook', rows: ['body_hook'], params: PUNCH },
  { style: 'wrestler', spec: 'snapDown', rows: ['snap_down'], params: PUNCH },
  { style: 'muaythai', key: 'roundThai', rows: ['heavy_roundhouse'], params: KICK },
  { style: 'bjj', spec: 'guardKick', rows: ['guard_kick'], params: KICK },
  { style: 'hapkido', spec: 'palm', rows: ['cross'], params: PUNCH, found: { arm: [-0.034, -0.158, 0.376], twist: 0.213, front: [0.302, -0.214, 0.011], drop: 0.292, lean: 0.067, head: -0.169, roll: -0.406, rdrop: 0.173, rear: [-0.048, -0.232, -0.351], off: [0.017, 0.738, 0.274], fwd: 0.068 } },
  { style: 'kali', spec: 'thrustK', rows: ['jab'], params: PUNCH, found: { drop: -0.2, lean: -0.1, twist: -0.3, front: [-0.1, -0.2, 0.375] } },
  { style: 'kravmaga', key: 'straight', rows: ['jab'], params: PUNCH, found: { drop: -0.2, twist: 0.2, front: [-0.125, 0, 0], arm: [0, -0.125, 0] } },
  { style: 'kravmaga', spec: 'parry', rows: ['parry_strike'], params: PUNCH },
];
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const job of jobs) {
  const tag = job.style + ' ' + (job.spec || job.key);
  if (only && !only.includes(tag)) continue;
  const cfg = Object.assign({ steps: [0.2, 0.1, 0.05, 0.025], stopAtOk: true, random: 300, sigma: 0.12, seed: 4242 }, job);
  if (job.found) { cfg.preset = flat(job.found); cfg.steps = [0.05, 0.025]; }
  delete cfg.found;
  const t0 = Date.now();
  const r = spawnSync('node', ['fitsway.js', JSON.stringify(cfg)], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
  fs.appendFileSync(process.argv[2], '== ' + tag + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)\n' + (r.stdout || '') + (r.stderr || '') + '\n');
}
fs.appendFileSync(process.argv[2], 'ALLDONE\n');
