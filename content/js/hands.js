import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
// Arm model: "FREE GameReady [FPS Female Arms]" by BAMEN (sketchfab.com/bamenwo05), CC-BY-4.0
const V3 = THREE.Vector3, Q = THREE.Quaternion, X = new V3(1, 0, 0), Z = new V3(0, 0, 1);
const LEN = 2.95, FN = ['index', 'middle', 'ring', 'pinky'];   // LEN = wrist to middle fingertip, in scene units
export const POSES = {"grip": [-1.6171, -0.0878, 1.4348, 1.6264, 0.1261, 0.0827, -0.4153, -0.2946, 0.1955, 0.7277, 0.3077, 0.6884, 0.0655, -0.2272, 0.6152, 0.3995, -0.1051, 0.6813, 0.1138, 0.1506, 0.5968, 0.0976, 0.2186], "pick": [-1.408, 1.3538, 0.8944, 2.3309, -0.981, 1.1989, -0.2318, -0.3612, 0.028, 0.1305, 0.2064, -0.0307, 0.7954, -0.2248, 0.0428, 1.0861, 0.14, 0.106, 0.9311, 0.2243, 0.172, 0.682, 0.2253], "rest": [-1.849, 0.6465, 3.5975, 3.2137, -1.406, 1.6397, -0.148, 0.4598, -0.3818, 0.3436, 0.2939, 0.1315, 0.1644, 0.1287, 0.1555, 0.1951, 0.03, 0.1599, 0.1981, -0.0597, 0.157, 0.1983, -0.1694]};
const e = new THREE.Euler();
// pose = wrist position + orientation + 17 joint angles, always written for the LEFT hand (the right one is mirrored)
export const poseFrom = (p) => ({ pos: new V3(p[0], p[1], p[2]), q: new Q().setFromEuler(new THREE.Euler(p[3], p[4], p[5])), j: p.slice(6) });
export const clonePose = (p) => ({ pos: p.pos.clone(), q: p.q.clone(), j: p.j.slice() });
const NAMES = { 'HandL_04': 'wrist', 'ForearmL_03': 'forearm', 'ShoulderL_00': 'upper' };
[['pinky', '1', ['05', '06', '07', '08', '047']], ['ring', '2', ['09', '010', '011', '012', '048']], ['middle', '3', ['013', '014', '015', '016', '049']], ['index', '4', ['017', '018', '019', '020', '050']]].forEach(([f, d, id]) =>
  ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].forEach((s, i) => { NAMES[i < 4 ? `Finger_${d}${i + 1}L_${id[i]}` : `Finger_${d}4L_end_${id[4]}`] = `${f}-finger-${s}`; }));
Object.assign(NAMES, { Finger_51L_021: 'thumb-metacarpal', Finger_52L_022: 'thumb-phalanx-proximal', Finger_53L_023: 'thumb-phalanx-distal', Finger_53L_end_051: 'thumb-tip' });
let base = null;
export async function loadHand(url) {
  const root = (await new GLTFLoader().loadAsync(url)).scene, meshes = []; root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
  root.updateMatrixWorld(true); const cx = (m) => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.min.x + m.geometry.boundingBox.max.x; };
  const left = meshes.reduce((a, b) => (cx(a) < cx(b) ? a : b)); for (const m of meshes) if (m !== left) m.removeFromParent(); left.name = 'handSkin';
  for (const t of ['map', 'normalMap', 'roughnessMap']) if (left.material[t]) left.material[t].anisotropy = 8; base = root;
}
export class Hand extends THREE.Group {
  constructor(mirror) {
    super(); this.mirror = mirror; this.rig = new THREE.Group(); this.fore = new THREE.Group(); this.upper = new THREE.Group(); this.add(this.rig, this.fore, this.upper);
    const m = clone(base), B = this.B = {}; m.traverse(o => { B[NAMES[o.name] || o.name] = o; }); m.updateMatrixWorld(true);
    const at = (n) => B[n].getWorldPosition(new V3());
    // bring the model into the hand frame used by every pose: fingers -Y, palm +X, thumb side -Z, wrist at the origin
    const w = at('wrist'), f = at('middle-finger-phalanx-proximal').sub(w).normalize(), side = at('index-finger-phalanx-proximal').sub(at('pinky-finger-phalanx-proximal')); side.addScaledVector(f, -side.dot(f)).normalize();
    const k = LEN / at('middle-finger-tip').distanceTo(w), M = new THREE.Matrix4().makeBasis(f.clone().cross(side), f.clone().negate(), side.clone().negate()).setPosition(w).invert().premultiply(new THREE.Matrix4().makeScale(k, k, k));
    const norm = new THREE.Group(); norm.matrixAutoUpdate = false; norm.matrix.copy(M); norm.add(m); this.rig.add(norm); this.updateMatrixWorld(true);
    // the hand, forearm and upper arm move on their own so the wrist can bend toward the shoulder
    const el = at('forearm'), sh = at('upper'); this.elbow0 = el.clone().normalize(); this.L1 = el.length(); this.upper0 = sh.clone().sub(el).normalize(); this.L2 = sh.distanceTo(el);
    this.upper.position.copy(el); this.updateMatrixWorld(true); this.rig.attach(B.wrist); this.fore.attach(B.forearm); this.upper.attach(B.upper);
    const sk = B.handSkin; this.skin = sk.material = sk.material.clone(); this.skin.side = THREE.FrontSide; this.skin.envMapIntensity = 0.9; sk.castShadow = sk.receiveShadow = true; sk.frustumCulled = false;
    this.updateMatrixWorld(true); this.rest = {}; for (const n of Object.values(NAMES)) { const b = B[n], pq = new Q(); b.parent.getWorldQuaternion(pq); this.rest[n] = { q: b.quaternion.clone(), P: pq, Pi: pq.clone().invert() }; }
    this.tf = at('thumb-tip').sub(at('thumb-phalanx-proximal')).normalize().cross(new V3(0.75, -0.65, 0)).normalize();
    this.lift = X; this.pose = null; this.tw = null; this.flick = [0, 0, 0, 0, 0]; this.shoulder = new V3(-2.3, 3.2, 14); this.pole = new V3(-1, 0.25, 0); this.wristBend = 0;
    if (mirror) this.scale.x = -1;
  }
  bend(name, q) { const r = this.rest[name]; this.B[name].quaternion.copy(r.Pi).multiply(q).multiply(r.P).multiply(r.q); }
  apply(p) {
    this.rig.position.copy(p.pos); this.rig.quaternion.copy(p.q); const j = p.j, F = this.flick, q = new Q();
    this.bend('thumb-metacarpal', new Q().setFromAxisAngle(this.lift, F[0]).multiply(q.setFromEuler(e.set(j[0], j[1], j[2])))); this.bend('thumb-phalanx-proximal', q.setFromAxisAngle(this.tf, j[3])); this.bend('thumb-phalanx-distal', q.setFromAxisAngle(this.tf, j[4]));
    FN.forEach((f, i) => { const a = 5 + i * 3, k = F[i + 1];
      this.bend(f + '-finger-phalanx-proximal', new Q().setFromAxisAngle(X, j[a + 2]).multiply(q.setFromAxisAngle(Z, j[a] - k)));
      this.bend(f + '-finger-phalanx-intermediate', q.setFromAxisAngle(Z, j[a + 1] - k * 0.5)); this.bend(f + '-finger-phalanx-distal', q.setFromAxisAngle(Z, j[a + 1] * 0.65 - k * 0.2)); });
    this.arm(p);
  }
  arm(p) { // two-bone IK from the wrist back to a shoulder beside the camera
    const d = this.shoulder.clone().sub(p.pos), len = d.length(), u = d.divideScalar(len), D = Math.min(len, (this.L1 + this.L2) * 0.998), a = (this.L1 ** 2 - this.L2 ** 2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, this.L1 ** 2 - a * a));
    const side = this.pole.clone().addScaledVector(u, -this.pole.dot(u)).normalize(), el = u.clone().multiplyScalar(a).addScaledVector(side, h), from = this.elbow0.clone().applyQuaternion(p.q), to = el.clone().normalize();
    this.wristBend = from.angleTo(to); this.fore.position.copy(p.pos); this.fore.quaternion.setFromUnitVectors(from, to).multiply(p.q);
    const up = u.clone().multiplyScalar(D).sub(el).normalize(); this.upper.position.copy(p.pos).add(el); this.upper.quaternion.setFromUnitVectors(this.upper0.clone().applyQuaternion(this.fore.quaternion), up).multiply(this.fore.quaternion);
  }
  // axis that carries the thumb tip straight off the cube's front face in the given pose
  liftAxis(p) {
    this.lift = X; this.flick.fill(0); this.apply(p); this.updateMatrixWorld(true); const loc = (n) => this.rig.worldToLocal(this.B[n].getWorldPosition(new V3()));
    const lever = loc('thumb-tip').sub(loc('thumb-metacarpal')), out = Z.clone().applyQuaternion(p.q.clone().invert()); return lever.cross(out).normalize();
  }
  go(fn, dur, arc = 0) { this.tw = { from: this.pose ? clonePose(this.pose) : fn(), fn, t: 0, dur: Math.max(dur, 0.001), arc }; }
  update(dt) {
    const w = this.tw; if (!w) return; w.t = Math.min(1, w.t + dt / w.dur); const k = w.t * w.t * (3 - 2 * w.t), to = w.fn(), f = w.from;
    const p = this.pose = { pos: f.pos.clone().lerp(to.pos, k), q: f.q.clone().slerp(to.q, k), j: to.j.map((v, i) => f.j[i] + (v - f.j[i]) * k) };
    p.pos.y += Math.sin(Math.PI * w.t) * w.arc; this.apply(p);
  }
}
