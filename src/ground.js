// The real map in numbers: distance to the nearest road edge for every square metre, walls you can bump into, and routes along the streets.
import { MAP } from './cities.js';
import { rng } from './util.js';
export const B = MAP.B, KERB = 0.18, WX = Math.ceil(B.x1 - B.x0) + 20, WZ = Math.ceil(B.z1 - B.z0) + 20, OX = (B.x0 + B.x1) / 2, OZ = (B.z0 + B.z1) / 2, GX = OX - WX / 2, GZ = OZ - WZ / 2, NAMES = MAP.names, FAR = 12;
/** Roads: a, b = end junctions, n = name number, c = class (0 main .. 2 lane), one = one-way, w = width, p = points, L = running length. */
export const NODES = MAP.nodes.map(([x, z]) => ({ x: x / 10, z: z / 10, r: [] }));
export const ROADS = MAP.roads.map(([a, b, n, c, one, w, q], id) => { const p = [], L = [0]; for (let i = 0; i < q.length; i += 2) p.push({ x: q[i] / 10, z: q[i + 1] / 10 }); for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z)); const r = { id, a, b, n, name: n < 0 ? '' : NAMES[n][0], kn: n < 0 ? '' : NAMES[n][1], c, one: !!one, w: w / 10, p, L, len: L.at(-1) }; NODES[a].r.push(r); NODES[b].r.push(r); return r; });
const poly = (q, o = 1) => { const l = []; for (let i = o; i < q.length; i += 2) l.push([q[i] / 10, q[i + 1] / 10]); return l; };
export const BLDS = MAP.blds.map((q) => ({ h: q[0], p: poly(q) })), AREAS = MAP.areas.map((q) => ({ k: q[0], p: poly(q) }));
/** Point and direction s metres along a road. dir -1 runs it backwards. */
export function along(r, s, dir = 1) { if (dir < 0) s = r.len - s; s = Math.max(0, Math.min(r.len, s)); let i = 1; while (i < r.L.length - 1 && r.L[i] < s) i++; const a = r.p[i - 1], b = r.p[i], d = r.L[i] - r.L[i - 1] || 1, k = (s - r.L[i - 1]) / d; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, fx: (b.x - a.x) / d * dir, fz: (b.z - a.z) / d * dir }; }
export const insideP = (x, z, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > z) !== (l[j][1] > z) && x < (l[j][0] - l[i][0]) * (z - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };

/* ----- distance field: positive on land, negative on the road ----- */
export const SDF = new Float32Array(WX * WZ).fill(FAR);
for (const r of ROADS) { const h = r.w / 2; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b.x - a.x, dz = b.z - a.z, q = dx * dx + dz * dz || 1, m = h + FAR, i0 = Math.max(0, Math.floor(Math.min(a.x, b.x) - m - GX)), i1 = Math.min(WX - 1, Math.ceil(Math.max(a.x, b.x) + m - GX)), j0 = Math.max(0, Math.floor(Math.min(a.z, b.z) - m - GZ)), j1 = Math.min(WZ - 1, Math.ceil(Math.max(a.z, b.z) + m - GZ)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = k + GX - a.x, z = j + GZ - a.z, t = Math.max(0, Math.min(1, (x * dx + z * dz) / q)), d = Math.hypot(x - dx * t, z - dz * t) - h, o = j * WX + k; if (d < SDF[o]) SDF[o] = d; } } }
export function sdf(x, z) { const u = Math.max(0, Math.min(WX - 1.001, x - GX)), v = Math.max(0, Math.min(WZ - 1.001, z - GZ)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * WX + i; return (SDF[o] * (1 - a) + SDF[o + 1] * a) * (1 - b) + (SDF[o + WX] * (1 - a) + SDF[o + WX + 1] * a) * b; }

/* ----- Ulsoor Lake: below zero in the distance field like a road, so nothing is planted in it, and marked as water ----- */
export const LAKE = (MAP.lake || []).map((q) => poly(q, 0)), SHORE = LAKE[0], ISLES = LAKE.slice(1).map((p) => { const x = p.reduce((s, q) => s + q[0], 0) / p.length, z = p.reduce((s, q) => s + q[1], 0) / p.length; return { p, x, z, r: Math.min(...p.map((q) => Math.hypot(q[0] - x, q[1] - z))) }; }).sort((a, b) => b.r - a.r);
const WAT = new Uint8Array(WX * WZ), PIERS = [];
{ for (const l of LAKE) for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const [ax, az] = l[k], [bx, bz] = l[i], dx = bx - ax, dz = bz - az, q = dx * dx + dz * dz || 1; for (let j = Math.max(0, Math.floor(Math.min(az, bz) - FAR - GZ)); j <= Math.min(WZ - 1, Math.ceil(Math.max(az, bz) + FAR - GZ)); j++) for (let u = Math.max(0, Math.floor(Math.min(ax, bx) - FAR - GX)); u <= Math.min(WX - 1, Math.ceil(Math.max(ax, bx) + FAR - GX)); u++) { const x = u + GX - ax, z = j + GZ - az, t = Math.max(0, Math.min(1, (x * dx + z * dz) / q)), d = Math.hypot(x - dx * t, z - dz * t), o = j * WX + u; if (d < SDF[o]) SDF[o] = d; } }
  for (let j = 0; j < WZ; j++) { const z = j + GZ, X = []; for (const l of LAKE) for (let i = 0, k = l.length - 1; i < l.length; k = i++) { const [ax, az] = l[k], [bx, bz] = l[i]; if ((az > z) !== (bz > z)) X.push(ax + (z - az) / (bz - az) * (bx - ax)); } X.sort((a, b) => a - b); for (let k = 0; k + 1 < X.length; k += 2) for (let u = Math.max(0, Math.ceil(X[k] - GX)); u <= Math.min(WX - 1, X[k + 1] - GX); u++) { const o = j * WX + u; WAT[o] = 1; SDF[o] = -Math.max(0.01, SDF[o]); } } }
export const isWater = (i, j) => i >= 0 && j >= 0 && i < WX && j < WZ && WAT[j * WX + i] === 1;
/** Pier the point stands on, if any. pad widens it. */
export function pier(x, z, pad = 0) { for (const d of PIERS) { const dx = x - d.x, dz = z - d.z, a = dx * d.fx + dz * d.fz, b = Math.abs(-dx * d.fz + dz * d.fx); if (a > -1.5 - pad && a < d.l + pad && b < d.w / 2 + pad) return d; } return null; }
export const addPier = (d) => (PIERS.push(d), d); export const allPiers = PIERS;
export const water = (x, z) => isWater(Math.round(x - GX), Math.round(z - GZ)) && sdf(x, z) < 0 && !pier(x, z);
export const isle = (p) => ISLES.find((q) => insideP(p.x, p.z, q.p)) || null;

/* ----- things that stop you ----- */
const CELL = 14, grid = new Map(); export const SOLIDS = [];
export function solid(p, h = 20) { const s = { p, h, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (const [x, z] of p) { s.x0 = Math.min(s.x0, x); s.x1 = Math.max(s.x1, x); s.z0 = Math.min(s.z0, z); s.z1 = Math.max(s.z1, z); } SOLIDS.push(s); for (let i = Math.floor(s.x0 / CELL); i <= Math.floor(s.x1 / CELL); i++) for (let j = Math.floor(s.z0 / CELL); j <= Math.floor(s.z1 / CELL); j++) { const k = i * 4096 + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } return s; }
export const disc = (x, z, r, h) => solid([[x - r, z - r], [x - r, z + r], [x + r, z + r], [x + r, z - r]], h);
/** Oriented strip from a to b, t thick. */
export const strip = (ax, az, bx, bz, t, h) => { const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * t / 2, nz = (bx - ax) / l * t / 2; return solid([[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]], h); };
const near = (x, z, l) => { let d = 1e9, px = 0, pz = 0; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const ax = l[j][0], az = l[j][1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), qx = ax + dx * t, qz = az + dz * t, e = (x - qx) ** 2 + (z - qz) ** 2; if (e < d) { d = e; px = qx; pz = qz; } } return [Math.sqrt(d), px, pz]; };
export function hit(x, z, y = 1, pad = 0) { const l = grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); if (l) for (const s of l) { if (y >= s.h || x < s.x0 - pad || x > s.x1 + pad || z < s.z0 - pad || z > s.z1 + pad) continue; if (insideP(x, z, s.p) || (pad && near(x, z, s.p)[0] < pad)) return s; } return x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1 ? EDGE : null; }
const EDGE = { h: 99 };
/** Push a circle out of every wall. Returns the push vector, or null when it touched nothing. */
export function push(p, r) {
  let hx = 0, hz = 0, any = false; const go = (x, z) => { p.x += x; p.z += z; hx += x; hz += z; any = true; };
  for (let it = 0; it < 3; it++) { let moved = false; const seen = new Set(), i0 = Math.floor((p.x - r) / CELL), i1 = Math.floor((p.x + r) / CELL), j0 = Math.floor((p.z - r) / CELL), j1 = Math.floor((p.z + r) / CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const s of grid.get(i * 4096 + j) || []) { if (seen.has(s) || p.x < s.x0 - r || p.x > s.x1 + r || p.z < s.z0 - r || p.z > s.z1 + r) continue; seen.add(s); const inn = insideP(p.x, p.z, s.p), [d, qx, qz] = near(p.x, p.z, s.p); if (!inn && d >= r) continue; if (d < 1e-5) { go(0.01, 0.01); moved = true; continue; } const k = inn ? (d + r) / d : (r - d) / d; go((inn ? qx - p.x : p.x - qx) * k, (inn ? qz - p.z : p.z - qz) * k); moved = true; } if (!moved) break; }
  const m = r + 0.2; if (p.x < B.x0 + m) go(B.x0 + m - p.x, 0); if (p.x > B.x1 - m) go(B.x1 - m - p.x, 0); if (p.z < B.z0 + m) go(0, B.z0 + m - p.z); if (p.z > B.z1 - m) go(0, B.z1 - m - p.z); return any ? { x: hx, z: hz } : null;
}
export function sight(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.7); for (let i = 1; i < n; i++) if (hit(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, 1.4)) return false; return true; }

/* ----- finding places and routes ----- */
/** Every ten metres of road, for spawning and for finding the nearest street. */
/* A road that leaves the map is closed there by a barrier, so nobody is sent through it. */
for (const r of ROADS) r.shut = r.p.some((q) => q.x < B.x0 + 3 || q.x > B.x1 - 3 || q.z < B.z0 + 3 || q.z > B.z1 - 3);
export const SPOTS = []; const spotG = new Map(); for (const r of ROADS) for (let s = Math.min(5, r.len / 2); s < r.len; s += 10) { const q = along(r, s); if (q.x < B.x0 + 8 || q.x > B.x1 - 8 || q.z < B.z0 + 8 || q.z > B.z1 - 8) continue; const o = { ...q, r, s }; SPOTS.push(o); const k = Math.floor(q.x / 40) * 4096 + Math.floor(q.z / 40); if (!spotG.has(k)) spotG.set(k, []); spotG.get(k).push(o); }
export function spots(x, z, r0, r1) { const out = []; for (let i = Math.floor((x - r1) / 40); i <= Math.floor((x + r1) / 40); i++) for (let j = Math.floor((z - r1) / 40); j <= Math.floor((z + r1) / 40); j++) for (const o of spotG.get(i * 4096 + j) || []) { const d = Math.hypot(o.x - x, o.z - z); if (d >= r0 && d <= r1) out.push(o); } return out; }
/** Nearest point on any road: { r, s, d, x, z, fx, fz }. name limits it to one street. */
export function onRoad(x, z, name = null) { let best = null, bd = 1e9; for (const r of ROADS) { if (name && r.name !== name) continue; for (let i = 1; i < r.p.length; i++) { const a = r.p[i - 1], b = r.p[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < bd) { bd = d; best = [r, r.L[i - 1] + t * (r.L[i] - r.L[i - 1])]; } } } return best && { ...along(...best), r: best[0], s: best[1], d: bd }; }
/** Shortest way between two places along the streets. law = obey one-ways. Returns points, or null. */
export function route(A, Z, law = true) {
  const a = onRoad(A.x, A.z), z = onRoad(Z.x, Z.z), dist = new Map(), from = new Map(), Q = [], H = (n) => Math.hypot(NODES[n].x - z.x, NODES[n].z - z.z), add = (n, d, f) => { if (d < (dist.get(n) ?? 1e9)) { dist.set(n, d); from.set(n, f); Q.push([d + H(n), n, d]); } };
  if (a.r === z.r && (!law || !a.r.one || z.s >= a.s)) { const o = [{ x: a.x, z: a.z }], f = z.s >= a.s; for (let i = f ? 0 : a.r.p.length - 1; i >= 0 && i < a.r.p.length; i += f ? 1 : -1) if (f ? a.r.L[i] > a.s && a.r.L[i] < z.s : a.r.L[i] < a.s && a.r.L[i] > z.s) o.push(a.r.p[i]); o.push({ x: z.x, z: z.z }); return o; }
  add(a.r.b, a.r.len - a.s, { r: a.r, f: 1, s: a.s }); if (!law || !a.r.one) add(a.r.a, a.s, { r: a.r, f: -1, s: a.s }); let end = null, ed = 1e9;
  while (Q.length) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[m][0]) m = i; const [e, n, d] = Q[m]; Q[m] = Q.at(-1); Q.pop(); if (e >= ed) break; if (d > dist.get(n)) continue; if (n === z.r.a && d + z.s < ed) { ed = d + z.s; end = [n, 1]; } if (n === z.r.b && (!law || !z.r.one) && d + z.r.len - z.s < ed) { ed = d + z.r.len - z.s; end = [n, -1]; } for (const r of NODES[n].r) { const L = r.len + (r.shut ? 5000 : 0); if (r.a === n) add(r.b, d + L, { r, f: 1, n }); if (r.b === n && (!law || !r.one)) add(r.a, d + L, { r, f: -1, n }); } }
  if (!end) return law ? route(A, Z, false) : null; const parts = []; let n = end[0]; for (let g = 0; g < 400; g++) { const f = from.get(n); parts.push(f); if (f.n === undefined) break; n = f.n; } const out = [{ x: a.x, z: a.z }]; for (const f of parts.reverse()) { const p = f.f > 0 ? f.r.p : [...f.r.p].reverse(); p.forEach((q, i) => { if (i === 0) return; if (f.s !== undefined) { const s = f.f > 0 ? f.r.L[i] : f.r.L[f.r.p.length - 1 - i]; if (f.f > 0 ? s < f.s : s > f.s) return; } out.push(q); }); } const p = end[1] > 0 ? z.r.p : [...z.r.p].reverse(); p.forEach((q, i) => { if (!i) return; const s = end[1] > 0 ? z.r.L[i] : z.r.L[p.length - 1 - i]; if (end[1] > 0 ? s < z.s : s > z.s) out.push(q); }); out.push({ x: z.x, z: z.z }); out.len = ed; return out;
}
export const dice = rng;
