import * as THREE from 'three';
import { DEFAULTS, FRAME, LITE, merge } from './defaults.js';
import { LiveCube, trophy, pictureTexture, coverDraw } from './cube.js';
import { Hand, loadHand, POSES, poseFrom, clonePose } from './hands.js';
import { Stage, LAND, PADX, PADZ, fmt } from './scene.js';
import { tr } from './i18n.js';
import { sfx, setAudio } from './audio.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = THREE.Quaternion, $ = (i) => document.getElementById(i);
const api = window.api || { getSettings: async () => ({}), getState: async () => ({}), saveState() {}, onSettings() {}, onLive() {}, onCommand() {}, report() {}, image: async (u) => u };
let S = merge(DEFAULTS, await api.getSettings()); const T = (s, v) => tr(S.look.lang, s, v); const store = Object.assign({ best: {}, done: 0 }, await api.getState());
await Promise.all([loadHand(LITE ? 'model/arms-lite.glb' : 'model/arms.glb'), ...['800 40px "Barlow X"', '800 40px "Be Vietnam Pro X"'].map(f => document.fonts.load(f, 'Aả×'))]);
// phone: when the frame rate stays low, drop sharpness first, then shadows
const STEPS = [[1080], [900], [720], [720, 1], [560, 1]]; let step = 0, lastRes = '';
const st = new Stage($('c')), L = new Hand(false), R = new Hand(true), hands = [L, R]
st.s.add(L, R);

// ---------- poses ----------
// All three were solved against the real hand mesh so that no vertex enters the cube, the timer or the mat.
const grip = poseFrom(POSES.grip), restP = poseFrom(POSES.rest), pickP = poseFrom(POSES.pick);
const rest = () => restP;
const HS = 1.08, MS = 0.62;                        // cube size in the hands / on the mat (the poses fit exactly these)
const cube = { obj: null, p: V(0, 0, 0), q: new Q(), s: 1, tw: null };
const frame = { p: V(0, 0, 0), q: new Q(), held: false };   // where the hands hold; frozen while the cube flies on its own
const open = { v: 1, to: 1, sp: 10 };              // 1 = hands apart, 0 = closed on the cube
const roll = [0, 1].map(() => ({ a: 0, v: 0, lift: 0 }));
const mirrorQ = (q) => new Q(q.x, -q.y, -q.z, q.w);
function gripPose(h) {                            // grip relative to the held cube, mirrored for the right hand
  const m = h === R, p = frame.p.clone(), q = m ? mirrorQ(frame.q) : frame.q.clone(); if (m) p.x *= -1;
  const g = clonePose(grip), r = roll[m ? 1 : 0];
  g.pos.x -= r.lift + open.v * 0.85 + st.push * 0.2;
  if (r.v) { const rq = new Q().setFromAxisAngle(V(0, 0, 0).setComponent(r.a, 1), r.v * (m && r.a !== 0 ? -1 : 1)); g.pos.applyQuaternion(rq); g.q.premultiply(rq); }
  g.pos.applyQuaternion(q).add(p); g.q.premultiply(q); return g;
}
const pickPose = () => { const g = clonePose(pickP); g.pos.add(V(-cube.p.x, cube.p.y, cube.p.z)); return g; };   // right hand only
const follow = (h, fn) => { h.tw = { from: fn(), fn, t: 1, dur: 0.001, arc: 0 }; };
const LIFT = new Map(hands.map(h => [h, { grip: h.liftAxis(grip), pick: h.liftAxis(pickP) }])); for (const h of hands) h.lift = LIFT.get(h).grip;
// a square turned by `a` pokes out this far: the fingers give way by the same amount
const poke = (a) => (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)) - 1) * HS / 2;
const HOLD = V(0, 1.75, 3.7), SHOW = V(0, 2.6, 5.3);
const tilt = (x, y, z = 0) => new Q().setFromEuler(new THREE.Euler(x, y, z));
const faceCam = (p) => { const d = st.cam.position.clone().sub(p); return tilt(-Math.atan2(d.y, Math.hypot(d.x, d.z)), 0); };
function cubeGo(p, q, s, dur, arc = 0, spin = 0) { cube.tw = { p0: cube.p.clone(), q0: cube.q.clone(), s0: cube.s, p, q, s, dur, arc, spin, t: 0 }; }
function cubeUpdate(dt) {
  const w = cube.tw; if (w) { w.t = Math.min(1, w.t + dt / w.dur); const k = w.t * w.t * (3 - 2 * w.t); cube.p.copy(w.p0).lerp(w.p, k); cube.p.y += Math.sin(Math.PI * w.t) * w.arc; cube.q.copy(w.q0).slerp(w.q, k); if (w.spin) cube.q.multiply(tilt((1 - k) * w.spin, (1 - k) * w.spin * 0.6)); cube.s = w.s0 + (w.s - w.s0) * k; if (w.t >= 1) cube.tw = null; }
  if (cube.obj) { cube.obj.position.copy(cube.p); cube.obj.quaternion.copy(cube.q); cube.obj.scale.setScalar(cube.s); }
}

// ---------- pile ----------
const PS = 0.47, slots = []; [[5, 2], [4, 2], [3, 2], [2, 2]].forEach(([w, d], y) => { for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) slots.push(V((x - (w - 1) / 2) * (PS + 0.03), PS / 2 + y * PS, -1.2 + z * (PS + 0.03))); });
let pile = [], flying = [];
function addPile(mesh) { pile.push(mesh); if (pile.length >= slots.length) { burst(); } }
function burst() { const n = pile.length; for (const m of pile) flying.push({ m, v: V((Math.random() - 0.5) * 7, 4 + Math.random() * 5, 1 + Math.random() * 4), w: V(Math.random() * 9 - 4, Math.random() * 9 - 4, Math.random() * 9 - 4), t: 0 }); pile = []; if (n) { sfx.burst(); st.pop(V(0, 1.6, -0.6), 220); toast(T('🎉 ĐỦ {n} KHỐI — DỌN BÀN!', { n })); } }

// ---------- queue ----------
let paid = [], free = [], joins = [], now = null, sess = {}, top = null; const waiting = () => free.length + joins.length;   // order of service: gifts, then comments and likes, then people who just walked in
const cool = new Map(), seen = new Map(), likes = new Map(), icons = {}, images = new Map();
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)) >>> 0, 7);
function letter(name) { const c = document.createElement('canvas'), h = hash(name) % 360; c.width = c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 256, 256); k.addColorStop(0, `hsl(${h} 75% 62%)`); k.addColorStop(1, `hsl(${(h + 50) % 360} 75% 38%)`); g.fillStyle = k; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.font = '800 150px "Be Vietnam Pro X"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(([...name.replace(/^@/, '')][0] || '?').toUpperCase(), 128, 138); return c; }
async function picture(u) {
  const id = u.uniqueId || u.nickname; if (images.has(id)) return images.get(id);
  let im = null; if (u.avatar) try { const src = await api.image(u.avatar); if (src) { im = new Image(); im.src = src; await im.decode(); } } catch { im = null; }
  im = im || letter(id); images.set(id, im); if (images.size > 300) images.delete(images.keys().next().value); return im;
}
function inviteImage() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 512, 512); k.addColorStop(0, '#ff3d8b'); k.addColorStop(1, '#6a3dff'); g.fillStyle = k; g.fillRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '190px "Segoe UI Emoji","Noto Color Emoji"'; g.fillText('🌹', 256, 160); const fit = (t, y, z) => { do { g.font = `800 ${z}px "Be Vietnam Pro X"`; z -= 3; } while (g.measureText(t).width > 460); g.fillText(t, 256, y); }; fit(S.look.idleTitle, 335, 88); fit(S.look.idleSub, 430, 64); return c; }
function enqueue(ev, n, count, isFree) {
  const it = { u: { uniqueId: ev.uniqueId || ev.nickname, nickname: ev.nickname, avatar: ev.avatar }, n, left: count, free: !!isFree }; picture(it.u);
  const q = isFree ? free : paid; const same = q.find(x => x.u.uniqueId === it.u.uniqueId && x.n === n); if (same) same.left += count; else q.push(it);
  if (!isFree && S.rules.bigFirst) paid = paid.map((x, i) => [x, i]).sort((a, b) => b[0].n - a[0].n || a[1] - b[1]).map(x => x[0]); hud();
}
function tierOf(ev) { const T = S.tiers.filter(t => t.on && t.coins > 0), nm = String(ev.giftName || '').trim().toLowerCase(); return T.find(t => t.gift && t.gift.trim().toLowerCase() === nm) || T.filter(t => t.coins <= (ev.unit || 0)).sort((a, b) => b.coins - a.coins)[0]; }
export function onLive(ev) {
  if (ev.type === 'gift') {
    const t = tierOf(ev); if (ev.giftImage && t && t.gift && t.gift.trim().toLowerCase() === String(ev.giftName).trim().toLowerCase() && !icons[t.n]) { icons[t.n] = 1; api.image(ev.giftImage).then(s => { if (s) { icons[t.n] = s; legend(); } }).catch(() => {}); }
    if (!t) return; const c = Math.min(ev.repeat || 1, S.rules.maxPerCombo); enqueue(ev, t.n, c); popup(ev, t, c);
    const id = ev.uniqueId || ev.nickname; sess[id] = (sess[id] || 0) + (ev.coins || 0); if (!top || sess[id] > top.coins || top.id === id) { const isNew = !top || top.id !== id; top = { id, coins: sess[id] }; if (isNew) picture(ev).then(im => { if (top.id === id) setPed('top', trophy(7, im), id); }); }
  } else if (ev.type === 'join') { greet(ev);
  } else if (ev.type === 'chat' && S.rules.freeMe) {
    const words = S.rules.meWords.split(',').map(x => x.trim().toLowerCase()).filter(Boolean), w = String(ev.comment || '').trim().toLowerCase().split(/[\s!.,]+/)[0]; if (words.includes(w)) giveFree(ev);
  } else if (ev.type === 'like' && S.rules.likesPerCube > 0) { const id = ev.uniqueId || ev.nickname, v = (likes.get(id) || 0) + ev.count; likes.set(id, v % S.rules.likesPerCube); if (v >= S.rules.likesPerCube) giveFree(ev, true); }
}
function greet(ev) { // one 2×2 per visitor; in a rush the newest arrivals are kept, they are the ones still watching
  const id = ev.uniqueId || ev.nickname, r = S.rules, t = Date.now(); if (!id || !r.freeJoin || !S.tiers.find(x => x.n === 2).on) return; const last = seen.get(id); seen.delete(id); seen.set(id, last || t);
  if (last && t - last < r.joinEvery * 60000) return; seen.set(id, t); if (seen.size > 4000) seen.delete(seen.keys().next().value);
  if (now?.u.uniqueId === id || [paid, free, joins].some(q => q.some(x => x.u.uniqueId === id))) return;
  joins.push({ u: { uniqueId: id, nickname: ev.nickname, avatar: ev.avatar }, n: 2, left: 1, free: true, join: true }); while (joins.length > r.joinWait) joins.shift(); hud();
}
function giveFree(ev, noCool) { const id = ev.uniqueId || ev.nickname, t = S.tiers.find(x => x.n === 2); if (!t.on || free.length >= 40) return; if (!noCool) { if (Date.now() - (cool.get(id) || 0) < S.rules.meCooldown * 1000) return; cool.set(id, Date.now()); } joins = joins.filter(x => x.u.uniqueId !== id); enqueue(ev, 2, 1, true); }
const total = () => paid.reduce((s, x) => s + x.left, 0);

// ---------- HUD ----------
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hud() { const n = total(); $('queue').hidden = !S.look.queue || !(n || waiting()); $('queue').innerHTML = `${T('Hàng chờ')} <b>${n}</b>${waiting() ? ` <i>+${waiting()} ${T('miễn phí')}</i>` : ''}`; api.report({ queue: n, free: waiting(), pile: pile.length, now: now ? `${now.n}×${now.n} @${now.u.uniqueId}` : 'chờ', best: store.best, done: store.done }); }
function legend() { $('legend').hidden = !S.look.legend; $('legend').innerHTML = S.tiers.filter(t => t.on && (t.coins > 0 || S.rules.freeMe || S.rules.freeJoin)).map(t => `<div style="--c:${FRAME[t.n]}">${typeof icons[t.n] === 'string' ? `<img src="${icons[t.n]}">` : `<span>${esc(t.icon)}</span>`}<b>${t.n}×${t.n}</b>${t.coins ? '' : `<em>${S.rules.freeJoin ? T('vào xem') : '“me”'}</em>`}</div>`).join(''); }
function popup(ev, t, c) { if (!S.look.popup) return; const d = document.createElement('div'); d.className = 'pop'; d.style.setProperty('--c', FRAME[t.n]); d.innerHTML = `<span>${typeof icons[t.n] === 'string' ? `<img src="${icons[t.n]}">` : esc(t.icon)}</span><div><b>${t.n}×${t.n} ×${c}</b><small>@${esc(ev.uniqueId || ev.nickname)}</small></div>`; $('pops').prepend(d); while ($('pops').children.length > 3) $('pops').lastChild.remove(); setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3000); }
let toastT; function toast(s) { const e = $('toast'); e.textContent = s; e.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => (e.className = ''), 2600); }
function setPed(k, mesh, name) { const P = st.peds[k]; if (P.cube) P.cube.kill(); P.cube = mesh; mesh.scale.setScalar(P.s); mesh.position.y = P.h + P.s / 2 + 0.03; P.G.add(mesh); P.label(name); }

// ---------- one solve ----------
const board = { n: 3, time: 0, best: null, flash: false }; let run = false, speed = 1;
const showBoard = () => { board.lang = S.look.lang; const b = store.best[board.n]; board.best = b ? { t: b.t, name: b.name } : null; st.drawBoard(board); st.lcd(fmt(board.time)); };
function* solve(job, img, demo) {
  const n = job.n, tier = S.tiers.find(t => t.n === n), obj = cube.obj = LiveCube.get(n, pictureTexture(img)); st.s.add(obj); const moves = obj.scramble([0, 0, 5, 9, 12, 16, 20, 25][n]);
  board.n = n; board.time = 0; board.flash = false; st.nameplate(demo ? '' : (job.join ? '👋 ' : '') + '@' + job.u.uniqueId, img, demo ? 0 : job.left + 1, FRAME[n]);
  // drop onto the mat
  cube.p.set(0.5, 3.6, 0.2); cube.q.copy(tilt(0.4, 0.5)); cube.s = MS; const land = V(LAND.x, MS / 2 + 0.005, LAND.z); cubeGo(land, tilt(0, 0), MS, 0.3, 0.2, 5);
  yield 0.29; if (!demo) sfx.thud(); yield 0.05;
  // grab: the clock starts as the hands leave the pads
  run = true; st.pads.forEach(p => (p.material.emissive.set('#35ff8a'))); frame.held = false; frame.p.copy(HOLD); frame.q.copy(tilt(-0.42, 0)); open.v = open.to = 1; for (const h of hands) h.go(() => gripPose(h), 0.2, 0.5); yield 0.05; cubeGo(HOLD.clone(), tilt(-0.42, 0), HS, 0.2, 0.1); if (!demo) sfx.whoosh(); yield 0.15; while (cube.tw) yield 0;
  for (const h of hands) follow(h, () => gripPose(h)); open.to = 0; yield 0.1; frame.held = true;
  const d = Math.max(0.05, tier.sec * (0.92 + Math.random() * 0.16) / moves.length); let side = 0;
  for (const m of moves) {
    const turns = Math.abs(m.d), dur = d * (turns > 1 ? 1.4 : 1), ang = m.d * Math.PI / 2; obj.begin(m); const who = m.a === 0 && m.l ? (m.l < 0 ? 0 : 1) : (side ^= 1), fl = m.a === 1 ? (m.l >= 0 ? 1 : 3) : 0; if (!demo) sfx.click();
    const lean = tilt(-0.42 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.2); cubeGo(HOLD.clone().add(V((Math.random() - 0.5) * 0.14, (Math.random() - 0.5) * 0.12, 0)), lean, HS, dur * 1.2);
    for (let t = 0; t < 1;) {
      t = Math.min(1, t + (yield 0) / dur); const k = Math.min(1, t / 0.82), e = k * k * (3 - 2 * k), a = ang * e; obj.turn(a);
      const back = t > 0.55 ? (t - 0.55) / 0.45 : 0, g = back * back * (3 - 2 * back), lim = m.a === 1 ? 0.1 : m.a === 0 ? 0.6 : 0.45;
      hands.forEach((h, i) => {
        const r = roll[i], act = i === who; r.a = m.a; r.v = act ? Math.max(-lim, Math.min(lim, a)) * (1 - g) : 0;
        const touches = m.a !== 0 || !m.l || (m.l < 0) === (i === 0), away = Math.max(touches ? poke(a - r.v) : 0, poke(r.v)); r.lift = away * 1.45;
        h.flick[0] = away * 1.05; for (let f = 1; f < 5; f++) h.flick[f] = away * 2; if (act && fl) h.flick[fl] += Math.sin(Math.PI * t) * 0.3;
      });
    }
    obj.end(); for (const r of roll) r.v = r.lift = 0; for (const h of hands) h.flick.fill(0);
  }
  // hold the finished picture up to the camera
  const big = SHOW.clone(); cubeGo(big, faceCam(big), HS, 0.2); st.pushTo = 1; yield 0.2; if (!demo) sfx.ding(); for (let t = 0; t < 1;) { t += (yield 0) / (n >= 5 ? 1.1 : 0.55); obj.shine.value = -0.2 + t * 1.5; } if (n >= 5 && !demo) st.pop(V(0, 2.6, 2.6), 90); obj.shine.value = -1;
  // put it down and slap the timer
  st.pushTo = 0; frame.held = false; open.to = 1; yield 0.07; cubeGo(land, tilt(0, 0), MS, 0.2); yield 0.04; for (const h of hands) h.go(rest, 0.2, 0.6); yield 0.2; run = false; st.pads.forEach(p => p.material.emissive.set('#ff4a4a')); if (!demo) sfx.slap();
  if (!demo) { const b = store.best[n]; if (!b || board.time < b.t) { store.best[n] = { t: board.time, name: job.u.uniqueId }; if (b) { board.flash = true; sfx.record(); st.pop(V(0, 3.6, -2.2), 70); } } store.done++; api.saveState(store); }
  yield demo ? 0.8 : 0.22;
  // right hand carries it to its place
  if (demo) { cubeGo(land.clone().setY(0.2), tilt(0, 2), 0.01, 0.3); yield 0.3; }
  else {
    const ped = n >= 5 ? st.peds[n] : null, to = ped ? ped.G.position.clone().add(V(0, ped.h + ped.s / 2 + 0.03, 0)) : slots[pile.length].clone(), s = ped ? ped.s : PS;
    const over = to.clone().add(V(0, ped ? 0.35 : 0.42, ped ? 0.12 : 0.3)); R.lift = LIFT.get(R).pick; R.go(pickPose, 0.2, 0.5); for (let t = 0; t < 1;) { t = Math.min(1, t + (yield 0) / 0.2); R.flick.fill(0.45 * t); R.flick[0] = 0.12 * t; } while (R.tw.t < 1) yield 0; follow(R, pickPose); for (let t = 0; t < 1;) { t = Math.min(1, t + (yield 0) / 0.05); R.flick.fill(0.45 * (1 - t)); R.flick[0] = 0.12 * (1 - t); }
    cubeGo(over, tilt(0, 0), MS, 0.28, 0.35 + to.y * 0.55); sfx.whoosh(); yield 0.28; while (cube.tw) yield 0; for (let t = 0; t < 1;) { t = Math.min(1, t + (yield 0) / 0.05); R.flick.fill(0.7 * t); }
    R.go(rest, 0.34, 0.95 + to.y * 0.35); yield 0.1; cubeGo(to, tilt(0, 0), s, 0.13); yield 0.14; R.flick.fill(0); R.lift = LIFT.get(R).grip; sfx.thud(); const m = trophy(n, img);
    if (ped) { setPed(n, m, job.u.uniqueId); } else { m.scale.setScalar(PS); m.position.copy(to); st.s.add(m); addPile(m); }
  }
  cube.obj = null; obj.dispose(); st.pads.forEach(p => p.material.emissive.set('#4b6bff')); yield demo ? 0.1 : 0.12; board.flash = false;
}
let gen = null, wait = 0, idleT = 0, loading = false;
async function nextJob() {
  loading = true; const src = paid.length ? paid : free.length ? free : joins, it = src[0]; if (!it) { loading = false; return; }
  it.left--; if (it.left <= 0) src.shift(); now = it; hud(); const im = await picture(it.u); speed = S.rules.autoSpeed ? 1 + Math.min(1, Math.max(0, total() - 6) / 30) : 1; gen = solve(it, im, false); wait = gen.next().value; loading = false;
}
let first = true;
export function tick(dt) {
  const g = dt * (demoRun && (paid.length || waiting()) ? 2.6 : now?.join && paid.length ? Math.max(1.8, speed) : speed); // a real gift hurries the free ones along
  if (gen) { // `yield seconds` waits, `yield 0` runs every frame and receives dt
    wait -= g; let guard = 0; while (gen && wait <= 0 && guard++ < 8) { const r = gen.next(g); if (r.done) { gen = null; now = null; hud(); if (demoRun) { demoRun = false; idleT = 0; } break; } if (r.value === 0) { wait = 0; break; } wait += r.value; }
  } else if (!loading) { if (paid.length || waiting()) nextJob(); else { idleT += dt; if (S.rules.idleDemo && idleT > (first ? 0.4 : 1.6)) { first = false; idleT = 0; speed = 1; demoRun = true; gen = solve({ n: 3, u: { uniqueId: '' }, left: 0 }, inviteImage(), true); wait = 0; } } }
  st.push += ((st.pushTo || 0) - st.push) * Math.min(1, g * 12); if (run) board.time += dt; if (!LITE || !run || (lcdT += dt) > 0.05) { lcdT = 0; showBoard(); } cubeUpdate(g); if (frame.held) { frame.p.copy(cube.p); frame.q.copy(cube.q); } open.v += Math.max(-open.sp * g, Math.min(open.sp * g, open.to - open.v)); L.update(g); R.update(g); if (L.tw) L.apply(L.pose); if (R.tw) R.apply(R.pose);
  
  for (const f of flying) { f.t += dt; f.v.y -= 11 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += f.w.x * dt; f.m.rotation.y += f.w.y * dt; if (f.t > 1.8) f.m.kill(); } flying = flying.filter(f => f.t <= 1.8);
  st.render(dt);
}
let demoRun = false, lcdT = 0;
function applyLook() {
  for (const h of hands) h.skin.color.set(S.look.skinTint);
  st.brand(S.look.brand); st.key.castShadow = S.look.shadows && !(LITE && STEPS[step][1]); setAudio(S.sound); legend(); hud(); resize();
}
function resize() { if (LITE && step < 2 && S.look.res === '720') step = 2; if (LITE && S.look.res !== lastRes) { if (lastRes && S.look.res === '1080') step = 0; lastRes = S.look.res; } st.resize(innerWidth, innerHeight, S.look.scale, STEPS[step][0]); const h = Math.min(innerHeight, innerWidth * 16 / 9), r = document.documentElement.style; r.fontSize = h / 100 + 'px'; r.setProperty('--o', (innerHeight - h) / 2 + 'px'); }
addEventListener('resize', resize);
export function command(c) {
  if (c === 'clearQueue') { paid = []; free = []; joins = []; hud(); } if (c === 'burst') burst(); if (c === 'resetBest') { store.best = {}; api.saveState(store); hud(); }
  if (c === 'resetTop') { sess = {}; top = null; const P = st.peds.top; if (P.cube) { P.cube.kill(); P.cube = null; } P.label(''); }
}
L.go(rest, 0.001); R.go(rest, 0.001); applyLook(); api.onSettings(s => { S = merge(DEFAULTS, s); applyLook(); }); api.onLive(onLive); api.onCommand(command);
window.__g = { tick, onLive, command, st, L, R, cube, HOLD, LAND, total: () => total(), pile: () => pile, roll: () => roll };
// build every size and compile the shaders before the first gift, one per idle moment
const warm = [2, 3, 4, 5, 6, 7]; { const c = LiveCube.warm(3); st.s.add(c); const t = trophy(3, letter('a')); st.s.add(t); st.r.compile(st.s, st.cam); t.removeFromParent(); if (cube.obj !== c) c.removeFromParent(); }
if (!new URLSearchParams(location.search).has('step')) {
  let last = performance.now(), fr = 0, ft = last, slow = 0;
  const fail = (e) => { console.error(e); gen = null; run = false; now = null; loading = false; demoRun = false; if (cube.obj) { cube.obj.dispose(); cube.obj = null; } for (const r of roll) r.v = r.lift = 0; for (const h of hands) h.flick.fill(0); L.go(rest, 0.2); R.go(rest, 0.2); };
  const loop = (t) => {
    requestAnimationFrame(loop); if (LITE && t - last < 12) return;   // 90/120 Hz screens: 60 fps is enough and keeps the phone cool
    const dt = Math.min(0.05, (t - last) / 1000); last = t; try { tick(dt); } catch (e) { fail(e); } fr++;
    if (t - ft > 2000) { const fps = Math.round(fr * 1000 / (t - ft)); api.report({ fps, size: [st.r.domElement.width, st.r.domElement.height] }); fr = 0; ft = t; if (warm.length) LiveCube.warm(warm.shift()); else if (LITE && document.visibilityState === 'visible') { slow = fps < 45 ? slow + 1 : 0; if (slow >= 2 && step < STEPS.length - 1) { step++; slow = 0; applyLook(); } } }
  };
  requestAnimationFrame(loop);
}
window.__ready = true;
