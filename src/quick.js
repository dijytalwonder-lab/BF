// A fast mesh builder for the streets: plain arrays, one mesh per material.
import * as THREE from 'three';
const C = new THREE.Color();
export class Quick {
  constructor() { this.m = new Map(); }
  of(mat) { let a = this.m.get(mat); if (!a) this.m.set(mat, (a = { P: [], N: [], U: [], C: [] })); return a; }
  /** Four corners, counter-clockwise from the front. n = normal, uv = [u0, v0, u1, v1]. */
  quad(mat, a, b, c, d, n, uv, col) { const q = this.of(mat), [u0, v0, u1, v1] = uv; C.set(col ?? 0xffffff); q.P.push(...a, ...b, ...c, ...a, ...c, ...d); q.U.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1); for (let i = 0; i < 6; i++) { q.N.push(...n); q.C.push(C.r, C.g, C.b); } }
  tri(mat, a, b, c, n, ua, ub, uc, col) { const q = this.of(mat); C.set(col ?? 0xffffff); q.P.push(...a, ...b, ...c); q.U.push(...ua, ...ub, ...uc); for (let i = 0; i < 3; i++) { q.N.push(...n); q.C.push(C.r, C.g, C.b); } }
  /** Box from its centre and three half axes (u, v, w), which must be right-handed: u x v = w. */
  obox(mat, c, u, v, w, col) {
    const p = (a, b, d) => [c[0] + u[0] * a + v[0] * b + w[0] * d, c[1] + u[1] * a + v[1] * b + w[1] * d, c[2] + u[2] * a + v[2] * b + w[2] * d], nn = (q, s) => { const l = Math.hypot(...q) || 1; return [q[0] / l * s, q[1] / l * s, q[2] / l * s]; }, uv = [0, 0, 1, 1];
    this.quad(mat, p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), nn(w, 1), uv, col); this.quad(mat, p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), nn(w, -1), uv, col);
    this.quad(mat, p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), nn(u, 1), uv, col); this.quad(mat, p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), nn(u, -1), uv, col);
    this.quad(mat, p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), nn(v, 1), uv, col); this.quad(mat, p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), nn(v, -1), uv, col);
  }
  box(mat, x0, y0, z0, x1, y1, z1, col) { this.obox(mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, 0, 0], [0, (y1 - y0) / 2, 0], [0, 0, (z1 - z0) / 2], col); }
  /** Any THREE geometry, placed by a matrix. */
  geo(mat, g, m, col) { const q = this.of(mat), h = g.index ? g.toNonIndexed() : g.clone(); h.applyMatrix4(m); const { position: p, normal: n, uv: t } = h.attributes; C.set(col ?? 0xffffff); for (let i = 0; i < p.count; i++) { q.P.push(p.getX(i), p.getY(i), p.getZ(i)); q.N.push(n.getX(i), n.getY(i), n.getZ(i)); q.U.push(t.getX(i), t.getY(i)); q.C.push(C.r, C.g, C.b); } }
  /** Thin hanging cable from a to b. */
  wire(mat, a, b, sag, r = 0.014) { let p = a; for (let i = 1; i <= 7; i++) { const k = i / 7, q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sx = -dz / l * r, sz = dx / l * r; this.quad(mat, [p[0], p[1] - r, p[2]], [q[0], q[1] - r, q[2]], [q[0], q[1] + r, q[2]], [p[0], p[1] + r, p[2]], [0, 0, 1], [0, 0, 1, 1], 0); this.quad(mat, [p[0] - sx, p[1], p[2] - sz], [q[0] - sx, q[1], q[2] - sz], [q[0] + sx, q[1], q[2] + sz], [p[0] + sx, p[1], p[2] + sz], [0, 1, 0], [0, 0, 1, 1], 0); p = q; } }
  build(parent, shadow = true, flat = []) { const out = []; for (const [mat, q] of this.m) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', q.P, 3], ['normal', q.N, 3], ['uv', q.U, 2], ['color', q.C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); const o = new THREE.Mesh(g, mat); o.castShadow = shadow && !mat.isMeshBasicMaterial && !flat.includes(mat); o.receiveShadow = true; o.matrixAutoUpdate = false; parent.add(o); out.push(o); } this.m.clear(); return out; }
}
