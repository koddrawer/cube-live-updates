import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { canvasTex } from './cube.js';
import { FRAME, LITE } from './defaults.js';
import { tr } from './i18n.js';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const live = (t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.anisotropy = 1; return t; };   // canvases redrawn all the time
const Matte = LITE ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial, matte = (o) => { if (LITE) delete o.roughness; return new Matte(o); };
const box = (w, h, d, r, mat) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat); m.castShadow = m.receiveShadow = true; return m; };
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
function seg(g, x, y, w, h, t, on) { // one seven-segment digit
  const m = h / 2, k = t * 0.12, e = k + t / 2, H = (X, Y, L) => { g.moveTo(X + k, Y); g.lineTo(X + e, Y - t / 2); g.lineTo(X + L - e, Y - t / 2); g.lineTo(X + L - k, Y); g.lineTo(X + L - e, Y + t / 2); g.lineTo(X + e, Y + t / 2); g.closePath(); };
  const U = (X, Y, L) => { g.moveTo(X, Y + k); g.lineTo(X + t / 2, Y + e); g.lineTo(X + t / 2, Y + L - e); g.lineTo(X, Y + L - k); g.lineTo(X - t / 2, Y + L - e); g.lineTo(X - t / 2, Y + e); g.closePath(); };
  g.beginPath(); for (const s of on) ({ a: () => H(x, y, w), g: () => H(x, y + m, w), d: () => H(x, y + h, w), f: () => U(x, y, m), b: () => U(x + w, y, m), e: () => U(x, y + m, m), c: () => U(x + w, y + m, m) })[s](); g.fill();
}
const glyphs = new Map();   // glowing digits are drawn once and then stamped
function glyph(ch, w, h, t, color, glow) {
  const k = [ch, w, h, t, color, glow].join(); let c = glyphs.get(k); if (c) return c; if (glyphs.size > 120) glyphs.clear();
  const P = 70; let g; [c, g] = mk(w + 2 * P, h + 2 * P); g.fillStyle = g.shadowColor = color; g.shadowBlur = glow; if (ch === '.') { g.beginPath(); g.arc(P, P + h, t * 0.6, 0, 7); g.fill(); } else seg(g, P, P, w, h, t, SEG[ch]); c.P = P; glyphs.set(k, c); return c;
}
export function digits(g, str, x, y, w, h, t, gap, color, ghost, glow) {
  g.save(); g.transform(1, 0, -0.09, 1, 0.09 * (y + h), 0);
  for (const ch of str) {
    if (ch === '.') { if (color) { const s = glyph('.', w, h, t, color, glow); g.drawImage(s, x - gap / 2 + t * 0.55 - s.P, y - s.P); } x += t * 1.1; continue; }
    if (ghost) { g.fillStyle = ghost; seg(g, x, y, w, h, t, 'abcdefg'); } if (color && ch !== ' ') { const s = glyph(ch, w, h, t, color, glow); g.drawImage(s, x - s.P, y - s.P); } x += w + gap;
  }
  g.restore();
}
export const fmt = (t) => Math.min(99.99, t).toFixed(2);
export const LAND = new THREE.Vector3(0, 0, 0.75), PADX = 1.3, PADZ = 2.35;

export class Stage {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const s = this.s = new THREE.Scene(); s.background = new THREE.Color('#070a18'); s.fog = new THREE.Fog('#0a0d1f', 11, 26);
    const pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.32;
    this.cam = new THREE.PerspectiveCamera(46, 9 / 16, 0.1, 80); this.camBase = new THREE.Vector3(0, 5.6, 10.4); this.look = new THREE.Vector3(0, -0.4, -0.6); this.push = 0;
    s.add(new THREE.HemisphereLight('#a8c4ff', '#2a1a20', 0.7));
    const k = this.key = new THREE.SpotLight('#ffe0c0', 150, 30, 0.62, 0.7, 2); k.position.set(2.6, 9, 6.2); k.target.position.set(0, 0.4, 0.4); k.castShadow = true; k.shadow.mapSize.setScalar(LITE ? 1024 : 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.03; k.shadow.radius = 5; k.shadow.camera.near = 3; k.shadow.camera.far = 20; s.add(k, k.target);
    const rim = (c, x, y, z, i) => { const l = new THREE.PointLight(c, i, 20, 2); l.position.set(x, y, z); s.add(l); }; rim('#4da3ff', -4.5, 3.8, -2.5, 60); rim('#c04dff', 4.5, 3.6, -2.5, 60); if (!LITE) rim('#ffb27a', -1.5, 3.4, 8, 9);
    this.backdrop(); this.table(); this.timer(); this.board(); this.pedestals(); this.confetti(); this.t = 0;
  }
  backdrop() {
    const [c, g] = mk(512, 512), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#060a1c'); gr.addColorStop(0.45, '#0d2350'); gr.addColorStop(0.72, '#2a1738'); gr.addColorStop(1, '#0a0814'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 26), new THREE.MeshBasicMaterial({ map: canvasTex(c), fog: false, toneMapped: false })); m.position.set(0, 3, -15); this.s.add(m);
    const [b, h] = mk(128, 128), rg = h.createRadialGradient(64, 64, 0, 64, 64, 62); rg.addColorStop(0, 'rgba(255,255,255,.5)'); rg.addColorStop(0.8, 'rgba(255,255,255,.62)'); rg.addColorStop(0.92, 'rgba(255,255,255,.8)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); h.fillStyle = rg; h.fillRect(0, 0, 128, 128);
    const tx = canvasTex(b); this.bokeh = []; const cols = ['#ff9a4d', '#ffb86b', '#3fb6ff', '#2ee6d6', '#a56bff', '#ff5fa2'];
    for (let i = 0; i < (LITE ? 24 : 46); i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, color: cols[i % 6], transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); const z = -9 - Math.random() * 5; sp.position.set((Math.random() - 0.5) * 13, -1.5 + Math.random() * 9, z); const k = 0.25 + Math.random() * 0.75; sp.scale.set(k, k, 1); sp.userData = { p: Math.random() * 6.28, v: 0.3 + Math.random() * 0.7, y: sp.position.y, x: sp.position.x }; this.bokeh.push(sp); this.s.add(sp); }
  }
  table() {
    const [c, g] = mk(1024, 1024); g.fillStyle = '#3a2219'; g.fillRect(0, 0, 1024, 1024);
    for (let p = 0; p < 6; p++) { const x = p * 171; g.fillStyle = `rgba(${30 + p * 9 % 25},14,8,.35)`; g.fillRect(x, 0, 171, 1024); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '20,8,4' : '120,70,44'},${Math.random() * 0.2})`; g.beginPath(); const u = x + Math.random() * 171; g.moveTo(u, 0); g.bezierCurveTo(u + 8, 340, u - 8, 680, u + 3, 1024); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(x, 0, 3, 1024); }
    const t = canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); const top = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 14.6), matte({ map: t, roughness: 0.42 })); top.position.set(0, -0.25, 2.8); top.receiveShadow = true; this.s.add(top);
    const [mc, mg] = mk(1024, 1024); this.matC = mc; this.matG = mg; this.matT = canvasTex(mc); const mat = box(4.5, 0.05, 6.4, 0.02, [0, 1, 2, 3, 4, 5].map(i => matte(i === 2 ? { map: this.matT, roughness: 0.92 } : { color: '#0c0e16' }))); mat.position.set(0, -0.025, 1.6); mat.castShadow = false; this.s.add(mat);
  }
  brand(text) {
    const g = this.matG; g.fillStyle = '#10131f'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = 'rgba(120,150,255,.06)'; g.lineWidth = 2; for (let i = 0; i <= 1024; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1024); g.moveTo(0, i); g.lineTo(1024, i); g.stroke(); }
    g.setLineDash([22, 14]); g.strokeStyle = '#6d7dff'; g.lineWidth = 5; g.strokeRect(26, 26, 972, 972); g.setLineDash([]);
    g.fillStyle = '#f4f6ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = 104; do { g.font = `800 ${z}px "Be Vietnam Pro X"`; z -= 4; } while (g.measureText(text).width > 640 && z > 20); g.fillText(text, 512, 268); this.matT.needsUpdate = true;
  }
  timer() {
    const G = this.timerG = new THREE.Group(); G.position.set(0, 0, PADZ); this.s.add(G); const dk = new THREE.MeshStandardMaterial({ color: '#171a26', roughness: 0.5 });
    const b = box(3.7, 0.16, 0.95, 0.08, dk); b.position.y = 0.08; G.add(b); this.pads = [];
    for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.43, 0.06, 40), new THREE.MeshStandardMaterial({ color: '#242a40', emissive: '#4b6bff', emissiveIntensity: 0.25, roughness: 0.6 })); p.position.set(sx * PADX, 0.18, 0); G.add(p); this.pads.push(p); }
    const h = box(1.05, 0.12, 0.62, 0.05, dk); h.position.set(0, 0.2, 0); h.rotation.x = 0.35; G.add(h);
    const [c, g] = mk(384, 176); this.lcdG = g; this.lcdT = live(canvasTex(c)); const l = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.376), new THREE.MeshStandardMaterial({ map: this.lcdT, emissive: 0xffffff, emissiveMap: this.lcdT, emissiveIntensity: 0.35, roughness: 0.4 })); l.rotation.x = -Math.PI / 2 + 0.35; l.position.set(0, 0.267, 0.018); G.add(l); this.lcd('0.00');
  }
  lcd(t) { if (t === this.lcdV) return; this.lcdV = t; const g = this.lcdG; g.fillStyle = '#b9cba6'; g.fillRect(0, 0, 384, 176); digits(g, t.padStart(5, ' '), 40, 38, 54, 100, 14, 24, '#141a12', 'rgba(20,30,16,.07)', 0); this.lcdT.needsUpdate = true; }
  board() {
    const G = this.boardG = new THREE.Group(); G.position.set(0, 2.6, -3.1); G.rotation.x = 0.16; this.s.add(G); const fr = new THREE.MeshStandardMaterial({ color: '#141828', roughness: 0.4, metalness: 0.5 });
    G.add(box(4.3, 1.12, 0.16, 0.07, fr)); const q = LITE ? 0.6 : 1, [c, g] = mk(1280 * q, 320 * q); g.scale(q, q); this.bdG = g; this.bdT = live(canvasTex(c)); [this.bgC, this.bgG] = mk(1280 * q, 320 * q); this.bgG.scale(q, q); const p = new THREE.Mesh(new THREE.PlaneGeometry(4.12, 1.03 * 0.96), new THREE.MeshBasicMaterial({ map: this.bdT, toneMapped: false })); p.position.z = 0.085; G.add(p);
    for (const x of [-1.5, 1.5]) { const l = box(0.09, 2.6, 0.09, 0.02, fr); l.position.set(x, -1.6, -0.12); G.add(l); }
    const [nc, ng] = mk(1024, 176); this.npG = ng; this.npT = canvasTex(nc); const n = this.np = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.567), new THREE.MeshBasicMaterial({ map: this.npT, transparent: true, toneMapped: false })); n.position.set(0, -0.9, 0.1); G.add(n);
  }
  drawBoard(b) { // {n,time,best:{t,name},flash}
    const key = JSON.stringify(b); if (key === this.bdV) return; this.bdV = key; const G = this.bdG, g = this.bgG, still = JSON.stringify([b.n, b.best, b.flash, b.lang]); if (still !== this.bgV) { this.bgV = still; const col = FRAME[b.n] || '#fff'; g.fillStyle = '#05070d'; g.fillRect(0, 0, 1280, 320);
    g.fillStyle = 'rgba(255,255,255,.025)'; for (let y = 0; y < 320; y += 8) g.fillRect(0, y, 1280, 3); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 18; g.lineWidth = 6; g.strokeRect(10, 10, 1260, 300);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = col; g.font = '800 128px "Barlow X"'; g.fillText(`${b.n}×${b.n}`, 52, 140); g.shadowBlur = 0;
    g.font = '800 46px "Barlow X"'; g.fillStyle = b.flash ? '#fff' : '#ffc046'; const rec = tr(b.lang, b.flash ? 'KỶ LỤC MỚI!' : 'KỶ LỤC'); g.fillText(rec, 54, 206); const rx = 54 + g.measureText(rec).width + 22; 
    if (b.best) { g.fillStyle = '#ffc046'; g.font = '800 58px "Barlow X"'; if (!b.flash) g.fillText(fmt(b.best.t), rx, 208); g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '800 40px "Barlow X"'; g.fillText('@' + clip(g, b.best.name, 330), 54, 264); } else { g.fillStyle = 'rgba(255,255,255,.4)'; g.font = '800 40px "Barlow X"'; g.fillText(tr(b.lang, 'chưa có'), 54, 264); }
    digits(g, '88.88', 508, 66, 116, 190, 31, 54, null, 'rgba(255,255,255,.045)', 0); }
    G.drawImage(this.bgC, 0, 0, 1280, 320); digits(G, fmt(b.time).padStart(5, ' '), 508, 66, 116, 190, 31, 54, b.flash ? '#ffe27a' : '#ffffff', null, 26); this.bdT.needsUpdate = true;
  }
  nameplate(name, img, left, col) {
    const g = this.npG; g.clearRect(0, 0, 1024, 176); this.np.visible = !!name; if (!name) return; g.font = '800 88px "Barlow X"'; const nm = clip(g, name, left > 1 ? 560 : 720), w = Math.min(1000, 190 + g.measureText(nm).width + (left > 1 ? 190 : 0)), x = (1024 - w) / 2;
    g.fillStyle = '#0b0d16'; g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.roundRect(x, 10, w, 156, 34); g.fill(); g.stroke();
    if (img) { g.save(); g.beginPath(); g.arc(x + 88, 88, 56, 0, 7); g.clip(); const s = Math.min(img.width, img.height); g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, x + 32, 32, 112, 112); g.restore(); }
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(nm, x + 162, 92); if (left > 1) { g.fillStyle = '#ffc046'; g.textAlign = 'right'; g.fillText('×' + left, x + w - 30, 92); } this.npT.needsUpdate = true;
  }
  pedestals() {
    this.peds = {}; const mk2 = (n, x, z, h, s) => { const G = new THREE.Group(); G.position.set(x, 0, z); this.s.add(G); const col = FRAME[n]; const b = box(1.02, h, 1.02, 0.06, new THREE.MeshStandardMaterial({ color: '#151826', roughness: 0.45, metalness: 0.3 })); b.position.y = h / 2; G.add(b);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.035, 1.05), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 })); ring.position.y = h - 0.1; G.add(ring);
      const [c, g] = mk(512, 160), t = canvasTex(c), l = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.3125), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); l.position.set(0, h - 0.32, 0.53); G.add(l);
      const P = this.peds[n] = { G, h, s, cube: null, label: (nm) => { g.clearRect(0, 0, 512, 160); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = nm ? '#fff' : col; g.font = `800 ${nm ? 74 : 90}px "Barlow X"`; g.fillText(nm ? '@' + clip(g, nm, 440) : n === "top" ? "TOP" : `${n}×${n}`, 256, 80); t.needsUpdate = true; } }; P.label(''); };
    mk2(5, -1.92, -0.4, 0.55, 0.78); mk2(6, 1.92, -0.4, 0.55, 0.82); mk2(7, -2.0, -2.55, 1.35, 0.9);
    // right rear stand: the biggest supporter of the session
    mk2('top', 2.0, -2.55, 1.35, 0.9); 
  }
  confetti() { const N = LITE ? 130 : 260, m = this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 0.14), new THREE.MeshBasicMaterial({ side: 2, toneMapped: false }), N); m.frustumCulled = false; this.cp = Array.from({ length: N }, () => ({ l: 0 })); const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); const c = new THREE.Color(); for (let i = 0; i < N; i++) { m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#ff2f7d', '#ffd24a', '#12d6b8', '#7b61ff', '#fff'][i % 5])); } this.s.add(m); this.co = o; }
  pop(pos, n = 90) { let k = 0; for (const p of this.cp) { if (p.l > 0) continue; if (k++ >= n) break; const a = Math.random() * 6.28, v = 1 + Math.random() * 3; Object.assign(p, { l: 1.6 + Math.random(), x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * v, vy: 2.5 + Math.random() * 4, vz: Math.sin(a) * v * 0.6, r: Math.random() * 6, w: 4 + Math.random() * 9 }); } }
  resize(w, h, scale = 1, px = 1080) { // px = wanted width in real pixels (phone only, never above what the screen has)
    const a = w / h; this.r.setPixelRatio(LITE ? Math.min(devicePixelRatio, px / Math.max(1, Math.min(w, h * 9 / 16))) * scale : Math.min(2, devicePixelRatio) * scale); this.r.setSize(w, h, false); this.cam.aspect = a;
    this.cam.fov = a < 0.5625 ? 2 * Math.atan(Math.tan(23 * Math.PI / 180) * 0.5625 / a) * 180 / Math.PI : 46; this.cam.updateProjectionMatrix();   // tall phones: keep the full table width
  }
  render(dt) {
    this.t += dt; const t = this.t; for (const b of this.bokeh) { const u = b.userData; b.position.y = u.y + Math.sin(t * 0.2 * u.v + u.p) * 0.5; b.position.x = u.x + Math.cos(t * 0.14 * u.v + u.p) * 0.4; b.material.opacity = 0.26 + 0.18 * Math.sin(t * u.v + u.p); }
    this.cam.position.set(this.camBase.x + Math.sin(t * 0.55) * 0.1, this.camBase.y + Math.sin(t * 0.8) * 0.05 - this.push * 0.25, this.camBase.z - this.push * 0.5); this.cam.lookAt(this.look.x, this.look.y, this.look.z);
    let any = false; this.cp.forEach((p, i) => { if (p.l <= 0) return; any = true; p.l -= dt; p.vy -= 7 * dt; p.vx *= 0.985; p.vz *= 0.985; if (p.vy < -1.6) p.vy = -1.6; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; const o = this.co; o.position.set(p.x, p.y, p.z); o.rotation.set(p.r, p.r * 0.7, p.r * 0.3); o.scale.setScalar(p.l > 0 ? Math.min(1, p.l * 2) : 0); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); }); if (any) this.conf.instanceMatrix.needsUpdate = true;
    for (const k in this.peds) if (this.peds[k].cube) this.peds[k].cube.rotation.y += dt * 0.7; this.r.render(this.s, this.cam);
  }
}
export function clip(g, s, w) { s = String(s); if (g.measureText(s).width <= w) return s; const a = [...s]; while (a.length && g.measureText(a.join('') + '…').width > w) a.pop(); return a.join('') + '…'; }
