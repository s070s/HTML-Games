// usage: node mkmock.js "<worktree>/Beat Em Up/breakpoint.html" mock/breakpoint-mock.html
// A scratch copy of the game page that hands its internals to the page as window.__bp (the AC-007 mock-up reads and wraps them). The repo file is only read.
const fs = require('fs');
const [source, target] = process.argv.slice(2);
let html = fs.readFileSync(source, 'utf8');
const anchor = 'window.BREAKPOINT = {';
if (html.split(anchor).length !== 2) throw new Error('anchor not found exactly once');
html = html.replace(anchor, () => 'window.__bp = { Game, UI, Settings, Progress, S, clamp, AIController, Match };\n' + anchor);
fs.writeFileSync(target, html);
console.log('wrote', target, html.length);
