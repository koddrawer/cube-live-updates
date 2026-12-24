export const LITE = 'Android' in globalThis || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('lite')); // phone build
export const DEFAULTS = {
  tiktok: { username: '', signApiKey: '' },
  tiers: [
    { n: 2, on: true, gift: '', icon: '💬', coins: 0, sec: 1.6 },
    { n: 3, on: true, gift: 'Rose', icon: '🌹', coins: 1, sec: 2.4 },
    { n: 4, on: true, gift: 'Finger Heart', icon: '🫰', coins: 5, sec: 3.4 },
    { n: 5, on: true, gift: 'Doughnut', icon: '🍩', coins: 30, sec: 4.6 },
    { n: 6, on: true, gift: 'Hand Hearts', icon: '🫶', coins: 100, sec: 6 },
    { n: 7, on: true, gift: '', icon: '🎁', coins: 199, sec: 8 }
  ],
  rules: { freeJoin: true, joinEvery: 10, joinWait: 8, maxPerCombo: 20, bigFirst: true, autoSpeed: true, freeMe: true, meWords: 'me, mê, tôi', meCooldown: 60, likesPerCube: 100, idleDemo: true },
  ui: { lang: 'vi' },
  look: { lang: 'vi', brand: 'CUBE LIVE', idleTitle: 'TẶNG QUÀ', idleSub: 'ĐỂ LÊN KHỐI', skinTint: '#ffffff', legend: true, popup: true, queue: true, shadows: true, res: '1080', win: '', scale: 1 },
  sound: { sfx: 0.7, music: 0.35, musicFile: '' },
  update: { repo: 'koddrawer/cube-live-updates', branch: 'main', auto: true }
};
export const FRAME = { 2: '#ffb020', 3: '#ff2f7d', 4: '#7b61ff', 5: '#12d6b8', 6: '#ff7a1a', 7: '#ffd24a', top: '#ff4d6d' };
export function merge(a, b) {
  if (Array.isArray(a)) return Array.isArray(b) ? a.map((x, i) => (x && typeof x === 'object' ? merge(x, b[i] || {}) : (b[i] ?? x))) : structuredClone(a);
  const o = {}; for (const k in a) o[k] = a[k] && typeof a[k] === 'object' ? merge(a[k], (b || {})[k] || {}) : ((b || {})[k] ?? a[k]);
  return o;
}
