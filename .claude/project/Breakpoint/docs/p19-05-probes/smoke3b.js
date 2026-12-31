(() => {
  /* Smoke check of P19-05, the Arcade proxy: one person against three CPU goons (brawl mode, Hard, no clock, the level ARENA_ORDER[seed % 8]); the person is the Press script (the one of the P18-52 tests) or the AI at Hard.
     start 'normal' = the default spawn, 'wall' = the person starts 0.8 m from a wall (the wall turns with the seed) with the goons 1.6 m in front. Reports per cell what the P19-04 entry's AC-003 table reports. */
  const SCRIPT = globalThis.SMOKE_SCRIPT || 'press', START = globalThis.SMOKE_START || 'normal', FROM = globalThis.SMOKE_FROM || 1, COUNT = globalThis.SMOKE_COUNT || 40;
  const HELPLESS = [S.HIT, S.STAGGER, S.STUN, S.CLINCH, S.THROWN, S.FALL, S.DOWN, S.KO, S.VICTORY, S.DEFEAT, S.SWAY, S.GRAPPLE, S.SUBMIT];
  const mashScript = () => { let clock = 0; return (it, f, opp, match) => { if (!f.alive || HELPLESS.includes(f.state)) return; let nearest = 99; for (const g of match.fighters) { if (!g.alive || g.team === f.team) continue; nearest = Math.min(nearest, Math.hypot(g.x - f.x, g.z - f.z)); } if (nearest > 1.6) { it.fwd = 1; it.run = nearest > 4.5 && f.stam > 20; return; } if (clock % 12 === 0) it.punch = true; else if (clock % 12 === 6) it.kick = true; clock++; }; };
  const pressScript = (seed) => {
    let state = seed * 7 + 1, lastPress = -99, pressNo = 0, blockMove = -1, blockUntil = 0, resting = false, lowGuard = false;
    const rand = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
    return (it, f, opp, match) => {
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
  };
  const T = { fights: 0, won: 0, splats: 0, personSplats: 0, splatSlam: 0, followDmg: 0, personPinnedDmg: 0, personSlam: 0, personTaken: 0, totalDmg: 0, goonPinnedDmg: 0, airThrows: 0, airDmg: 0, presses: 0, pinTicks: 0 };
  const origEnv = Combat.envDamage;
  let lastEnv = 0;
  Combat.envDamage = function (f, dmg, match) { const before = f.hp; origEnv.call(this, f, dmg, match); lastEnv = before - f.hp; };
  try {
    for (let seed = FROM; seed < FROM + COUNT; seed++) {
      const keep = Events.handlers; Events.handlers = {};
      let m = null;
      try {
        m = new MatchSim({ mode: 'brawl', enemies: 3, survival: true, difficulty: 'hard', arenaId: ARENA_ORDER[seed % ARENA_ORDER.length], countdown: false, timer: 0, seed, evenDamage: false });
        const p = m.fighters[0];
        m.controllers[0] = SCRIPT === 'ai' ? new AIController(p.profile, 'hard') : selfTests.scripted(SCRIPT === 'mash' ? mashScript() : pressScript(seed));
        if (START === 'wall') {
          const wall = seed % 4, x = wall === 0 ? Arena.sx1 - 0.8 : wall === 1 ? Arena.sx0 + 0.8 : 0, z = wall === 2 ? Arena.sz1 - 0.8 : wall === 3 ? Arena.sz0 + 0.8 : 0, dx = wall === 0 ? -1 : wall === 1 ? 1 : 0, dz = wall === 2 ? -1 : wall === 3 ? 1 : 0;
          p.x = p.prevX = x; p.z = p.prevZ = z; p.yaw = p.prevYaw = Math.atan2(dx, dz);
          for (let k = 1; k <= 3; k++) { const e = m.fighters[k], px = -dz, pz = dx, o = (k - 2) * 0.9; e.x = e.prevX = x + dx * 1.6 + px * o; e.z = e.prevZ = z + dz * 1.6 + pz * o; e.yaw = e.prevYaw = Math.atan2(-dx, -dz); }
        }
        Events.on('hit', (e) => { T.totalDmg += e.dmg; if (e.def === p) T.personTaken += e.dmg; if (e.def.pin > 0) { T.followDmg += e.dmg; if (e.def === p) T.personPinnedDmg += e.dmg; else T.goonPinnedDmg += e.dmg; } });
        Events.on('throw', (e) => { T.totalDmg += e.dmg; if (e.def === p) T.personTaken += e.dmg; if (e.air) { T.airThrows++; T.airDmg += e.dmg; } });
        Events.on('wallSlam', (e) => { if (e.splat) { T.splats++; T.splatSlam += lastEnv; if (e.f === p) { T.personSplats++; T.personSlam += lastEnv; } } T.totalDmg += lastEnv; if (e.f === p) T.personTaken += lastEnv; });
        Events.on('attackStart', (e) => { if (e.mv.type === 'grab' && e.f.chainCount > 0) T.presses++; });
        let guard = 0;
        while (m.phase !== 'matchEnd' && m.tick < 60 * 60 * 5) {
          m.step();
          if (m.phase === 'waiting') { m.startRound(); continue; }
          for (const f of m.fighters) if (f.pin > 0) T.pinTicks++;
          guard++;
        }
        T.fights++;
        if (m.matchOver && m.matchWinner === 0) T.won++;
      } finally { if (m) m.dispose(); Events.handlers = keep; }
    }
  } finally { Combat.envDamage = origEnv; }
  const f = T.fights, pct = (x, y) => (y > 0 ? +(100 * x / y).toFixed(2) : 0);
  return JSON.stringify({
    script: SCRIPT, start: START, seeds: [FROM, FROM + COUNT - 1], fights: f, personWinShare: pct(T.won, f), splatsPerFight: +(T.splats / f).toFixed(2), personSplatsPerFight: +(T.personSplats / f).toFixed(2),
    splatSharePct: pct(T.splatSlam + T.followDmg, T.totalDmg), personTakenWhilePinnedPct: pct(T.personPinnedDmg, T.personTaken), personPinnedWithSlamsPct: pct(T.personPinnedDmg + T.personSlam, T.personTaken), goonDamageWhilePinnedPct: pct(T.goonPinnedDmg, T.totalDmg - T.personTaken),
    airThrowsPerFight: +(T.airThrows / f).toFixed(2), airSharePct: pct(T.airDmg, T.totalDmg), airPressesPerFight: +(T.presses / f).toFixed(2), pinTicks: T.pinTicks,
  });
})()
