# Bengaluru Mafia

A 1984 crime game on the real streets around M.G. Road, Bengaluru. Three.js, one HTML file, plus an Android wrapper.

**Play:** download `dist/play.html` and open it with a double click. No server or internet needed.

## The game

**New in 0.3.0:** three more cities (Mysuru, Mangaluru and Bombay, each with its landmarks and three chapters), drivers who fight back when you take their car, Kannada street voices, posters of classic Kannada films, vehicles that differ in speed and handling, arrows on the road that lead you to your goal, and a faster walk.

The Bengaluru streets follow the real map. The other three cities are imagined around their real landmarks.

The old man who kept these streets is dead. Eight chapters, then free roam: collect from shops, take twelve streets from the rival gang, do six kinds of garage job, race, jump off plank ramps, sail to the islands of Ulsoor Lake, and stay out of the police's sight. You type your own name and pick one of four people.

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | move or drive | 1 2 3 4 | rod, machete, revolver, double barrel |
| Shift | run | R | reload |
| F | use, get in or out | G | first aid |
| Left mouse | hit or shoot | T | torch |
| Right mouse | aim | M | map (click a place to be led there) |
| Space | handbrake | P | pause |

| Controller (Xbox / PlayStation) | On foot | Driving |
|---|---|---|
| Left stick, right stick | move, look | steer, look |
| RT / R2, LT / L2 | hit or shoot, aim | gas, brake and reverse |
| A / Cross | run | handbrake |
| B / Circle | crouch | horn |
| X / Square, Y / Triangle | reload, use or get in | get out |
| LB RB / L1 R1 | change weapon | |
| D-pad up, down | torch, first aid | |
| View, Menu | map, pause | map, pause |

Plain USB pads work too. The menus can be used with the pad; only typing your name needs a keyboard.

On a phone the buttons are on the screen.

## Build

- `node build.cjs` makes `dist/play.html`. Libraries are borrowed from a neighbouring project; change the path at the top of `build.cjs` to a folder that has `three` and `esbuild`.
- Android: copy `dist/play.html` to `android/app/src/main/assets/public/index.html`, then run `gradlew assembleDebug` in `android/`.

## Folders

- `src/` game code, `map/` OpenStreetMap data and the script that bakes it, `anim/` movement clips and the script that fits them to the game's people, `sculpt/` makes the people and the saloon car, `scripts/` app icons, `art/` the poster painter and the voice lines.
- `tests/` opens the real page in headless Chrome and plays it by key presses: `story.cjs 0..7` (chapters; set `PAD="Xbox pad"` to play them with a made-up controller), `pad.cjs xbox|ps|usb` (controller), `fly.cjs` (crash physics), `drive.cjs` (frame times in a real drive), `jobs.cjs`, `rules.cjs`, `roads.cjs` (street plan against the raw map), `traps.cjs car|foot` (places where you could get stuck), `perf.cjs` (frame time), `looks.cjs a|b` (pictures), `cities.cjs mys|mlr|bom places|travel|jobs|0..2` (the other cities), `maps.cjs` (their street plans), `jack.cjs` (taking a vehicle), `guide.cjs` (route arrows), `marks.cjs` (landmark pictures), `ab.cjs` (what each part of the picture costs). `LIM=200` gives the story tests more time on a busy PC.

See [CREDITS.md](CREDITS.md).
