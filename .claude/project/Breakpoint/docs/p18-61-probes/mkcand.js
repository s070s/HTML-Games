// usage: node mkcand.js <in game.js> <out game.js> '<params json>'
// Builds a candidate game script (a scratch copy of the extracted base) with the stamina proposal patched in. Never touches the repo.
const fs = require('fs');
const [inPath, outPath, pjson] = process.argv.slice(2);
const P = Object.assign({
  k: [1, 1, 1],                // strike cost multiplier by tier (grab uses tier 2's)
  kThrow: 1,                   // clinch strike / throw cost multiplier
  atkDelay: 36, guardDelay: 50, swayDelay: 24, runDelay: 20, throwDelay: 40, clinchDelay: 30,
  shares: { idle: 1, walk: 0.6, block: 0.4, blockStun: 0.1, down: 0.6, getup: 0.6, air: 0.2, hit: 0.15, attack: 0 },
  band: [[0.25, 1, 1, 1, 1], [0, 0.85, 1.1, 0.92, 0.8]], // [from fraction, dmg, slower, walk, regen]; first row whose from <= fraction... see below
  emptyDmg: 0.6, emptyStartup: 3, exhaustTicks: 50,
  edge: { none: { regen: 1, delay: 1, attackShare: 0, perfectBlock: 6, perfectSway: 0 }, easy: { regen: 1.6, delay: 0.5, attackShare: 0.35, perfectBlock: 8, perfectSway: 5 }, normal: { regen: 1.2, delay: 0.65, attackShare: 0.2, perfectBlock: 7, perfectSway: 3 } },
  swayCost: 10, sidestep: 6, jump: 4, run: 7, escapeFail: 10, quickRise: 8, blockK: 1, regenK: 1,
  momentum: null,              // { perfect, streak: [..], streakGap, chain } handled in mkcand below
  sharedCooldown: false,
}, JSON.parse(pjson || '{}'));
let s = fs.readFileSync(inPath, 'utf8');
const rep = (a, b, n = 1) => {
  const count = s.split(a).length - 1;
  if (count !== n) throw new Error('patch text found ' + count + ' times, wanted ' + n + ': ' + a.slice(0, 80));
  s = s.split(a).join(b);
};
rep('const ATTACK_NO_REGEN = 36, GUARD_NO_REGEN = 50;', `const ATTACK_NO_REGEN = ${P.atkDelay}, GUARD_NO_REGEN = ${P.guardDelay};`);
const E = P.edge;
const none = JSON.stringify(E.none);
const edgeText = (e) => JSON.stringify(e);
rep('const STAMINA_EDGE_NONE = { regen: 1, delay: 1, attackShare: 0, perfectBlock: 6, perfectSway: 0 };', `const STAMINA_EDGE_NONE = ${none};`);
rep(`  easy: { regen: 1.6, delay: 0.5, attackShare: 0.35, perfectBlock: 8, perfectSway: 5 },
  normal: { regen: 1.2, delay: 0.65, attackShare: 0.2, perfectBlock: 7, perfectSway: 3 },
  hard: STAMINA_EDGE_NONE,
  expert: STAMINA_EDGE_NONE,`, `  easy: ${edgeText(E.easy)},
  normal: ${edgeText(E.normal)},
  hard: ${edgeText(E.hard || E.none)},
  expert: ${edgeText(E.expert || E.none)},`);
// strike costs: scaled in the tables (so the AI, the HUD and the tests read the real price), once, after the last row exists
rep('const ALL_MOVES = Object.keys(ATTACKS).map((k) => ATTACKS[k]);', 'const ALL_MOVES = Object.keys(ATTACKS).map((k) => ATTACKS[k]);\nALL_MOVES.forEach((m) => { m.stam = Math.round(m.stam * [' + P.k.join(',') + '][m.tier - 1] * 10) / 10; });');
rep('const PICKUP_MOVES = [', 'for (const id in WEAPON_MOVES) WEAPON_MOVES[id].stam = Math.round(WEAPON_MOVES[id].stam * [' + P.k.join(',') + '][WEAPON_MOVES[id].tier - 1] * 10) / 10;\nconst PICKUP_MOVES = [');
rep(`    this.exhaustedMove = this.stam < mv.stam;
    this.stam = Math.max(0, this.stam - mv.stam);
    this.noRegen = Math.round(ATTACK_NO_REGEN * this.stats.edge.delay);
    if (this.stam <= 0 && mv.stam > 0) this.exhaust = 50;`, `    const price = mv.stam * (chained && this.chainCount >= ${P.chainMin || 0} ? (this.cpu ? ${P.cpuChainK === undefined ? (P.chainK || 1) : P.cpuChainK} : ${P.chainRamp ? '[' + P.chainRamp.join(',') + '][Math.min(this.chainCount, ' + (P.chainRamp.length - 1) + ')]' : (P.chainK || 1)}) : 1);
    this.exhaustedMove = this.stam < price;
    this.stam = Math.max(0, this.stam - price);
    this.noRegen = Math.round(ATTACK_NO_REGEN * this.stats.edge.delay);
    if (this.stam <= 0 && price > 0) this.exhaust = ${P.exhaustTicks};`);
rep('this.mStartup = Math.max(2, Math.round(mv.startup * sp) + (this.exhaustedMove ? 3 : 0));', `this.mStartup = Math.max(2, Math.round(mv.startup * sp) + (this.exhaustedMove ? ${P.emptyStartup} : 0));`);
// fatigue bands
rep(`  get lowStamina() { return this.stam < this.maxStam * LOW_STAMINA; }`, `  get lowStamina() { return this.stam < this.maxStam * LOW_STAMINA; }
  get fat() { const fr = this.stam / this.maxStam, B = ${JSON.stringify(P.band)}; for (let i = 0; i < B.length; i++) if (fr >= B[i][0]) return B[i]; return B[B.length - 1]; }`);
rep(`    if (this.lowStamina) m *= 1.1;
    return m;`, `    m *= this.fat[2];
    return m;`);
rep(`    if (this.exhaustedMove) m *= 0.6; else if (this.lowStamina) m *= 0.85;
    return m * this.boostMult();`, `    m *= this.exhaustedMove ? Math.min(this.fat[1], ${P.emptyDmg}) : this.fat[1];
    return m * this.boostMult();`);
rep('if (this.lowStamina) mul *= 0.92;', 'mul *= this.fat[3];');
// regeneration
const S_ = P.shares;
rep(`      case S.IDLE: case S.CROUCH: k = 1; break;
      case S.ATTACK: k = this.stats.edge.attackShare; break;
      case S.WALK: k = 0.6; break;
      case S.BLOCK_H: case S.BLOCK_L: k = this.blockStun > 0 ? 0.1 : 0.4; break;
      case S.DOWN: k = this.pinnedBy ? 0 : 0.6; break; // held in a submission: the hold drains stamina, it never regenerates
      case S.GETUP: k = 0.6; break;
      case S.JUMP: case S.SIDESTEP: k = 0.2; break;
      case S.HIT: case S.STAGGER: case S.STUN: k = 0.15; break;
      default: k = 0;
    }
    if (this.lowStamina && k > 0) k *= 0.8;
    this.stam = Math.min(this.maxStam, this.stam + this.stats.regen * k * FIXED_DT);`, `      case S.IDLE: case S.CROUCH: k = ${S_.idle}; break;
      case S.ATTACK: k = this.stats.edge.attackShare; break;
      case S.WALK: k = ${S_.walk}; break;
      case S.BLOCK_H: case S.BLOCK_L: k = this.blockStun > 0 ? ${S_.blockStun} : ${S_.block}; break;
      case S.DOWN: k = this.pinnedBy ? 0 : ${S_.down}; break; // held in a submission: the hold drains stamina, it never regenerates
      case S.GETUP: k = ${S_.getup}; break;
      case S.JUMP: case S.SIDESTEP: k = ${S_.air}; break;
      case S.HIT: case S.STAGGER: case S.STUN: k = ${S_.hit}; break;
      default: k = 0;
    }
    if (k > 0) k *= this.fat[4];
    this.stam = Math.min(this.maxStam, this.stam + this.stats.regen * ${P.regenK} * k * FIXED_DT);`);
// movement costs
rep('const SIDESTEP_COST = 6, JUMP_COST = 4, RUN_DRAIN = 7;', `const SIDESTEP_COST = ${P.sidestep}, JUMP_COST = ${P.jump}, RUN_DRAIN = ${P.run};`);
rep('const SWAY_COST = 10;', `const SWAY_COST = ${P.swayCost};`);
rep('const SWAY_NO_REGEN = 24;', `const SWAY_NO_REGEN = ${P.swayDelay};`);
rep('      this.noRegen = 20;\n      if (this.stam <= 0) this.exhaust = 60;', `      this.noRegen = ${P.runDelay};\n      if (this.stam <= 0) this.exhaust = 60;`);
// block cost
rep('(mv.gb ? 2.2 : 1) * def.stats.taken * def.stats.guard * (mv.wpn ? WEAPON_BLOCK_COST : 1);', `(mv.gb ? 2.2 : 1) * def.stats.taken * def.stats.guard * (mv.wpn ? WEAPON_BLOCK_COST : 1) * ${P.blockK};`);
// clinch strikes and throws
rep('const exhausted = att.stam < cm.stam; // an empty tank still lands the strike, but weakly\n    att.stam = Math.max(0, att.stam - cm.stam);\n    att.noRegen = 30;', `const exhausted = att.stam < cm.stam * ${P.kThrow}; // an empty tank still lands the strike, but weakly\n    att.stam = Math.max(0, att.stam - cm.stam * ${P.kThrow});\n    att.noRegen = ${P.clinchDelay};`);
rep('this.stam = Math.max(0, this.stam - data.stam);\n    this.noRegen = 40;', `this.stam = Math.max(0, this.stam - data.stam * ${P.kThrow});\n    this.noRegen = ${P.throwDelay};`);
rep('else { this.stam = Math.max(0, this.stam - 10); this.escapeLock = 24;', `else { this.stam = Math.max(0, this.stam - ${P.escapeFail}); this.escapeLock = 24;`);
rep('this.stam -= 8; this.quickRise = true;', `this.stam -= ${P.quickRise}; this.quickRise = true;`);

// --- momentum: income tally, Beat streak, chain proxy, shared defence cooldown
rep('  gainMomentum(amount) {\n    if (this.boostTicks > 0 || !this.alive || this.hp <= 0) return;', '  gainMomentum(amount, src) {\n    if (this.boostTicks > 0 || !this.alive || this.hp <= 0) return;\n    { const tl = globalThis.__inc || (globalThis.__inc = {}); const key = (src || "dmg") + this.index; tl[key] = (tl[key] || 0) + amount; }');
if (P.mom) {
  const M = P.mom, chain = M.chain || 0;
  rep('const MOMENTUM_PERFECT = 20;', 'const MOMENTUM_PERFECT = ' + M.perfect + '; const BEAT_STEPS = ' + JSON.stringify(M.steps) + ', BEAT_GAP = ' + M.gap + ';');
  rep('    this.momentum = 0; this.boostTicks = 0; // momentum boost', '    this.beat = 0; this.beatAt = -9999; this.swayFresh = true; this.beatBest = 0;\n    this.momentum = 0; this.boostTicks = 0; // momentum boost');
  rep('  // Momentum for damage that landed (strike', '  beat(def) { const gap = def.age - def.beatAt; def.beat = def.beat > 0 && gap <= BEAT_GAP ? def.beat + 1 : 1; def.beatAt = def.age; def.beatBest = Math.max(def.beatBest | 0, def.beat); def.gainMomentum(BEAT_STEPS[Math.min(def.beat, BEAT_STEPS.length) - 1], "beat"); },\n  // Momentum for damage that landed (strike');
  rep('      def.gainMomentum(MOMENTUM_PERFECT);', '      def.gainMomentum(MOMENTUM_PERFECT, "perf"); this.beat(def);', 2);
  rep('    if (perfect) def.counterWindow = COUNTER_WINDOW_PERFECT; else { def.guardPressure++;', '    if (perfect) { def.counterWindow = COUNTER_WINDOW_PERFECT; def.gainMomentum(MOMENTUM_PERFECT, "perf"); this.beat(def); } else { def.guardPressure++;');
  rep('    def.lastFoe = att; // every damaging hit passes here: the attacker is who the combo and a scenery impact are credited to\n    if (def.hp > 0) att.gainMomentum(dmg * MOMENTUM_PER_DAMAGE);\n    def.gainMomentum(dmg * MOMENTUM_PER_DAMAGE * MOMENTUM_TAKEN_RATIO);',
    '    def.lastFoe = att; def.beat = 0;\n    if (def.hp > 0) { att.gainMomentum(dmg * MOMENTUM_PER_DAMAGE); if (' + chain + ') this.chainPay(att, dmg * MOMENTUM_PER_DAMAGE * ' + chain + '); }\n    def.gainMomentum(dmg * MOMENTUM_PER_DAMAGE * MOMENTUM_TAKEN_RATIO);' + (chain ? '\n    this.chainPay(def, dmg * MOMENTUM_PER_DAMAGE * MOMENTUM_TAKEN_RATIO * ' + chain + ');' : ''));
  rep('  // Momentum for damage that landed (strike', '  chainPay(f, x) { const cap = ' + (M.chainCap || 0) + '; const add = cap > 0 ? Math.min(x, Math.max(0, cap - (f.chainPaid | 0))) : x; f.chainPaid = (f.chainPaid | 0) + add; f.gainMomentum(add, "chain"); },\n  // Momentum for damage that landed (strike');
  rep('this.beat = 0; this.beatAt = -9999;', 'this.beat = 0; this.chainPaid = 0; this.beatAt = -9999;');
}
if (P.sharedCooldown) {
  rep('    this.stam -= SWAY_COST;\n    this.swayEnd = SWAY_TOTAL_TICKS;', '    this.swayFresh = this.age - this.lastBlockAt >= PERFECT_BLOCK_COOLDOWN; this.lastBlockAt = this.age;\n    this.stam -= SWAY_COST;\n    this.swayEnd = SWAY_TOTAL_TICKS;');
  rep('perfect: def.stateTicks <= PERFECT_BLOCK_TICKS };', 'perfect: def.stateTicks <= PERFECT_BLOCK_TICKS && def.swayFresh !== false };');
}
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, JSON.stringify({ k: P.k, atkDelay: P.atkDelay }));
