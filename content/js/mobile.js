// Android shell: gives the game and the control panel the same window.api the PC app has. Does nothing on PC.
(() => {
  if (typeof structuredClone === 'undefined') window.structuredClone = (o) => JSON.parse(JSON.stringify(o));
  if (window !== parent && parent.api) { window.api = parent.api; document.documentElement.classList.add('phone'); return; }
  const A = window.Android; if (!A) return; document.documentElement.classList.add('phone');
  const gl = document.createElement('canvas').getContext('webgl2'), im = HTMLScriptElement.supports && HTMLScriptElement.supports('importmap');
  if (!gl || !im) { addEventListener('DOMContentLoaded', () => { document.body.innerHTML = '<p style="padding:30vh 24px;font:18px/1.5 sans-serif;color:#fff;text-align:center">Máy cần cập nhật "Android System WebView" (và Chrome) trong CH Play, rồi mở lại app.<br><br>Please update "Android System WebView" and Chrome in the Play Store, then reopen the app.</p>'; }); }
  if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const L = {}, on = (n) => (f) => (L[n] = L[n] || []).push(f), fire = (n, d) => (L[n] || []).forEach(f => { try { f(d); } catch (e) { console.error(e); } });
  const deep = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? deep(a[k] && typeof a[k] === 'object' ? a[k] : {}, b[k]) : b[k]; return a; };
  let settings = get('settings'), status = { state: 'idle', message: 'Chưa kết nối' }, picking = null;
  // TikTok runs in a worker so decoding never costs the game a frame; Java only moves bytes
  const w = new Worker('js/tiktok-worker.js');
  w.onmessage = ({ data: m }) => { if (m.k === 'live') fire('live', m.d); else if (m.k === 'status') fire('status', status = m.d); else if (m.k === 'http') A.http(m.id, m.d); else if (m.k === 'wsOpen') A.wsOpen(m.id, m.d); else if (m.k === 'wsSend') A.wsSend(m.id, m.d); else if (m.k === 'wsClose') A.wsClose(m.id); };
  w.onerror = (e) => fire('status', status = { state: 'error', message: 'Lỗi TikTok: ' + (e.message || '') });
  window.__native = (kind, id, d) => w.postMessage({ k: kind, id, d });
  window.__music = (name) => { if (picking) picking(name || null); picking = null; };
  let un = 0; const uw = {}; window.__upd = (id, r) => { uw[id]?.(r); delete uw[id]; };
  const upd = (apply) => new Promise(r => { if (!A.update) return r({ ok: false, message: 'Bản này cần cài lại file APK mới' }); const u = settings.update || {}; uw[++un] = r; A.update(un, apply, u.repo || 'koddrawer/cube-live-updates', u.branch || 'main'); });
  const ok = (f) => async (a) => f(a), blobs = {};
  window.api = {
    getSettings: ok(() => settings), setSettings: ok((p) => { settings = deep(settings, p); put('settings', settings); fire('settings', settings); return settings; }),
    getState: ok(() => get('state')), saveState: ok((s) => put('state', s)),
    image: ok((u) => (/^data:image\//.test(u) ? u : /^https:/.test(u) ? '/img?u=' + encodeURIComponent(u) : null)),
    connect: ok((o) => { w.postMessage({ k: 'connect', d: o }); return { ok: true }; }), disconnect: ok(() => w.postMessage({ k: 'disconnect' })), status: ok(() => status),
    test: ok((e) => fire('live', e)), command: ok((c) => fire('command', c)), report: ok((r) => fire('report', r)),
    pickMusic: () => new Promise(r => { picking = r; A.pickMusic(); }), mediaUrl: (n) => blobs[n] || '/media/' + encodeURIComponent(n),
    checkUpdate: () => upd(false), applyUpdate: () => upd(true), version: ok(async () => ({ shell: A.version(), content: (await (await fetch('version.json')).json()).version })),
    onLive: on('live'), onStatus: on('status'), onSettings: on('settings'), onCommand: on('command'), onReport: on('report')
  };
  // panel: tap the game, a gear shows for 3 s, so nothing stays on screen while live
  addEventListener('DOMContentLoaded', () => {
    const st = document.createElement('style'); st.textContent = '#gear{position:fixed;left:14px;bottom:26px;width:54px;height:54px;border-radius:50%;border:0;background:#0b0e18e6;color:#fff;font-size:26px;opacity:0;pointer-events:none;transition:opacity .2s}#gear.new::after{content:"";position:absolute;right:4px;top:4px;width:13px;height:13px;border-radius:50%;background:#ff2f7d}#gear.on{opacity:1;pointer-events:auto}#panel{position:fixed;inset:0;border:0;width:100%;height:100%;background:#10131f;display:none}#panel.on{display:block}'; document.head.append(st);
    const g = Object.assign(document.createElement('button'), { id: 'gear', textContent: '⚙' }); g.setAttribute('aria-label', 'Mở bảng điều khiển'); document.body.append(g); let t, f;
    const show = (ms) => { g.classList.add('on'); clearTimeout(t); t = setTimeout(() => g.classList.remove('on'), ms); }; document.getElementById('c').addEventListener('click', () => show(3000)); show(6000);
    const panel = (o) => { if (o && !f) { f = document.createElement('iframe'); f.id = 'panel'; f.src = 'control.html'; document.body.append(f); } if (f) f.classList.toggle('on', o); }; window.__panel = panel;
    const boot = setInterval(() => { if (!window.__ready) return; clearInterval(boot); A.ready?.(); if (settings.update?.auto !== false) setTimeout(() => window.api.checkUpdate().then(r => g.classList.toggle('new', !!(r.ok && r.has))), 4000); }, 500);
    g.addEventListener('click', () => { g.classList.remove('on'); panel(true); });
    window.__exit = () => (settings.ui?.lang === 'en' ? 'Exit Cube Live?|Exit|Stay' : 'Thoát Cube Live?|Thoát|Ở lại');
    window.__back = () => { if (f && f.classList.contains('on')) { panel(false); return true; } return false; };
  });
})();
