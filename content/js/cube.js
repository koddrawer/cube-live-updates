import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { FRAME, LITE } from './defaults.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FACES = [ // normal, right, up — the picture reads upright on every side
  [V(0, 0, 1), V(1, 0, 0), V(0, 1, 0)], [V(0, 0, -1), V(-1, 0, 0), V(0, 1, 0)],
  [V(1, 0, 0), V(0, 0, -1), V(0, 1, 0)], [V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0)],
  [V(0, 1, 0), V(1, 0, 0), V(0, 0, -1)], [V(0, -1, 0), V(1, 0, 0), V(0, 0, 1)]];
export function coverDraw(g, img, x, y, w, h) {
  const iw = img.width, ih = img.height, s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
}
export function canvasTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function pictureTexture(img, size = LITE ? 384 : 512) { const c = document.createElement('canvas'); c.width = c.height = size; coverDraw(c.getContext('2d'), img, 0, 0, size, size); return canvasTex(c); }

const geoCache = {};
function stickerShape(s) {
  const h = s / 2, r = s * 0.13, p = new THREE.Shape();
  p.moveTo(-h + r, -h); p.lineTo(h - r, -h); p.quadraticCurveTo(h, -h, h, -h + r); p.lineTo(h, h - r); p.quadraticCurveTo(h, h, h - r, h); p.lineTo(-h + r, h); p.quadraticCurveTo(-h, h, -h, h - r); p.lineTo(-h, -h + r); p.quadraticCurveTo(-h, -h, -h + r, -h);
  return new THREE.ShapeGeometry(p, 4);
}
function geos(n) { // group 0 = plastic, group 1 = stickers; every cubie is a "bone"
  if (geoCache[n]) return geoCache[n];
  const cell = 1 / n, pos = [], bodies = [], stickers = [], st = stickerShape(cell * 0.9), body = mergeVertices(new RoundedBoxGeometry(cell * 0.985, cell * 0.985, cell * 0.985, LITE || n > 5 ? 1 : 2, cell * 0.09));
  const tag = (g, i) => { const c = g.attributes.position.count, si = new Uint16Array(c * 4), sw = new Float32Array(c * 4); for (let q = 0; q < c; q++) { si[q * 4] = i; sw[q * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    if (![i, j, k].some(v => v === 0 || v === n - 1)) continue;
    const c = V(i, j, k).subScalar((n - 1) / 2), id = pos.length; pos.push(c); bodies.push(tag(body.clone(), id));
    for (const [nn, r, u] of FACES) {
      if (Math.abs(c.dot(nn) - (n - 1) / 2) > 1e-6) continue;
      const g = st.clone(), m = new THREE.Matrix4().makeBasis(r, u, nn).setPosition(nn.clone().multiplyScalar(cell * 0.5 + 0.003));
      const p = st.attributes.position, uv = g.attributes.uv, cr = c.dot(r) * cell, cu = c.dot(u) * cell;
      for (let q = 0; q < p.count; q++) uv.setXY(q, 0.5 + cr + p.getX(q) / 0.9 * 0.97, 0.5 + cu + p.getY(q) / 0.9 * 0.97);
      g.applyMatrix4(m); stickers.push(tag(g, id));
    }
  }
  return geoCache[n] = { pos, geo: mergeGeometries([mergeGeometries(bodies), mergeGeometries(stickers)], true) };
}
const pool = {};
export class LiveCube extends THREE.Group {
  static get(n, tex) { const c = pool[n] || (pool[n] = new LiveCube(n)); c.reset(tex); return c; }
  static warm(n) { pool[n] = pool[n] || new LiveCube(n); return pool[n]; }
  constructor(n) {
    super(); this.n = n; const col = new THREE.Color(FRAME[n]), { pos, geo } = geos(n);
    this.body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, emissive: col, emissiveIntensity: 0.35 });
    const blank = canvasTex(Object.assign(document.createElement('canvas'), { width: 4, height: 4 }));
    const o = { map: blank, roughness: 0.32, emissive: 0xffffff, emissiveMap: blank, emissiveIntensity: 0.2 }; this.stick = LITE ? new THREE.MeshStandardMaterial(o) : new THREE.MeshPhysicalMaterial({ ...o, clearcoat: 0.35, clearcoatRoughness: 0.25 });
    this.shine = { value: -1 };
    this.stick.onBeforeCompile = (s) => { // light band that sweeps over the finished picture
      s.uniforms.uShine = this.shine;
      s.fragmentShader = 'uniform float uShine;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float sb=(vMapUv.x+vMapUv.y*.6)/1.6; totalEmissiveRadiance+=vec3(1.,.96,.9)*.9*smoothstep(.13,0.,abs(sb-uShine));');
    };
    this.cubies = pos.map(p => { const b = new THREE.Bone(); b.userData.home = p; b.userData.p = p.clone(); this.add(b); return b; });
    const m = this.mesh = new THREE.SkinnedMesh(geo, [this.body, this.stick]); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.add(m); m.bind(new THREE.Skeleton(this.cubies, pos.map(() => new THREE.Matrix4())), new THREE.Matrix4()); this.cur = null;
  }
  reset(tex) { this.tex = tex; this.stick.map = this.stick.emissiveMap = tex; this.shine.value = -1; this.cur = null; for (const c of this.cubies) { c.userData.p.copy(c.userData.home); c.position.copy(c.userData.p).divideScalar(this.n); c.quaternion.identity(); } }
  layer(mv) { return this.cubies.filter(c => Math.abs(c.userData.p.getComponent(mv.a) - mv.l) < 0.01); }
  begin(mv) { this.cur = { mv, set: this.layer(mv).map(c => [c, c.quaternion.clone()]) }; }
  turn(ang) {
    const ax = V(0, 0, 0).setComponent(this.cur.mv.a, 1), q = new THREE.Quaternion().setFromAxisAngle(ax, ang);
    for (const [c, q0] of this.cur.set) { c.position.copy(c.userData.p).divideScalar(this.n).applyQuaternion(q); c.quaternion.copy(q).multiply(q0); }
  }
  end() {
    const mv = this.cur.mv, ang = mv.d * Math.PI / 2; this.turn(ang); const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 0).setComponent(mv.a, 1), ang);
    for (const [c] of this.cur.set) { const p = c.userData.p.applyQuaternion(q); p.set(...p.toArray().map(v => Math.round(v * 2) / 2)); c.position.copy(p).divideScalar(this.n); c.quaternion.normalize(); }
    this.cur = null;
  }
  scramble(count) {
    const mv = [], h = (this.n - 1) / 2; let last = -1;
    while (mv.length < count) { let a = Math.floor(Math.random() * 3); if (a === last) a = (a + 1) % 3; last = a; mv.push({ a, l: Math.floor(Math.random() * this.n) - h, d: (Math.random() < 0.5 ? 1 : -1) * (Math.random() < 0.18 ? 2 : 1) }); }
    for (const m of mv) { this.begin(m); this.end(); }
    return mv.reverse().map(m => ({ ...m, d: -m.d }));
  }
  dispose() { this.removeFromParent(); this.tex.dispose(); }
}
const trophyGeo = new RoundedBoxGeometry(1, 1, 1, LITE ? 1 : 3, 0.03);
export function trophy(n, img) { // finished cube baked into one texture: dozens on the table stay cheap
  const s = LITE ? 224 : 384, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = s;
  g.fillStyle = FRAME[n]; g.fillRect(0, 0, s, s); const cell = s / n; g.save(); g.beginPath();
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) g.roundRect(i * cell + cell * 0.055, j * cell + cell * 0.055, cell * 0.89, cell * 0.89, cell * 0.12);
  g.clip(); coverDraw(g, img, 0, 0, s, s); g.restore();
  const t = canvasTex(c), m = new THREE.Mesh(trophyGeo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }));
  m.castShadow = m.receiveShadow = true; m.kill = () => { t.dispose(); m.material.dispose(); m.removeFromParent(); }; return m;
}
