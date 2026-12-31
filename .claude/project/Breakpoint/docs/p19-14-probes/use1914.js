// usage: node use1914.js <game.js> <style[,style]|all> <diff[,diff]> [SEEDS=12]  -> how the CPU plays the new moves: per style and difficulty, strike starts, charges (set / released level 1 / level 2), delayed moves, per fight minute.
// Foes KAI, BRUTUS, YUKI, 20 s rounds, one round, like the signature test of P17-10 (sigtest.js); the style fighter is KAI's body with the style's moves and default defence.
const fs = require('fs');
const loadFast = require('./fast.js');
const [gamePath, styleArg, diffArg, seedsArg] = process.argv.slice(2);
const SEEDS = +(seedsArg || 12);
const { ev } = loadFast(gamePath);
const styles = styleArg === 'all' ? ev('MOVE_STYLE_IDS') : styleArg.split(',');
const rows = [];
for (const difficulty of diffArg.split(',')) for (const styleId of styles) {
  const res = ev(`(() => {
    const styleId = ${JSON.stringify(styleId)}, difficulty = ${JSON.stringify(difficulty)}, SEEDS = ${SEEDS}, foes = ['kai', 'brutus', 'yuki'];
    const profileId = 'use_' + styleId;
    ROSTER_BY_ID[profileId] = Object.assign({}, ROSTER_BY_ID.kai, { id: profileId, name: styleId, moveStyle: styleId, defense: defaultDefense(styleId) });
    const c = { runs: 0, seconds: 0, strikes: 0, set: 0, l1: 0, l2: 0, delayed: 0, chgHits: 0, delHits: 0, chgDmg: 0, delDmg: 0, cancel: 0 };
    try {
      for (let seed = 1; seed <= SEEDS; seed++) for (const foe of foes) {
        c.runs++;
        const r = SimRunner.run({ playerId: profileId, opponentId: foe, seed, difficulty, timer: 20, winsNeeded: 1, listeners: {
          attackStart: (e) => { if (e.f.id === profileId && e.mv.type === 'strike' && !e.mv.ctx) { c.strikes++; if (e.mv.delayed) c.delayed++; } },
          chargeStart: (e) => { if (e.f.id === profileId) c.set++; },
          chargeRelease: (e) => { if (e.f.id === profileId) { if (e.level === 1) c.l1++; else c.l2++; } },
          chargeCancel: (e) => { if (e.f.id === profileId) c.cancel++; },
          hit: (e) => { if (e.att.id === profileId) { if (e.mv.charged) { c.chgHits++; c.chgDmg += e.dmg; } if (e.mv.delayed) { c.delHits++; c.delDmg += e.dmg; } } },
        } });
        if (r.error) return r.error;
        c.seconds += r.seconds;
      }
    } finally { delete ROSTER_BY_ID[profileId]; }
    return c;
  })()`);
  if (typeof res === 'string') { console.log('ERROR', difficulty, styleId, res); continue; }
  const per = (x) => +(x / (res.seconds / 60)).toFixed(2);
  const row = { difficulty, style: styleId, runs: res.runs, minutes: +(res.seconds / 60).toFixed(1), strikes: res.strikes, setPerMin: per(res.set), l1PerMin: per(res.l1), l2PerMin: per(res.l2), delayedPerMin: per(res.delayed), delayedShare: +(100 * res.delayed / Math.max(1, res.strikes)).toFixed(1), chgHits: res.chgHits, delHits: res.delHits, cancel: res.cancel };
  rows.push(row);
  console.log(JSON.stringify(row));
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
