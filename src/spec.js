// What makes one vehicle different from another. Speeds in metres a second.
// turn = how hard it corners, brake = how hard it stops, grip = how fast a slide ends, sway = how far the body leans in a bend, mass = weight in a crash (1 = a car), lock = largest wheel angle.
const D = { turn: 22, brake: 22, grip: 5.5, sway: 0.012, mass: 1, lock: 0.6, note: '' }, S = (o) => ({ ...D, ...o });
export const SPEC = {
  car: S({ n: 'Old saloon', top: 31, acc: 11, snd: { kind: 'four', rate: 1, gain: 1 } }),
  fast: S({ n: 'Sports saloon', top: 44, acc: 19, turn: 28, brake: 32, grip: 8, sway: 0.006, note: 'QUICK', snd: { kind: 'four', rate: 1.25, gain: 1.15 } }),
  taxi: S({ n: 'Taxi', top: 25, acc: 8.5, turn: 24, brake: 20, grip: 4.4, sway: 0.016, mass: 0.95, note: 'SLIDES EASILY', snd: { kind: 'four', rate: 0.92, gain: 0.9 } }),
  auto: S({ n: 'Auto-rickshaw', top: 14.5, acc: 6.5, turn: 19, brake: 15, grip: 6, sway: 0.016, mass: 0.5, lock: 0.78, tip: 1, note: 'TURNS TIGHT, TIPS OVER', snd: { kind: 'putt', rate: 1, gain: 0.9 } }),
  bus: S({ n: 'City bus', top: 17.5, acc: 4.2, turn: 9, brake: 11, grip: 7, sway: 0.022, mass: 4.5, note: 'PUSHES CARS ASIDE', snd: { kind: 'diesel', rate: 0.7, gain: 1.2 } }),
  lorry: S({ n: 'Goods lorry', top: 20, acc: 4, turn: 8, brake: 9, grip: 6, sway: 0.024, mass: 5.5, note: 'HEAVY, SLOW TO STOP', snd: { kind: 'diesel', rate: 0.6, gain: 1.3 } }),
  police: S({ n: 'Police jeep', top: 36, acc: 16.5, turn: 24, brake: 28, grip: 6.5, mass: 1.2, note: 'STRONG', snd: { kind: 'four', rate: 1.08, gain: 1.1 } }),
  jeep: S({ n: 'Jeep', top: 28, acc: 12, turn: 21, grip: 4.2, sway: 0.018, mass: 1.15, note: 'LOOSE AT THE BACK', snd: { kind: 'four', rate: 0.85, gain: 1.1 } }),
  bike: S({ n: 'Motorcycle', top: 39, acc: 20, turn: 27, brake: 30, grip: 8, mass: 0.35, note: 'A CRASH THROWS YOU', snd: { kind: 'thump', rate: 1, gain: 1 } }),
  scooter: S({ n: 'Scooter', top: 19, acc: 8, turn: 22, brake: 16, grip: 6, mass: 0.28, lock: 0.7, note: 'LIGHT', snd: { kind: 'putt', rate: 1.35, gain: 0.75 } }),
  boat: S({ n: 'Launch', top: 25, acc: 12, snd: { kind: 'diesel', rate: 1.1, gain: 0.9 } }),
  /* the player's own */
  mine: S({ n: 'Maama’s saloon', top: 40, acc: 16, turn: 24, brake: 27, grip: 6.5, sway: 0.01, snd: { kind: 'four', rate: 1, gain: 1.1 } }),
  black: S({ n: 'Black saloon', top: 54, acc: 24, turn: 30, brake: 34, grip: 8.5, sway: 0.006, note: 'TUNED', snd: { kind: 'four', rate: 1.2, gain: 1.2 } }),
  mybike: S({ n: 'Maama’s motorcycle', top: 46, acc: 22, turn: 28, brake: 30, grip: 8, mass: 0.35, snd: { kind: 'thump', rate: 1, gain: 1.05 } }),
  twin: S({ n: 'Red 500 twin', top: 62, acc: 30, turn: 30, brake: 34, grip: 8.5, mass: 0.38, note: 'HOLD ON', snd: { kind: 'thump', rate: 1.3, gain: 1.15 } })
};
/** Words for the screen when the player gets in. */
export const title = (s) => `${s.n.toUpperCase()}  •  ${Math.round(s.top * 3.6)} KM/H${s.note ? '  •  ' + s.note : ''}`;
