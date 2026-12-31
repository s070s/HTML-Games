// usage: node mkhold.js <in game.js> <out game.js> <mode 1|2>
// Patches the P18-61 held Sway (BP-P18-62 as decided) into a candidate script (built by mkcand.js WITHOUT sharedCooldown): the tap stays, no cost at the press,
// 5 + 2 x tier per strike dodged, an empty tank fails like a broken guard, the prepared hold (auto dodge on the contact tick), the shared cooldown stamp,
// the prepared walk and refill. mode 2 adds the re-arm variant: a strike that lands on a sway's recovery ticks while Defend is down is dodged again (cost as a plain dodge, i-frames restart).
const fs = require('fs');
const [inPath, outPath, modeArg] = process.argv.slice(2);
const mode = +(modeArg || 1);
let s = fs.readFileSync(inPath, 'utf8');
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error('found ' + c + ' times, wanted ' + n + ': ' + a.slice(0, 80)); s = s.split(a).join(b); };
rep('this.swayBuffer = 0; this.assist = false;', 'this.swayBuffer = 0; this.assist = false; this.swayReady = false; this.readyPrev = false; this.readyAt = -999; this.readyFresh = true; this.swayAuto = false; this.stickSide = 0; this.stickFwd = 0;');
rep('    else if (this.swayBuffer > 0) this.swayBuffer--;', `    else if (this.swayBuffer > 0) this.swayBuffer--;
    {
      const freeState = this.state === S.IDLE || this.state === S.WALK || this.state === S.CROUCH;
      const ready = ${mode === 0 ? 'false && ' : ''}this.guardMode === 'sway' && it.defend && freeState && !this.airborne && !this.defendPressed;
      if (ready && !this.readyPrev) { this.readyAt = this.age; this.readyFresh = this.age - this.lastBlockAt >= PERFECT_BLOCK_COOLDOWN; this.lastBlockAt = this.age; }
      this.readyPrev = ready || (this.state === S.SWAY && it.defend);
      this.swayReady = ready; this.stickSide = it.side; this.stickFwd = it.fwd;
    }`);
rep('if (this.swayBuffer > 0 && this.stam >= SWAY_COST && !this.airborne) { this.swayBuffer = 0; this.startSway(it, opp); return; }',
  'if (this.swayBuffer > 0 && !this.airborne) { this.swayBuffer = 0; this.swayAuto = false; this.readyAt = this.age; this.readyFresh = this.age - this.lastBlockAt >= PERFECT_BLOCK_COOLDOWN; this.lastBlockAt = this.age; this.stam = Math.max(0, this.stam - ' + (process.env.PRESSCOST || 0) + '); this.startSway(it, opp); return; }');
rep('    this.stam -= SWAY_COST;', '    /* no cost at the start */');
rep("if (st === S.SWAY && def.stateTicks < SWAY_IFRAME_TICKS) return { type: 'sway', att, def, mv, perfect: def.stateTicks <= PERFECT_BLOCK_TICKS };",
  `if (def.swayReady && (st === S.IDLE || st === S.WALK || st === S.CROUCH)) return { type: 'sway', att, def, mv, auto: true, perfect: def.age - def.readyAt <= PERFECT_BLOCK_TICKS && def.readyFresh };
    ${mode === 2 ? "if (st === S.SWAY && def.stateTicks >= SWAY_IFRAME_TICKS && def.prevDefend) return { type: 'sway', att, def, mv, auto: true, rearm: true, perfect: false };" : ''}
    if (st === S.SWAY && def.stateTicks < SWAY_IFRAME_TICKS) return { type: 'sway', att, def, mv, perfect: def.stateTicks <= PERFECT_BLOCK_TICKS && !def.swayAuto && def.readyFresh !== false };`);
rep("else if (d.type === 'sway') this.swayHit(d, match);", "else if (d.type === 'sway') { if (d.auto && d.def.state !== S.SWAY) { d.def.swayAuto = true; d.def.startSway({ side: d.def.stickSide, fwd: d.def.stickFwd }, d.att); } else if (d.rearm) { d.def.stateTicks = 0; d.def.swayEnd = SWAY_TOTAL_TICKS; d.def.swayAuto = true; } this.swayHit(d, match); }");
rep('    const age = def.stateTicks, brk = perfect && this.comboBreak(att, def);', `    const age = def.stateTicks, brk = perfect && this.comboBreak(att, def);
    const cost = perfect ? 0 : (5 + 2 * mv.tier) * ${process.env.COSTMUL || 1};
    if (!perfect && def.stam - cost <= 0) { def.stam = 0; def.reactDur = 80; def.hitKind = 'mid'; def.setState(S.STUN); this.chipDamage(def, mv.dmg * 0.3); def.kx = att.fwdX * 2; def.kz = att.fwdZ * 2; match.addHitStop(12, att, def); Events.emit('block', { att, def, mv, perfect: false, broke: true, brk: false, age, sway: true, x: pos.x, y: pos.y, z: pos.z, dirx: att.fwdX, dirz: att.fwdZ }); return; }
    if (!perfect) def.stam -= cost;`);
rep('      case S.IDLE: case S.CROUCH: k = 1; break;', '      case S.IDLE: case S.CROUCH: k = this.swayReady ? 0.3 : 1; break;');
rep('      case S.WALK: k = 0.6; break;', '      case S.WALK: k = this.swayReady ? 0.3 : 0.6; break;');
rep('else if (isBlockState(target)) mul *= BLOCK_FACTOR;', 'else if (isBlockState(target) || this.swayReady) mul *= BLOCK_FACTOR;');
// the CPU: no perfect aim inside the cooldown
rep("s.mvType = mv ? mv.type : '';", "s.mvTier = mv ? mv.tier : 2; s.mvType = mv ? mv.type : '';");
rep('if (eta < AI_SWAY_MIN_ETA || f.stam < SWAY_COST) return null;', 'if (eta < AI_SWAY_MIN_ETA || f.stam < (5 + 2 * (snap.mvTier || 2)) * ' + (process.env.COSTMUL || 1) + ' + 1) return null;');
rep('const aim = simRng() < this.d.swayAim ? AI_SWAY_AIM_PERFECT : AI_SWAY_AIM;', 'const aimRoll = simRng() < this.d.swayAim; const aim = aimRoll && f.age - f.lastBlockAt >= PERFECT_BLOCK_COOLDOWN ? AI_SWAY_AIM_PERFECT : AI_SWAY_AIM;');
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, 'mode', mode);
