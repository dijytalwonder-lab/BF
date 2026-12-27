import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const damp = (a, b, r, dt) => lerp(a, b, 1 - Math.exp(-r * dt));
export const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export function rng(seed) { let s = seed; const f = () => ((s = (s * 16807) % 2147483647) / 2147483647); f.r = (a, b) => a + f() * (b - a); f.pick = (l) => l[(f() * l.length) | 0]; return f; }

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();
/** Collects geometry and merges it into one mesh per material, so a whole block costs a few draw calls. */
export class Batch {
  constructor() { this.map = new Map(); }
  add(geo, mat, x = 0, y = 0, z = 0, color = 0xffffff, rx = 0, ry = 0, rz = 0) {
    M.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(1, 1, 1));
    return this.addM(geo, mat, M, color);
  }
  addM(geo, mat, m, color = 0xffffff) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.clearGroups(); g.applyMatrix4(m); C.set(color);
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g); return this;
  }
  box(mat, x0, y0, z0, x1, y1, z1, color) { return this.add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color); }
  /** Quad p0 p1 p2 p3, counter-clockwise seen from the front; uv runs u0..u1, v0..v1. */
  quad(mat, p, uv = [0, 0, 1, 1], color) {
    const g = new THREE.BufferGeometry(), o = [0, 1, 2, 0, 2, 3], u = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.flatMap((i) => p[i]), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(o.flatMap((i) => u[i]), 2));
    g.computeVertexNormals(); return this.addM(g, mat, new THREE.Matrix4(), color);
  }
  limb(mat, a, b, r1, r2, color, seg = 10) {
    const d = b.clone().sub(a), m = new THREE.Matrix4().compose(a.clone().lerp(b, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1));
    this.addM(new THREE.CylinderGeometry(r2, r1, d.length(), seg), mat, m, color);
    this.add(new THREE.SphereGeometry(r1, seg, 8), mat, a.x, a.y, a.z, color); return this.add(new THREE.SphereGeometry(r2, seg, 8), mat, b.x, b.y, b.z, color);
  }
  build(parent, shadow = true) {
    const out = [];
    for (const [mat, list] of this.map) {
      const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = shadow && !mat.isMeshBasicMaterial; m.receiveShadow = true; parent.add(m); out.push(m); list.forEach((g) => g.dispose());
    }
    this.map.clear(); return out;
  }
}
