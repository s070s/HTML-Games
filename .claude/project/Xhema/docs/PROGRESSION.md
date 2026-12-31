# Progression, economy and IAP - Xhema (locked 2026-12-09)

Status: **locked** from the questionnaire (sections J, K, L, M) and SPEC.md. Numbers are starting values kept in `src/data/economy.json` so tuning needs no code change. Game rules: SPEC.md section 2.

Goal: a player who opens the game always has (a) one more level they can almost beat, (b) a reward a few minutes away, (c) a long goal they care about, and (d) a reason to come back tomorrow. Payers buy speed, convenience and cosmetics; every level stays beatable for free.

## 1. Loops

| Loop | Length | What the player does | What keeps them going |
|---|---|---|---|
| Core | 2-10 s | swipe to mirror, link pipes, raise, chain | raise animation, chain counter, rising pitch, subtle shake and slow motion on long chains |
| Session | 1-3 min | one level against the clock | 1-3 stars, continue offer, results screen with filling bars |
| Meta | days | world map, 5 chapters x 20 levels, star chests, album | next chapter, a new mechanic and booster every chapter |
| Long-term | weeks | 4-week seasons, weekly events, XP levels, Endless best | season track, event prizes, album sets |

## 2. Progression
- **Map**: chapters unlock in order; a chapter unlocks when the previous chapter's level 20 is won. Levels unlock one by one.
- **Stars**: 3 per level (win, then two score thresholds); star total shown on the map.
- **Star chests**: one every 20 stars (300 stars = 15 chests over 100 levels). Contents shown before opening: 150 coins + 2 random boosters + 1 skin shard; every 3rd chest adds 5 gems.
- **XP**: XP per level = 50 + 25 per star (first win), 10 per replay; Endless gives score / 100. Level n needs 100 x n XP. Each level-up: 100 coins; every 5th: 10 gems; level 10 unlocks Mega flip; every 10th: a skin.
- **Daily streak**: day 1-7 rewards 50, 75, 100, 125, 150, 200 coins, day 7 = 10 gems + 1 booster; then repeats. One grace day per calendar week: a single missed day keeps the streak.
- **Missions**: 3 daily from a pool (for example "make 5 chains", "raise a 5-part piece", "win 2 levels with 3 stars", "use a booster"), each 75-150 coins + 20 XP; 1 weekly (for example "make 60 chains") = 15 gems + 300 coins. They reset at local midnight (daily) and Monday (weekly).
- **Album**: tile skins (sets of 6 types) and belt themes. Source: shards (5 shards = 1 skin), season track, events, shop rotation, XP milestones. A complete set gives a profile frame. Purely cosmetic.
- **Seasons**: 28-day seasons counted from a fixed start date. Free track: 30 tiers (coins, boosters, shards, 3 x 5 gems). Premium track (season pass): 30 tiers with skins, belt themes, 150 gems in total, boosters. Season XP = level XP.
- **Weekly events**: Monday to Sunday, a rotating rule twist (mirror belts, double speed, bomb rain, tiny capacity) on a short Endless run; reach 3 personal-best tiers for a cosmetic and up to 15 gems.
- **Notifications** (local only, opt-in, at most 1 per day): streak at risk (20:00 when not played that day), weekly event started, season ending in 24 h.

## 3. Currencies and resources

| Resource | Earned by | Spent on |
|---|---|---|
| Coins | levels (20 + 10 per star, first win x2), chests, missions, streak, XP | boosters, cosmetic shop rotation |
| Gems | IAP; small free trickle: streak day 7, every 3rd chest, XP every 5th, weekly mission, events, season free track | continues, premium skins, booster bundles, coin packs |
| Boosters | chests, missions, season, shop | levels (SPEC 2.10) |
| Skin shards | chests, events | skins (5 shards) |

No lives or energy: play is unlimited.

Free gem trickle is about 15-25 gems a week for an active player.

## 4. Prices (coins / gems)

| Item | Price |
|---|---|
| Hint | 150 coins |
| Slow belts | 200 coins |
| Freeze belt | 200 coins |
| Wildcard part | 250 coins |
| Undo | 250 coins |
| Mega flip | 300 coins |
| Continue (+20 s or clear 4 raised pieces) | 15 gems, then 30, 45 in the same attempt; or one rewarded ad per attempt |
| Daily shop: 4 cosmetics | 40-120 gems each, or 1,500-3,000 coins for common skins |
| Coin pack | 20 gems = 1,000 coins |

Balance rule: an active non-payer earns about one booster per 2-3 levels and can win every level without boosters (the level checker proves it); the difficulty step at chapter 3 (levels 41-60) is where boosters start to matter.

## 5. In-app purchases (first release)

| Product id | Type | Content | Price (EUR) | Where |
|---|---|---|---|---|
| gems_s | consumable | 60 gems | 0.99 | shop |
| gems_m | consumable | 350 gems | 4.99 | shop |
| gems_l | consumable | 750 gems | 9.99 | shop |
| gems_xl | consumable | 1,600 gems | 19.99 | shop |
| starter_pack | consumable, once per player | 250 gems, 3 of each booster, exclusive "Bubble Glass" tile skin | 2.99 | offered once when level 41 unlocks, 48 h timer; then in the shop until bought or 7 days pass |
| booster_bundle | consumable | 5 of each booster | 4.99 | shop, results screen after a fail |
| season_pass | consumable, unlocks the current season | premium track of the current season | 4.99 | season screen |
| no_ads_pass | non-consumable | rewarded-ad rewards granted instantly without watching | 3.99 | shop, after the 3rd ad watched |

Rules:
- Prices are the stores' nearest tiers; regional prices come from the stores.
- Restore purchases button (non-consumables) in settings and the shop.
- Purchase check on the device by the store plugin; granted items saved locally; a purchase is finished only after the items are saved.
- Optional spending reminder: the player sets a monthly amount; a notice shows before a purchase that would pass it.
- At most one offer popup per session (starter pack or season), never during a level; the continue offer after a fail is the only in-flow offer.

## 6. Ads
- Rewarded video only (AdMob): continue after a fail (once per attempt), double coins on the results screen, one free chest key a day. No interstitials, no banners.
- EU consent through Google's UMP form before any ad request; ads are never required to progress.
- Web demo: no ads, no purchases (shop shows "available in the app").

## 7. Guardrails
- No paid random rewards; random free rewards show their possible contents.
- Every level beatable without boosters or purchases.
- Honest prices and timers; no hidden close buttons, no confirm-shaming.
- Content rating PEGI 3; Play target audience 13+ (Families policy does not apply); privacy policy page on itch.io (no data collected: offline, no analytics, no backend; AdMob's data use described).

## 8. Implementation notes
- All rules in `src/meta` as pure TypeScript with injected clock and RNG; numbers in `src/data/economy.json`.
- Clock guard: a day counts once; moving the clock backwards never gives rewards twice; moving it forward more than 2 days does not advance the streak beyond one day.
- Store and ads behind interfaces with mocks; tests cover purchase, cancel, failure, restore, crash between purchase and save (re-grant on next start).
