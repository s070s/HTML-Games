(() => {
  const EV = ['hit', 'block', 'throw', 'throwStart', 'knockdown', 'clinch', 'tackle', 'sway', 'sidestep', 'escape', 'submission', 'submissionEnd', 'fall', 'ko', 'roundStart', 'roundEnd', 'matchEnd'];
  const FIGHTS = globalThis.FP_FIGHTS || [
    { seed: 5, playerId: 'kai', opponentId: 'mara', arenaId: 'rooftop', difficulty: 'hard', ring: true, hazards: true, items: true },
    { seed: 6, playerId: 'kai', opponentId: 'brutus', arenaId: 'garage', difficulty: 'hard', ring: true, hazards: true, items: true },
    { seed: 7, playerId: 'yuki', opponentId: 'dmitri', arenaId: 'construction', difficulty: 'hard', ring: true, hazards: true, items: true },
    { seed: 1, playerId: 'kai', opponentId: 'mara', arenaId: 'warehouse', difficulty: 'hard' },
    { seed: 7, playerId: 'zero', opponentId: 'mara', arenaId: 'warehouse', difficulty: 'easy' },
    { seed: 3, playerId: 'kai', opponentId: 'kai', arenaId: 'pit', difficulty: 'expert' },
  ];
  const out = [];
  for (const opts of FIGHTS) {
    const lines = [], listeners = {};
    let splats = 0, presses = 0, throwsAir = 0, wallSlams = 0;
    for (const name of EV) listeners[name] = (e) => { lines.push([name, e.att && e.att.index, e.def && e.def.index, e.f && e.f.index, typeof e.dmg === 'number' ? e.dmg.toFixed(3) : '', e.winner, e.round, e.result].join(',')); if (name === 'throw' && e.air) throwsAir++; };
    listeners.wallSlam = (e) => { wallSlams++; if (e.splat) splats++; };
    listeners.attackStart = (e) => { if (e.mv.type === 'grab' && e.f.chainCount > 0) presses++; };
    const r = SimRunner.run(Object.assign({}, opts, { listeners }));
    lines.push(JSON.stringify([r.winner, r.ticks, r.rounds, r.wins, r.hpLeft]));
    out.push({ key: opts.seed + ' ' + opts.playerId + ' ' + opts.opponentId + ' ' + opts.arenaId + ' ' + opts.difficulty, hash: lines.length + ':' + fnv1a(lines.join('|')).toString(36), splats, presses, throwsAir, wallSlams, lines });
  }
  return JSON.stringify(out);
})()
