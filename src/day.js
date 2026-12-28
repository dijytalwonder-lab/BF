// Time of day and weather. The clock runs through the whole day: about seventeen minutes of daylight, then a shorter night.
import * as THREE from 'three';
import { SNOW } from './winter.js';
import { CITY } from './cities.js';
import { V, damp, clamp } from './util.js';

/** 0 = night or dry road, 1 = day or wet road. Shared with every surface program. */
export const DAY = { value: 0 }, WETK = { value: 0 };
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const RAINY = { blr: 0.16, mys: 0.16, mlr: 0.32, bom: 0.32, kol: 0.24, hp: 0.4 }[CITY.id] ?? 0.2;
/** The hour each chapter opens, so the story sees every light. */
const OPEN = [9.5, 16.2, 10.5, 17.4, 8.2, 20.2, 13, 15.5, 11];
export const opening = (chap) => OPEN[chap % OPEN.length] * 60;

export class Day {
  constructor(G) { this.G = G; this.sky = 'clear'; this.left = 200; this.rain = 0; this.wet = 0; this.cloud = 0.25; this.day = 1; this.dusk = 0; this.sun = V(0.5, 0.7, -0.4).normalize(); this.snap = true; }
  /** Minutes on the clock per second: the night passes twice as fast. */
  get rate() { const h = (this.G.clock / 60) % 24; return h > 19.5 || h < 5.5 ? 2.2 : 0.75; }
  /** clear, cloud or rain, for so many seconds. */
  set(k, secs = 240) { this.sky = k; this.left = secs; }
  tick(dt) {
    const G = this.G, v = G.view, title = G.mode === 'title' || (G.mode === 'pick' && G.pickFrom === 'title'), end = G.mis?.dawn, h = title ? 16.6 : end ? 6.5 : (G.clock / 60) % 24;
    if (G.mode === 'play' && (this.left -= dt) < 0) { const x = Math.random(); this.set(x < RAINY && this.sky !== 'rain' ? 'rain' : x < 0.5 ? 'cloud' : 'clear', this.sky === 'rain' ? 260 : 110 + Math.random() * 160); }
    const f = this.snap ? 1e3 : 1, rain = title ? 0 : this.sky === 'rain' ? 1 : 0, k = this.snap ? 1 : clamp(dt * 0.9, 0, 1); this.snap = false;
    this.rain = damp(this.rain, rain, 0.35 * f, dt); this.wet = damp(this.wet, rain, (rain ? 0.16 : 0.03) * f, dt); this.cloud = damp(this.cloud, { clear: 0.15, cloud: 0.7, rain: 1 }[this.sky], 0.2 * f, dt);
    this.day += (ss(5.7, 7.3, h) * (1 - ss(17.8, 19.2, h)) - this.day) * k; this.dusk += (Math.max(clamp(1 - Math.abs(h - 6.4) / 0.9, 0, 1), clamp(1 - Math.abs(h - 18.3) / 1, 0, 1)) - this.dusk) * k;
    const q = Math.round(clamp(h, 6.4, 18) * 12) / 12, a = (q - 6) / 12 * Math.PI; this.sun.set(Math.cos(a) * 0.95, Math.max(0.3, Math.sin(a)) * 0.95, -0.42).normalize();
    v.day = this.day; v.dusk = Math.max(this.dusk, v.dawn); v.rainK = this.rain; v.wet = this.wet; v.cloud = this.cloud; v.sun = this.sun; DAY.value = this.day; WETK.value = SNOW ? 0 : this.wet;
  }
}
