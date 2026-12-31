// usage: node both.js "<anchor>" "<prefix>" "<suffix>" cand...  -> for each candidate: the sway test failures (swaytry) and the PASS/FAIL of the guard-hand Technique test
const { spawnSync } = require('child_process');
const [anchor, prefix, suffix, ...cands] = process.argv.slice(2);
cands.forEach((c, i) => {
  const a = spawnSync('node', ['swaytry.js', 'x' + i, anchor, prefix + c + suffix], { cwd: __dirname, encoding: 'utf8' });
  const b = spawnSync('node', ['trytest.js', 'y' + i, 'Technique: the guard hand', anchor, prefix + c + suffix], { cwd: __dirname, encoding: 'utf8' });
  console.log(c, '=> sway:', (a.stdout || a.stderr).trim().split('\n').slice(0, 3).join(' | '), ' guardhand:', (b.stdout || '').split('\n').filter((l) => /FAIL|PASS 1/.test(l)).map((l) => l.slice(-70)).join(' '));
});
