# Engine decision - Xhema (2026-12-09)

**Decision (owner, 2026-12-09): HTML/CSS + TypeScript, wrapped as native Android and iOS apps by Capacitor. Android first, iOS later.**

## Comparison for this game

| Criterion | HTML/TS + Capacitor | Godot 4 + GDScript |
|---|---|---|
| Fit for the game (3 belts, ~30-80 moving 2D parts, tweens, particles) | Canvas 2D or WebGL is ample | Ample; built-in tweens, particles, animation editor |
| Runtime speed | WebView; fine for 2D casual, weakest on low-end Android | Native; best on low-end devices |
| Iteration speed | Instant in a desktop browser, hot reload | Fast in the editor; device export slower |
| Owner's existing skills and tools | Matches: no-library HTML/WebGL games, Node and Playwright tests | New toolchain; Godot is not installed |
| Automated testing | Vitest for rules, Playwright for the web build | GUT or gdUnit4; headless runs possible, fewer tools |
| Agent reliability | High (TS has the most training data, type checks) | Lower (GDScript 3 vs 4 syntax confusion) |
| Store billing (IAP) | cordova-plugin-purchase works in Capacitor for Google Play and the App Store; free | Google Play Billing plugin is official; iOS StoreKit plugins are community-maintained |
| Rewarded ads | Capacitor AdMob plugins available | Community plugins |
| App size | Small web bundle + WebView shell | Larger (engine runtime inside the app) |
| Extra outlet | The same build runs on the web (itch.io, portals) for testing and marketing | Web export exists, heavier |
| iOS builds | Need macOS + Xcode | Need macOS + Xcode |

## Why HTML/TS + Capacitor
1. Same language and test tooling as the owner's other games; nothing new to learn or install for daily work.
2. Rules and economy code is pure TypeScript, unit-tested in Node, deterministic with a seeded RNG.
3. Free, mature billing plugin for both stores.
4. Browser iteration and a free web build for play-testing with friends.

## Accepted risks and mitigations
- WebView frame rate on low-end Android: 2D canvas, object pools, capped particles, a quality setting; measure on a real low-end phone early (P2).
- Platform plugins (billing, ads, haptics) only work on a device: each sits behind an interface with a mock, so the game and its tests run in a browser.

## Costs and owner-only steps (later)
- Android SDK, JDK and Android Studio installs on this PC (asked first, at P0/P8).
- Google Play developer account (one-time fee) and an upload signing key: owner.
- Apple developer program (yearly fee) and a Mac or cloud Mac for iOS: owner, later.
