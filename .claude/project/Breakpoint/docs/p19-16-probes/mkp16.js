// usage: node mkp16.js <in.js> <out.js> '<json of knobs>'
// P19-16 felt stamina probe: patches a scratch copy of the game extract (never the repo).
// Knobs (all optional; defaults = today's game):
//   per band prefix W (Winded), T (Tired), S (Spent; the empty tank counts as Spent):
//     <P>_DMG damage dealt x, <P>_SLOW startup and recovery x, <P>_WALK walk x, <P>_REGEN refill x,
//     <P>_GUARD stamina a blocked hit costs x (a weaker guard), <P>_STUN hit-stun and stagger ticks x, <P>_TAKEN damage taken x,
//     <P>_SWAY extra stamina per strike a Sway slips
//   EMPTYDMG, EMPTYSTART  the empty-handed move (today 0.35 and +4 ticks)
//   STUMBLE   extra ticks after a move paid from an empty tank, in their own Fighter field `stumbleExtra`: added to the move's total length after its recovery (like whiffExtra) and outside the 0.6 chain window (the review-fixed form, P19-16, 2026-11-14)
//   STUMBLE_IN_RECOVERY   the same ticks added to mRecovery instead (the first form, tree 4c28b54: it widens the chain window by 0.6 x the ticks); only to reproduce the 4c28b54 numbers
//   NOCHAIN_UNPAID   (variant, with STUMBLE) a move the tank could not pay cannot be chained out of, so its stumble is never cancelled by the chain
//   With none of the <P>_GUARD, <P>_STUN, <P>_TAKEN, <P>_SWAY knobs given, the rows get no such fields and those four code paths are not patched: '{}' is today's game to the last digit, fields included
//   NOREGEN_LOW   extra wait ticks before the refill starts after an attack, when the tank is under 25 % after paying
const fs = require('fs');
const [inPath, outPath, knobJson] = process.argv.slice(2);
const K = JSON.parse(knobJson || '{}');
let s = fs.readFileSync(inPath, 'utf8');
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error('found ' + c + ' times, wanted ' + n + ': ' + a.slice(0, 90)); s = s.split(a).join(b); };
const g = (k, d) => (K[k] === undefined ? d : K[k]);
const LEVER_FIELDS = Object.keys(K).some((k) => /_(GUARD|STUN|TAKEN|SWAY)$/.test(k)); // false: today's rows and today's code paths
const lever = (P) => (LEVER_FIELDS ? `, guard: ${g(P + '_GUARD', 1)}, stun: ${g(P + '_STUN', 1)}, taken: ${g(P + '_TAKEN', 1)}, sway: ${g(P + '_SWAY', 0)}` : '');
const row = (from, name, P, d) => `  { from: ${from}, name: '${name}', dmg: ${g(P + '_DMG', d[0])}, slow: ${g(P + '_SLOW', d[1])}, walk: ${g(P + '_WALK', d[2])}, regen: ${g(P + '_REGEN', d[3])}${lever(P)} },`;
const bandsText = `const STAMINA_BANDS = [
  { from: 0.5, name: 'Fresh', dmg: 1, slow: 1, walk: 1, regen: 1${LEVER_FIELDS ? ', guard: 1, stun: 1, taken: 1, sway: 0' : ''} },
${row(0.25, 'Winded', 'W', [0.9, 1.08, 0.97, 1])}
${row(0.1, 'Tired', 'T', [0.6, 1.4, 0.9, 0.85])}
${row(0, 'Spent', 'S', [0.4, 1.6, 0.85, 0.75])}
];`;
const a0 = s.indexOf('const STAMINA_BANDS = [');
const a1 = s.indexOf('\n];', a0) + 3;
if (a0 < 0 || a1 < a0) throw new Error('bands not found');
s = s.slice(0, a0) + bandsText + s.slice(a1);
rep('const EMPTY_MOVE_DAMAGE = 0.35, EMPTY_MOVE_STARTUP = 4;', `const EMPTY_MOVE_DAMAGE = ${g('EMPTYDMG', 0.35)}, EMPTY_MOVE_STARTUP = ${g('EMPTYSTART', 4)};`);
if (LEVER_FIELDS) {
  rep('* (mv.gb ? 2.2 : 1) * def.stats.taken * def.stats.guard * (mv.wpn ? WEAPON_BLOCK_COST : 1);', '* (mv.gb ? 2.2 : 1) * def.stats.taken * def.stats.guard * (mv.wpn ? WEAPON_BLOCK_COST : 1) * def.band.guard;');
  rep("dmg *= def.stats.taken * (mv.kind === 'hit' && !counter ? 1 : def.stats.impact); // balance softens everything but plain hits", "dmg *= def.stats.taken * (mv.kind === 'hit' && !counter ? 1 : def.stats.impact); // balance softens everything but plain hits\n    dmg *= def.band.taken;");
  rep('const stun = Math.round(mv.hitstun * def.stats.stun * (counter ? 1.3 : 1) *', 'const stun = Math.round(mv.hitstun * def.stats.stun * def.band.stun * (counter ? 1.3 : 1) *');
  rep('    const cost = perfect ? 0 : swayCost(mv);\n    let broke = false;', '    const cost = perfect ? 0 : swayCost(mv) + def.band.sway;\n    let broke = false;');
}
const STUMBLE = g('STUMBLE', 0);
if (STUMBLE && K.STUMBLE_IN_RECOVERY) {
  rep('this.mRecovery = Math.max(3, Math.round(mv.recovery * sp));', `this.mRecovery = Math.max(3, Math.round(mv.recovery * sp) + (this.exhaustedMove ? ${STUMBLE} : 0));`);
} else if (STUMBLE) {
  // its own field: set where whiffExtra is zeroed, reset with the Fighter, counted in the move's total (the move's own and the AI's reading of it) but not in the chain window, which reads mRecovery only
  rep('this.moveConnected = false; this.whiffExtra = 0; this.chainCount = 0; this.exhaustedMove = false;', 'this.moveConnected = false; this.whiffExtra = 0; this.stumbleExtra = 0; this.chainCount = 0; this.exhaustedMove = false;');
  rep('    this.moveConnected = false;\n    this.whiffExtra = 0;\n', `    this.moveConnected = false;\n    this.whiffExtra = 0;\n    this.stumbleExtra = this.exhaustedMove ? ${STUMBLE} : 0;\n`);
  rep('const total = this.mStartup + this.mActive + this.mRecovery + this.whiffExtra;', 'const total = this.mStartup + this.mActive + this.mRecovery + this.whiffExtra + this.stumbleExtra;');
  rep('s.total = opp.mStartup + opp.mActive + opp.mRecovery + opp.whiffExtra;', 's.total = opp.mStartup + opp.mActive + opp.mRecovery + opp.whiffExtra + opp.stumbleExtra;');
}
if (K.NOCHAIN_UNPAID) rep('if (this.buffer && this.moveConnected && t > this.mStartup + 1 &&', 'if (this.buffer && this.moveConnected && !this.exhaustedMove && t > this.mStartup + 1 &&'); // variant: a move the tank could not pay cannot be chained out of, so its stumble is never cancelled
if (K.NOREGEN_LOW) rep('this.noRegen = Math.round(ATTACK_NO_REGEN * this.stats.edge.delay);\n    if (this.stam <= 0 && mv.stam > 0) this.exhaust = 50;', `this.noRegen = Math.round(ATTACK_NO_REGEN * this.stats.edge.delay) + (this.lowStamina ? ${K.NOREGEN_LOW} : 0);\n    if (this.stam <= 0 && mv.stam > 0) this.exhaust = 50;`);
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, JSON.stringify(K));
