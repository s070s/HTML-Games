(() => {
  /* Smoke check of P19-05: Block versus Sway duels and the four pairings (P19-13 sgrid.js setup): SimRunner.run, Hard, the default CPU in both seats, Warehouse, even damage, 60 s rounds, best of 3.
     SMOKE_CELL = 'bvs' (KAI Block against KAIS Sway, both seats; SMOKE_COUNT seeds a seat) or 'pairs' (Block mirror, Block against Sway, Sway against Block, Sway mirror; SMOKE_COUNT seeds each). KAIS = KAI's body with the Sway. */
  if (!ROSTER_BY_ID.kai_sway) ROSTER_BY_ID.kai_sway = Object.assign({}, ROSTER_BY_ID.kai, { id: 'kai_sway', name: 'KAIS', defense: 'sway' });
  const CELL = globalThis.SMOKE_CELL || 'bvs', FROM = globalThis.SMOKE_FROM || 1, COUNT = globalThis.SMOKE_COUNT || 300;
  const PAIRS = CELL === 'bvs' ? [['kai', 'kai_sway'], ['kai_sway', 'kai']] : [['kai', 'kai'], ['kai', 'kai_sway'], ['kai_sway', 'kai'], ['kai_sway', 'kai_sway']];
  const T = { fights: 0, seat0: 0, decided: 0, blockWins: 0, blockFights: 0, seconds: 0, launches: 0, airHitsProxy: 0, presses: 0, airThrows: 0, airDmg: 0, dmg: 0, dBlock: 0, dSway: 0, cells: [] };
  for (const [a, b] of PAIRS) {
    const cell = { a, b, fights: 0, seat0: 0, blockWins: 0, blockFights: 0 };
    for (let seed = FROM; seed < FROM + COUNT; seed++) {
      const listeners = {};
      listeners.hit = (e) => { T.dmg += e.dmg; if (e.mv.kind === 'launch') T.launches++; };
      listeners.throw = (e) => { T.dmg += e.dmg; if (e.air) { T.airThrows++; T.airDmg += e.dmg; } };
      listeners.attackStart = (e) => { if (e.mv.type === 'grab' && e.f.chainCount > 0) T.presses++; };
      listeners.block = (e) => { if (e.broke) return; if (e.sway) T.dSway++; else T.dBlock++; };
      const keep = Events.handlers; Events.handlers = {};
      let r;
      try { r = SimRunner.run({ seed, playerId: a, opponentId: b, difficulty: 'hard', listeners }); } finally { Events.handlers = keep; }
      if (r.error) throw new Error(r.error);
      T.fights++; cell.fights++; T.seconds += r.seconds;
      if (r.winner === 0 || r.winner === 1) {
        T.decided++; if (r.winner === 0) { T.seat0++; cell.seat0++; }
        if (a !== b) { const blockSeat = a === 'kai' ? 0 : 1; T.blockFights++; cell.blockFights++; if (r.winner === blockSeat) { T.blockWins++; cell.blockWins++; } }
      } else if (a !== b) { T.blockFights++; cell.blockFights++; }
    }
    T.cells.push(cell);
  }
  const f = T.fights, pct = (x, y) => (y > 0 ? +(100 * x / y).toFixed(1) : 0);
  return JSON.stringify({
    cell: CELL, seedsEachCell: [FROM, FROM + COUNT - 1], fights: f, blockWinSharePct: pct(T.blockWins, T.blockFights), blocksAmongDefencesPct: pct(T.dBlock, T.dBlock + T.dSway), seat0Pct: pct(T.seat0, T.decided),
    meanSeconds: +(T.seconds / f).toFixed(1), launchesPerFight: +(T.launches / f).toFixed(3), airPressesPerFight: +(T.presses / f).toFixed(3), airThrowsPerFight: +(T.airThrows / f).toFixed(3), airSharePct: pct(T.airDmg, T.dmg),
    cells: T.cells.map((c) => ({ seat0: c.a + ' v ' + c.b, fights: c.fights, seat0Wins: c.seat0, blockWins: c.blockFights ? c.blockWins : null })),
  });
})()
