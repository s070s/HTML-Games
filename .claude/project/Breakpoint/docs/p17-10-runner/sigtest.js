// usage: node sigtest.js <game.js> <style[,style]> <diff[,diff]> [SEEDS=12]  -> the signature test's measures for one style: shares of the strike starts, ducks, never-started moves
const fs = require('fs');
const loadFast = require('./fast.js');
const [gamePath, styleArg, diffArg, seedsArg] = process.argv.slice(2);
const SEEDS = +(seedsArg || 12);
const { ev } = loadFast(gamePath);
if (process.env.PRELUDE) ev(fs.readFileSync(__dirname + '/lib.js', 'utf8') + '\n' + fs.readFileSync(process.env.PRELUDE, 'utf8'));
const styles = styleArg === 'all' ? ev('MOVE_STYLE_IDS') : styleArg.split(',');
for (const difficulty of diffArg.split(',')) for (const styleId of styles) {
  const res = ev(`(() => {
    const styleId = ${JSON.stringify(styleId)}, difficulty = ${JSON.stringify(difficulty)}, SEEDS = ${SEEDS}, foes = ['kai', 'brutus', 'yuki'];
    const profileId = 'sig_' + styleId;
    ROSTER_BY_ID[profileId] = Object.assign({}, ROSTER_BY_ID.kai, { id: profileId, name: styleId, moveStyle: styleId, defense: defaultDefense(styleId) });
    const starts = {}; let total = 0, ducks = 0, runs = 0;
    try {
      for (let seed = 1; seed <= SEEDS || ((styleId === 'boxer' || styleId === 'capoeira') && !ducks && seed <= 3 * SEEDS); seed++) for (const foe of foes) {
        runs++;
        const r = SimRunner.run({ playerId: profileId, opponentId: foe, seed, difficulty, timer: 20, winsNeeded: 1, listeners: { attackStart: (e) => { if (e.f.id === profileId && e.mv.type === 'strike' && !e.mv.ctx) { const identity = moveIdentity(e.mv), foe = e.f.target; starts[identity] = (starts[identity] || 0) + 1; total++; if (e.mv.duck && foe && foe.state === S.ATTACK && foe.move && foe.move.h === 'H' && foe.mStartup - foe.moveTick >= 4) ducks++; } } } });
        if (r.error) return r.error;
      }
    } finally { delete ROSTER_BY_ID[profileId]; }
    const never = MOVE_STYLE[styleId].aiw.split(' ').map((e) => e.split(':')[0]).filter((id) => !starts[id]);
    const shares = Object.entries(starts).map(([k, v]) => [k, Math.round(100 * v / total)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { runs, total, ducks, never, top: shares };
  })()`);
  console.log(difficulty, styleId, JSON.stringify(res));
}
