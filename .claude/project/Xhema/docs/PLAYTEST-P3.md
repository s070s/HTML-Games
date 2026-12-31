# Xhema first playable (version 0.3.0): play-test notes

Play it on your phone or in a desktop browser: https://s070s.itch.io/xhema
On a desktop, click a tile to turn it.

## What changed since 0.2.1 (your feedback)
- **Bigger board:** 4 belts of 6 tiles instead of 3 of 7. Tiles are about 18 % bigger (63 px on a 390 px phone), and the board is about 1.6 times taller.
- **Tap to turn:** a tap turns a tile a quarter turn clockwise. Every shape except the cross changes with each tap. Swipes do nothing now.
- **Raised pieces keep their pipes:** each tile's pipes stay visible and joined inside the raised piece, with one emblem.
- **Sound:**
  - effects for turning, combining, raising and chaining (chain notes rise with each link);
  - calm major-key music;
  - a sound button on the title screen and during play, plus Music and Sound sliders in the pause menu;
  - the game goes quiet when you switch away.
- All 20 levels and Endless were re-made and re-checked for the new board and controls.

## What is in this build
- **Title screen** with Play and Endless.
- **Chapter 1, levels 1-20.**
  - Levels unlock one by one.
  - Levels 1-10 are the tutorial: each shows a one-line tip and cannot be lost to a full layer.
  - Levels 11-20 have a smaller layer; level 20 is the boss level.
- **Controls:**
  - tap a tile to turn it;
  - hold a belt to pause it;
  - the pause button is top left, the sound button next to it.
- **Results screen** with stars, score and personal best. Progress is saved in the browser.
- **Endless:**
  - 3 shields; the run ends when the layer fills with no shield left;
  - the best score shows on the title screen.

## What to try and tell me
1. **Board size:** does the 4 x 6 board feel better? The board still sits low, within thumb reach, so some space above it stays free for the time, score and goals.
2. **Turning:** does tap-to-turn feel right? Does a tap ever turn the wrong tile, or pause a belt when you meant to turn?
3. **Raised pieces:** can you read which pipes a raised piece still has open for chaining?
4. **Sound:** do the effects and the music fit? Is anything too loud or annoying after a few minutes?
5. **Difficulty:** is any level too easy or too hard? Levels should take 1-3 minutes.
6. **Endless:** a good run should last roughly 8-10 minutes. Does the pressure build in a good way?
7. **Stars:** are 2 and 3 stars reachable but not automatic?

## Rules I added (please confirm or change)
- **Stuck boards get stirred.** After 8 seconds with no combination, one random part is swapped for a new one every 2 seconds until something combines.
- **The Endless layer shrinks** from 18 to 4 cells over the first 15 minutes; otherwise chains keep it empty and a run never ends.
- **Level design:**
  - With four belts sliding past each other, pipes often link without the player doing anything. To keep wins earned, level boards use no cross pieces (crosses link on every side), and goals are set so a player who never taps almost never wins.
  - An automatic player checks every level: it must win often enough, and a player who never touches the screen must win at most 1 run in 10.
  - Stars are set from its scores: 2 stars at its median score, 3 stars at its top 20 %.

## Not in this build yet (later phases)
- **Boosters:** levels 12-20 list Hint, but there is no booster button yet.
- **Progress screens:** no world map (a simple level list instead), chests, missions or currencies.
- **Shop and ads:** no shop, purchases or ads.
- **Feel:** no vibration yet.
- **Second chances:** no continue offer after a fail, and no undo button.
- **Settings:** no settings screen (sound controls are in the pause menu).
