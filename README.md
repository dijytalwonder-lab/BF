# Bengaluru Mafia

A 1984 crime game on the real streets around M.G. Road, Bengaluru. Three.js, one HTML file, plus an Android wrapper.

**Play:** download `dist/play.html` and open it with a double click. No server or internet needed.

## The game

The old man who kept these streets is dead. Five chapters, then free roam: collect from shops, take eight streets from the rival gang, do garage jobs, and stay out of the police's sight. You type your own name and pick one of four people.

| Key | Action | Key | Action |
|---|---|---|---|
| WASD | move or drive | 1 2 3 4 | rod, machete, revolver, double barrel |
| Shift | run | R | reload |
| F | use, get in or out | G | first aid |
| Left mouse | hit or shoot | T | torch |
| Right mouse | aim | M | map |

On a phone the buttons are on the screen.

## Build

- `node build.cjs` makes `dist/play.html`. Libraries are borrowed from a neighbouring project; change the path at the top of `build.cjs` to a folder that has `three` and `esbuild`.
- Android: copy `dist/play.html` to `android/app/src/main/assets/public/index.html`, then run `gradlew assembleDebug` in `android/`.

## Folders

- `src/` game code, `map/` OpenStreetMap data and the script that bakes it, `anim/` movement clips and the script that fits them to the game's people, `sculpt/` makes the people and the saloon car, `scripts/` app icons.
- `tests/` opens the real page in headless Chrome and plays it by key presses: `story.cjs 0..4` (chapters), `jobs.cjs`, `rules.cjs`, `roads.cjs` (street plan against the raw map), `traps.cjs car|foot` (places where you could get stuck), `perf.cjs` (frame time), `looks.cjs a|b` (pictures).

See [CREDITS.md](CREDITS.md).
