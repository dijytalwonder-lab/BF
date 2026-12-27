// Keyboard, mouse and touch folded into one set of actions.
export class Input {
  constructor(el) {
    this.keys = new Set(); this.hit = new Set(); this.lx = 0; this.ly = 0; this.mx = 0; this.my = 0; this.fire = false; this.focus = false; this.locked = false; this.touch = matchMedia('(pointer: coarse)').matches; this.el = el; this.stick = null; this.gas = 0;
    addEventListener('keydown', (e) => { if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!e.repeat) this.hit.add(e.code); this.keys.add(e.code); }); addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); this.fire = this.focus = false; });
    addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('mousedown', (e) => { if (this.touch) return; if (!this.locked && this.want) this.lock(); if (e.button === 0) { this.fire = true; this.hit.add('Fire'); } if (e.button === 2) this.focus = true; }); addEventListener('mouseup', (e) => { if (e.button === 0) this.fire = false; if (e.button === 2) this.focus = false; }); addEventListener('mousemove', (e) => { if (this.locked) { this.mx += e.movementX; this.my += e.movementY; } }); addEventListener('wheel', (e) => this.hit.add(e.deltaY > 0 ? 'Next' : 'Prev'), { passive: true });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === el; if (this.locked) this.leaving = false; if (this.locked && !this.want) { this.leaving = true; document.exitPointerLock(); return; } if (!this.locked && this.leaving) { this.leaving = false; if (this.want) this.lock(); return; } // our own release arriving late, not the player pressing Esc
      if (was && !this.locked && this.want) this.onUnlock?.(); });
  }
  lock() { if (this.touch) return; try { this.el.requestPointerLock()?.catch?.(() => {}); } catch { /* the page may refuse; drag still works */ } }
  unlock() { if (this.locked) { this.leaving = true; document.exitPointerLock(); } this.locked = false; }
  bindTouch(root) {
    const zone = root.querySelector('#tz'), st = root.querySelector('#stick'), nub = root.querySelector('#nub'); let look = null, sid = null, ox = 0, oy = 0;
    const down = (e) => { this.touch = true; document.body.classList.add('touch'); if (e.clientX < innerWidth * 0.45 && sid === null) { sid = e.pointerId; ox = e.clientX; oy = e.clientY; st.style.cssText = `display:block;left:${ox - 60}px;top:${oy - 60}px`; } else if (look === null) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; };
    const move = (e) => { if (e.pointerId === sid) { let x = (e.clientX - ox) / 52, y = (e.clientY - oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = { x, y, l: Math.min(1, l) }; nub.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (look && e.pointerId === look.id) { this.mx += (e.clientX - look.x) * 2.1; this.my += (e.clientY - look.y) * 2.1; look.x = e.clientX; look.y = e.clientY; } };
    const up = (e) => { if (e.pointerId === sid) { sid = null; this.stick = null; st.style.display = 'none'; nub.style.transform = ''; } if (look && e.pointerId === look.id) look = null; };
    zone.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') down(e); }); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    root.querySelectorAll('[data-k]').forEach((b) => { const k = b.dataset.k, on = (e) => { e.preventDefault(); e.stopPropagation(); b.setPointerCapture?.(e.pointerId); b.classList.add('on'); if (k === 'Focus') { this.focus = !this.focus; b.classList.toggle('lit', this.focus); return; } if (k === 'Crouch') { this.hit.add('KeyC'); return; } this.hit.add(k); if (k === 'Fire') this.fire = true; else this.keys.add(k); }, off = () => { b.classList.remove('on'); if (k === 'Fire') this.fire = false; this.keys.delete(k); }; b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); });
  }
  down(...k) { return k.some((x) => this.keys.has(x)); } pressed(...k) { return k.some((x) => this.hit.has(x)); }
  axes() { let x = (this.down('KeyD', 'ArrowRight') ? 1 : 0) - (this.down('KeyA', 'ArrowLeft') ? 1 : 0), y = (this.down('KeyW', 'ArrowUp') ? 1 : 0) - (this.down('KeyS', 'ArrowDown') ? 1 : 0), l = Math.hypot(x, y); const P = this.pad; if (!l && P?.on && P.L.l) return { x: P.L.x, y: -P.L.y, l: P.L.l }; if (this.stick) { x = this.stick.x; y = -this.stick.y; l = this.stick.l; } else if (l > 1) { x /= l; y /= l; } return { x, y, l: Math.min(1, l) }; }
  /** True when aiming is done with a thumb and deserves a little help. */
  get soft() { return this.touch || !!this.pad?.on; }
  end() { this.hit.clear(); this.mx = this.my = 0; }
}
