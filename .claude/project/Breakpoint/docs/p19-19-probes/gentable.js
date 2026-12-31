// prints the per-style move table of the entry (markdown) from moves-base.json (dump.js of the unpatched game)
const data = JSON.parse(require('fs').readFileSync(__dirname + '/moves-base.json', 'utf8'));
const NAMES = { boxer: 'Boxing', kickboxer: 'Kickboxing', karateka: 'Karate', wrestler: 'Wrestling', judoka: 'Judo', brawler: 'Street Brawler', capoeira: 'Capoeira', wingchun: 'Wing Chun', muaythai: 'Muay Thai', taekwondo: 'Taekwondo', sambo: 'Sambo', bjj: 'Brazilian Jiu-Jitsu', hapkido: 'Hapkido', kali: 'Kali / Eskrima', kravmaga: 'Krav Maga', mma: 'MMA' };
const yes = (r) => r.tier >= 2 && r.startup >= 11;
const tag = (r) => r.keys + ' ' + r.name + ' ' + r.startup + (r.tier === 3 ? '' : ' t' + r.tier);
let nYes = 0, nNo = 0;
console.log('| Style | Charges (position, move, base startup; tier 2 marked t2, tier 3 unmarked; **bold** = the named charge of P19-15) | Does not charge (position, move, startup, reason: P = poke, tier 1; F = fast, tier 2 or 3 under 11) |');
console.log('|---|---|---|');
for (const e of data) {
  const ys = e.rows.filter(yes).map((r) => (r.keys === e.charge ? '**' + tag(r) + '**' : tag(r)));
  const ns = e.rows.filter((r) => !yes(r)).map((r) => tag(r) + ' ' + (r.tier === 1 ? 'P' : 'F'));
  nYes += ys.length; nNo += ns.length;
  console.log('| ' + NAMES[e.style] + ' (' + ys.length + ' of ' + e.rows.length + ') | ' + ys.join('; ') + ' | ' + ns.join('; ') + ' |');
}
console.log('\nTOTAL charge', nYes, 'no', nNo);
