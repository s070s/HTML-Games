// usage: node swayvar.js "<anchor text>" "<prefix of the new text>" "<suffix>" cand1 cand2 ...  -> runs swaytry for every candidate inserted between prefix and suffix (anchor = prefix + suffix replaced)
const { spawnSync } = require('child_process');
const [anchor, prefix, suffix, ...cands] = process.argv.slice(2);
cands.forEach((c, i) => {
  const r = spawnSync('node', ['swaytry.js', 'v' + i, anchor, prefix + c + suffix], { cwd: __dirname, encoding: 'utf8' });
  console.log(c, '=>', (r.stdout || r.stderr).trim().split('\n').slice(0, 6).join(' | '));
});
