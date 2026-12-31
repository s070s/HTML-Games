// usage: node assemble.js <REFERENCE-breakpoint.md>   builds the P19-19 entry from part1..3.md and the generated tables and inserts it before "## Appendix D" (keeps the file's line endings)
const fs = require('fs');
const read = (f) => fs.readFileSync(__dirname + '/' + f, 'utf8');
let p1 = read('part1.md'), p2 = read('part2.md'), p3 = read('part3.md');
let mt = read('movetable.md'); mt = mt.replace(/\nTOTAL[^\n]*\n?$/, '').trim();
const tabOn = read('tab-on.md').trim().split('\n').filter((l, i) => i < 2 || /holdall|smartall|F[01] (press|mash|ai)|A3/.test(l)).join('\n');
p2 = p2.replace('@@MOVETABLE@@', mt).replace('@@SAMPLEROWS@@', 'Round Kick (tier 2, 11 / 4 / 19, 11 dmg, 8 stam) > level 1 13.2 dmg, +2.8 stam, reach 1.6, stun 22, break > level 2 16.5 dmg, +5.6 stam, stagger; Spinning Backfist (tier 2, 11 / 3 / 16, 8 dmg, 5.8 stam) > 9.6, +2 > 12, +4.1, stagger; Hook (tier 3, 12 / 4 / 21, 13 dmg, 10.4 stam; Sambo PPP, no named row) > 15.6, +3.6 > 19.5, +7.3, knockdown; Heavy Uppercut (tier 3 launcher, 16 / 4 / 27, 15 dmg, 13.8 stam) > 18, +4.8 > 22.5, +9.7, launch; Liver Shot (tier 3 finisher, 17 / 5 / 30, 16 dmg, 15 stam) > 17.6, +5.3 > 20, +10.5, knockdown; Heavy Round Kick (finisher, 17 / 5 / 30, 18 dmg, 15 stam) > 19.8, +5.3 > 22.5, +10.5, knockdown.');
p3 = p3.replace('@@TABON@@', tabOn);
p1 = p1.replace('(the free choices are in section 14)', '(the free choices are not written yet, section 14)').replace('### P19-19 charge every strike, decided (2026-11-15)', '### P19-19 charge every strike, decided (2026-11-15), WIP at the owner stop');
let entry = (p1 + p2 + p3).replace(/\r\n/g, '\n');
const file = process.argv[2];
const text = fs.readFileSync(file, 'utf8');
const found = [...text.matchAll(/^## Appendix D - Audit findings\r?$/gm)];
if (found.length !== 1) throw new Error('marker count ' + found.length);
const at = found[0].index;
const crlf = text.includes('\r\n');
if (crlf) entry = entry.replace(/\n/g, '\r\n');
fs.writeFileSync(file, text.slice(0, at) + entry.trimEnd() + (crlf ? '\r\n\r\n' : '\n\n') + text.slice(at));
console.log('inserted', entry.length, 'crlf', crlf);
