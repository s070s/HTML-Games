// usage: ZP='{"kH":1.2}' node mkzone.js <in game.js (the extract of a20682a)> <out game.js>
// BP-P19-01 probe: patches the body-zone strain model (three zones, gain by move height, fire once then immunity, decay, DIZZY / WINDED / LIMP)
// into a scratch copy of the extract. Integer strain (whole points), fixed ticks, no new random draw, no Math.sin-type call. Nothing of this touches the repo.
const fs = require('fs');
const [inPath, outPath] = process.argv.slice(2);
const P = Object.assign({
  kH: 1.2, kB: 1.0, kL: 1.1,       // gain = round(damage x k) by zone (head, body, legs)
  max: 60, reset: 40,              // full strain and the value it is set to when the effect fires
  immune: 900,                     // ticks after a fire in which no effect fires for that fighter (strain is held at max - 1)
  calm: 60, every: 30, by: 1,      // decay: after `calm` ticks without a gain, `by` off every zone each `every` ticks
  dizzy: 40, dizzyWalk: 0.5,       // DIZZY ticks (counted from the first free tick), walk factor; no Block, no Sway, no run
  windTicks: 300, windRefill: 0.5, // WINDED ticks, stamina refill factor
  limpTicks: 300, limpSpeed: 0.8,  // LIMP ticks, walk factor; no run
  throwZone: 'body',               // zone a throw adds to ('' = none)
  groundZone: 'legs',              // zone a ground hit adds to ('' = none)
  bodyZone: 'body',                // zone a thrown body adds to ('' = none)
  dizzyFromHit: 0,                 // 1: DIZZY counts from the hit, not from the first free tick
  ai: 0,                           // CPU zone rule: score bonus = 1 + ai x foe strain / max for a move of that zone (0 = none; no new random draw)
  aiBlind: 0,                      // 1: the CPU does not skip its Block / Sway plan while dizzy
  rel: 1,                          // 1: gain = round(damage x 100 / the fighter's full health x k) (a share of the life bar, so the Health rule and goons keep the same rates); 0: round(damage x k)
  decayHp: 0,                      // 1: the decay interval scales with the fighter's full health (every x maxHp / 115): the Health rule then keeps the strain a share of the fight
  carry: 1,                        // 1: the immunity survives a new round (strain and effects do not)
  off: 0,                          // 1: model present but no effect ever fires (sanity: must equal the base)
}, JSON.parse(process.env.ZP || '{}'));
let s = fs.readFileSync(inPath, 'utf8');
const rep = (a, b, n = 1) => { const c = s.split(a).length - 1; if (c !== n) throw new Error('found ' + c + ' times, wanted ' + n + ': ' + a.slice(0, 90)); s = s.split(a).join(b); };

// parameters and the log (probe only)
rep('class Fighter {', `const ZP = ${JSON.stringify(P)}; globalThis.__zlog = []; globalThis.__zgain = [0, 0, 0];
class Fighter {`);
// Fighter state, cleared every round with the rest of reset()
rep("this.walkPhase = 0; this.animT = 0;", "this.zone = [0, 0, 0]; this.zoneCalm = 0; this.zoneUntil = ZP.carry ? (this.zoneUntil | 0) : 0; this.dizzy = 0; this.dizzyWait = false; this.winded = 0; this.limp = 0; this.walkPhase = 0; this.animT = 0;");
// per tick: timers, decay, and the Defend input of a dizzy fighter (before defendPressed is read)
rep('    this.tickBoost();\n    if (this.repeatTimer > 0) this.repeatTimer--;', `    this.tickBoost();
    this.tickZones(it);
    if (this.repeatTimer > 0) this.repeatTimer--;`);
rep('  getupTicks() {', `  tickZones(it) {
    if (!this.alive) return;
    if (this.dizzy > 0) this.dizzy--;
    if (this.winded > 0) this.winded--;
    if (this.limp > 0) this.limp--;
    const free = this.state === S.IDLE || this.state === S.WALK || this.state === S.RUN || this.state === S.CROUCH || this.state === S.BLOCK_H || this.state === S.BLOCK_L;
    if (this.dizzyWait && free) { this.dizzyWait = false; this.dizzy = ZP.dizzy; }
    this.zoneCalm++;
    const every = ZP.decayHp ? Math.max(1, Math.round(ZP.every * this.maxHp / 115)) : ZP.every;
    if (this.zoneCalm >= ZP.calm && (this.zoneCalm - ZP.calm) % every === 0) for (let z = 0; z < 3; z++) this.zone[z] = Math.max(0, this.zone[z] - ZP.by * 10);
    if (this.dizzy > 0) { it.defend = false; it.run = false; } // no Block, no Sway, no run
  }
  getupTicks() {`);
// speed: DIZZY and LIMP walk factors, no run
rep('    mul *= this.band.walk;\n    const fx = this.fwdX', `    mul *= this.band.walk * (this.dizzy > 0 ? ZP.dizzyWalk : 1) * (this.limp > 0 ? ZP.limpSpeed : 1);
    const fx = this.fwdX`);
rep('target = (it.run && fwd > 0.5 && this.stam > 3 && this.exhaust === 0 && !this.carrying) ? S.RUN : S.WALK;', 'target = (it.run && fwd > 0.5 && this.stam > 3 && this.exhaust === 0 && !this.carrying && this.limp === 0 && this.dizzy === 0) ? S.RUN : S.WALK;');
// WINDED: stamina refill x factor
rep('if (k > 0) k *= this.band.regen;', 'if (k > 0) k *= this.band.regen * (this.winded > 0 ? ZP.windRefill : 1);');

// the gain and the fire-once rule
rep('  comboScale(n) {', `  strain(def, zone, dmg, match) {
    const z = zone === 'head' ? 0 : zone === 'body' ? 1 : zone === 'legs' ? 2 : -1;
    if (z < 0 || def.hp <= 0 || !def.alive) return;
    const gain = Math.round(dmg * (ZP.rel ? 100 / def.maxHp : 1) * (z === 0 ? ZP.kH : z === 1 ? ZP.kB : ZP.kL) * 10); // tenths of a strain point: an integer, so the sums are exact
    globalThis.__zgain[z] += gain / 10;
    def.zoneCalm = 0;
    let v = def.zone[z] + gain;
    if (match.tick < def.zoneUntil) v = Math.min(v, ZP.max * 10 - 1); // inside the immunity a zone waits just under full
    if (v >= ZP.max * 10) {
      v = ZP.reset * 10;
      if (!ZP.off) {
        def.zoneUntil = match.tick + ZP.immune;
        if (z === 0) { if (ZP.dizzyFromHit) def.dizzy = ZP.dizzy; else def.dizzyWait = true; }
        else if (z === 1) def.winded = ZP.windTicks; else def.limp = ZP.limpTicks;
        globalThis.__zlog.push({ tick: match.tick, round: match.round, age: def.age, mt: match.matchTicks, f: def.index, zone: z, by: gain / 10 });
        Events.emit('zoneEffect', { f: def, zone: z });
      }
    }
    def.zone[z] = v;
  },
  comboScale(n) {`);
// the sites where damage lands
rep("def.hitKind = mv.h === 'H' ? 'high' : mv.h === 'L' ? 'low' : 'mid';\n    const dirx = att.fwdX, dirz = att.fwdZ;\n    const stun", "def.hitKind = mv.h === 'H' ? 'high' : mv.h === 'L' ? 'low' : 'mid';\n    this.strain(def, mv.h === 'H' ? 'head' : mv.h === 'L' ? 'legs' : 'body', dmg, match);\n    const dirx = att.fwdX, dirz = att.fwdZ;\n    const stun");
rep("def.hitKind = head || w.sp === 'crate' ? 'high' : 'mid';", "def.hitKind = head || w.sp === 'crate' ? 'high' : 'mid';\n    this.strain(def, head || w.sp === 'crate' ? 'head' : mv.h === 'L' ? 'legs' : 'body', dmg, match);");
rep("    this.momentum(att, def, dmg);\n    def.flash = 1; def.blockStun = 0; def.counterWindow = 0; def.hitKind = 'mid';", "    this.momentum(att, def, dmg);\n    if (!lying) this.strain(def, ZP.bodyZone, dmg, match);\n    def.flash = 1; def.blockStun = 0; def.counterWindow = 0; def.hitKind = 'mid';");
rep("    this.momentum(att, def, dmg);\n    def.flash = 1;\n    att.moveConnected = true;\n    const pos = this.hitPoint(att, def, mv);\n    pos.y = def.y + 0.3;", "    this.momentum(att, def, dmg);\n    this.strain(def, ZP.groundZone, dmg, match);\n    def.flash = 1;\n    att.moveConnected = true;\n    const pos = this.hitPoint(att, def, mv);\n    pos.y = def.y + 0.3;");
rep("    this.momentum(att, def, dmg);\n    match.addHitStop(5, att, def);", "    this.momentum(att, def, dmg);\n    this.strain(def, cm.id === 'elbow' ? 'head' : 'body', dmg, match);\n    match.addHitStop(5, att, def);");
rep("    this.momentum(att, def, dmg);\n    const v = this.throwVector(att, p.dir)", "    this.momentum(att, def, dmg);\n    this.strain(def, ZP.throwZone, dmg, match);\n    const v = this.throwVector(att, p.dir)");

// the CPU: no Block or Sway plan while dizzy; optional zone rule (a score bonus on the existing move choice, no new draw)
if (!P.aiBlind) rep('    const tr = this.threatResp;\n    if (tr && tr.until > this.tickNo && f.state !== S.ATTACK) {', '    if (f.dizzy > 0 && this.threatResp && (this.threatResp.kind === \'block\' || this.threatResp.kind === \'sway\')) this.threatResp = null;\n    const tr = this.threatResp;\n    if (tr && tr.until > this.tickNo && f.state !== S.ATTACK) {');
if (P.ai) rep("      sc *= AIW_WEIGHTS[moveStyleFor(f.profile)][mv.id] || 1; // the style's signature strikes", "      sc *= AIW_WEIGHTS[moveStyleFor(f.profile)][mv.id] || 1; // the style's signature strikes\n      if (opp && opp.zone) sc *= 1 + ZP.ai * opp.zone[mv.h === 'H' ? 0 : mv.h === 'L' ? 2 : 1] / (ZP.max * 10);");
fs.writeFileSync(outPath, s);
console.log('wrote', outPath, JSON.stringify(P));
