// usage: node mk1919.js <in.js> <out.js> '<knob json>'
// BP-P19-19 candidate model: a text patch on the extract of breakpoint.html (a scratch copy, never the repo). With '{"ON":false}' (or no knob) the patched game plays exactly like the unpatched one.
// Knobs (defaults are the decided rule):
//   ON        true: every standing strike that meets the rule can be charged (the 16 named charges stay as they are)
//   MINBASE   a move charges only if its table startup is at least this (11: 11 x 0.875 x 0.94 = 9.05 ticks, so every fighter's set tick is at least CHARGE_MIN_STARTUP 9)
//   TIERMIN   lowest tier that charges (2: no tier 1 pokes)
//   K2        the charged rows of a tier 2 plain move: { dmg, extra, reach, stun, push } by level (tier 3 keeps the CHARGE_* constants of the game)
//   HEAVYFROM / HEAVYDMG  a tier 3 plain move that hits for HEAVYFROM or more charges with these damage multipliers (no charged row then passes 22.5)
//   GB2       'l2' (tier 2 charged rows break a block at level 2 only, and then count as tier 3), 'none', 'both'
//   L2KIND2   what level 2 adds to a tier 2 row ('stagger' | 'none')
//   ENDSTRING true: a released charge (level 1 or 2) ends the string; false: the string goes on, its window counted from the release
//   DELAYED   true: a delayed row (the pause move) may be charged too
//   BIND      true: a hold counts only for the step its own press played: a newer press of the same button that waits in the buffer before the set tick makes the step a tap (K, K, hold K charges the third step, never the second)
//   CANCELEND true: a charge cancelled with Defend ends the string too (only visible with Auto-assist, whose string needs no contact)
//   LATEWIN   true: a release under level 1 (or one the tank cannot pay) moves the string window by the ticks waited
//   CPU       0 never charges (decided); 1 blind: every press the CPU makes is held to level 2 ; 2 reads: holds only against a guarding foe, cancels with a Defend press on an incoming strike (reaction-delayed snapshot)
//   CPULV     list of difficulties whose CPU uses CPU (default hard, expert)
//   PUNISH    1: the CPU's punish roll is also rolled for a charging foe in reach (no new draw: the existing per-move roll)
//             2: a real punish rule: when the delayed snapshot shows a foe waiting in a charge, one roll of `punish` per move, made before the guard the CPU already raised returns; on success the guard is dropped and a move in reach is thrown (new draws only while a foe charges)
const fs = require('fs');
const [inPath, outPath, knobJson] = process.argv.slice(2);
const knobs = Object.assign({ ON: false, MINBASE: 11, TIERMIN: 2, HEAVYFROM: 16, HEAVYDMG: [1.1, 1.25], GB2: 'l2', L2KIND2: 'stagger', ENDSTRING: true, BIND: false, CANCELEND: false, LATEWIN: false, DELAYED: false, CPU: 0, CPULV: ['hard', 'expert'], PUNISH: 0,
  K2: { dmg: [1.2, 1.5], extra: [0.35, 0.7], reach: [0.05, 0.1], stun: [2, 4], push: [1.2, 1.5] } }, JSON.parse(knobJson || '{}'));
let src = fs.readFileSync(inPath, 'utf8');
const once = (from, to) => { const n = src.split(from).length - 1; if (n !== 1) throw new Error('patch anchor found ' + n + ' times: ' + from.slice(0, 80)); src = src.replace(from, () => to); };

once("const PAUSE_STILL_TICKS = 10; // 0.17 s", `const PAUSE_STILL_TICKS = 10; // 0.17 s
const P1919 = ${JSON.stringify(knobs)};
P1919.cache = {};
P1919.rowsFor = function (styleId, plain) { // the two charged rows of any standing strike that meets the rule, or null
  if (!plain || plain.type !== 'strike' || plain.ctx || (plain.delayed && !P1919.DELAYED) || plain.tier < P1919.TIERMIN || plain.startup < P1919.MINBASE) return null;
  const key = styleId + '/' + plain.id;
  if (P1919.cache[key]) return P1919.cache[key];
  const round1 = (value) => Math.round(value * 10) / 10, three = plain.tier === 3;
  const K = three ? { dmg: CHARGE_DMG, extra: CHARGE_EXTRA, reach: CHARGE_REACH, stun: CHARGE_STUN, push: CHARGE_PUSH } : P1919.K2;
  if (three && P1919.HEAVYFROM && plain.dmg >= P1919.HEAVYFROM) K.dmg = P1919.HEAVYDMG; // a finisher that already hits for 16 or more: a smaller multiplier, so that no charged row passes the 22.5 of the highest row today
  const rows = [0, 1].map((index) => {
    const row = Object.assign({}, plain, { id: 'cx' + (index + 1) + '_' + plain.id, name: plain.name + ' (charged)', dmg: round1(plain.dmg * K.dmg[index]), xstam: round1(plain.stam * K.extra[index]), release: CHARGE_RELEASE[index], reach: round1(plain.reach + K.reach[index]),
      hitstun: plain.hitstun + K.stun[index], push: round1(plain.push * K.push[index]), charged: index + 1, plainId: plain.id });
    if (three) { if (index === 1 && plain.kind !== 'launch' && plain.kind !== 'knockdown' && !(MOVE_STYLE[styleId].charge && MOVE_STYLE[styleId].charge.l2 === 'stagger')) row.kind = 'knockdown'; if (index === 1 && plain.kind === 'launch') { row.launchV = plain.launchV + CHARGE_LAUNCH_ADD; } }
    else {
      if (P1919.GB2 === 'both' || (P1919.GB2 === 'l2' && index === 1)) { row.gb = true; row.tier = 3; }
      if (index === 1 && P1919.L2KIND2 === 'stagger' && plain.kind === 'hit') row.kind = 'stagger';
    }
    return row;
  });
  return (P1919.cache[key] = rows);
};`);

once("if (keys === style.charge.at) charge = style.charge.rows; // the press may be held: startAttack arms it",
  "if (keys === style.charge.at) charge = style.charge.rows; else if (P1919.ON) charge = P1919.rowsFor(this.rowStyle, mv || moveFor(this.rowStyle, stringRow(keys, low, table)[keys.length - 1])); // the press may be held: startAttack arms it");

once("    this.charging = false; this.chargeRows = null;\n    if (!level) return;\n    const row = rows[level - 1];\n    if (this.stam < row.xstam) return;\n    this.stam = Math.max(0, this.stam - row.xstam);",
  "    this.charging = false; this.chargeRows = null;\n    if (!level) { if (P1919.ON && P1919.LATEWIN) this.stringTick += this.chargeTicks; return; }\n    const row = rows[level - 1];\n    if (this.stam < row.xstam) { if (P1919.ON && P1919.LATEWIN) this.stringTick += this.chargeTicks; return; }\n    this.stam = Math.max(0, this.stam - row.xstam);\n    if (P1919.ON && P1919.ENDSTRING) this.resetString(); else if (P1919.ON) this.stringTick = this.age;");

once("      if (!held) this.holdBroke = true;\n", "      if (!held || (P1919.ON && P1919.BIND && ((this.buffer && this.buffer.btn === this.holdBtn) || (this.bufferNext && this.bufferNext.btn === this.holdBtn)))) this.holdBroke = true;\n");
once("this.charging = false; this.chargeRows = null; this.setState(S.IDLE); this.move = null;", "this.charging = false; this.chargeRows = null; this.setState(S.IDLE); this.move = null; if (P1919.ON && P1919.CANCELEND) this.resetString();");

once("s.hp = opp.hp / opp.maxHp; s.stam = opp.stam / opp.maxStam;", "s.hp = opp.hp / opp.maxHp; s.stam = opp.stam / opp.maxStam; s.chg = opp.charging === true;");

once("if (snap.moveTick <= snap.startup + snap.active || remaining < 7) return null;", "if ((snap.moveTick <= snap.startup + snap.active && !(P1919.PUNISH === 1 && snap.chg)) || remaining < 7) return null;");

once("    const tr = this.threatResp;\n    if (tr && tr.until", `    if (P1919.PUNISH === 2 && snap.chg && snap.state === S.ATTACK) {
      if (this.chgId !== snap.moveId) { this.chgId = snap.moveId; this.chgYes = simRng() < d.punish; }
      if (this.chgYes && f.state !== S.ATTACK && f.lock === 0 && !f.lowStamina && this.mayAttack(f)) {
        const hit = this.pickMove(f, opp, snap, dist, true);
        if (hit) { this.chgYes = false; this.threatResp = null; this.plan = this.attackPlan(hit); this.runPlan(f, opp, it); return it; }
      }
    }
    const tr = this.threatResp;
    if (tr && tr.until`);

once("globalThis.__ev = (s) => eval(s);", `globalThis.__ev = (s) => eval(s);
{ // the CPU's use of a charge (stress and candidate rules), wrapped around the controller's think so that the game's own decisions are untouched
  const origThink = AIController.prototype.think;
  AIController.prototype.think = function (f, opp, match, it) {
    const r = origThink.call(this, f, opp, match, it);
    if (!P1919.CPU || !P1919.ON || !P1919.CPULV.includes(this.d.id) || !f.alive) return r;
    if (it.punch) { this.h1919 = 'punch'; this.h1919t = this.tickNo; } else if (it.kick) { this.h1919 = 'kick'; this.h1919t = this.tickNo; }
    if (!this.h1919) return r;
    const pressing = it.punch || it.kick;
    const inAttack = f.state === S.ATTACK && f.move && (f.chargeRows || f.charging);
    if (!pressing && !inAttack) { this.h1919 = null; return r; }
    if (this.tickNo - this.h1919t > 80) { this.h1919 = null; return r; }
    if (f.charging && f.chargeTicks >= CHARGE_L2) { this.h1919 = null; return r; } // full charge: let go
    if (P1919.CPU === 2) {
      const snap = this.delayed(this.d.react), foeGuards = opp.state === S.BLOCK_H || opp.state === S.BLOCK_L || opp.state === S.SWAY;
      const incoming = snap.state === S.ATTACK && snap.mvType === 'strike' && snap.moveTick <= snap.startup + 1 && snap.dist <= snap.mvReach + 1.0;
      if (f.charging && incoming) { it.defend = true; this.h1919 = null; return r; }
      if (!f.charging && !foeGuards && !pressing) { this.h1919 = null; return r; }
      if (pressing && !foeGuards) return r; // a press at a foe that is not guarding is a plain press (no hold): the move strikes as it does today
    }
    it[this.h1919 + 'Held'] = true;
    return r;
  };
}`);

fs.writeFileSync(outPath, src);
console.log('wrote', outPath, JSON.stringify(knobs).slice(0, 160));
