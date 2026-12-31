// P19-14 candidate move spec (the decision's numbers). Used by mk1914.js (injects it into a scratch copy of the game extract) and tables1914.js (prints the entry's tables).
// charge: hold the last press of the string `at` (the style's own plain move stands there); delay: a pause (the last press made after the fighter has stood still PFREE ticks, string still open) at the string `at` plays this move instead.
// l2: what the full charge does beyond damage: 'knockdown' | 'stagger' (more push) | 'launch'
// limb: the limb of the new rows (LA / RA hands, LL / RL legs: lead limbs are quicker and hit softer, rear limbs slower and harder; the pose reads it); where it is left out the plain row's limb is used
// delay numbers are overrides of the plain row at `at`: h = height, tier, s = startup, a = active, r = recovery, d = damage, plus optional reach, width, push, hitstun, kind. Review rule (P19-14 review, item 12): damage per tick of the whole move never above the plain step's.
module.exports = {
  boxer:     { charge: { at: 'PPP', name: 'Sunday Punch', l2: 'knockdown' },               delay: { at: 'PP', name: 'Check Hook', h: 'M', tier: 2, s: 7, a: 3, r: 15, d: 7, reach: 1.25, width: 0.7 } },
  kickboxer: { charge: { at: 'PPK', name: 'Cannon Teep', l2: 'knockdown' },                delay: { at: 'PK', name: 'Rhythm Kick', h: 'H', tier: 2, s: 8, a: 3, r: 15, d: 8, reach: 1.45, width: 0.4, limb: 'LL' } },
  karateka:  { charge: { at: 'PPK', name: 'Kime Thrust Kick', l2: 'knockdown' },           delay: { at: 'PK', name: 'Ura Mawashi Kick', h: 'H', tier: 2, s: 9, a: 3, r: 16, d: 8, reach: 1.45, width: 0.9, limb: 'RL' } },
  wrestler:  { charge: { at: 'PK', name: 'Spear', l2: 'knockdown' },                       delay: { at: 'PP', name: 'Duck-Under', h: 'L', tier: 3, s: 10, a: 4, r: 24, d: 10, kind: 'knockdown', reach: 1.3, width: 0.6, limb: 'LL' } },
  judoka:    { charge: { at: 'PP', name: 'Osoto Drive', l2: 'knockdown' },                 delay: { at: 'PK', name: 'Sleeve Drag', h: 'H', tier: 3, s: 11, a: 3, r: 22, d: 10, reach: 1.3, width: 0.4, push: 0.2, limb: 'LA' } },
  brawler:   { charge: { at: 'PPP', name: 'Sledge Right', l2: 'knockdown' },               delay: { at: 'PP', name: 'Sucker Punch', h: 'M', tier: 2, s: 7, a: 3, r: 15, d: 7, reach: 1.2, width: 0.5 } },
  capoeira:  { charge: { at: 'KKP', name: 'Meia-Lua de Compasso', l2: 'knockdown', limb: 'RL' }, delay: { at: 'PK', name: 'Rabo de Arraia', h: 'L', tier: 2, s: 9, a: 4, r: 19, d: 10, hs: 22, bs: 14, reach: 1.5, width: 0.9, limb: 'LL' } },
  wingchun:  { charge: { at: 'PPK', name: 'Pressing Thrust Kick', l2: 'stagger' },         delay: { at: 'PP', name: 'Lap Sau Palm', h: 'M', tier: 2, s: 6, a: 3, r: 14, d: 6.5, reach: 1.3, width: 0.4, limb: 'LA' } },
  muaythai:  { charge: { at: 'KPP', name: 'Khao Dot Knee', l2: 'launch', limb: 'RL' },      delay: { at: 'PP', name: 'Spinning Elbow', h: 'M', tier: 2, s: 8, a: 3, r: 16, d: 7.5, reach: 1.15, width: 0.5 } },
  taekwondo: { charge: { at: 'KKP', name: 'Hook Heel Kick', l2: 'knockdown', limb: 'RL' },   delay: { at: 'PK', name: 'Bandal Chagi', h: 'M', tier: 2, s: 9, a: 3, r: 17, d: 8, reach: 1.5, width: 0.8 } },
  sambo:     { charge: { at: 'PPK', name: 'Crushing Boot', l2: 'knockdown' },               delay: { at: 'PP', name: 'Lapel Smash', h: 'M', tier: 2, s: 7, a: 3, r: 15, d: 7, reach: 1.3, width: 0.5, limb: 'LA' } },
  bjj:       { charge: { at: 'PK', name: 'Hip-Bump Drive', l2: 'knockdown' },               delay: { at: 'PP', name: 'Collar Drag', h: 'H', tier: 3, s: 10, a: 3, r: 20, d: 10, reach: 1.3, width: 0.4, limb: 'LA' } },
  hapkido:   { charge: { at: 'PPP', name: 'Double Palm Smash', l2: 'knockdown' },           delay: { at: 'PP', name: 'Back-Hand Whip', h: 'M', tier: 2, s: 7, a: 3, r: 15, d: 7, reach: 1.2, width: 0.6 } },
  kali:      { charge: { at: 'PPK', name: 'Cross-Body Redonda', l2: 'knockdown' },         delay: { at: 'PP', name: 'Abanico', h: 'M', tier: 2, s: 7, a: 3, r: 14, d: 6.5, reach: 1.35, width: 0.8 } },
  kravmaga:  { charge: { at: 'PPP', name: 'Hammer Slam', l2: 'knockdown' },                delay: { at: 'PP', name: 'Palm Heel Strike', h: 'H', tier: 2, s: 6, a: 3, r: 14, d: 6.5, reach: 1.25, width: 0.4 } },
  mma:       { charge: { at: 'PPK', name: 'Piston Kick', l2: 'knockdown' },                 delay: { at: 'PK', name: 'Switch Knee', h: 'M', tier: 2, s: 9, a: 3, r: 17, d: 7.5, reach: 1.2, width: 0.5, limb: 'RL' } },
};
