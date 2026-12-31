// usage: node mkp19.js <in game.js> <out game.js>     env knobs (all optional):
//   COSTMUL  multiplier on the per-strike Sway cost (5 / 6 / 8): option B (e.g. 2, 3, 4); also usable with option A
//   WIN      option A: the prepare window in ticks; the held Sway is on for WIN ticks, then off until Defend is let go and pressed again
//   WALL=1   option A, window counted in wall ticks from the defence start (a sway of its own eats it); default counts only the ticks the fighter stands prepared
//   COOL     option A: ticks after the window ends in which a fresh press gets no new window (default 0; the press still taps)
//   SPENTRESET=1  option A: a free tick with Defend down after a stun re-arms even if the window ran out (default: only a release re-arms)
// Patches the game as built by BP-P18-62 (main 5525a99); nothing else changes. The scratch copy is never the repo.
const fs = require('fs');
const [inPath, outPath] = process.argv.slice(2);
let s = fs.readFileSync(inPath, 'utf8');
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error('found ' + c + ' times, wanted ' + n + ': ' + a.slice(0, 90)); s = s.split(a).join(b); };
const COSTMUL = +(process.env.COSTMUL || 1);
const WIN = process.env.WIN ? +process.env.WIN : 0;
const WALL = process.env.WALL === '1';
const COOL = +(process.env.COOL || 0);
const SPENTRESET = process.env.SPENTRESET === '1';
const REARM = +(process.env.REARM || 0); // option A: a press arms a stance only this many ticks after the press that armed the last one (0: use COOL, counted from the expiry)
const ARM = `if (this.age < this.readyCoolUntil) { this.readyLeft = 0; this.readySpent = true; } else { this.readyLeft = ${WIN}; this.readySpent = false;${REARM ? ` this.readyCoolUntil = this.age + ${REARM};` : ''} }`;
const TOTAL = process.env.TOTAL === '1'; // option A: the window is renewed only by a fresh press (and a round start), not by every free tick with Defend still down
if (COSTMUL !== 1) rep('const swayCost = (mv) => SWAY_COST_BY_TIER[Math.min(SWAY_COST_BY_TIER.length, Math.max(1, mv.tier || 1)) - 1];',
  'const swayCost = (mv) => SWAY_COST_BY_TIER[Math.min(SWAY_COST_BY_TIER.length, Math.max(1, mv.tier || 1)) - 1] * ' + COSTMUL + ';');
const HOLDMUL = +(process.env.HOLDMUL || 1); // option B': the multiplier applies only to a slip the hold makes (a prepared fighter's auto dodge); a tap's dodge keeps its price
if (HOLDMUL !== 1) rep('    const cost = perfect ? 0 : swayCost(mv);', '    const cost = perfect ? 0 : swayCost(mv) * (auto ? ' + HOLDMUL + ' : 1);');
if (WIN) {
  rep('this.swayReady = false; this.readyPrev = false;', 'this.swayReady = false; this.readyPrev = false; this.readyLeft = ' + (TOTAL ? WIN : 0) + '; this.readySpent = false; this.readyCoolUntil = -1;');
  rep(`    const ready = this.guardMode === 'sway' && it.defend && free && !this.airborne && this.swayBuffer === 0;
    if (ready && !this.readyPrev) this.markDefenceStart(); // Defend was already down on the first free tick
    this.readyPrev = ready || (this.state === S.SWAY && it.defend); // a sway that ends with Defend still down is the same hold going on, not a new start
    this.swayReady = ready;`,
`    if (!it.defend) this.readySpent = false;
    ${TOTAL ? `if (this.defendPressed || (this.age === 1 && it.defend)) { ${ARM} }` : ''}
    let ready = this.guardMode === 'sway' && it.defend && free && !this.airborne && this.swayBuffer === 0 && !this.readySpent;
    if (ready && !this.readyPrev) this.markDefenceStart();
    ${WALL ? `if (ready || (this.state === S.SWAY && it.defend)) { if (this.readyLeft > 0) this.readyLeft--; else if (!this.readySpent) { this.readySpent = true;${REARM ? '' : ` this.readyCoolUntil = this.age + ${COOL};`} } if (this.readySpent) ready = false; }`
      : `if (ready) { if (this.readyLeft > 0) this.readyLeft--; else { ready = false; this.readySpent = true;${REARM ? '' : ` this.readyCoolUntil = this.age + ${COOL};`} } }`}
    this.readyPrev = ready || (this.state === S.SWAY && it.defend) || this.readySpent;
    this.swayReady = ready;`);
  rep(`  markDefenceStart() {
    this.readyGap = this.age - this.lastBlockAt;`, `  markDefenceStart() {
    ${TOTAL ? '' : ARM}${SPENTRESET ? ' this.readySpent = false;' : ''}
    this.readyGap = this.age - this.lastBlockAt;`);
}
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, JSON.stringify({ COSTMUL, WIN, WALL, COOL, REARM, TOTAL, HOLDMUL }));
