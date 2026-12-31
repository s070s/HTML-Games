// usage: KNOBS='{...}' node s1run16.js <label> [only]   (no `only` = the whole suite)
// Scratch copy of the worktree's game folder with a mkp16.js patch applied to breakpoint.html (CRLF kept), then tools/run-tests.js there. The repo is only read.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const SRC = 'C:/Users/GS/Desktop/Dev/HG-p19-16/Beat Em Up';
const label = process.argv[2] || 'base';
const only = process.argv[3];
const root = process.env.WORK || path.join(process.env.TEMP, 'claude', 'bp-p19-16'); // the working folder that holds mkp16.js (README, Setup)
const dir = path.join(root, 's1dir-' + label);
fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
const html = fs.readFileSync(path.join(SRC, 'breakpoint.html'), 'utf8');
const lf = path.join(root, 's1-' + label + '-lf.js'), patched = path.join(root, 's1-' + label + '-patched.js');
// mkp16.js patches the extract (script text only): patch the whole html text the same way (the replaced strings are all inside the script)
fs.writeFileSync(lf, html.replace(/\r\n/g, '\n'));
const mk = spawnSync('node', [path.join(root, 'mkp16.js'), lf, patched, process.env.KNOBS || '{}'], { env: process.env, encoding: 'utf8' });
if (mk.status !== 0) { console.log(mk.stderr); process.exit(2); }
fs.writeFileSync(path.join(dir, 'breakpoint.html'), fs.readFileSync(patched, 'utf8').replace(/\n/g, '\r\n'));
for (const f of ['breakpoint-tests.js']) fs.copyFileSync(path.join(SRC, f), path.join(dir, f));
for (const f of fs.readdirSync(path.join(SRC, 'tools'))) if (/^(run-tests|affected-tests)\.js$/.test(f)) fs.copyFileSync(path.join(SRC, 'tools', f), path.join(dir, 'tools', f));
const args = [path.join(dir, 'tools/run-tests.js')].concat(only ? ['--only', only] : []);
const r = spawnSync('node', args, { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 28, timeout: 2400000 });
const out = (r.stdout || '') + (r.stderr || '');
fs.writeFileSync(path.join(root, 'logs', 'tests-' + label + '.txt'), out);
console.log('LABEL', label, 'only', only || '(all)', 'exit', r.status, mk.stdout.trim());
console.log(out.split('\n').filter((l) => /^(FAIL|slowest|\d+ of|passed|total)/i.test(l)).map((l) => l.slice(0, 300)).join('\n'));
console.log('pass lines', out.split('\n').filter((l) => /^PASS/.test(l)).length);
