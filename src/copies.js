// The first vehicle of a kind is built once and kept; the ones on the road are light copies that share its shapes and materials.
import { Material } from 'three';
/** P = the pattern: { root, body, wheels, spikes, hl, tl, on, off, red, dull, lod?, beacon? }. swap = Map(pattern material, own material). */
export function copyOf(P, swap = null) {
  const root = P.root.clone(), a = [], b = [], map = new Map(); P.root.traverse((o) => a.push(o)); root.traverse((o) => b.push(o)); a.forEach((o, i) => { map.set(o, b[i]); if (swap && o.material instanceof Material && swap.has(o.material)) b[i].material = swap.get(o.material); });
  const m = (o) => map.get(o), hl = P.hl.map(m), tl = P.tl.map(m), beacon = P.beacon ? m(P.beacon) : null; if (beacon) beacon.material = P.beacon.material.clone();
  return { root, body: m(P.body), wheels: P.wheels.map((w) => ({ st: m(w.st), sp: m(w.sp), front: w.front })), spikes: m(P.spikes), lod: P.lod?.map(m), beacon, hl, lights(on) { for (const o of hl) o.material = on ? P.on : P.off; for (const o of tl) o.material = on ? P.red : P.dull; } };
}
const kept = {}; /** The pattern for a kind, built the first time it is asked for. */
export const pattern = (k, build) => (kept[k] ||= build());
