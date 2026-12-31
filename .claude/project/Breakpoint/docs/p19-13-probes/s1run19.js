// usage: [WIN=.. COSTMUL=.. HOLDMUL=..] node s1run19.js <label> [only]
// Scratch copy of the worktree's game folder with a mkp19.js patch applied to breakpoint.html (CRLF kept), then tools/run-tests.js --only "<only>" there. The repo is only read.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const SRC = 'C:/Users/GS/Desktop/Dev/HG-p19-13/Beat Em Up';
const label = process.argv[2] || 'base';
const only = process.argv[3] || 'Sway';
const root = path.join(process.env.TEMP, 'claude', 'bp-p1913');
const dir = path.join(root, 's1dir-' + label);
fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
const html = fs.readFileSync(path.join(SRC, 'breakpoint.html'), 'utf8');
const lf = path.join(root, 's1-' + label + '-lf.html'), patched = path.join(root, 's1-' + label + '-patched.html');
fs.writeFileSync(lf, html.replace(/\r\n/g, '\n'));
const mk = spawnSync('node', [path.join(root, 'mkp19.js'), lf, patched], { env: process.env, encoding: 'utf8' });
if (mk.status !== 0) { console.log(mk.stderr); process.exit(2); }
fs.writeFileSync(path.join(dir, 'breakpoint.html'), fs.readFileSync(patched, 'utf8').replace(/\n/g, '\r\n'));
let tests = fs.readFileSync(path.join(SRC, 'breakpoint-tests.js'), 'utf8');
for (const sub of (process.env.TEST_SUB || '').split('@@').filter(Boolean)) { const [from, to] = sub.split(' ::: '); if (tests.split(from).length !== 2) throw new Error('test text not found once: ' + from); tests = tests.replace(from, () => to); }
fs.writeFileSync(path.join(dir, 'breakpoint-tests.js'), tests);
for (const f of ['run-tests.js', 'affected-tests.js']) fs.copyFileSync(path.join(SRC, 'tools', f), path.join(dir, 'tools', f));
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--only', only], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 2400000 });
const out = (r.stdout || '') + (r.stderr || '');
fs.writeFileSync(path.join(root, 'logs', 'tests-' + label + '.txt'), out);
console.log('LABEL', label, 'only', only, 'exit', r.status, mk.stdout.trim());
console.log(out.split('\n').filter((l) => /^(PASS|FAIL|slowest|\d+ of|passed|total)/i.test(l) && !/^PASS/.test(l)).map((l) => l.slice(0, 300)).join('\n'));
console.log('pass lines', out.split('\n').filter((l) => /^PASS/.test(l)).length);
