# Blipkit and Jambun

Two 3D virtual pet games for phones, tablets and computers. They run in the browser, with nothing to install.

## Play

### 🍓 [Play Jambun, the strawberry kitten](https://oldfieldadamg.github.io/blipkit/jambun/)

[![Jambun and her kitties in their strawberry garden](screens/jambun-play.jpg)](https://oldfieldadamg.github.io/blipkit/jambun/)

A plush strawberry cat to pet, squish, feed and dress up. Hatch kittens from berries and play as any of them, build and decorate their houses, and make ice cream, cookies, cupcakes and shakes for them in the Berry Parlour.

**To put it on a phone or tablet like an app:** open the game, tap **Add to Home Screen** on the first card and follow the steps. It then opens full screen, and works without an internet connection after the first visit.

**[Try the test release](https://oldfieldadamg.github.io/blipkit/jambun-test/):** two new islands to fly to, Wobble Island (slides, trampolines and more rides) and Yum-Yum Grove (plants that grow snacks), and a new camera that zooms out to the whole island and lets you look around. It starts from a copy of your save and keeps its own, so nothing you do there changes the main game.

### 🦊 [Play Blipkit](https://oldfieldadamg.github.io/blipkit/)

[![Blipkit chasing bubbles](screens/2-bubbles.png)](https://oldfieldadamg.github.io/blipkit/)

A chubby fox-kit with a glowing pixel face who lives on a floating island. Stroke it, feed it, throw toys, teach it tricks and dress it up.

### Also here

- [Tech demo](https://oldfieldadamg.github.io/blipkit/demo/): a showcase version of Blipkit with WebGPU graphics (Three.js TSL) and Rapier physics. It falls back to WebGL 2 where WebGPU is missing
- [Phone check](https://oldfieldadamg.github.io/blipkit/check/): tests whether a device can run WebGPU and the Rapier physics engine

## Run it locally

There is no build step. Serve the folder and open the address it prints:

    python3 -m http.server

## Files

| Folder | What is in it |
|---|---|
| top level | Blipkit: `main.js`, `world.js`, `pet.js`, `brain.js`, `items.js`, `audio.js` |
| `jambun/` | Jambun. The file names match, plus `deco.js` and `rooms.js` (furniture and rooms), `shop.js` (Berry Parlour), `style.js` (outfits), `kits.js` (kittens) and `sw.js` (offline play) |
| `jambun-test/` | Jambun's test release: a full copy of the game with the new islands and camera (`isles.js`, `rides.js`, `grove.js`, `way.js`, `view.js`) |
| `demo/` | The tech demo |
| `check/` | The phone check |

Jambun's meows are real cats and kittens (public domain, see `jambun/sound/CREDITS.md`). Other sounds and all the models are made in code. Three.js and Rapier load from the jsDelivr CDN. Progress is saved in the browser on each device.
