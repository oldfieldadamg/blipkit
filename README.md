# Blipkit and Jambun

Two 3D virtual pet games for phones, tablets and computers. They run in the browser, with nothing to install.

## Play

### 🍓 [Play Jambun, the strawberry kitten](https://oldfieldadamg.github.io/blipkit/jambun/)

[![Jambun and her kitties in their strawberry garden](screens/jambun-play.jpg)](https://oldfieldadamg.github.io/blipkit/jambun/)

A plush strawberry cat to pet, squish, feed and dress up. Hatch kittens from berries and play as any of them, build and decorate their houses, and make ice cream, cookies, cupcakes and shakes for them in the Berry Parlour. Fly the strawberry balloon to Wobble Island, which is full of slides, trampolines and other rides, or to Yum-Yum Grove, where the plants grow snacks. Zoom out to see a whole island at once, and look around wherever you like.

**To put it on a phone or tablet like an app:** open the game, tap **Add to Home Screen** on the first card and follow the steps. It then opens full screen. **For a trip without internet:** open it once from the Home Screen while you are online and wait for the tick next to "Works without internet". Everything saves by itself.

**To have the same cats on every phone and tablet:** tap **Log in** on the first card, then **Make our family code**. On the other device, scan the picture with its camera, or tap **Log in**, then **We have a code**, and type it in. There are no accounts or passwords: anyone with the code can play with those cats.

### 🦊 [Play Blipkit](https://oldfieldadamg.github.io/blipkit/)

[![Blipkit chasing bubbles](screens/2-bubbles.png)](https://oldfieldadamg.github.io/blipkit/)

A chubby fox-kit with a glowing pixel face who lives on a floating island. Stroke it, feed it, throw toys, teach it tricks and dress it up. It also works without internet once the first card shows the tick, and saves by itself.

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
| `jambun/` | Jambun. The file names match, plus `deco.js` and `rooms.js` (furniture and rooms), `shop.js` (Berry Parlour), `style.js` (outfits), `kits.js` (kittens), `isles.js`, `rides.js`, `grove.js` and `way.js` (the islands), `view.js` (the camera), `sw.js` (offline play), `sync.js` and `family.js` (family codes) and `database.rules.json` (the rules of their Firebase Realtime Database; a change only counts once it is published in the Firebase console) |
| `demo/` | The tech demo |
| `check/` | The phone check |

Jambun's meows are real cats and kittens (public domain, see `jambun/sound/CREDITS.md`). Other sounds and all the models are made in code. Three.js and Rapier load from the jsDelivr CDN. Progress is saved in the browser on each device, and online too when a family code is used.
