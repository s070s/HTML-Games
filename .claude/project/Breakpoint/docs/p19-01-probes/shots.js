// BP-P19-01 AC-007 mock-up: the zone-strain readout drawn into a scratch copy of the game page (never the repo), headless system Chrome.
// usage: node shots.js   -> shots/<name>.png and shots/overlap.json
// Readout under test: three tiles H B L plus the effect word, shown only above 30 of 60 and only for the own fighter and the lock-on target:
//   1v1: in each fighter's bar column, in the pip row that is already there (the round-win pips; the row is reserved and empty in Training and a brawl);
//   a brawl's lock-on target (no bar column of its own): its name tag.
// Name tags are kept under the HUD's lower edge (UI.popHudBottom(), the rule the damage pops already follow).
process.env.TEMP = process.env.TMP = 'C:/Users/GS/AppData/Local/Temp/claude/browser-profiles';
const { createRequire } = require('module');
const fs = require('fs');
const path = require('path');
const req = createRequire('C:/Users/GS/AppData/Local/npm-cache/_npx/9833c18b2d85bc59/node_modules/');
const { chromium } = req('playwright-core');
const pageUrl = 'file:///' + path.join(__dirname, 'breakpoint-mock.html').split(path.sep).join('/');
const outDir = path.join(__dirname, 'shots');
fs.mkdirSync(outDir, { recursive: true });

const MOCK_CSS = `
.zp{display:inline-flex;gap:2px;margin-left:.45em;vertical-align:middle;letter-spacing:0}
.zp u{display:inline-block;width:1.15em;text-align:center;font-size:.7em;line-height:1.25;font-weight:800;text-decoration:none;border:1px solid rgba(255,255,255,.7);background:linear-gradient(to top,var(--zc,#ffb347) calc(var(--z,0)*100%),rgba(0,0,0,.55) 0)}
.zp u.hot{--zc:#ff6a3d}
.hs.r .pips .zp{margin-right:1em}
`;
const MOCK_JS = String.raw`
(() => {
  const bp = window.__bp, UI = bp.UI;
  window.__strain = { 0: [34, 52, 12], 1: [47, 31, 0] }; // own fighter: body near full; the foe / lock-on target: head high
  window.__status = { 0: 'WINDED', 1: 'DIZZY' };
  const tiles = (z) => { const tile = (letter, v) => '<u class="' + (v > 45 ? 'hot' : '') + '" style="--z:' + Math.max(0, Math.min(1, (v - 30) / 30)).toFixed(2) + '">' + letter + '</u>'; return '<span class="zp">' + tile('H', z[0]) + tile('B', z[1]) + tile('L', z[2]) + '</span>'; };
  const readout = (i) => { const z = window.__strain[i]; return z && Math.max(...z) > 30 ? tiles(z) : ''; };
  const oldText = UI.setText;
  UI.setText = function (key, el, text) {
    const r = oldText.call(this, key, el, text);
    const side = key === 'pips1' ? 0 : key === 'pips2' ? 1 : -1;
    if (side >= 0 && window.__mock && !el.querySelector('.zp') && !(window.__scene === 'brawl' && side === 1)) el.insertAdjacentHTML(side === 0 ? 'beforeend' : 'afterbegin', readout(side));
    return r;
  };
  const oldHtml = UI.setHtml;
  UI.setHtml = function (key, el, html) {
    if (window.__mock && (key === 'tag0' || key === 'tag1')) html += '<i>' + window.__status[+key.slice(3)] + '</i>' + (window.__scene === 'brawl' && key === 'tag1' ? tiles(window.__strain[1]) : '');
    return oldHtml.call(this, key, el, html);
  };
  const oldTransform = UI.setTransform;
  UI.setTransform = function (key, el, value) {
    if (window.__mock && /^tagpos/.test(key)) {
      const m = /translate\((-?\d+)px,(-?\d+)px\)/.exec(value);
      if (m) { const floor = this.popHudBottom() + (el.offsetHeight || 22); value = 'translate(' + m[1] + 'px,' + Math.max(+m[2], floor) + 'px) translate(-50%,-100%)'; }
    }
    return oldTransform.call(this, key, el, value);
  };
})();
`;

async function shoot(browser, width, height, name, opts) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(pageUrl);
    await page.waitForFunction(() => window.__bp && window.__bp.Game, null, { timeout: 30000 });
    await page.evaluate(() => { try { window.BREAKPOINT.skipIntro(); } catch (e) { /* no intro running */ } });
    await page.waitForTimeout(1500);
    await page.evaluate(MOCK_JS);
    await page.addStyleTag({ content: MOCK_CSS });
    await page.evaluate(([mock, brawl]) => {
      window.__mock = mock; window.__scene = brawl ? 'brawl' : 'free';
      const { Game } = window.__bp;
      Game.go('CHARSEL'); Game.go('ARENASEL'); // the menu path of the real flow (MENU to COUNTDOWN directly is an illegal transition)
      Game.beginMatch(brawl
        ? { mode: 'brawl', playerId: 'kai', enemies: 3, arenaId: 'warehouse', difficulty: 'hard', winsNeeded: 1, timer: 0, countdown: false }
        : { mode: 'free', playerId: 'kai', opponentId: 'mara', arenaId: 'warehouse', difficulty: 'hard', winsNeeded: 2, timer: 60, countdown: false, sides: true, startSide: 1 });
      setInterval(() => { const m = Game.match; if (m && m.fighters[0] && m.fighters[1]) m.fighters[0].lockOn = m.fighters[1]; }, 50);
    }, [opts.mock, opts.brawl]);
    const samples = [];
    for (let k = 0; k < 24; k++) {
      await page.waitForTimeout(250);
      await page.evaluate(() => { const card = document.querySelector('#onboard'); if (card) card.hidden = true; }); // the first-fight Controls card is not part of the readout
      samples.push(await page.evaluate(() => {
        const glyphs = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
        const box = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
        const visible = (el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
        const items = [];
        const add = (sel, how) => document.querySelectorAll(sel).forEach((el) => { if (visible(el)) { const b = how(el); if (b.r - b.x > 0 && b.b - b.y > 0) items.push({ sel, ...b }); } });
        add('#hud .hs .bar', box);
        for (const sel of ['#hud .hs .hname', '#hud .hs .pips', '#hud .hs .hitem', '#timer', '#roundlbl', '#modeinfo', '#party', '#combo', '#combo2']) add(sel, glyphs);
        add('#pauseBtn', box);
        const touch = [], touchNamed = []; document.querySelectorAll('#touch button, #touch > div > div, #touch [id], #touch .tb').forEach((el) => { if (visible(el)) { touch.push(box(el)); touchNamed.push({ id: el.textContent.trim().slice(0, 8) || el.id || el.className, ...box(el) }); } });
        const tags = [...document.querySelectorAll('#tags .tag')].filter((el) => el.style.display !== 'none' && visible(el)).map((el) => ({ txt: el.textContent, hasZp: !!el.querySelector('.zp'), ...box(el) }));
        const zps = [...document.querySelectorAll('#hud .hs .pips .zp')].filter(visible).map((el) => ({ side: el.closest('.hs').classList.contains('r') ? 'right' : 'left', ...box(el), zw: ''}));
        const over = (a, b) => Math.min(a.r, b.r) - Math.max(a.x, b.x) > 0 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 0;
        const hits = [], rowHits = [], touchHits = [];
        for (const t of tags) {
          for (const b of items) if (over(t, b)) hits.push({ tag: t.txt, with: b.sel, ox: Math.round(Math.min(t.r, b.r) - Math.max(t.x, b.x)), oy: Math.round(Math.min(t.b, b.b) - Math.max(t.y, b.y)) });
          for (const b of touch) if (over(t, b)) touchHits.push(t.txt);
        }
        for (const z of zps) for (const b of items) if (!(b.sel === '#hud .hs .pips') && over(z, b)) rowHits.push({ zp: z.side, with: b.sel });
        for (const z of zps) for (const b of touchNamed) if (over(z, b)) rowHits.push({ zp: z.side, with: 'touch ' + b.id });
        const nearPause = touchNamed.filter((b) => (b.r - b.x < 60 && b.y < 200 && b.r > window.innerWidth - 80)).map((b) => ({ id: b.id, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), b: Math.round(b.b) }));
        const pauseEl = document.querySelector('#pauseBtn'), pause = pauseEl && visible(pauseEl) ? box(pauseEl) : null;
        return { nearPause, pause, tags: tags.map((t) => ({ txt: t.txt.slice(0, 18), zp: t.hasZp, top: Math.round(t.y), bottom: Math.round(t.b), left: Math.round(t.x), right: Math.round(t.r) })), zps: zps.map((z) => ({ side: z.side, x: Math.round(z.x), r: Math.round(z.r), y: Math.round(z.y), b: Math.round(z.b), word: z.zw })), hits, rowHits, touchHits: touchHits.length };
      }));
    }
    await page.screenshot({ path: path.join(outDir, name) });
    const last = samples[samples.length - 1];
    const bad = samples.filter((s) => s.hits.length || s.rowHits.length);
    return {
      shot: name, size: width + 'x' + height, scene: opts.brawl ? 'brawl, 3 enemies' : 'free fight 1v1',
      readout: opts.mock ? (opts.brawl ? 'own: tiles in the pip row of the bar column; lock-on target: tiles and word in its name tag; name tags kept under the HUD' : 'both: tiles in the pip row of each bar column (the right ones 1em in from the win pips, clear of the round pause button), the effect word in each name tag status; name tags kept under the HUD') : 'none (control: the game as it is)',
      samples: samples.length, samplesWithRowReadout: samples.filter((s) => s.zps.length).length, samplesWithTagReadout: samples.filter((s) => s.tags.some((t) => t.zp)).length,
      samplesWithAnyOverlap: bad.length, firstOverlaps: bad.length ? { tagHits: bad[0].hits.slice(0, 3), rowHits: bad[0].rowHits.slice(0, 3) } : null,
      touchTopRight: last.nearPause, pauseButton: last.pause ? { x: Math.round(last.pause.x), y: Math.round(last.pause.y), r: Math.round(last.pause.r), b: Math.round(last.pause.b) } : null, samplesTagOverTouchButton: samples.filter((s) => s.touchHits > 0).length, lastRowReadout: last.zps, lastTags: last.tags, errors,
    };
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const results = [];
  try {
    for (const [w, h] of [[390, 844], [844, 390]]) {
      if (process.env.ONLY === 'free') { results.push(await shoot(browser, w, h, 'readout-free-' + w + 'x' + h + '.png', { mock: true, brawl: false })); continue; }
      results.push(await shoot(browser, w, h, 'readout-free-' + w + 'x' + h + '.png', { mock: true, brawl: false }));
      results.push(await shoot(browser, w, h, 'readout-brawl-' + w + 'x' + h + '.png', { mock: true, brawl: true }));
      results.push(await shoot(browser, w, h, 'control-free-' + w + 'x' + h + '.png', { mock: false, brawl: false }));
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(outDir, 'overlap.json'), JSON.stringify(results, null, 1));
  for (const r of results) console.log(r.shot, '| row readout', r.samplesWithRowReadout + '/' + r.samples, 'tag readout', r.samplesWithTagReadout + '/' + r.samples, '| samples with any overlap', r.samplesWithAnyOverlap, JSON.stringify(r.firstOverlaps), '| tag over touch button', r.samplesTagOverTouchButton, '| errors', r.errors.length);
})().catch((e) => { console.error(e); process.exit(1); });
