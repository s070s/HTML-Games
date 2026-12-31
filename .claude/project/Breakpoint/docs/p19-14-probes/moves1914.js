// usage: node moves1914.js [game.js=cand.js] [json]  -> the entry's move tables (markdown) from the patched game
const loadFast = require('./fast.js');
const { ev } = loadFast(process.argv[2] || 'cand.js');
const data = ev(`(() => {
  const out = [];
  for (const style of Object.keys(P1914.spec)) {
    const sp = P1914.spec[style], t = stringsFor(style, false);
    const letters = (keys) => keys.split('').join(' ');
    const plainC = moveFor(style, sp.rows[0].plainId), drow = ATTACKS[sp.delayId], plainD = moveFor(style, drow.plainId);
    const adv = (m) => frameAdvantage(m);
    const c = sp.rows.map((r) => { const a = adv(Object.assign({}, r, { startup: r.release })); return { limb: r.limb, name: r.name, dmg: r.dmg, xstam: r.xstam, release: r.release, active: r.active, recovery: r.recovery, reach: r.reach, kind: r.kind, push: r.push, hit: a.onHit, block: a.onBlock, h: r.h }; });
    const pa = adv(plainC), da = adv(drow), pda = adv(plainD);
    out.push({ style, label: MOVE_STYLE[style].label, family: MOVE_STYLE[style].family,
      charge: { at: sp.chargeAt, plain: plainC.name, plainTier: plainC.tier, plainStartup: plainC.startup, plainActive: plainC.active, plainRecovery: plainC.recovery, plainDmg: plainC.dmg, plainStam: plainC.stam, plainKind: plainC.kind, plainReach: plainC.reach, plainHit: pa.onHit, plainBlock: pa.onBlock, h: plainC.h, rows: c },
      delay: { at: sp.delayAt, plain: plainD.name, plainTier: plainD.tier, plainStartup: plainD.startup, plainDmg: plainD.dmg, plainH: plainD.h, plainHit: pda.onHit, plainBlock: pda.onBlock, limb: drow.limb, name: drow.name, tier: drow.tier, h: drow.h, startup: drow.startup, active: drow.active, recovery: drow.recovery, dmg: drow.dmg, stam: drow.stam, reach: drow.reach, kind: drow.kind, hit: da.onHit, block: da.onBlock } });
  }
  return out;
})()`);
if (process.argv[3] === 'json') { console.log(JSON.stringify(data, null, 1)); process.exit(0); }
const adv = (n) => (n > 0 ? '+' : '') + n;
const HL = { H: 'High', M: 'Mid', L: 'Low' };
console.log('**Charged attacks** (hold the last press of the string; the plain move is what a tap plays; levels count 12 and 30 ticks from the set tick)');
console.log('');
console.log('| Style | Hold | Plain move (tap) | Charged move (limb) | Level 1 (hold 12) | Level 2 (hold 30) |');
console.log('|---|---|---|---|---|---|');
for (const d of data) {
  const c = d.charge, l1 = c.rows[0], l2 = c.rows[1];
  console.log(`| ${d.label} | ${c.at.split('').join(' ')} | ${c.plain} (${HL[c.h]}, ${c.plainStartup}/${c.plainActive}/${c.plainRecovery}, ${c.plainDmg} dmg, ${c.plainStam} stam, ${c.plainKind}) | **${l1.name}** (${l1.limb}) | ${l1.release}/${l1.active}/${l1.recovery}, ${l1.dmg} dmg, +${l1.xstam} stam, reach ${l1.reach}, hit ${adv(l1.hit)} / block ${adv(l1.block)} | ${l2.release}/${l2.active}/${l2.recovery}, ${l2.dmg} dmg, +${l2.xstam} stam, reach ${l2.reach}, ${l2.kind}, hit ${adv(l2.hit)} / block ${adv(l2.block)} |`);
}
console.log('');
console.log('**Delayed strings** (the last press, made after the fighter has stood still for 10 ticks with the stick let go, while the string is open; the plain step is what a quicker press plays)');
console.log('');
console.log('| Style | String | Plain step (quick press) | Delayed move | Data | Hit / block |');
console.log('|---|---|---|---|---|---|');
for (const d of data) {
  const x = d.delay;
  console.log(`| ${d.label} | ${x.at.split('').join(' ')} | ${x.plain} (${HL[x.plainH]}, t${x.plainTier}, ${x.plainStartup} start, ${x.plainDmg} dmg, hit ${adv(x.plainHit)} / block ${adv(x.plainBlock)}) | **${x.name}** | ${HL[x.h]}, ${x.limb}, t${x.tier}, ${x.startup}/${x.active}/${x.recovery}, ${x.dmg} dmg, ${x.stam} stam, reach ${x.reach}, ${x.kind} | hit ${adv(x.hit)} / block ${adv(x.block)} |`);
}
