// Film posters of the 1970s and early 80s on the walls of the city. The sheet is painted by art/posters.cjs: 4 x 4 posters, torn parts are clear.
import * as THREE from 'three';
import sheet from './posters.webp';
import { real } from './flesh.js';
import { hit } from './ground.js';
import { extra, paint } from './extra.js';
import { canvas } from './textures.js';
const MORE = ['film-1', 'film-2', 'film-3', 'ad-1', 'ad-2', 'ad-3', 'ad-4'].filter(extra), COUNT = 16 + MORE.length, ROWS = 4 + Math.ceil(MORE.length / 4); /* brought-in posters follow in extra rows */
const SHAPE = 1.4; // height of a poster for a width of 1

/** One material for every poster, so a block of streets needs one more draw call. */
export function posterMat() {
  let t; if (MORE.length) { t = canvas(1280, 448 * ROWS, () => {}); const m = new Image(); m.onload = () => { t.image.getContext('2d').drawImage(m, 0, 0, 1280, 1792); t.needsUpdate = true; }; m.src = sheet; MORE.forEach((id, i) => paint(t, id, { x: (i % 4) * 320 + 4, y: 1792 + (i >> 2) * 448 + 4, w: 312, h: 440, free: true })); } else t = new THREE.TextureLoader().load(sheet); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return real({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.62, alphaTest: 0.5, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { size: 0.8, bump: 0.25, rough: 0.5, flat: true });
}
/** Is the wall open here? False where another building stands against it. */
export const open = (x, y, z, ux, uz, n, w) => ![-0.55, 0, 0.55].some((k) => hit(x + ux * w * k + n[0] * 0.35, z + uz * w * k + n[1] * 0.35, y));
/** One poster. c = middle [x, y, z], (ux, uz) = to the right as seen from the front, n = outward, w = width, a = lean. */
export function poster(q, mat, i, c, ux, uz, n, w, a = 0, col = 0xffffff) {
  const h = w * SHAPE, s = Math.sin(a), k = Math.cos(a), at = (x, y) => [c[0] + ux * (x * k - y * s), c[1] + x * s + y * k, c[2] + uz * (x * k - y * s)], u = (i % 4) / 4, v = 1 - ((i >> 2) + 1) / ROWS;
  q.quad(mat, at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2), [n[0], 0, n[1]], [u + 0.001, v + 0.001, u + 0.249, v + 1 / ROWS - 0.001], col);
}
/** A row of posters on a wall from A to B ([x, z] on its face). n = outward [x, z]. o: y = foot, w = width, max = most posters, gap, fill = chance of each, rows. */
export function wallPosters(q, mat, R, A, B, n, { y = 0.3, w = 0.8, max = 9, gap = 0.05, fill = 0.85, rows = 1 } = {}) {
  let dx = B[0] - A[0], dz = B[1] - A[1]; if (-dz * n[0] + dx * n[1] < 0) { [A, B] = [B, A]; dx = -dx; dz = -dz; }
  const L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, N = Math.min(max, Math.floor((L + gap) / (w + gap))), s = (L - N * w - (N - 1) * gap) / 2; let f = R() * COUNT | 0; const same = R() < 0.25; if (N < 1) return 0;
  for (let r = 0; r < rows; r++) for (let k = 0; k < N; k++) { if (!same || R() < 0.15) f = (f + 1 + (R() * (COUNT - 2) | 0)) % COUNT; if (R() > fill) continue; /* a cinema often pasted one film in a row */
    const a = s + w / 2 + k * (w + gap) + (R() - 0.5) * gap, o = 0.012 + ((k + r) % 2) * 0.006, g = 0.72 + R() * 0.28, c = [A[0] + ux * a + n[0] * o, y + w * SHAPE * (r + 0.5) + r * gap + (R() - 0.5) * 0.05, A[1] + uz * a + n[1] * o]; if (!open(...c, ux, uz, n, w)) continue; poster(q, mat, f, c, ux, uz, n, w, (R() - 0.5) * 0.05, new THREE.Color(g, g * (0.94 + R() * 0.06), g * (0.86 + R() * 0.1)).getHex()); }
  return N;
}
