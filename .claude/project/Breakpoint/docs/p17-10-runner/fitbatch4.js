const fs = require('fs');
const { spawnSync } = require('child_process');
const PUNCH = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'rdrop', 'pitch', 'brol', 'yaw', 'arm0', 'arm1', 'arm2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2'];
const KICK = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'pivot', 'yaw', 'pitch', 'rdrop', 'leg0', 'leg1', 'leg2', 'base0', 'base1', 'base2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2', 'sw0', 'sw1', 'sw2'];
const flat = (spec) => { const o = {}; for (const k in spec) { if (Array.isArray(spec[k])) spec[k].forEach((v, i) => { o[k + i] = v; }); else o[k] = spec[k]; } return o; };
const jobs = [
  { style: 'muaythai', key: 'roundThai', rows: ['heavy_roundhouse'], params: KICK, found: { drop: -0.25, fwd: 0.125, yaw: 0.2, leg: [0, 0.15, 0] } },
  { style: 'kali', spec: 'thrustK', rows: ['jab'], params: PUNCH, found: { arm: [-0.05, 0.025, 0.3], twist: -0.3, lean: -0.1, front: [-0.1, -0.2, 0.375], drop: -0.2, off: [0.25, 0.3, -0.4] } },
  { style: 'kravmaga', key: 'straight', rows: ['jab'], params: PUNCH, found: { drop: -0.2, twist: 0.2, front: [-0.125, 0, 0], arm: [0, -0.125, 0] } },
  { style: 'kravmaga', key: 'parry', rows: ['parry_strike'], params: PUNCH },
];
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const job of jobs) {
  const tag = job.style + ' ' + (job.spec || job.key);
  if (only && !only.includes(tag)) continue;
  for (const seed of [11, 22, 33]) {
    const cfg = Object.assign({ steps: [0.1, 0.05, 0.025], stopAtOk: true, random: 600, sigma: 0.15, seed }, job);
    if (job.found) cfg.preset = flat(job.found);
    delete cfg.found;
    const t0 = Date.now();
    const r = spawnSync('node', ['fitsway.js', JSON.stringify(cfg)], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
    fs.appendFileSync(process.argv[2], '== ' + tag + ' seed ' + seed + ' (' + Math.round((Date.now() - t0) / 1000) + ' s)\n' + (r.stdout || '') + (r.stderr || '') + '\n');
    if (/final margin 0\.0[1-9]\d* hit 0\.000/.test(r.stdout || '')) break;
  }
}
fs.appendFileSync(process.argv[2], 'ALLDONE\n');
