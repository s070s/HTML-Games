// usage: node diag1914.js <game.js built with {"DIAG":1,...}> <diff> [SEEDS=4]  -> how often the CPU's chosen press is a chargeable pick, and how often the foe is down or getting up when the CPU presses
// (the review round, item 4: why the CPU that charges only on a knocked-down foe set no charge in 97 fight minutes). Same fights as use1914.js.
const loadFast = require('./fast.js');
const [gamePath, difficulty, seedsArg] = process.argv.slice(2);
const SEEDS = +(seedsArg || 4);
const { ev } = loadFast(gamePath);
const res = ev(`(() => {
  const difficulty = ${JSON.stringify(difficulty)}, SEEDS = ${SEEDS}, foes = ['kai', 'brutus', 'yuki'];
  let seconds = 0, runs = 0, strikes = 0, strikesFoeDown = 0;
  for (const styleId of MOVE_STYLE_IDS) {
    const profileId = 'diag_' + styleId;
    ROSTER_BY_ID[profileId] = Object.assign({}, ROSTER_BY_ID.kai, { id: profileId, name: styleId, moveStyle: styleId, defense: defaultDefense(styleId) });
    try {
      for (let seed = 1; seed <= SEEDS; seed++) for (const foe of foes) {
        runs++;
        const r = SimRunner.run({ playerId: profileId, opponentId: foe, seed, difficulty, timer: 20, winsNeeded: 1, listeners: {} });
        if (r.error) return r.error;
        seconds += r.seconds;
      }
    } finally { delete ROSTER_BY_ID[profileId]; }
  }
  return { runs, minutes: +(seconds / 60).toFixed(1), diag: P1914.diag };
})()`);
console.log(JSON.stringify({ difficulty, res }));
