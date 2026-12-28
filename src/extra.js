// Pictures, songs and voices that were made outside and brought in by tools/import.cjs. Everything here is optional: without them the game uses its own.
//   extra(id)          the file or null: a data URL for pictures, bytes (Uint8Array) for sound
//   about(id)          { type, station, title, text, en } or null
//   songs(station)     ids of the radio songs of a station (film, disco, folk, classical, bombay), or of all
//   voice(id)          the best recording of a street line for this city: 'scold1.bom' before 'scold1'
//   paint(tex, id, o)  draws a picture over a canvas texture as soon as it is unpacked, about as bright as what was there. o: { x, y, w, h, alpha, free }
import { FILES, INFO } from './extra/index.js';
import { CITY } from './cities.js';
export const extra = (id) => FILES[id] || null;
export const about = (id) => INFO[id] || null;
export const songs = (st) => Object.keys(INFO).filter((k) => INFO[k].station && (!st || INFO[k].station === st));
export const voice = (id) => (FILES[`${id}.${CITY.id}`] ? `${id}.${CITY.id}` : FILES[id] ? id : null);
/** Words and meaning of a line as it will be heard: [sex, words, English]. */
export const line = (id, own) => { const v = voice(id), i = v && INFO[v]; return i ? [own[0], i.text, i.en] : own; };
export function paint(tex, id, { x = 0, y = 0, w, h, alpha = 1, free = false } = {}) {
  const src = extra(id); if (!src || !tex?.image?.getContext) return tex; const c = tex.image, g = c.getContext('2d'), m = new Image(); w ||= c.width; h ||= c.height;
  const mean = (im, ...r) => { const t = document.createElement('canvas'); t.width = t.height = 8; const q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(im, ...r, 0, 0, 8, 8); const d = q.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 0; i < 256; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / 192; };
  m.onload = () => { const was = mean(c, x, y, w, h), now = mean(m, 0, 0, m.width, m.height); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (alpha < 1) { g.fillStyle = '#000'; g.fillRect(x, y, w, h); g.globalAlpha = alpha; } g.drawImage(m, x, y, w, h); if (!free) { /* the lights of the game are set for the old brightness */ const k = was / Math.max(now, 1); g.globalAlpha = 1; if (k < 0.97) { const v = Math.round(255 * k); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); } else if (k > 1.03) { const v = Math.round(255 * (1 - 1 / Math.min(k, 2.5))); g.globalCompositeOperation = 'color-dodge'; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); } } g.restore(); tex.needsUpdate = true; };
  m.src = src; return tex;
}
/* pictures behind the menus, by style sheet only */
if (typeof document !== 'undefined') {
  const css = [], back = (sel, id) => { if (extra(id)) css.push(`${sel}{background:linear-gradient(#05080a40,#05080ae0),url(${extra(id)}) center/cover}`); }, side = (sel, id) => { if (extra(id)) css.push(`${sel}{background:linear-gradient(90deg,#0d1417 45%,#0d141770),url(${extra(id)}) right/auto 100% no-repeat}`); };
  back('#panel:has(h1.town)', 'city-' + CITY.id); back('#panel:has([data-a="ride"])', 'night-train'); for (const k of ['blr', 'mys', 'mlr', 'bom', 'hp', 'kol']) side(`#panel .item[data-a="city"][data-v="${k}"],#panel .item[data-a="ride"][data-v="${k}"]`, 'city-' + k); for (const k of ['driver', 'cracker', 'courier', 'watchman']) side(`#panel .item[data-a="person"][data-v="${k}"]`, 'portrait-' + k);
  if (css.length) document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css.join('') }));
}
