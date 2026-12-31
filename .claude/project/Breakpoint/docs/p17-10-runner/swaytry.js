// usage: node swaytry.js <tag> "<old html text>" "<new html text>" [more pairs...]  -> runs the Sway pose clearance test on a copy of the worktree with the replacements, prints the bad trials
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const [tag, ...pairs] = process.argv.slice(2);
const SRC = 'C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up';
const dir = path.join(process.env.TEMP, 'claude', 'bpst-' + tag);
fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
let html = fs.readFileSync(path.join(SRC, 'breakpoint.html'), 'utf8');
for (let i = 0; i + 1 < pairs.length; i += 2) {
  if (html.split(pairs[i]).length !== 2) throw new Error('old text not found exactly once: ' + pairs[i].slice(0, 80));
  html = html.replace(pairs[i], () => pairs[i + 1]);
}
fs.writeFileSync(path.join(dir, 'breakpoint.html'), html);
let tests = fs.readFileSync(path.join(SRC, 'breakpoint-tests.js'), 'utf8');
const a = "      return bad.length === 0 && trials === expectedTrials && trials >= 200 ? true : JSON.stringify({ trials, need, worst, bad: bad.slice(0, 60) });";
if (tests.split(a).length !== 2) throw new Error('test anchor');
tests = tests.replace(a, () => '      console.log("BADLIST " + JSON.stringify(bad));\r\n' + a);
fs.writeFileSync(path.join(dir, 'breakpoint-tests.js'), tests);
for (const f of ['run-tests.js', 'affected-tests.js']) fs.copyFileSync(path.join(SRC, 'tools', f), path.join(dir, 'tools', f));
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--only', process.env.ONLY || 'Sway pose (P3-11): on every i-frame tick'], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 900000 });
const line = (r.stdout || '').split('\n').find((l) => l.startsWith('BADLIST '));
if (!line) { console.log(tag, 'no BADLIST', (r.stdout || '').slice(-400)); process.exit(1); }
const bad = JSON.parse(line.slice(8));
console.log(tag, 'bad', bad.length);
for (const b of bad) console.log(' ', b);
