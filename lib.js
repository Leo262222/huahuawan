'use strict';
/* 通用工具：数学、绘图、声音。所有游戏共用，不依赖外部库 */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const hyp = (x, y) => Math.sqrt(x * x + y * y);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const inBox = (x, y, b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const DIR4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const PAL = ['#ff3f52', '#1f8fff', '#ffc413', '#1fc95a', '#a24dff', '#ff7a1a', '#12c8e8', '#ff5cb0'];

/* 游戏注册表 */
const GAMES = [];
const game = d => GAMES.push(d);

/* 模拟玩家的手势：点按、拖动。游戏的 bot() 返回这种对象 */
const tap = (x, y, wait = 0.25) => ({ p: [[x, y]], ms: 70, wait });
const drag = (x1, y1, x2, y2, ms = 260, wait = 0.2) => ({ p: [[x1, y1], [x2, y2]], ms, wait });

/* ---------- 绘图 ---------- */
const shadeCache = new Map();
function shade(hex, k) {
  const key = hex + k; let r = shadeCache.get(key);
  if (!r) {
    const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
    const f = v => Math.round(v + (t - v) * a);
    r = `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
    if (shadeCache.size > 800) shadeCache.clear();
    shadeCache.set(key, r);
  }
  return r;
}
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const box = (c, x, y, w, h, r, col) => { rr(c, x, y, w, h, r); c.fillStyle = col; c.fill(); };
const disc = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fillStyle = col; c.fill(); };
const oval = (c, x, y, a, b, col) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), 0, 0, TAU); c.fillStyle = col; c.fill(); };
const line = (c, x1, y1, x2, y2, w, col) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); };
const FONT = 'system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
function txt(c, s, x, y, size, col = '#fff', o = {}) {
  c.font = o.w ? `${o.w} ${size}px ${FONT}` : `800 ${size}px Num,${FONT}`; c.textAlign = o.a || 'center'; c.textBaseline = 'middle';
  if (o.st) { c.lineJoin = 'round'; c.lineWidth = o.sw || size * 0.22; c.strokeStyle = o.st; c.strokeText(s, x, y); }
  c.fillStyle = col; c.fillText(s, x, y);
}
/* 自动换行，返回占用高度 */
function wrap(c, s, x, y, size, maxW, col, o = {}) {
  c.font = o.w ? `${o.w} ${size}px ${FONT}` : `800 ${size}px Num,${FONT}`;
  const L = []; let cur = '';
  for (const ch of s) { if (ch === '\n' || c.measureText(cur + ch).width > maxW) { L.push(cur); cur = ch === '\n' ? '' : ch; } else cur += ch; }
  if (cur) L.push(cur);
  L.forEach((t, i) => txt(c, t, x, y + i * size * 1.35, size, col, o));
  return L.length * size * 1.35;
}
/* 预渲染小图，反复使用，避免每帧重画渐变 */
const sprites = new Map(), SK = 2.5;
function spr(key, w, h, fn, pad = 6) {
  let s = sprites.get(key);
  if (!s) {
    if (sprites.size > 700) sprites.clear();
    s = document.createElement('canvas');
    s.width = Math.ceil((w + pad * 2) * SK); s.height = Math.ceil((h + pad * 2) * SK);
    const k = s.getContext('2d'); k.scale(SK, SK); k.translate(pad, pad); fn(k);
    s.lw = s.width / SK; s.lh = s.height / SK; s.pad = pad; sprites.set(key, s);
  }
  return s;
}
const put = (c, s, x, y) => c.drawImage(s, x - s.pad, y - s.pad, s.lw, s.lh);
/* 有厚度的圆角方块 */
function block(c, x, y, w, h, col, r = 9, d = 5) {
  w = Math.round(w); h = Math.round(h);
  put(c, spr(`b${w}|${h}|${col}|${r}|${d}`, w, h, k => {
    box(k, 0, d * 0.7, w, h, r, 'rgba(20,10,50,.28)'); box(k, 0, 0, w, h, r, shade(col, -0.45)); box(k, 0, 0, w, h - d * 0.45, r, shade(col, -0.22));
    rr(k, 0, 0, w, h - d, r); let g = k.createLinearGradient(0, 0, 0, h - d); g.addColorStop(0, shade(col, 0.42)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.1)); k.fillStyle = g; k.fill();
    if (w > 14 && h - d > 12) { rr(k, 1.2, 1.2, w - 2.4, h - d - 2.4, r - 1); k.lineWidth = 1.6; g = k.createLinearGradient(0, 0, 0, h - d); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,.3)'); k.strokeStyle = g; k.stroke(); const q = Math.min(6, (h - d) * 0.14); rr(k, r * 0.55 + 1, 3.2, w - r * 1.1 - 2, (h - d) * 0.3, q + 3); k.fillStyle = 'rgba(255,255,255,.34)'; k.fill(); }
  }), x, y);
}
/* 有光泽的球 */
function ball(c, x, y, r, col) {
  const R = Math.max(2, Math.round(r));
  const s = spr(`o${R}|${col}`, R * 2, R * 2, k => {
    const g = k.createRadialGradient(R * 0.7, R * 0.6, R * 0.1, R, R, R);
    g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.32));
    disc(k, R, R, R, g); oval(k, R * 0.72, R * 0.5, R * 0.34, R * 0.2, 'rgba(255,255,255,.55)');
  }, 2);
  put(c, s, x - R, y - R);
}
/* ---------- 贴图：素材工具/pack.py 渲染的图集，品红部位可以换色 ---------- */
const shadeHex = (hex, k) => { const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k), f = v => Math.round(v + (t - v) * a); return '#' + (1 << 24 | f(n >> 16) << 16 | f(n >> 8 & 255) << 8 | f(n & 255)).toString(16).slice(1); };
const Art = {
  sheets: [], cache: new Map(), rs: 2,
  load(tick) {
    let n = 0; return Promise.all(Array.from({ length: SHEETS + FXSHEETS }, (_, i) => new Promise((ok, no) => { const m = new Image(); m.onload = async () => { try { await m.decode(); } catch (e) { /* 老浏览器没有 decode，直接用 */ } /* 先解码铺到画布上，免得玩的时候第一次用到才解码、卡一下 */ try { const v = document.createElement('canvas'); v.width = m.naturalWidth; v.height = m.naturalHeight; const k = v.getContext('2d', { willReadFrequently: true }); k.drawImage(m, 0, 0); k.getImageData(0, 0, 1, 1); this.sheets[i] = v; } catch (e) { this.sheets[i] = m; } tick(++n / (SHEETS + FXSHEETS)); ok(); }; m.onerror = () => no(new Error('素材没有加载成功')); m.src = (i < SHEETS ? `s${i}` : `f${i - SHEETS}`) + '.webp?v=3'; })));
  },
  /* 取某个大小的图，缩小和换色的结果都缓存 */
  get(id, size) {
    const h = id.indexOf('#'), name = h < 0 ? id : id.slice(0, h), q = SPR[name]; if (!q) throw new Error('没有这个素材：' + name);
    const want = size * this.rs * 1.05; let lv = q[7]; for (const v of [40, 56, 80, 112, 160, 240]) if (v >= want && v < q[7]) { lv = v; break; }
    const key = id + '|' + lv; let cv = this.cache.get(key); if (cv) return cv;
    const f = lv / q[7]; let w = q[3], hh = q[4], src = this.sheets[q[0]], sx = q[1], sy = q[2];
    cv = document.createElement('canvas'); cv.width = w; cv.height = hh; let k = cv.getContext('2d', { willReadFrequently: true }); k.drawImage(src, sx, sy, w, hh, 0, 0, w, hh);
    if (h >= 0) { const n = parseInt(id.slice(h + 1), 16), R = n >> 16, G = n >> 8 & 255, B = n & 255, im = k.getImageData(0, 0, w, hh), d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.min(d[i], d[i + 2]) - d[i + 1]; if (m <= 0 || !d[i + 3]) continue; const g = d[i + 1], e = d[i] - Math.min(d[i], d[i + 2]), z = d[i + 2] - Math.min(d[i], d[i + 2]), u = m / 255 * 1.06; d[i] = g + R * u + e; d[i + 1] = g + G * u; d[i + 2] = g + B * u + z; } k.putImageData(im, 0, 0); }
    while (f < 1 && w * 0.5 >= q[3] * f) { const a = document.createElement('canvas'); a.width = Math.max(1, w >> 1); a.height = Math.max(1, hh >> 1); a.getContext('2d').drawImage(cv, 0, 0, a.width, a.height); cv = a; w = a.width; hh = a.height; }
    const tw = Math.max(1, Math.round(q[3] * f)), th = Math.max(1, Math.round(q[4] * f)); if (tw < w) { const a = document.createElement('canvas'); a.width = tw; a.height = th; a.getContext('2d').drawImage(cv, 0, 0, tw, th); cv = a; }
    if (this.cache.size > 900) this.cache.clear(); this.cache.set(key, cv); return cv;
  }
};
/* 特效帧：黑白的可以染色，彩色的直接用 */
const Fxs = {
  cache: new Map(), base: { Boom: 210, Puff: 130, Splash: 150, Beam: 460, Swirl: 200, Flame: 120, Confetti: 400, Rays: 420 },
  tint(name, col) { const k = name + col; let v = this.cache.get(k); if (v) return v; const q = FXP[name]; v = document.createElement('canvas'); v.width = q[3]; v.height = q[4]; const c = v.getContext('2d'); c.drawImage(Art.sheets[SHEETS + q[0]], q[1], q[2], q[3], q[4], 0, 0, q[3], q[4]); c.globalCompositeOperation = 'source-in'; c.fillStyle = col; c.fillRect(0, 0, q[3], q[4]); if (this.cache.size > 160) this.cache.clear(); this.cache.set(k, v); return v; },
  put(c, name, x, y, w, col, rot) { const q = FXP[name], h = w * q[8] / q[7]; if (q[3] < 2) return; const dx = q[5] * w, dy = q[6] * h, dw = q[3] / q[7] * w, dh = q[4] / q[8] * h; if (rot) { c.save(); c.translate(x, y); c.rotate(rot); x = y = 0; } if (col) c.drawImage(this.tint(name, col), x + dx, y + dy, dw, dh); else c.drawImage(Art.sheets[SHEETS + q[0]], q[1], q[2], q[3], q[4], x + dx, y + dy, dw, dh); if (rot) c.restore(); }
};
/* 背景图：用到哪张取哪张，没到之前先用纯色 */
const Bgs = { m: {}, get(n) { let q = this.m[n]; if (!q) { q = this.m[n] = { img: new Image(), ok: false }; q.img.onload = () => { q.ok = true; }; q.img.src = `bg/${n}.webp?v=3`; } return q; } };
/* im：以格子中心对齐；st：以落脚点对齐（站在地上的东西） */
function im(c, id, x, y, s, r = 0, fl = 1) {
  const h = id.indexOf('#'), q = SPR[h < 0 ? id : id.slice(0, h)], cv = Art.get(id, s), w = q[3] / q[7] * s, hh = q[4] / q[7] * s;
  if (!r && fl === 1) { c.drawImage(cv, x + q[5] * s, y + q[6] * s, w, hh); return; }
  c.save(); c.translate(x, y); if (r) c.rotate(r); if (fl !== 1) c.scale(fl, 1); c.drawImage(cv, q[5] * s, q[6] * s, w, hh); c.restore();
}
function st(c, id, x, y, s, r = 0, fl = 1) {
  const h = id.indexOf('#'), q = SPR[h < 0 ? id : id.slice(0, h)], f = q[8] * s; if (!r) { im(c, id, x, y - f, s, 0, fl); return; }
  c.save(); c.translate(x, y); c.rotate(r); im(c, id, 0, -f, s, 0, fl); c.restore();
}
/* 宝石方块：四面切角 + 内芯发光 */
function bev(c, x, y, s, col) {
  s = Math.round(s); put(c, spr(`v${s}|${col}`, s, s, k => {
    const b = s * 0.16, P = (f, ...p) => { k.beginPath(); for (let i = 0; i < p.length; i += 2) k.lineTo(p[i], p[i + 1]); k.closePath(); k.fillStyle = f; k.fill(); }; rr(k, 0.4, 0.4, s - 0.8, s - 0.8, s * 0.13); k.fillStyle = shade(col, -0.55); k.fill(); rr(k, 1.2, 1.2, s - 2.4, s - 2.4, s * 0.11); k.save(); k.clip();
    P(shade(col, 0.58), 0, 0, s, 0, s - b, b, b, b); P(shade(col, 0.28), 0, 0, b, b, b, s - b, 0, s); P(shade(col, -0.16), s, 0, s, s, s - b, s - b, s - b, b); P(shade(col, -0.38), 0, s, b, s - b, s - b, s - b, s, s);
    let g = k.createLinearGradient(b, b, s - b, s - b); g.addColorStop(0, shade(col, 0.2)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, 0.1)); k.fillStyle = g; k.fillRect(b, b, s - 2 * b, s - 2 * b);
    P('rgba(255,255,255,.2)', b, b, s - b, b, b, s - b); k.restore(); oval(k, s * 0.29, s * 0.25, s * 0.09, s * 0.05, 'rgba(255,255,255,.9)');
  }, 1), x, y);
}
/* 连绵的山坡，做远景用 */
function hills(c, S, y, amp, col, seed) { c.beginPath(); c.moveTo(S.L - 12, S.D + 12); for (let x = S.L - 12; x <= S.R + 24; x += 12) c.lineTo(x, y - amp * (0.5 + 0.35 * Math.sin(x * 0.012 + seed) + 0.25 * Math.sin(x * 0.027 + seed * 2.3))); c.lineTo(S.R + 24, S.D + 12); c.closePath(); c.fillStyle = col; c.fill(); }
/* 画布里的按钮 */
function btn(c, b, label, col, on = true) {
  c.globalAlpha = on ? 1 : 0.45; block(c, b.x, b.y, b.w, b.h, col, 12, 4); txt(c, label, b.x + b.w / 2, b.y + b.h / 2 - 2, b.f || 14, '#fff'); c.globalAlpha = 1;
}

/* 拇指摇杆：按哪儿哪儿就是中心。keep=true 时松手后方向保留 */
function stick(keep) {
  const j = { on: false, x0: 0, y0: 0, dx: 0, dy: 0,
    down(x, y) { j.on = true; j.x0 = x; j.y0 = y; if (!keep) j.dx = j.dy = 0; },
    move(x, y) {
      if (!j.on) return; const a = x - j.x0, b = y - j.y0, l = hyp(a, b);
      if (l < 6) return; const m = Math.min(1, l / 42); j.dx = a / l * m; j.dy = b / l * m;
      if (l > 60) { j.x0 = x - a / l * 60; j.y0 = y - b / l * 60; }
    },
    up() { j.on = false; if (!keep) j.dx = j.dy = 0; },
    draw(c) { if (!j.on) return; c.globalAlpha = 0.35; disc(c, j.x0, j.y0, 44, '#fff'); c.globalAlpha = 0.8; disc(c, j.x0 + j.dx * 30, j.y0 + j.dy * 30, 19, '#fff'); c.globalAlpha = 1; } };
  return j;
}

/* ---------- 声音：全部现场合成 ---------- */
const Snd = {
  ac: null, on: true,
  unlock() {
    try {
      if (!this.ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.ac = new A(); }
      if (this.ac.state !== 'running') this.ac.resume().catch(() => {});
    } catch (e) { this.ac = null; }
  },
  tone(f, d, type = 'sine', v = 0.12, to = 0, at = 0) {
    const a = this.ac; if (!a || !this.on || a.state !== 'running') return;
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  },
  last: {},
  play(n) {
    const now = performance.now(); if (now - (this.last[n] || 0) < 35) return; this.last[n] = now;
    const T = (...a) => this.tone(...a);
    switch (n) {
      case 'tick': T(620, 0.05, 'triangle', 0.09); break;
      case 'pop': T(rnd(380, 520), 0.09, 'sine', 0.16, 900); break;
      case 'cut': T(rnd(180, 260), 0.05, 'triangle', 0.1, 120); break;
      case 'put': T(260, 0.08, 'triangle', 0.14, 180); break;
      case 'coin': T(980, 0.07, 'square', 0.04); T(1400, 0.1, 'square', 0.04, 0, 0.05); break;
      case 'good': T(660, 0.1, 'triangle', 0.12); T(880, 0.14, 'triangle', 0.12, 0, 0.07); break;
      case 'bad': T(220, 0.2, 'sawtooth', 0.06, 120); break;
      case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.2, 'triangle', 0.13, 0, i * 0.09)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => T(f, 0.24, 'triangle', 0.1, 0, i * 0.13)); break;
      case 'go': T(300, 0.14, 'triangle', 0.1, 700); break;
    }
  }
};
