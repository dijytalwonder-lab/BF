# Bengaluru Mafia

A 1984 crime game on the real streets around M.G. Road, Bengaluru. Three.js, one HTML file, plus an Android wrapper.

**Play:** download `dist/play.html` and open it with a double click. No server or internet needed.

## The game

**New in 0.5.1:** daytime. The clock runs through morning, noon, sunset and night, and the weather changes between clear, cloudy and rain. The picture is drawn sharper on every device.

**In 0.5.0:** a new story. Sharath was eleven when his sister was taken after a crash on a bad road. He is twenty-four now and looks for her through five cities: snowy Himachal, Kolkata, Bombay, Bengaluru and Mangaluru. Painted scenes join the cities. Also new: realistic faces, a closer camera, the first metro in India to drive, and Jyoti Diamond Jubilee Hall with three playable films whose heroes join your characters.

**In 0.4.0:** thirty ranks with perks, a diary with goals and three tasks a day, 40 medals and hidden song cassettes; stunts and a combo meter; twelve street events and themed nights; businesses to buy, a crew to hire and a gang war; five radio stations with original music and a score that follows the action; a workshop, clothes, photo mode and taxi fares; gully cricket, carrom and seven stones; and new fighting with dodges, counters, quiet knock-outs and more weapons.

**In 0.3.0:** Mysuru, Mangaluru and Bombay with their landmarks and three chapters each, drivers who fight back when you take their car, Kannada street voices, film posters and arrows on the road.

The Bengaluru streets follow the real map. The other five cities are imagined around their real landmarks.

The old man who kept these streets is dead. Eight chapters, then free roam: collect from shops, take twelve streets from the rival gang, do six kinds of garage job, race, jump off plank ramps, sail to the islands of Ulsoor Lake, and stay out of the police's sight. You type your own name and pick one of four people.

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | move or drive | 1 to 8, hold Q | weapons, weapon wheel |
| Shift | run | R | reload |
| F | use, get in or out | G | first aid |
| Left mouse | hit or shoot | T | torch |
| Right mouse | aim | M | map (click a place to be led there) |
| Space | dodge on foot, handbrake in a car | P | pause |
| J | diary: goals, perks, tasks, medals | X | orders for your crew |
| B | radio station | V | photo mode |
| K, H twice | horn tune, meter of a taxi or auto | N | say no to a street event |

| Controller (Xbox / PlayStation) | On foot | Driving |
|---|---|---|
| Left stick, right stick | move, look | steer, look |
| RT / R2, LT / L2 | hit or shoot, aim | gas, brake and reverse |
| A / Cross | run | handbrake |
| B / Circle | crouch | horn |
| X / Square, Y / Triangle | reload, use or get in | get out |
| LB RB / L1 R1 | change weapon | |
| D-pad up, down | torch, first aid | |
| D-pad left, right | | radio (left), crew orders (right, also on foot) |
| View, Menu | map, pause | map, pause |

Plain USB pads work too. The menus can be used with the pad; only typing your name needs a keyboard.

On a phone the buttons are on the screen.

## Build

- `node build.cjs` makes `dist/play.html`. Libraries are borrowed from a neighbouring project; change the path at the top of `build.cjs` to a folder that has `three` and `esbuild`.
- Android: copy `dist/play.html` to `android/app/src/main/assets/public/index.html`, then run `gradlew assembleDebug` in `android/`.

## Adding features

Every feature is one class in its own file, listed in `src/features.js`. `src/mods.js` explains the hooks and events.

## Making music, voices and pictures with Gemini

`node tools/gemini.mjs list` shows 51 ready prompts. Put your own API key in `tools/gemini.key.txt` (Git ignores it), then `node tools/gemini.mjs make <name> --yes` and `node tools/import.cjs`. Files made by hand can be dropped into `assets-in/`. The game works without them.

## Folders

- `src/` game code, `map/` OpenStreetMap data and the script that bakes it, `anim/` movement clips and the script that fits them to the game's people, `sculpt/` makes the people and the saloon car, `scripts/` app icons, `art/` the poster painter and the voice lines.
- `tests/` opens the real page in headless Chrome and plays it by key presses: `story.cjs 0..7` (chapters; set `PAD="Xbox pad"` to play them with a made-up controller), `pad.cjs xbox|ps|usb` (controller), `fly.cjs` (crash physics), `drive.cjs` (frame times in a real drive), `jobs.cjs`, `rules.cjs`, `roads.cjs` (street plan against the raw map), `traps.cjs car|foot` (places where you could get stuck), `perf.cjs` (frame time), `looks.cjs a|b` (pictures), `cities.cjs mys|mlr|bom places|travel|jobs|0..2` (the other cities), `maps.cjs` (their street plans), `jack.cjs` (taking a vehicle), `guide.cjs` (route arrows), `marks.cjs` (landmark pictures), and one test per feature: `rank.cjs`, `street.cjs`, `empire.cjs`, `music.cjs`, `style.cjs`, `games.cjs`, `fight.cjs`, `ab.cjs` (what each part of the picture costs). `LIM=200` gives the story tests more time on a busy PC.

See [CREDITS.md](CREDITS.md).
