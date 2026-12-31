# Cat City

You are a cat, and the city is yours to explore. Climb trees and rooftops, catch fish, sneak up on birds, chase mice, ride on cars, knock over flower pots and win six territories from the rival cats. It is free, with no ads, no accounts and no tracking.

**Play:** https://hamzeh139.github.io/cat-city/

## Install it on an iPad or iPhone

1. Open the link above in Safari.
2. Tap the Share button, then **Add to Home Screen**.
3. Open Cat City from the Home Screen once while you are online. After that it also works with no internet.

It needs iPadOS or iOS 15 or later. On Android, open the link in Chrome and choose **Install app** from the menu.

## Controls

| | Touch | Keyboard |
|---|---|---|
| Walk and run | Left thumb: push a little to sneak, all the way to run | W A S D or arrows, Shift to sneak |
| Look around | Right thumb | Drag with the mouse |
| Jump | Jump | Space |
| Catch, fight, knock things over | Paw | J |
| Meow | Meow | M |
| Run extra fast | Zoom | K |

Run into a tree to climb it.

## Change the game

There is nothing to install or build. Start a local server in this folder, then open http://localhost:8000:

```bash
python3 -m http.server 8000
```

| To change | Look in |
|---|---|
| The challenges | `js/quests.js` |
| The city, its blocks and buildings | `js/world.js` |
| Cats, hats, people and animals | `js/actors.js` |
| Speed, jumping, climbing | the first lines of `js/player.js` |
| Achievements, coins and shop prices | `js/rewards.js`, and `price` in `js/actors.js` |
| Rival cats | `js/rivals.js`, and `RIVALS` in `js/actors.js` |
| Sounds and music | `js/audio.js` |

If you add a new file, add it to the list in `sw.js` too, so it is saved for offline play. Progress is stored only on each device.

Built with [three.js](https://threejs.org) (MIT licence, in `js/vendor`).
