(() => {
  const base = JSON.parse(globalThis.BASE_HASHES_JSON);
  const out = { seeds: 0, same: 0, differ: 0, exempt: 0, differNotExempt: [], exemptSame: 0, presses: 0, splats: 0, throws: 0, pressedFirst20: 0 };
  for (let i = 0; i < 200; i++) {
    const seed = 6001 + i, lines = [], listeners = {};
    let splats = 0, presses = 0, throws = 0;
    const FE = ['hit', 'block', 'throw', 'throwStart', 'knockdown', 'clinch', 'tackle', 'sway', 'sidestep', 'escape', 'submission', 'submissionEnd', 'fall', 'ko', 'roundStart', 'roundEnd', 'matchEnd'];
    for (const name of FE) listeners[name] = (e) => { lines.push([name, e.att && e.att.index, e.def && e.def.index, e.f && e.f.index, typeof e.dmg === 'number' ? e.dmg.toFixed(3) : '', e.winner, e.round, e.result].join(',')); if (name === 'throw' && e.air) throws++; };
    listeners.wallSlam = (e) => { if (e.splat) splats++; };
    listeners.attackStart = (e) => { if (e.mv.type === 'grab' && e.f.chainCount > 0) presses++; };
    const keep = Events.handlers; Events.handlers = {};
    let r;
    try { r = SimRunner.run({ seed, playerId: 'kai', opponentId: 'kai', arenaId: ARENA_ORDER[seed % ARENA_ORDER.length], difficulty: 'hard', evenDamage: true, timer: 60, winsNeeded: 2, listeners }); } finally { Events.handlers = keep; }
    lines.push(JSON.stringify([r.winner, r.ticks, r.rounds, r.wins, r.hpLeft]));
    const hash = lines.length + ':' + fnv1a(lines.join('|')).toString(36);
    out.seeds++; out.presses += presses; out.splats += splats; out.throws += throws; if (i < 20) out.pressedFirst20 += presses;
    const same = hash === base[i];
    if (same) out.same++; else out.differ++;
    if (splats || presses) { out.exempt++; if (same) out.exemptSame++; } else if (!same) out.differNotExempt.push(seed);
  }
  return JSON.stringify(out);
})()
