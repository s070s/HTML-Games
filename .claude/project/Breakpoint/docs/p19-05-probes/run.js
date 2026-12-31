// usage: node run.js <base|built> <probe.js> [KEY=VALUE ...]
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const [which, probe, ...kv] = process.argv.slice(2);
const dir = __dirname;
const pre = kv.map((x) => { const i = x.indexOf('='); return 'globalThis.' + x.slice(0, i) + ' = ' + JSON.stringify(isNaN(+x.slice(i + 1)) ? x.slice(i + 1) : +x.slice(i + 1)) + ';'; }).join(' ');
const env = Object.assign({}, process.env, {
  BREAKPOINT_DIR: which === 'base' ? dir + '\\base' : 'C:\\Users\\GS\\Desktop\\Dev\\HG-p19-05\\Beat Em Up',
  BP_PRE: pre + (probe === 'hash.js' ? ' globalThis.BASE_HASHES_JSON = ' + JSON.stringify(fs.readFileSync(dir + '/base-hashes2.json', 'utf8')) + ';' : ''),
  BP_EVAL_FILE: path.join(dir, probe),
});
const r = spawnSync('node', [path.join(dir, 'harness2.js'), path.join(dir, which + '-game.js')], { env, encoding: 'utf8', maxBuffer: 1 << 28 });
process.stdout.write(r.stdout || ''); process.stderr.write((r.stderr || '').slice(-2000));
process.exit(r.status || 0);
