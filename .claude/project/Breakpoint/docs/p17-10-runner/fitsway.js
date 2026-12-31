// usage: node fit.js '<cfg json>'   runs fit-eval.txt inside the worktree game (read only) and prints the result
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const cfg = process.argv[2];
const dir = process.env.FITDIR || 'C:/Users/GS/Desktop/Dev/HG-p17-10/Beat Em Up';
const text = fs.readFileSync(path.join(__dirname, 'fit-eval.txt'), 'utf8').replace('(CFG)', '(' + cfg + ')').replace('rounds++ < 6', 'rounds++ < 12');
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--eval', text], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 3000000 });
console.log(JSON.parse(cfg).style, JSON.parse(cfg).spec || JSON.parse(cfg).key);
console.log((r.stdout || '').trim().split('\n').slice(-40).join('\n').slice(0, 5000));
