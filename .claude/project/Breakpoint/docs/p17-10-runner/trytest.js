// usage: node trytest.js <tag> "<only>" "<old>" "<new>" ...  -> runs tests matching <only> on a temp copy of the worktree with the replacements; prints PASS/FAIL lines
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const [tag, only, ...pairs] = process.argv.slice(2);
const SRC = 'C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up';
const dir = path.join(process.env.TEMP, 'claude', 'bpst-' + tag);
fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
let html = fs.readFileSync(path.join(SRC, 'breakpoint.html'), 'utf8');
for (let i = 0; i + 1 < pairs.length; i += 2) { if (html.split(pairs[i]).length !== 2) throw new Error('old text not found once: ' + pairs[i].slice(0, 80)); html = html.replace(pairs[i], () => pairs[i + 1]); }
fs.writeFileSync(path.join(dir, 'breakpoint.html'), html);
fs.copyFileSync(path.join(SRC, 'breakpoint-tests.js'), path.join(dir, 'breakpoint-tests.js'));
for (const f of ['run-tests.js', 'affected-tests.js']) fs.copyFileSync(path.join(SRC, 'tools', f), path.join(dir, 'tools', f));
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--only', only], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
for (const l of (r.stdout || '').split('\n')) if (/^(PASS|FAIL)/.test(l)) console.log(tag, l.slice(0, 20) + " ... " + l.slice(-60));
