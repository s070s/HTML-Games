// usage: node mk1914.js <in.js> <out.js> '<knob json>'
// P19-14 candidate model of charged attacks and delayed strings: patches a scratch copy of the game extract (never the repo). '{"OFF":true}' leaves the file identical to its input.
// Knobs (defaults = the decision): L1 12, L2 30, MAXC 42 (charge ticks counted from the set tick = the move's last startup tick), R1 5, R2 4 (ticks from release to the strike),
//   DMG1 1.2, DMG2 1.5, XS1 0.35, XS2 0.7 (extra stamina share of the plain move's price paid at release), PUSH2 1.5, STUN1 2, STUN2 4, REACH1 0.05, REACH2 0.10,
//   PFREE 10 (pause: a press made after the fighter has stood still, in IDLE, for at least this many ticks, while the string is still open), CUSE '0,0,0,0' (CPU: chance to hold at a chargeable pick, Easy..Expert), PUSE '0,1,1,1' (chance a delayed pick stays in the CPU's list; 0 = never, 1 = always, no draw at either),
//   QUIET (CPU: it charges only against a guarding foe, or one that has not started a strike for this many ticks; default 20)
//   PAUSEK (CPU: share of the chains at the delayed key that become a deliberate pause, times PUSE; default 0), CHARGEK (CPU: weight of a chargeable pick among the chain picks, default 1), PAUSEW (the same for a pick at the delayed key, default 1)
//   DDMG (delayed rows: damage x), DHS / DBS (delayed rows: hit stun / block stun ticks added), DSTART (startup ticks taken off), DGB 1 (delayed rows break a block)
//   PGUARD 1 (CPU: it pauses only against a foe that is guarding)
//   CGUARD n (CPU: it charges only against a foe that has been guarding for n ticks; replaces the QUIET rule)
//   CDOWN 1 (CPU: it charges only while the foe is knocked down or getting up; set CUSE, TAP 14 for level 1)
//   STEPIN 1 (CPU: a foe that is charging counts as punishable: the CPU's checkPunish no longer needs the foe's move to be in recovery)
//   DELAYOVR {"style":{fields of its delay row}} (experiments)
//   NOCHARGE / NOPAUSE (switch one half off), TAP (CPU: hold ticks above the set tick when the foe is not guarding, default 14), TAPG (when it is, default 32)
const fs = require('fs');
const [inPath, outPath, knobJson] = process.argv.slice(2);
const K = JSON.parse(knobJson || '{}');
let s = fs.readFileSync(inPath, 'utf8');
if (K.OFF) { fs.writeFileSync(outPath, s); console.log('wrote', outPath, '(unchanged)'); process.exit(0); }
const SPEC = require('./spec1914.js');
for (const style in (K.DELAYOVR || {})) Object.assign(SPEC[style].delay, K.DELAYOVR[style]); // experiments: override fields of a style's delayed row
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error('found ' + c + ' times, wanted ' + n + ': ' + a.slice(0, 100)); s = s.split(a).join(b); };
const g = (k, d) => (K[k] === undefined ? d : K[k]);
const cuse = String(g('CUSE', '0,0,0,0')).split(',').map(Number), puse = String(g('PUSE', '0,1,1,1')).split(',').map(Number);
const CPU_CHARGE = cuse.some((x) => x > 0), CPU_PAUSE = g('PAUSEK', 0) > 0, CPU_WEIGHTS = g('CHARGEK', 1) !== 1 || g('PAUSEW', 1) !== 1; // the CPU patches only where a knob asks for them: with the decided defaults the CPU draws no new random number and holds no button
const NOCHARGE = !!K.NOCHARGE, NOPAUSE = !!K.NOPAUSE;

// 1. the rows and the spec, at the end of the script (everything moveFor needs exists then; the code that reads P1914 runs later)
const block = `
const P1914 = { L1: ${g('L1', 12)}, L2: ${g('L2', 30)}, MAXC: ${g('MAXC', 42)}, MINS: 9, PFREE: ${g('PFREE', 10)}, spec: {} };
(() => {
  const SPEC = ${JSON.stringify(SPEC)};
  const r1 = (x) => Math.round(x * 10) / 10;
  for (const style of Object.keys(SPEC)) {
    const sp = SPEC[style], out = P1914.spec[style] = { chargeAt: sp.charge.at, delayAt: sp.delay.at, rows: [], delayId: 'p14d_' + style };
    const plainId = stringsFor(style, false).stand[sp.charge.at][sp.charge.at.length - 1], plain = moveFor(style, plainId);
    const lv = [[${g('DMG1', 1.2)}, ${g('XS1', 0.35)}, ${g('R1', 5)}, ${g('REACH1', 0.05)}, ${g('STUN1', 2)}, 1.2], [${g('DMG2', 1.5)}, ${g('XS2', 0.7)}, ${g('R2', 4)}, ${g('REACH2', 0.1)}, ${g('STUN2', 4)}, ${g('PUSH2', 1.5)}]];
    lv.forEach((p, i) => {
      const row = Object.assign({}, plain, { limb: sp.charge.limb || plain.limb, id: 'p14c' + (i + 1) + '_' + style, name: sp.charge.name, dmg: r1(plain.dmg * p[0]), xstam: r1(plain.stam * p[1]), release: p[2], reach: r1(plain.reach + p[3]), hitstun: plain.hitstun + p[4], push: r1(plain.push * p[5]), charged: i + 1, plainId });
      if (i === 1 && sp.charge.l2 === 'knockdown' && row.kind !== 'knockdown') row.kind = 'knockdown';
      if (i === 1 && sp.charge.l2 === 'launch') { row.kind = 'launch'; row.launchV = plain.kind === 'launch' ? plain.launchV + 0.6 : 5.0; }
      ATTACKS[row.id] = row; out.rows.push(row);
    });
    const at = sp.delay.at, dPlain = moveFor(style, stringsFor(style, false).stand[at][at.length - 1]), d = sp.delay;
    const drow = Object.assign({}, dPlain, { limb: d.limb || dPlain.limb, id: out.delayId, name: d.name, h: d.h, tier: d.tier, startup: Math.max(5, d.s - ${g('DSTART', 0)}), active: d.a, recovery: d.r, dmg: Math.round(d.d * ${g('DDMG', 1)} * 10) / 10, reach: d.reach || dPlain.reach, width: d.width || dPlain.width, push: d.push === undefined ? dPlain.push : d.push, kind: d.kind || (d.tier === 3 ? 'stagger' : 'hit'), delayed: true, stam: d.tier === 3 ? 10.4 : 6.9, hitstun: (d.hs || (d.tier === 3 ? 22 : 18)) + ${g('DHS', 0)}, blockstun: (d.bs || (d.tier === 3 ? 12 : 10)) + ${g('DBS', 0)}, gb: ${g('DGB', 0) ? 'true' : 'false'}, plainId: dPlain.id });
    drow.cv = d.tier === 3 ? 1.5 : 1.25; drow.hitStop = TIER_HITSTOP[d.tier] + (drow.kind === 'knockdown' ? 2 : 0);
    ATTACKS[drow.id] = drow;
  }
})();
`;
rep('globalThis.__ev = (s) => eval(s);', block + 'globalThis.__ev = (s) => eval(s);');

// 2. Fighter fields
rep('this.moveConnected = false; this.whiffExtra = 0; this.stumbleExtra = 0; this.stumbleCueAt = -STUMBLE_CUE_GAP; this.chainCount = 0; this.exhaustedMove = false;',
  'this.moveConnected = false; this.whiffExtra = 0; this.stumbleExtra = 0; this.stumbleCueAt = -STUMBLE_CUE_GAP; this.chainCount = 0; this.exhaustedMove = false; this.noPause = false; this.attackEndAt = -999; this.chargeRows = null; this.holdBtn = null; this.charging = false; this.chargeTicks = 0; this.chargeLevel = 0;');
// intent hold flags
rep("it.noParry = false; it.assist = false; it.guardAssist = false; it.stickAnalog = false;\n  return it;", "it.noParry = false; it.assist = false; it.guardAssist = false; it.stickAnalog = false; it.punchHeld = false; it.kickHeld = false;\n  return it;");
// 3. the tick the fighter's last attack ended (a pause is counted from there)
rep('if (next !== S.ATTACK && prev === S.ATTACK) this.move = null;', 'if (next !== S.ATTACK && prev === S.ATTACK) { this.move = null; this.attackEndAt = this.age; }');
// 4. pickString: the delayed row and the charge slot
rep("    return { mv: moveFor(this.rowStyle, stringRow(keys, low, table)[keys.length - 1]), keys, low, cont: keys.length > 1, tick: buf.tick };",
`    let rowId = stringRow(keys, low, table)[keys.length - 1], charge = null;
    const sp = this.item ? null : P1914.spec[this.rowStyle];
    if (sp && !low) {
      const free = this.state === S.IDLE ? this.stateTicks : -1; // a pause is standing still: ticks in IDLE (a press that chains out of a move, and a walk, are never one)
      if (${NOPAUSE ? 'false' : 'true'} && open && !this.noPause && keys === sp.delayAt && free >= P1914.PFREE) rowId = sp.delayId;
      if (${NOCHARGE ? 'false' : 'true'} && keys === sp.chargeAt) charge = sp.rows;
    }
    return { mv: moveFor(this.rowStyle, rowId), keys, low, cont: keys.length > 1, tick: buf.tick, charge, btn: buf.btn };`);
// 5. startAttack: arm the charge slot
rep("    this.stumbleExtra = this.exhaustedMove ? STUMBLE_RECOVERY : 0;", "    this.stumbleExtra = this.exhaustedMove ? STUMBLE_RECOVERY : 0;\n    this.chargeRows = pick && pick.charge && mv.startup >= P1914.MINS ? pick.charge : null; this.holdBtn = pick && pick.btn ? pick.btn : null; this.charging = false; this.chargeTicks = 0; this.chargeLevel = 0; this.holdBroke = false;");
// 6. updateAttack: the freeze
rep("    if (!mv) { this.setState(S.IDLE); return; }\n    this.moveTick++;", "    if (!mv) { this.setState(S.IDLE); return; }\n    if (this.chargeRows && this.stepCharge(it, opp)) return;\n    this.moveTick++;");
rep("  // --- other voluntary actions\n  startGrab() {", `  // P19-14: the charge. Returns true when this tick is spent frozen.
  stepCharge(it, opp) {
    const held = this.holdBtn === 'punch' ? it.punchHeld === true : it.kickHeld === true;
    if (!this.charging) {
      if (!held) this.holdBroke = true; // the button has to stay down from the first tick of the move to the set tick
      if (this.moveTick !== this.mStartup || this.holdBroke) return false;
      if (this.mStartup < P1914.MINS || this.exhaustedMove || this.stam < this.maxStam * LOW_STAMINA) { this.chargeRows = null; return false; }
      this.charging = true; this.chargeTicks = 0; this.vx = this.vz = 0;
      Events.emit('chargeStart', { f: this });
      return true;
    }
    this.chargeTicks++;
    this.vx = this.vz = 0;
    if (this.noRegen < 2) this.noRegen = 2;
    this.faceOpponent(opp, 9 * FIXED_DT);
    if (this.defendPressed) { this.charging = false; this.chargeRows = null; this.setState(S.IDLE); this.move = null; Events.emit('chargeCancel', { f: this }); return true; }
    if (held && this.chargeTicks < P1914.MAXC) return true;
    this.releaseCharge();
    return false;
  }
  releaseCharge() {
    const level = this.chargeTicks >= P1914.L2 ? 2 : this.chargeTicks >= P1914.L1 ? 1 : 0, rows = this.chargeRows;
    this.charging = false; this.chargeRows = null;
    if (!level) return; // below the first level: the plain move strikes now
    const row = rows[level - 1];
    if (this.stam < row.xstam) return; // cannot pay the extra: the plain move
    this.stam = Math.max(0, this.stam - row.xstam);
    this.move = row;
    this.mStartup = this.moveTick + row.release;
    this.mActive = row.active;
    this.mRecovery = Math.max(3, Math.round(row.recovery * this.moveSpeedMult(row)));
    this.moveId = ++Combat.attackCounter;
    this.hitList.length = 0; this.whiffExtra = 0; this.chargeLevel = level;
    Events.emit('chargeRelease', { f: this, level, mv: row });
  }

  // --- other voluntary actions
  startGrab() {`);
if (CPU_CHARGE) if (K.STEPIN) { rep('    s.hp = opp.hp / opp.maxHp; s.stam = opp.stam / opp.maxStam;', '    s.hp = opp.hp / opp.maxHp; s.stam = opp.stam / opp.maxStam; s.charging = opp.charging === true;'); rep('    if (snap.moveTick <= snap.startup + snap.active || remaining < 7) return null;', '    if (!snap.charging && (snap.moveTick <= snap.startup + snap.active || remaining < 7)) return null;'); }
rep('this.oppRecent = []; this.lastOppMoveId = 0;', 'this.oppRecent = []; this.oppStrikeAt = -999; this.lastOppMoveId = 0;');
if (CPU_CHARGE) rep("      this.lastOppMoveId = opp.moveId;\n      this.oppRecent.push(mv.h);", "      this.lastOppMoveId = opp.moveId; this.oppStrikeAt = this.tickNo;\n      this.oppRecent.push(mv.h);");
// 7. the AI: list entries carry the charge slot; a delayed pick may be dropped; the hold

// 7b. the CPU's deliberate pause: when the step it chose is the string key of the style's delayed move, it may stand and wait for the pause window (a plan of its own) instead of pressing
if (CPU_PAUSE) rep("    this.pressMove(it, pick);\n  }\n  // The moves a Punch / Kick press (standing or crouched) would play right now: { mv, btn, height, cont }.", `    const sp1 = P1914.spec[moveStyleFor(f.profile)];
    if (sp1 && pick.keys === sp1.delayAt && !pick.height && !pick.mv.delayed && this.d.pauseUse > 0 && (!${g('PGUARD', 0)} || (this.foe && (this.foe.state === S.BLOCK_H || this.foe.state === S.BLOCK_L))) && simRng() < this.d.pauseUse * ${g('PAUSEK', 0)}) { this.plan = { kind: 'pause', ticks: 90, extra: Math.floor(simRng() * 6), btn: pick.btn }; return; }
    this.pressMove(it, pick);
  }
  // The moves a Punch / Kick press (standing or crouched) would play right now: { mv, btn, height, cont }.`);
if (CPU_PAUSE) rep("      case 'attack':\n        if (!p.fired) { p.fired = true; this.pressMove(it, p.pick); }\n        break;", `      case 'pause': {
        if (!(f.state === S.IDLE && f.stateTicks + 1 >= P1914.PFREE + p.extra)) break; // it stands and waits for the pause window
        const found = this.reachable(f).find((c) => c.mv.delayed && c.btn === p.btn);
        this.plan = null;
        if (found && this.mayAttack(f) && this.inRange(f, found.mv, DMath.hypot(opp.x - f.x, opp.z - f.z))) this.pressMove(it, found);
        break;
      }
      case 'attack':
        if (!p.fired) { p.fired = true; this.pressMove(it, p.pick); }
        break;`);
if (CPU_WEIGHTS) rep('weights[c.mv.id] || 1', '(weights[c.mv.id] || 1) * (c.charge && this.d.chargeUse > 0 ? ' + g('CHARGEK', 1) + ' : c.keys === (P1914.spec[moveStyleFor(f.profile)] || {}).delayAt && !c.height && this.d.pauseUse > 0 ? ' + g('PAUSEW', 1) + ' : 1)', 2);
if (CPU_PAUSE) rep('    if (!mv || !f.moveConnected || f.chainCount >= this.chainLimit(f) || !this.mayAttack(f)) return;', "    if (this.plan && this.plan.kind === 'pause') return; // a pause is waiting: no more chaining\n    if (!mv || !f.moveConnected || f.chainCount >= this.chainLimit(f) || !this.mayAttack(f)) return;");
rep("    clearIntent(it);\n    this.tickNo++;\n    this.observe(f, opp);", "    clearIntent(it);\n    this.tickNo++;\n    f.noPause = this.d.pauseUse <= 0; // Easy: no delayed move (the press resolves to the plain step)\n    this.observe(f, opp);");
rep("list.push({ mv, btn, height, cont: pick.cont });", "list.push({ mv, btn, height, cont: pick.cont, charge: pick.charge, keys: pick.keys });");
// (no pickMove patch: the Easy CPU's fighter is told noPause below, so its press resolves to the plain step)
if (CPU_CHARGE) rep("  pressMove(it, pick) {\n    it[pick.btn] = true;\n    it.height = pick.height;\n  }", `  pressMove(it, pick) {
    it[pick.btn] = true;
    it.height = pick.height;
    const foe = this.foe, guarding = !!foe && (foe.state === S.BLOCK_H || foe.state === S.BLOCK_L || foe.swayReady === true);
    ${g('DIAG', 0) ? "{ const D = P1914.diag || (P1914.diag = { press: 0, down: 0, chargePick: 0, chargeDown: 0 }); D.press++; const dn = !!foe && (foe.state === S.DOWN || foe.state === S.GETUP); if (dn) D.down++; if (pick.charge) { D.chargePick++; if (dn) D.chargeDown++; } }" : ''}
    if (pick.charge && this.d.chargeUse > 0 && (${g('CDOWN', 0) ? '(foe.state === S.DOWN || foe.state === S.GETUP)' : g('CGUARD', 0) ? '(guarding && foe.stateTicks >= ' + g('CGUARD', 0) + ')' : '(guarding || this.tickNo - this.oppStrikeAt > ' + g('QUIET', 20) + ')'}) && simRng() < this.d.chargeUse) {
      this.holdBtn = pick.btn; this.holdStart = this.tickNo; this.holdCharging = false; this.holdTarget = guarding ? ${g('TAPG', 32)} : ${g('TAP', 14)};
      it[pick.btn + 'Held'] = true;
    }
  }`);
if (CPU_CHARGE) rep("    const snap = this.delayed(d.react);\n    if (!f.alive || TERMINAL_STATES.includes(f.state)) return it;", `    const snap = this.delayed(d.react);
    if (this.holdBtn) {
      if (f.state !== S.ATTACK && this.tickNo > this.holdStart + 2) this.holdBtn = null;
      else {
        if (f.charging && !this.holdCharging) { this.holdCharging = true; this.holdEnd = this.tickNo + this.holdTarget; }
        const incoming = snap.state === S.ATTACK && snap.mvType === 'strike' && snap.moveTick <= snap.startup + 1 && snap.dist <= snap.mvReach + 1.0;
        if (this.holdCharging && (this.tickNo >= this.holdEnd || incoming)) this.holdBtn = null; else it[this.holdBtn + 'Held'] = true;
      }
    }
    if (!f.alive || TERMINAL_STATES.includes(f.state)) return it;`);
rep("const DIFFICULTY_ORDER = ['easy', 'normal', 'hard', 'expert'];", `const DIFFICULTY_ORDER = ['easy', 'normal', 'hard', 'expert'];
DIFFICULTY_ORDER.forEach((id, i) => { DIFFICULTY[id].chargeUse = ${JSON.stringify(cuse)}[i]; DIFFICULTY[id].pauseUse = ${JSON.stringify(puse)}[i]; });`);
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, JSON.stringify(K));
