# Blipkit, Jambun, ???, Dino and your own pet

Four 3D virtual pets in one place, for phones, tablets and computers. They run in the browser, with nothing to install, and are made for children from about 3 to 6: no reading needed, big buttons, nothing to lose.

## Play

### 🐾 [Open the game](https://oldfieldadamg.github.io/blipkit/)

Pick who is playing, then pick a pet. Every player has their own Blipkit, their own Jambun, their own ??? and a pet they made themselves, so several children can share one device.

Every pet brings one present a day. What is inside goes onto the treasure shelf on the start page: 36 little things to find. On New Year's Eve, New Year's Day and the Fourth of July there is a rocket button in every game, for fireworks.

| Pet | |
|---|---|
| [![Blipkit](art/blip.webp)](https://oldfieldadamg.github.io/blipkit/) | **Blipkit**, a chubby fox-kit with a glowing pixel face who lives on a floating island. Stroke it, feed it, throw toys, teach it tricks and dress it up. Four games (bowling, treasure hunt, fishing and flying) and fourteen hidden surprises: tap things and see |
| [![Jambun and her kitties in their strawberry garden](screens/jambun-play.jpg)](https://oldfieldadamg.github.io/blipkit/) | **Jambun**, a plush strawberry cat to pet, squish, feed and dress up. Hatch kittens from berries and play as any of them, watch her wash, cuddle, carry and tickle them (or ask for it with a picture button), build and decorate their houses, and make ice cream, cookies, cupcakes and shakes in the Berry Parlour. Fly the strawberry balloon to Wobble Island or to Yum-Yum Grove |
| ![The lab pet](art/duck.webp) | **???**, a little duck made of floating pieces who lives in a lab. It eats berries, computer chips and lightning, and travels through the cables into the machines. The gamepad button has ten games: catching sparks, putting its pieces back together, playing a song, hide and seek, hopping about inside the big screen, mending the wires, drawing with light, a dance floor, a flight through a cable and mixing colors. Nobody can lose them, and there is nothing to read. Twelve surprises are hidden in the lab. It has no name until you give it one |
| ![The dino in its garage](art/dino.webp) | **Dino**, a mechanical baby T. rex on two wheels who lives in a garage. Drag the gears into its belly to wake it up: the gears are its band, every kind sounds different. The radio on the shelf plays a song when it is tapped, and every drive has another tune. Swap wheels on the lift, bolt on a turbo or a supercharger with rainbow flames, repaint it, oil a squeaky wheel, pump up a flat tire, wash off the mud and choose its juice. Then build a test track from five pieces (hills, ramps, puddles, loops and more) and drive it, with moon and stars in the evening. New parts come with hearts. It cannot be put together wrong, and nobody can crash |
| ![A painted egg](art/mine.webp) | **Your own pet.** Paint the egg, tap it until it hatches, and then make the pet that comes out: 14 colors, 10 patterns, ears, tail, wings, eyes, nose and voice, or roll the dice. It lives in a hollow tree with a garden, a kitchen, a bathroom and a bedroom. Plant seeds and harvest them, cook magic soup with silly effects, have a foam bath, brush the goblins off its teeth, use the potty, put it to bed, measure how tall it has grown. Blipkit, Jambun, ??? and the pets made by brothers and sisters come to visit |

**The treasure chest on the start page** opens one shelf for everything a player has found: the daily presents and the hidden surprises of Blipkit's island and the lab. Tap a shadow, and that pet helps to look for it.

**To take a photo of a pet in your own room:** tap **…** and then the camera. Drag the pet to move it, pinch to change its size, tap it for a new pose. Photos stay on the device; nothing is uploaded.

**To put it on a phone or tablet like an app:** open the link, then use the browser's **Add to Home Screen**. The **For grown-ups** card shows the steps. **For a trip without internet:** open it from the Home Screen once while you are online. Everything saves by itself.

**To have the same pets on every phone and tablet:** open **For grown-ups** and make a family code. On the other device, scan the picture with its camera, or type the code in. There are no accounts or passwords: anyone with the code can play with those pets.

## Run it locally

There is no build step. Serve the folder and open the address it prints:

    python3 -m http.server

## Files

| Folder | What is in it |
|---|---|
| top level | The start page (`index.html`, `hub.js`, `hub.css`, `pals.js` for the players and their saves, `still.js` against page zoom and accidental exits) and Blipkit: `blip.html`, `main.js`, `world.js`, `pet.js`, `brain.js`, `items.js`, `audio.js`, `fun.js` (the games), `eggs.js` (the hidden surprises). `pics.js` (the pictures on the buttons, ready-made by `tools/pics.cjs`). `folk.js` has Blipkit and Jambun as little figures, for when they visit each other |
| `jambun/` | Jambun. The file names match, plus `deco.js` and `rooms.js` (furniture and rooms), `shop.js` (Berry Parlour), `style.js` (outfits), `kits.js` (kittens), `mama.js` (what Jambun and her kittens do together), `signs.js` (the pictures that say things, for children who cannot read yet), `treasure.js` (the daily present and the shelf), `isles.js`, `rides.js`, `grove.js` and `way.js` (the islands), `view.js` (the camera), `sw.js` (offline play), `sync.js` and `family.js` (family codes) and `database.rules.json` (the rules of their Firebase Realtime Database; a change only counts once it is published in the Firebase console) |
| `duck/` | ???, the lab pet (`duck.html`): `pal.js` and `toy.js` (the model), `alive.js` (how the pieces float), `lab.js` (the room), `play.js`, `sound.js`, `app.js` (`gifts.js`: one present for every heart: hats, toys and a new snack), `games.js` and `more.js` (the ten games), `eggs.js` (the hidden surprises), `life.js` (what it does when nobody asks) |
| `dino/` | The mechanical dino (`dino.html`): `rex.js` and `parts.js` (the model and everything that can be fitted), `garage.js`, `track.js` (the pieces of the test track), `game.js` (everything that can be done), `icons.js` and `pics.js` (button pictures), `sound.js`, `music.js` (eleven old tunes, played by the gears), `app.js` |
| `mine/` | The child's own pet (`mine.html`): `egg.js`, `creature.js` with `coat.js`, `parts.js` and `face.js` (the model and everything it can be made of), `home.js` (the hollow tree), `game.js` (everything that can be done there), `friends.js` (visitors), `icons.js` and `pics.js` (button pictures), `sound.js`, `app.js` |

Jambun's meows are real cats and kittens (public domain, see `jambun/sound/CREDITS.md`). Other sounds and all the models are made in code. Progress is saved in the browser on each device, and online too when a family code is used.
