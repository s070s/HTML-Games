// Probe library, evaluated inside the game closure (ev). Defines globalThis.PL.
globalThis.PL = (() => {
  const HELPLESS = [S.HIT, S.STAGGER, S.STUN, S.CLINCH, S.THROWN, S.FALL, S.DOWN, S.KO, S.VICTORY, S.DEFEAT, S.SWAY, S.GRAPPLE, S.SUBMIT];
  const scripted = (fn) => ({ think(f, opp, match, it) { clearIntent(it); fn(it, f, opp, match); return it; }, reset() {} });
  /* The Press script: the P18-33 player script (staminaPlayer of breakpoint-tests.js) exactly. */
  const press = (seed) => {
    let state = seed * 7 + 1, lastPress = -99, pressNo = 0, blockMove = -1, blockUntil = 0, resting = false, lowGuard = false;
    const rand = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
    const fn = (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) return;
      let nearest = 99;
      for (const g of match.fighters) {
        if (!g.alive || g.team === f.team) continue;
        nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z));
        const seen = g.state === S.ATTACK && g.move && g.move.type === 'strike' && g.moveId !== blockMove && g.moveTick <= g.mStartup;
        if (!seen || Math.hypot(g.x - f.x, g.z - f.z) > g.move.reach * g.stats.reach + 0.9) continue;
        blockMove = g.moveId;
        if (rand() < 0.65) { blockUntil = match.tick + g.mStartup + g.mActive + 3 - g.moveTick; lowGuard = g.move.h === 'L'; }
      }
      if (match.tick < blockUntil && f.state !== S.ATTACK) { it.defend = true; it.crouch = lowGuard; return; }
      if (f.lowStamina) resting = true; else if (f.stam >= f.maxStam * 0.55) resting = false;
      if (resting) { if (nearest < 2.6) it.fwd = -0.7; return; }
      if (nearest > 1.6) { it.fwd = 1; it.run = nearest > 4.5 && f.stam > 20; return; }
      if (f.lock === 0 && match.tick - lastPress >= 20) { lastPress = match.tick; if (pressNo++ % 4 < 2) it.punch = true; else it.kick = true; }
    };
    fn.until = () => blockUntil;
    return fn;
  };
  /* Sway-Press: the Press script on a Sway body that keeps Defend down through its own sway while the guard window it opened is still running (a human holds the button; the plain Press script lets go on every helpless tick and so taps again). */
  const swpress = (seed) => { const base = press(seed); return (it, f, opp, match) => { if (f.alive && f.state === S.SWAY && match.tick < base.until()) it.defend = true; base(it, f, opp, match); }; };
  /* The Mash script: walks (runs beyond 4.5 m with more than 20 stamina) towards the nearest foe, and while a foe is within 1.6 m presses Punch on tick 0, Kick on tick 6, Punch on tick 12 ... of its own clock
     (alternating, one press every 6 ticks, even while locked or recovering), never Defend, never Crouch, never rests. Helpless states do nothing. */
  /* Sway-Hold: the Press script on a Sway body that, once it has raised Defend for a strike it saw, keeps it down for 60 ticks (a second) wherever it is (not while an attack of its own is running), so the first press is a tap and the rest of the exchange is the prepared hold. */
  const swhold = (seed) => { const base = press(seed); let until = -1; return (it, f, opp, match) => { if (!f.alive) return; const wasDefend = it.defend; if (!HELPLESS.includes(f.state)) base(it, f, opp, match); if (it.defend && !wasDefend) until = match.tick + 60; if (match.tick < until && f.state !== S.ATTACK) it.defend = true; }; };
  const mash = (start) => {
    let clock = start | 0;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) return;
      let nearest = 99;
      for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); }
      if (nearest > 1.6) { it.fwd = 1; it.run = nearest > 4.5 && f.stam > 20; return; }
      if (clock % 12 === 0) it.punch = true; else if (clock % 12 === 6) it.kick = true;
      clock++;
    };
  };
  /* The Skilled script (a stress probe for the Beat, not a target): the Press script's walking and attacking, but its defence is timed: when a foe's strike is 4 ticks from going active (eta = startup + 1 - moveTick) and within reach + 0.9 m, and the fighter is not already guarding and 31 ticks have passed since its last defence start, it presses Defend (Crouch + Defend for a Low strike) and holds it until the strike is over; so every such strike meets a fresh guard 4 ticks old: a perfect block. */
  const skill = (seed) => {
    const base = press(seed);
    let guardUntil = -1, lowGuard = false, lastStart = -999, blockMove = -1;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) return;
      for (const g of match.fighters) {
        if (!g.alive || g.team === f.team || g.state !== S.ATTACK || !g.move || g.move.type !== 'strike' || g.moveId === blockMove) continue;
        const eta = g.mStartup + 1 - g.moveTick;
        if (eta > 4 || eta < 1 || Math.hypot(g.x - f.x, g.z - f.z) > g.move.reach * g.stats.reach + 0.9) continue;
        if (match.tick - lastStart < 31 || f.state === S.BLOCK_H || f.state === S.BLOCK_L) continue;
        blockMove = g.moveId; lastStart = match.tick; guardUntil = match.tick + eta + g.mActive + 2; lowGuard = g.move.h === 'L';
      }
      if (match.tick < guardUntil && f.state !== S.ATTACK) { it.defend = true; it.crouch = lowGuard; return; }
      base(it, f, opp, match);
      it.defend = false; // the base script's own random guard is replaced by the timed one
    };
  };
  if (!ROSTER_BY_ID.kai_sway) ROSTER_BY_ID.kai_sway = Object.assign({}, ROSTER_BY_ID.kai, { id: 'kai_sway', name: 'KAIS', defense: 'sway' });
  /* Hold (P18-62 probe): the Press script on a Sway body that never lets go of Defend (its own random guard is replaced by the hold): the press that starts it is a tap, the rest is the prepared hold. */
  const hold = (seed) => { const base = press(seed); return (it, f, opp, match) => { if (!f.alive) return; it.defend = true; if (HELPLESS.includes(f.state)) return; base(it, f, opp, match); it.defend = true; it.crouch = false; }; }; // the button stays down through a sway, a stun and a get-up
  /* Pulse (P19-13 probe): the Hold script that lets go of Defend for one tick whenever the prepare window has run out (f.readySpent, set only by the option A builds; on today's game it never is, so Pulse = Hold) and so re-arms at once: the best a thumb can do against a timed stance. PulseOnly: the same on the HoldOnly body. */
  const pulse = (seed) => { const base = press(seed); return (it, f, opp, match) => { if (!f.alive) return; const rearm = f.readySpent === true; it.defend = !rearm; if (HELPLESS.includes(f.state)) return; base(it, f, opp, match); it.defend = !rearm; it.crouch = false; }; };
  const pulseonly = () => { const hold = holdonly(); return (it, f, opp, match) => { hold(it, f, opp, match); if (f.alive && f.readySpent === true) it.defend = false; }; };
  /* Metro (P19-13 probe): the Hold script (metroonly: HoldOnly) that lets go of Defend for one tick every P ticks of the match clock, whatever the stance is doing: the early re-arm that a stance timer with no cooldown from the arm would allow. */
  const metro = (seed, P, only) => { const base = only ? holdonly() : hold(seed); return (it, f, opp, match) => { base(it, f, opp, match); if (f.alive && match.tick % P === 0) it.defend = false; }; };
  /* HoldOnly: stands in the foe's face (walks in to 1.6 m) and only holds Defend: how many strikes does a hold slip, at what stamina. */
  const holdonly = () => (it, f, opp, match) => { if (!f.alive) return; it.defend = true; if (HELPLESS.includes(f.state)) return; let nearest = 99; for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); } if (nearest > 1.6) it.fwd = 1; it.defend = true; };
  /* String: the Press script's walking, guarding and resting, but its attacks are a three-press string (Punch, Punch, Kick, 6 ticks apart: every step cancels the one before) every 90 ticks (string46: every 46 ticks, which is back to back: the string itself lasts about 50), the way the Coach teaches a combo. */
  const string = (seed, gap) => {
    const base = press(seed); let lastStart = -99, left = 0, lastPress = -99, n = 0;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) return;
      base(it, f, opp, match);
      it.punch = false; it.kick = false;
      let nearest = 99; for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); }
      if (it.defend || f.lowStamina || nearest > 1.6) { left = 0; return; }
      if (left === 0 && match.tick - lastStart >= gap) { left = 3; lastStart = match.tick; n = 0; lastPress = -99; }
      if (left > 0 && match.tick - lastPress >= 6) { if (n === 2) it.kick = true; else it.punch = true; n++; left--; lastPress = match.tick; }
    };
  };

  /* P19-14 probe scripts. strhold: the String script (Punch, Punch, Kick 6 ticks apart every 90 ticks) whose last press is held down: until the charge has run `hold` ticks (a blind charger: it never looks at the foe), at most 70 ticks.
     strpause: Punch, then Kick after a pause of `wait` match ticks (inside the pause window when the Punch connected), every 90 ticks. */
  const strhold = (seed, gap, hold) => {
    const base = press(seed); let lastStart = -99, left = 0, lastPress = -99, n = 0, heldFrom = -999;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) { if (f.state !== S.ATTACK) heldFrom = -999; return; }
      base(it, f, opp, match);
      it.punch = false; it.kick = false;
      if (match.tick - heldFrom < 70 && f.state === S.ATTACK && !(f.charging && f.chargeTicks >= hold)) it.kickHeld = true;
      let nearest = 99; for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); }
      if (it.defend || f.lowStamina || nearest > 1.6) { left = 0; return; }
      if (left === 0 && match.tick - lastStart >= gap) { left = 3; lastStart = match.tick; n = 0; lastPress = -99; }
      if (left > 0 && match.tick - lastPress >= 6) { if (n === 2) { it.kick = true; it.kickHeld = true; heldFrom = match.tick; } else it.punch = true; n++; left--; lastPress = match.tick; }
    };
  };
  const strpause = (seed, gap, wait) => {
    const base = press(seed); let lastStart = -99, step = 0, lastPress = -99;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) return;
      base(it, f, opp, match);
      it.punch = false; it.kick = false;
      let nearest = 99; for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); }
      if (it.defend || f.lowStamina || nearest > 1.6) { step = 0; return; }
      if (step === 0 && match.tick - lastStart >= gap) { step = 1; lastStart = match.tick; lastPress = -99; }
      if (step === 1 && match.tick - lastPress >= 6) { it.punch = true; step = 2; lastPress = match.tick; }
      else if (step === 2 && match.tick - lastPress >= wait) { it.kick = true; step = 0; lastPress = match.tick; }
    };
  };

  /* P19-14 review probes. mashhold: the Mash script that also holds every button from its press until that button's next press (always down after the first press of each).
     smart: the Press script that, when a foe within 1.6 m is not in a strike, starts the string Punch Punch Kick, holds the Kick to level 2 (a guard-breaking strike), and cancels the charge with a Defend press as soon as the foe starts a strike that reaches it: what a person who reads the foe would do. */
  const mashhold = () => { const m = mash(); let pd = false, kd = false; return (it, f, opp, match) => { m(it, f, opp, match); if (it.punch) pd = true; if (it.kick) kd = true; if (pd) it.punchHeld = true; if (kd) it.kickHeld = true; }; };
  const smart = (seed) => {
    const base = press(seed); let left = 0, lastStart = -99, lastPress = -99, n = 0, heldFrom = -999;
    return (it, f, opp, match) => {
      if (!f.alive || HELPLESS.includes(f.state)) { left = 0; if (f.state !== S.ATTACK) heldFrom = -999; return; }
      base(it, f, opp, match);
      let g = null, dist = 99;
      for (const o of match.fighters) { if (!o.alive || o.team === f.team) continue; const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < dist) { dist = d; g = o; } }
      const incoming = !!g && g.state === S.ATTACK && !!g.move && g.move.type === 'strike' && g.moveTick <= g.mStartup + 1 && dist <= g.move.reach * g.stats.reach + 0.9;
      if (f.charging || (f.state === S.ATTACK && match.tick - heldFrom < 70)) {
        it.punch = false; it.kick = false;
        if (f.charging && incoming) { it.defend = true; heldFrom = -999; return; }
        if (!(f.charging && f.chargeTicks >= 32)) it.kickHeld = true;
        return;
      }
      const guarding = !!g && g.state !== S.ATTACK && dist <= 1.6; // the foe is not in a strike: a guard, a sway, a walk
      if (left === 0 && guarding && !f.lowStamina && match.tick - lastStart >= 60) { left = 3; lastStart = match.tick; n = 0; lastPress = -99; }
      if (left > 0) {
        it.punch = false; it.kick = false;
        if (match.tick - lastPress >= 6) { if (n === 2) { it.kick = true; it.kickHeld = true; heldFrom = match.tick; } else it.punch = true; n++; left--; lastPress = match.tick; }
      }
    };
  };
  /* P19-19 probe scripts, both built on the Press script (its walking, resting, random guard and its 20-tick press rhythm P P K K):
     holdall: every press is held until its charge has run `level` ticks (a blind charger of every strike: it never reads the foe), at most 80 ticks, let go when the fighter leaves its attack.
     smartall: holds a press only while the foe is not in a strike that reaches it, and cancels a charge with a Defend press the moment the foe starts one: a careful person who charges everything. */
  const nearestFoe = (f, match) => { let g = null, dist = 99; for (const o of match.fighters) { if (!o.alive || o.team === f.team) continue; const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < dist) { dist = d; g = o; } } return { g, dist }; };
  const holdall = (seed, level) => {
    const base = press(seed); let hb = null, from = -999;
    return (it, f, opp, match) => {
      if (!f.alive) { hb = null; return; }
      base(it, f, opp, match);
      if (it.punch) { hb = 'punch'; from = match.tick; } else if (it.kick) { hb = 'kick'; from = match.tick; }
      if (hb && match.tick - from < 80 && (f.state === S.ATTACK || it.punch || it.kick)) { if (!(f.charging && f.chargeTicks >= level)) it[hb + 'Held'] = true; } else hb = null;
    };
  };
  /* rot scripts (2026-12-26): the Press script's walking, resting and guard, but its presses walk through the six three-press strings (PPP PPK PKP KPP KKP KKK) one after the other, a new string whenever the last one is over, so that every standing position is played. mode 0 taps, 1 holds every press to `level` whatever the foe does, 2 holds only while no strike comes and cancels on one (as smartall). */
  const ROT = ['PPP', 'PPK', 'PKP', 'KPP', 'KKP', 'KKK'];
  const rot = (seed, mode, level) => {
    const base = press(seed); let n = seed % 6, hb = null, from = -999, lastPress = -99;
    return (it, f, opp, match) => {
      if (!f.alive) { hb = null; return; }
      base(it, f, opp, match);
      const near = nearestFoe(f, match), g = near.g;
      const live = f.stringKeys !== '' && f.stringKeys.length < f.maxSteps && f.moveConnected && match.tick - lastPress <= 44;
      if (!it.punch && !it.kick && live && f.alive && !HELPLESS.includes(f.state) && !it.defend && !f.charging && !f.buffer && match.tick - lastPress >= 12 && near.dist <= 1.8 && !f.lowStamina) it.punch = true; // the next step inside the string window
      if (it.punch || it.kick) {
        const at = live ? f.stringKeys.length : 0;
        if (!at) n++;
        const key = ROT[n % 6][at]; it.punch = key === 'P'; it.kick = key === 'K'; lastPress = match.tick;
        hb = it.punch ? 'punch' : 'kick'; from = match.tick;
      }
      if (!mode) return;
      const incoming = !!g && g.state === S.ATTACK && !!g.move && g.move.type === 'strike' && g.moveTick <= g.mStartup + 1 && near.dist <= g.move.reach * g.stats.reach + 0.9;
      if (mode === 2) { if (f.charging && incoming) { it.defend = true; it.punch = it.kick = false; hb = null; return; } if (incoming && !f.charging) { hb = null; return; } }
      if (hb && match.tick - from < 80 && (f.state === S.ATTACK || it.punch || it.kick)) { if (!(f.charging && f.chargeTicks >= level)) it[hb + 'Held'] = true; } else hb = null;
    };
  };
  /* tap script: a base script (Press or Mash) whose every press is also held for `len` ticks (the press tick and the len - 1 after it), len 1 to 8: a tap of the measured length on any device. */
  const tapped = (base, len) => { let pf = -99, kf = -99; return (it, f, opp, match) => { base(it, f, opp, match); if (it.punch) pf = match.tick; if (it.kick) kf = match.tick; if (match.tick - pf < len) it.punchHeld = true; if (match.tick - kf < len) it.kickHeld = true; }; };
  const smartall = (seed, level) => {
    const base = press(seed); let hb = null, from = -999;
    return (it, f, opp, match) => {
      if (!f.alive) { hb = null; return; }
      base(it, f, opp, match);
      const { g, dist } = nearestFoe(f, match);
      const incoming = !!g && g.state === S.ATTACK && !!g.move && g.move.type === 'strike' && g.moveTick <= g.mStartup + 1 && dist <= g.move.reach * g.stats.reach + 0.9;
      if (it.punch) { hb = 'punch'; from = match.tick; } else if (it.kick) { hb = 'kick'; from = match.tick; }
      if (f.charging && incoming) { it.defend = true; it.punch = it.kick = false; hb = null; return; }
      if (incoming && !f.charging) { hb = null; return; }
      if (hb && match.tick - from < 80 && (f.state === S.ATTACK || it.punch || it.kick)) { if (!(f.charging && f.chargeTicks >= level)) it[hb + 'Held'] = true; } else hb = null;
    };
  };
  /* P19-16 band counters: 0 Fresh (50 % and over), 1 Winded, 2 Tired, 3 Spent (above 0), 4 Empty (0). Index 0 of each pair is fighter 0, index 1 every other fighter of the other team (fighter-ticks). */
  const bandOf = (f) => { const r = f.stam / f.maxStam; return f.stam <= 0.001 ? 4 : r >= 0.5 ? 0 : r >= 0.25 ? 1 : r >= 0.1 ? 2 : 3; };
  const mk = (cfg) => {
    const base = { countdown: false, difficulty: cfg.difficulty, seed: cfg.seed, evenDamage: false, arenaId: 'warehouse' };
    if (cfg.enemies) return new MatchSim(Object.assign(base, { mode: 'brawl', enemies: cfg.enemies, timer: 0 }, cfg.extra));
    return new MatchSim(Object.assign(base, { mode: 'free', playerId: cfg.player || 'kai', opponentId: cfg.foe || 'mara', winsNeeded: 2, timer: 60 }, cfg.extra));
  };
  /* One fight with fighter 0 played by a script ('press', 'mash') or the AI at the same level ('ai'). Returns the tallies of the player over the ticks it is up with a foe alive. */
  const fight = (cfg) => {
    const saved = Events.handlers; Events.handlers = {};
    const m = mk(cfg);
    const out = { fight: 0, low: 0, empty: 0, exh: 0, dmg: 0, hits: 0, taken: 0, presses: 0, boosts: [0, 0, 0, 0, 0, 0, 0, 0], perfBlock: [0, 0], perfSway: [0, 0], blocks: [0, 0], plainBlockHits: 0, sways: 0, brokenGuard: 0, ticks: 0, spent: { attack: 0, block: 0, sway: 0, run: 0, other: 0 }, firstLow: -1, firstEmpty: -1, stamSum: 0, tickEvents: {} };
    let ev = { atk: 0, blk: 0, sway: 0 };
    out.bt = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; out.bdealt = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; out.btaken = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; out.bhits = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; out.stumbles = 0; out.emptyMoves = 0;
    out.dBlock = [0, 0]; out.dSway = [0, 0]; out.dBroke = [0, 0]; out.dAuto = [0, 0]; out.dPerf = [0, 0]; out.hitTaken2 = [0, 0];
    globalThis.__inc = {}; out.chg = [0, 0, 0, 0]; out.chgRel = [[0, 0, 0], [0, 0, 0]]; out.delayed = [0, 0]; out.chgHit = [[0, 0], [0, 0]]; out.chgDmg = [0, 0]; out.delHit = [0, 0]; out.delDmg = [0, 0]; out.cancel = [0, 0];
    try {
      Events.on('hit', (e) => { if (e.att === m.fighters[0]) { out.dmg += e.dmg; out.hits++; } if (e.def === m.fighters[0]) { out.taken += e.dmg; out.hitsTaken = (out.hitsTaken | 0) + 1; } });
      Events.on('hit', (e) => { if (e.def.index < 2) out.hitTaken2[e.def.index]++; const ai = e.att === m.fighters[0] ? 0 : e.att.team !== m.fighters[0].team ? 1 : -1; if (ai >= 0) { const b = bandOf(e.att); out.bdealt[ai][b] += e.dmg; out.bhits[ai][b]++; } const di = e.def === m.fighters[0] ? 0 : e.def.team !== m.fighters[0].team ? 1 : -1; if (di >= 0) out.btaken[di][bandOf(e.def)] += e.dmg; });
      Events.on('attackStart', (e) => { if (e.f.exhaustedMove && (e.f === m.fighters[0])) out.emptyMoves++; });
      Events.on('block', (e) => { const i = e.def.index; if (i > 1) return; if (e.broke) { out.dBroke[i]++; return; } if (e.sway) { out.dSway[i]++; if (e.auto) out.dAuto[i]++; } else out.dBlock[i]++; if (e.perfect) out.dPerf[i]++; });
      Events.on('chargeStart', (e) => { out.chg[e.f.index < 2 ? e.f.index : 1]++; });
      Events.on('chargeRelease', (e) => { out.chgRel[e.f.index < 2 ? e.f.index : 1][e.level]++; });
      Events.on('chargeCancel', (e) => { out.cancel[e.f.index < 2 ? e.f.index : 1]++; });
      out.pos = {}; Events.on('attackStart', (e) => { if (e.f === m.fighters[0] && e.f.stringKeys) out.pos[e.f.stringKeys] = (out.pos[e.f.stringKeys] | 0) + 1; });
      Events.on('attackStart', (e) => { if (e.mv.delayed) out.delayed[e.f.index < 2 ? e.f.index : 1]++; });
      Events.on('hit', (e) => { const i = e.att.index < 2 ? e.att.index : 1; if (e.mv.charged) { out.chgHit[i][e.mv.charged - 1]++; out.chgDmg[i] += e.dmg; } if (e.mv.delayed) { out.delHit[i]++; out.delDmg[i] += e.dmg; } });
      Events.on('boostStart', (e) => { out.boosts[e.f.index]++; });
      Events.on('attackStart', (e) => { if (e.f === m.fighters[0]) { ev.atk += e.mv.stam; out.presses++; } });
      Events.on('block', (e) => { const i = e.def.index; if (i > 1) return; if (e.sway) { if (e.perfect) out.perfSway[i]++; } else { out.blocks[i]++; if (e.perfect) out.perfBlock[i]++; if (e.broke) out.brokenGuard++; } if (i === 0) ev.blk++; });
      Events.on('block', (e) => { if (e.sway && e.def === m.fighters[0]) { out.swayAll = (out.swayAll | 0) + 1; if (e.broke) out.swayBroke = (out.swayBroke | 0) + 1; } if (e.def === m.fighters[0] && !e.sway && e.broke) out.guardBroke = (out.guardBroke | 0) + 1; });
      Events.on('sway', (e) => { if (e.f === m.fighters[0]) { ev.sway++; out.sways++; } });
      if (cfg.script === 'press') m.controllers[0] = scripted(press(cfg.seed));
      else if (cfg.script === 'mash') m.controllers[0] = scripted(mash());
      else if (cfg.script === 'skill') m.controllers[0] = scripted(skill(cfg.seed));
      else if (cfg.script === 'hold') m.controllers[0] = scripted(hold(cfg.seed));
      else if (/^metro(only)?[0-9]+$/.test(cfg.script)) { const mm = /^metro(only)?([0-9]+)$/.exec(cfg.script); m.controllers[0] = scripted(metro(cfg.seed, +mm[2], !!mm[1])); }
      else if (cfg.script === 'pulse') m.controllers[0] = scripted(pulse(cfg.seed));
      else if (cfg.script === 'pulseonly') m.controllers[0] = scripted(pulseonly());
      else if (cfg.script === 'holdonly') m.controllers[0] = scripted(holdonly());
      else if (cfg.script === 'string') m.controllers[0] = scripted(string(cfg.seed, 90));
      else if (cfg.script === 'string46') m.controllers[0] = scripted(string(cfg.seed, 46));
      else if (cfg.script === 'chg1') m.controllers[0] = scripted(strhold(cfg.seed, 90, 14));
      else if (cfg.script === 'chg2') m.controllers[0] = scripted(strhold(cfg.seed, 90, 32));
      else if (cfg.script === 'pause') m.controllers[0] = scripted(strpause(cfg.seed, 90, 30));
      else if (/^tap(mash|press)[0-9]+$/.test(cfg.script)) { const mm = /^tap(mash|press)([0-9]+)$/.exec(cfg.script); m.controllers[0] = scripted(tapped(mm[1] === 'mash' ? mash() : press(cfg.seed), +mm[2])); }
      else if (cfg.script === 'holdall') m.controllers[0] = scripted(holdall(cfg.seed, 32));
      else if (cfg.script === 'holdall1') m.controllers[0] = scripted(holdall(cfg.seed, 14));
      else if (cfg.script === 'smartall1') m.controllers[0] = scripted(smartall(cfg.seed, 14));
      else if (cfg.script === 'smartall') m.controllers[0] = scripted(smartall(cfg.seed, 32));
      else if (/^rot[01234]$/.test(cfg.script)) { const n = +cfg.script[3]; m.controllers[0] = scripted(rot(cfg.seed, n > 2 ? n - 2 : n, n > 2 ? 14 : 32)); } // rot3 = rot1 and rot4 = rot2 with a release at level 1
      else if (cfg.script === 'mashhold') m.controllers[0] = scripted(mashhold());
      else if (cfg.script === 'smart') m.controllers[0] = scripted(smart(cfg.seed));
      else if (cfg.script === 'swpress') m.controllers[0] = scripted(swpress(cfg.seed));
      else if (cfg.script === 'swhold') m.controllers[0] = scripted(swhold(cfg.seed));
      else if (cfg.script === 'refai') m.controllers[0] = new AIController(m.fighters[0].profile, 'normal');
      if (cfg.foeScript === 'mash') m.controllers[1] = scripted(mash(cfg.seed % 12));
      else if (cfg.foeScript === 'skill') m.controllers[1] = scripted(skill(cfg.seed + 100));
      else if (cfg.foeScript === 'swhold') m.controllers[1] = scripted(swhold(cfg.seed + 100));
      else if (cfg.foeScript === 'swpress') m.controllers[1] = scripted(swpress(cfg.seed + 100));
      else if (cfg.foeScript === 'press') m.controllers[1] = scripted(press(cfg.seed + 100));
      else if (cfg.foeScript === 'hold') m.controllers[1] = scripted(hold(cfg.seed + 100));
      else if (cfg.script === 'ai') { /* default AI on both sides: fighter 0 gets an AI at the level */ m.controllers[0] = new AIController(m.fighters[0].profile, cfg.difficulty); }
      m.fighters.forEach((f, i) => { f.cpu = cfg.script === 'ai' || cfg.script === 'refai' ? true : i !== 0 && !cfg.foeScript; });
      if (cfg.setup) cfg.setup(m);
      const p = m.fighters[0];
      for (let t = 0; t < 60 * 60 * 6 && m.phase !== 'matchEnd'; t++) {
        const before = p.stam; ev = { atk: 0, blk: 0, sway: 0 };
        m.step();
        if (m.phase === 'waiting') { m.startRound(); continue; }
        if (m.phase !== 'fight' || !p.alive || !m.fighters.some((g) => g.team !== p.team && g.alive)) continue;
        out.fight++; out.stamSum += p.stam / p.maxStam;
        out.bt[0][bandOf(p)]++; for (const g of m.fighters) if (g !== p && g.team !== p.team && g.alive) out.bt[1][bandOf(g)]++;
        if (p.lowStamina) { out.low++; if (out.firstLow < 0) out.firstLow = out.fight; }
        if (p.stam <= 0.001) { out.empty++; if (out.firstEmpty < 0) out.firstEmpty = out.fight; }
        if (p.exhaust > 0 || p.exhaustedMove) out.exh++;
        const d = p.stam - before;
        if (d < 0) { const k = ev.atk ? 'attack' : ev.blk ? 'block' : ev.sway ? 'sway' : p.state === S.RUN ? 'run' : 'other'; out.spent[k] -= d; }
      }
      out.ticks = m.tick; out.rounds = m.round; out.winner = m.matchOver ? m.matchWinner : -1; out.fighters = m.fighters.length;
      out.hpLeft = m.fighters.map((f) => f.hp / f.maxHp);
      out.matchTicks = m.matchTicks; out.inc = globalThis.__inc || {}; out.beatBest = m.fighters.map((f) => f.beatBest | 0);
    } finally { m.dispose(); Events.handlers = saved; }
    return out;
  };
  return { tapped, press, swpress, swhold, mash, hold, holdonly, string, strhold, strpause, mashhold, smart, scripted, fight, mk, HELPLESS };
})();
