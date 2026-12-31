// usage: MODE=<base|inbound|near|b> [EDIT=1] node s1run.js [only]
// Builds a scratch copy of the worktree's game folder with a Sway prototype and runs tools/run-tests.js --only "<only>" (default "Sway pose") there. The repo is only read.
//   base    : no change (reference)
//   inbound : a press starts the sway only when a foe's strike is within 11 ticks of going active (strikeInbound); EDIT=1 also applies the clearance test's late-lead edit
//   near    : a press starts the sway only when a foe is within 2.7 m
//   b       : the decided rule: the press always sways, no cost at the press, 5 + 2 x tier per strike dodged
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const SRC = 'C:/Users/GS/Desktop/Dev/HG-p18-61/Beat Em Up';
const mode = process.env.MODE || 'base';
const dir = path.join(process.env.TEMP, 'claude', 'bp-p1861', 's1dir-' + mode);
fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
let html = fs.readFileSync(path.join(SRC, 'breakpoint.html'), 'utf8');
const rep = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('not exactly once: ' + a.slice(0, 70)); return s.replace(a, () => b); };
const TAP = 'if (this.swayBuffer > 0 && this.stam >= SWAY_COST && !this.airborne) { this.swayBuffer = 0; this.startSway(it, opp); return; }';
const MOM = '  // Momentum for damage that landed (strike';
if (mode === 'inbound') {
  html = rep(html, TAP, 'if (this.swayBuffer > 0 && !this.airborne && Combat.strikeInbound(this, match)) { this.swayBuffer = 0; this.startSway(it, opp); return; }');
  html = rep(html, MOM, '  strikeInbound(f, match) { for (const g of match.fighters) { if (!g.alive || g.team === f.team || g.state !== S.ATTACK || !g.move || g.move.type !== "strike") continue; const tick = g.moveTick + (g.index > f.index ? 1 : 0); if (tick > g.mStartup + g.mActive || g.mStartup + 1 - tick > 11) continue; if (Math.hypot(g.x - f.x, g.z - f.z) <= g.move.reach * g.stats.reach + 1.0) return true; } return false; },\r\n' + MOM);
} else if (mode === 'near') {
  html = rep(html, TAP, 'if (this.swayBuffer > 0 && !this.airborne && Combat.foeNear(this, match)) { this.swayBuffer = 0; this.startSway(it, opp); return; }');
  html = rep(html, MOM, '  foeNear(f, match) { for (const g of match.fighters) if (g.alive && g.team !== f.team && Math.hypot(g.x - f.x, g.z - f.z) <= 2.7) return true; return false; },\r\n' + MOM);
} else if (mode === 'b') {
  html = rep(html, TAP, 'if (this.swayBuffer > 0 && !this.airborne) { this.swayBuffer = 0; this.startSway(it, opp); return; }');
  html = rep(html, '    this.stam -= SWAY_COST;', '    /* no cost at the start */');
  html = rep(html, '    const age = def.stateTicks, brk = perfect && this.comboBreak(att, def);', '    const age = def.stateTicks, brk = perfect && this.comboBreak(att, def);\r\n    if (!perfect) def.stam = Math.max(0, def.stam - (5 + 2 * mv.tier));');
}
fs.writeFileSync(path.join(dir, 'breakpoint.html'), html);
let tests = fs.readFileSync(path.join(SRC, 'breakpoint-tests.js'), 'utf8');
if (process.env.EDIT) tests = rep(tests, 'swayPoseTrials(styleId, mv, [0, 1, -1], [0, SWAY_IFRAME_TICKS - 1])', 'swayPoseTrials(styleId, mv, [0, 1, -1], [0, Math.min(SWAY_IFRAME_TICKS - 1, mv.startup)])');
fs.writeFileSync(path.join(dir, 'breakpoint-tests.js'), tests);
for (const f of ['run-tests.js', 'affected-tests.js']) fs.copyFileSync(path.join(SRC, 'tools', f), path.join(dir, 'tools', f));
const only = process.argv[2] || 'Sway pose';
const r = spawnSync('node', [path.join(dir, 'tools/run-tests.js'), '--only', only], { env: Object.assign({}, process.env, { BREAKPOINT_DIR: dir }), encoding: 'utf8', maxBuffer: 1 << 26, timeout: 1500000 });
const out = (r.stdout || '') + (r.stderr || '');
console.log('MODE', mode, 'EDIT', !!process.env.EDIT, 'only', only, 'exit', r.status);
console.log(out.split('\n').filter((l) => /^(PASS|FAIL|slowest)/.test(l)).map((l) => l.slice(0, 260)).join('\n'));
