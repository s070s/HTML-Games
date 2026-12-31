const fs = require('fs');
const { spawnSync } = require('child_process');
const PUNCH_A = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'rdrop', 'pitch', 'brol', 'yaw', 'arm0', 'arm1', 'arm2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2', 'off0', 'off1', 'off2'];
const PUNCH_T = PUNCH_A.filter((p) => !['rdrop', 'pitch', 'brol', 'yaw'].includes(p));
const KICK_A = ['drop', 'lean', 'fwd', 'head', 'twist', 'roll', 'pivot', 'yaw', 'pitch', 'leg0', 'leg1', 'leg2', 'base0', 'base1', 'base2', 'front0', 'front1', 'front2', 'rear0', 'rear1', 'rear2'];
const jobs = [
  { style: 'boxer', key: 'punch', rows: ['cross'], params: PUNCH_T },
  { style: 'judoka', spec: 'collar', rows: ['body_jab', 'collar_snap'], params: PUNCH_A },
  { style: 'wingchun', spec: 'trap', rows: ['trap_strike'], params: PUNCH_A },
  { style: 'bjj', spec: 'guardKick', rows: ['guard_kick'], params: KICK_A.filter((p) => p !== 'drop') },
];
for (const job of jobs) {
  const cfg = Object.assign({ steps: [0.05, 0.025, 0.0125], stopAtOk: true, random: 300, sigma: 0.05, seed: 5 }, job);
  const r = spawnSync('node', ['fitsway.js', JSON.stringify(cfg)], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
  fs.appendFileSync(process.argv[2], '== ' + job.style + ' ' + (job.spec || job.key) + '\n' + (r.stdout || '') + (r.stderr || '') + '\n');
}
fs.appendFileSync(process.argv[2], 'ALLDONE\n');
