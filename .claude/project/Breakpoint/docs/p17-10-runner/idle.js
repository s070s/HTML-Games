// usage: node idle.js '<cfg json>'  -> measures / searches the idle pose gaps of the 16 styles in the worktree (read only)
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const dir = process.env.FITDIR || 'C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up';
const text = fs.readFileSync(path.join(__dirname, 'idle-eval.txt'), 'utf8').replace('(CFG)', '(' + process.argv[2] + ')');
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--eval', text], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
console.log((r.stdout || '').trim().split('\n').slice(-40).join('\n').slice(0, 6000) + (r.stderr ? '\nERR ' + r.stderr.slice(0, 500) : ''));
