// Snow for the hill town: it lies on everything that looks up, falls slowly instead of rain, and hangs on the deodars.
import * as THREE from 'three';
import { V, Batch, rng, rand } from './util.js';
import { CITY } from './cities.js';
import { canvas } from './textures.js';
export const SNOW = !!CITY.snow;
/** Puts snow into the shaders. Call once, before the first picture. bank = the frame of the bank plot, where a roof keeps the floor dry. */
export function snowfall(bank) {
  if (!SNOW) return; const f = (n) => n.toFixed(4), C = THREE.ShaderChunk, fn = 'float snh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float snn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snh(i),snh(i+vec2(1,0)),f.x),mix(snh(i+vec2(0,1)),snh(i+1.),f.x),f.y);}\n';
  const lay = (rough) => `#ifndef NOSNOW
  { vec3 wU=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float sU=dot(normal,wU); if(sU>.1){ vec3 wP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; vec2 bq=wP.xz-vec2(${f(bank.x)},${f(bank.z)}); float bu=84.+dot(bq,vec2(${f(bank.ux)},${f(bank.uz)})), bv=103.+dot(bq,vec2(${f(bank.nx)},${f(bank.nz)}));
    if(!(bu>63.&&bu<105.&&bv>84.&&bv<103.4&&wP.y<9.)){ float sn=snn(wP.xz*.55)*.5+snn(wP.xz*2.3)*.3+snn(wP.xz*9.)*.2, sk=smoothstep(.22,.62,sU+(sn-.5)*.5); if(wP.y<.13) sk*=.34+.6*smoothstep(.42,.68,sn); vec3 sc=mix(vec3(.5,.57,.69),vec3(.72,.78,.87),sn); diffuseColor.rgb=mix(diffuseColor.rgb,sc,sk); ${rough ? 'roughnessFactor=mix(roughnessFactor,.72-.25*snn(wP.xz*60.),sk); metalnessFactor*=1.-sk; totalEmissiveRadiance*=1.-sk;' : ''} } } }
  #endif\n`;
  C.lights_physical_pars_fragment = fn + C.lights_physical_pars_fragment; C.lights_physical_fragment = lay(true) + C.lights_physical_fragment; C.lights_lambert_pars_fragment = fn + C.lights_lambert_pars_fragment; C.lights_lambert_fragment = lay(false) + C.lights_lambert_fragment;
}
/** Flakes round the camera. Takes the place of the rain and has the same two numbers: time t and centre c. */
export function flakes() {
  const n = 3000, a = new Float32Array(n * 3), e = new Float32Array(n), g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { a.set([rand(-13, 13), rand(0, 13), rand(-13, 13)], i * 3); e[i] = Math.random(); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V(0, 0, 0) }, k: { value: 0.065 } }, vertexShader: 'attribute float e; uniform float t; uniform vec3 c; varying float a; void main(){ vec3 p=position; float v=.8+e*.8; p.x+=sin(t*.7+e*40.)*.5-t*.5; p.z+=cos(t*.55+e*70.)*.5; p=mod(p-c+13.,vec3(26.,13.,26.))-vec3(13.,5.,13.)+c; p.y=mod(position.y-t*v-c.y,13.)-5.+c.y; vec4 m=viewMatrix*vec4(p,1.); a=smoothstep(.5,1.6,-m.z)*smoothstep(13.,6.,-m.z); gl_PointSize=clamp((9.+e*13.)*2.4/max(.6,-m.z),1.5,14.); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(.62,.7,.82,a*.75*smoothstep(1.,.25,r)); }' })); return m;
}
/** Three deodars in the form City.woods() makes: [geometry, material, far]. */
export function pines(city) {
  const needles = canvas(512, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(5); for (let i = 0; i < 5200; i++) { const x = R() * w, y = Math.pow(R(), 0.8) * h * 0.97, l = 8 + R() * 16, c = 40 + R() * 60; if (y > h * (0.62 + 0.34 * Math.abs(Math.sin(x * 0.049)) * (0.7 + 0.3 * Math.sin(x * 0.21)))) continue; g.strokeStyle = `rgb(${c * 0.72 | 0},${c * 1.12 | 0},${c * 0.82 | 0})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 13, y + l); g.stroke(); } });
  const mat = new THREE.MeshLambertMaterial({ map: needles, alphaTest: 0.3, side: 2, vertexColors: true }), bark = city.m.solid;
  return [0, 1, 2].map((i) => { const H = 10.5 + i * 2.2; const make = (far) => { const b = new Batch(), R = rng(61 + i * 7), n = far ? 4 : 9; b.add(new THREE.CylinderGeometry(0.05, 0.3, H, far ? 5 : 9, 1, true), bark, 0, H / 2, 0, 0x33281f);
      for (let k = 0; k < n; k++) { const t = k / n, r = (3.5 - i * 0.2) * (1 - t) ** 0.85 + 0.25, h = H * (far ? 0.36 : 0.2) * (1 - t * 0.35), y = 1.7 + t * (H - 2) + h * 0.5; b.add(new THREE.CylinderGeometry(r * 0.08, r * (0.9 + R() * 0.2), h, far ? 7 : 14, 1, true), mat, (R() - 0.5) * 0.15, y - h * 0.12, (R() - 0.5) * 0.15, [0xc8d0c4, 0xaab4a6, 0xd8dcd0][k % 3], (R() - 0.5) * 0.1, R() * 6, (R() - 0.5) * 0.1); }
      const h = new THREE.Group(); b.build(h); return h.children.map((o) => [o.geometry, o.material, far]); }; return [...make(false), ...make(true)]; });
}
/** White peaks behind the town, painted into the sky. Text for the sky shader; v = direction, c = colour. */
export const PEAKS = SNOW ? `{ vec2 hq=normalize(v.xz); float rg=.05+.3*F(hq*2.1+3.)*smoothstep(-.2,.6,F(hq*1.1+8.))+.05*F(hq*9.), rh=.02+.17*F(hq*3.4+20.)+.03*F(hq*14.); float sh=F(hq*11.+v.y*7.)*.7+F(vec2(hq.x*26.+hq.y*9.,v.y*30.))*.4; vec3 pk=mix(vec3(.05,.075,.12),vec3(.3,.38,.5),smoothstep(.38,.72,sh+v.y*1.1)); pk=mix(pk,mix(vec3(.3,.36,.46),vec3(1.,1.02,1.05),smoothstep(.38,.72,sh+v.y*1.1)),day); pk=mix(fog*1.3,pk,smoothstep(.0,.16,v.y)); pk=mix(pk,vec3(.75,.5,.42),dawn*.6); float e=.004; c=mix(c,pk,smoothstep(rg+e,rg-e,v.y)); vec3 nk=mix(fog*1.4,vec3(.03,.045,.07)+.06*smoothstep(.5,.8,sh),smoothstep(0.,.12,v.y)); nk=mix(nk,mix(fog*.8,vec3(.13,.19,.2)+.2*smoothstep(.5,.8,sh),.7),day); c=mix(c,nk,smoothstep(rh+e,rh-e,v.y)); }` : '';
