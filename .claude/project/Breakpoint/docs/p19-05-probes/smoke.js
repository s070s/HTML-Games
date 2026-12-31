(() => {
  /* Smoke check of P19-05 (record, tune nothing): Hard, KAI against KAI, seeds 6001.. (the P19-01 seeds), the level ARENA_ORDER[seed % 8], evenDamage, 60 s rounds, best of 3.
     cell 'duel': the whole room, a plain fight; cell 'stress': the foe starts 0.8 m from a wall in every round (the wall turns with the round), the other fighter 1.6 m in front. */
  const CELL = globalThis.SMOKE_CELL || 'duel', FROM = globalThis.SMOKE_FROM || 6001, COUNT = globalThis.SMOKE_COUNT || 200;
  const totals = { fights: 0, seat0: 0, decided: 0, ticks: 0, damage: 0, splats: 0, splatSlam: 0, followHits: 0, followDmg: 0, airThrows: 0, airDmg: 0, presses: 0, launches: 0, wallSlams: 0, fightsWithSplat: 0, fightsWithAir: 0, maxSplatsInFight: 0, heldMove: 0, pinTicks: 0, grabbedPinned: 0, pinnedKo: 0 };
  const origEnv = Combat.envDamage;
  let lastEnv = 0;
  Combat.envDamage = function (f, dmg, match) { const before = f.hp; origEnv.call(this, f, dmg, match); lastEnv = before - f.hp; };
  try {
    for (let seed = FROM; seed < FROM + COUNT; seed++) {
      const fight = { splats: 0, air: 0 };
      const keep = Events.handlers; Events.handlers = {};
      let m = null;
      try {
        const arenaId = ARENA_ORDER[seed % ARENA_ORDER.length];
        m = new MatchSim({ mode: 'free', evenDamage: true, items: false, hazards: false, ring: false, ringOut: false, breakables: true, zones: true, playerId: 'kai', opponentId: 'kai', arenaId, difficulty: 'hard', seed, winsNeeded: 2, timer: 60, countdown: false });
        for (let i = 0; i < 2; i++) m.controllers[i] = new AIController(m.fighters[i].profile, 'hard');
        let roundNo = 0;
        const stage = () => {
          if (CELL !== 'stress') return;
          const wall = (seed + roundNo) % 4, a = m.fighters[0], d = m.fighters[1];
          const x = wall === 0 ? Arena.sx1 - 0.8 : wall === 1 ? Arena.sx0 + 0.8 : 0, z = wall === 2 ? Arena.sz1 - 0.8 : wall === 3 ? Arena.sz0 + 0.8 : 0, dx = wall === 0 ? -1 : wall === 1 ? 1 : 0, dz = wall === 2 ? -1 : wall === 3 ? 1 : 0;
          d.x = d.prevX = x; d.z = d.prevZ = z; a.x = a.prevX = x + dx * 1.6; a.z = a.prevZ = z + dz * 1.6;
          a.yaw = a.prevYaw = Math.atan2(-dx, -dz); d.yaw = d.prevYaw = Math.atan2(dx, dz);
        };
        let dmgAll = 0;
        Events.on('hit', (e) => { dmgAll += e.dmg; if (e.mv.kind === 'launch') totals.launches++; if (e.def.pin > 0) { totals.followHits++; totals.followDmg += e.dmg; } });
        Events.on('throw', (e) => { dmgAll += e.dmg; if (e.air) { totals.airThrows++; totals.airDmg += e.dmg; fight.air++; } });
        Events.on('wallSlam', (e) => { totals.wallSlams++; if (e.splat) { fight.splats++; totals.splats++; totals.splatSlam += lastEnv; } });
        Events.on('attackStart', (e) => { if (e.mv.type === 'grab' && e.f.chainCount > 0) totals.presses++; });
        const lost = [0, 0];
        stage();
        const pinHome = [null, null];
        while (m.phase !== 'matchEnd' && m.tick < 60 * 60 * 6) {
          const before = [m.fighters[0].hp, m.fighters[1].hp], pinnedBefore = m.fighters.map((f) => f.pin > 0);
          m.step();
          if (m.phase === 'waiting') { roundNo++; m.startRound(); stage(); pinHome[0] = pinHome[1] = null; continue; }
          for (let i = 0; i < 2; i++) {
            lost[i] += Math.max(0, before[i] - m.fighters[i].hp);
            const f = m.fighters[i];
            if (pinnedBefore[i] && f.pin > 0) { totals.pinTicks++; if (!pinHome[i]) pinHome[i] = [f.x, f.z]; totals.heldMove = Math.max(totals.heldMove, Math.hypot(f.x - pinHome[i][0], f.z - pinHome[i][1])); }
            if (!(f.pin > 0)) pinHome[i] = null;
            if (pinnedBefore[i] && !f.alive) totals.pinnedKo++;
          }
        }
        totals.fights++;
        if (m.matchOver) { totals.decided++; if (m.matchWinner === 0) totals.seat0++; }
        totals.ticks += m.matchTicks;
        totals.damage += lost[0] + lost[1];
        if (fight.splats) totals.fightsWithSplat++;
        if (fight.air) totals.fightsWithAir++;
        totals.maxSplatsInFight = Math.max(totals.maxSplatsInFight, fight.splats);
      } finally { if (m) m.dispose(); Events.handlers = keep; }
    }
  } finally { Combat.envDamage = origEnv; }
  const f = totals.fights, per = (x) => +(x / f).toFixed(3);
  const splatDamage = totals.splatSlam + totals.followDmg;
  return JSON.stringify({
    cell: CELL, seeds: [FROM, FROM + COUNT - 1], fights: f, seat0Share: +(100 * totals.seat0 / Math.max(1, totals.decided)).toFixed(1), meanSeconds: +(totals.ticks / 60 / f).toFixed(1),
    wallSlamsPerFight: per(totals.wallSlams), splatsPerFight: per(totals.splats), fightsWithSplat: +(100 * totals.fightsWithSplat / f).toFixed(1), maxSplatsInOneFight: totals.maxSplatsInFight,
    followUpHitsPerSplat: totals.splats ? +(totals.followHits / totals.splats).toFixed(2) : 0, followUpDamagePerSplat: totals.splats ? +(totals.followDmg / totals.splats).toFixed(2) : 0,
    splatSharePct: +(100 * splatDamage / totals.damage).toFixed(2), launchesPerFight: per(totals.launches),
    airPressesPerFight: per(totals.presses), airThrowsPerFight: per(totals.airThrows), fightsWithAirThrow: +(100 * totals.fightsWithAir / f).toFixed(1), airSharePct: +(100 * totals.airDmg / totals.damage).toFixed(2),
    pinTicks: totals.pinTicks, largestMoveWhilePinnedM: +totals.heldMove.toFixed(3), pinnedKnockouts: totals.pinnedKo,
  });
})()
