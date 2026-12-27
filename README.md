# Blipkit island

A 3D virtual pet for phones and computers. Blipkit is a chubby fox-kit with a glowing pixel face who lives on a floating island. Stroke it, feed it, throw toys, teach it tricks and dress it up.

![Blipkit chasing bubbles](screens/2-bubbles.png)

- **Game:** `index.html`
- **Tech demo:** `demo/` is a showcase version with WebGPU graphics (Three.js TSL) and Rapier physics. It falls back to WebGL 2 where WebGPU is missing
- **Jambun, the strawberry kitten:** `jambun/` is a second game. A plush strawberry cat to pet, squish and dress up, with baby kitties that hatch from berries and strawberry houses to build. The meows are real cats and kittens (public domain, see `jambun/sound/CREDITS.md`). Same graphics and physics as the tech demo

  ![Jambun out for a walk with her kitties](screens/jambun-walk.png)

- **Phone check:** `check/` tests whether a device can run WebGPU and the Rapier physics engine

## Run it locally

There is no build step. Serve the folder and open the address it prints:

    python3 -m http.server

## Files

| File | What it does |
|---|---|
| `main.js` | Startup, touch controls, camera, interface, saving |
| `world.js` | Island, sky, grass, pond, hut, day and night |
| `pet.js` | Blipkit's model, pixel face and animation |
| `brain.js` | Behaviour, tricks and reactions to fruit |
| `items.js` | Fruit, toys, hats, effects and toy physics |
| `audio.js` | Sound effects and music, all synthesised |

Three.js loads from the jsDelivr CDN. Progress is saved in the browser on each device.
