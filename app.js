'use strict';
/* 容器：上下滑动切换游戏、开始和结算、收藏、列表、分享 */
const $ = s => document.querySelector(s);
const TEST = /[?&]test\b/.test(location.search);

/* ---------- 存档：无痕模式或存储被禁用时退回内存 ---------- */
const Store = {
  d: { lv: {}, best: {}, like: {}, sec: {}, seen: {}, snd: true, tip: 0 },
  load() {
    try {
      const o = JSON.parse(localStorage.getItem('huahuawan') || '{}');
      if (o && typeof o === 'object') for (const k in this.d) if (typeof o[k] === typeof this.d[k] && o[k] !== null) this.d[k] = o[k];
    } catch (e) { /* 存档坏了就重新开始 */ }
  },
  save() { try { localStorage.setItem('huahuawan', JSON.stringify(this.d)); } catch (e) { /* 存不了就算了 */ } }
};
Store.load(); Snd.on = Store.d.snd;

const HEART = '<svg class="hp" viewBox="0 0 24 24"><path d="M12 21s-7.500-4.900-9.600-9.200C.8 8.300 2.600 4.500 6.300 4.500c2.300 0 4.200 1.300 5.700 3.400 1.500-2.100 3.400-3.400 5.700-3.400 3.700 0 5.500 3.800 3.900 7.300C19.500 16.100 12 21 12 21z"/></svg>';
const hud = s => s.replace(/♥/g, HEART); /* 内容都是游戏自己写的，没有外来文字 */
/* ---------- 一屏 = 一个舞台，负责一个游戏的画面和输入 ---------- */
const TOP = 56, BOT = 62;
class Stage {
  constructor() {
    this.el = document.createElement('section'); this.el.className = 'slide';
    this.el.innerHTML = `<canvas></canvas><div class="shade"></div>
      <div class="hud"><button class="x" aria-label="退出这局"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><b class="ha"></b><span class="hb"></span></div>
      <div class="info"><h2></h2><p></p><small></small></div><div class="start"><i></i>点一下开始</div>
      <div class="result"><div class="card"><i class="halo"></i><canvas class="trophy"></canvas><h3></h3><div class="num"></div><p></p><button class="again"></button><span class="up">上滑换一个游戏</span></div></div>
      <div class="strip"><span>从这里上滑，换下一个</span></div>`;
    this.cv = this.el.querySelector('canvas'); this.c = this.cv.getContext('2d');
    this.W = 390; this.H = 600; this.def = null; this.state = 'idle';
    this.el.querySelector('.x').onclick = () => { if (!Feed.moved) this.idle(); };
    this.el.querySelector('.again').onclick = () => { if (!Feed.moved) this.play(); };
  }
  q(s) { return this.el.querySelector(s); }
  layout(keep) {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    const st = getComputedStyle(document.documentElement), sa = parseFloat(st.getPropertyValue('--st')) || 0, sb = parseFloat(st.getPropertyValue('--sb')) || 0;
    const T = TOP + sa, B = BOT + sb, area = Math.max(120, h - T - B);
    this.k = keep ? Math.min(w / 390, area / this.H) : Math.min(w / 390, area / 470);
    if (!keep) this.H = area / this.k;
    this.ox = (w - 390 * this.k) / 2; this.oy = T + (keep ? (area - this.H * this.k) / 2 : 0);
    this.dpr = Math.min(2, window.devicePixelRatio || 1); Art.rs = this.k * this.dpr;
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr);
    this.L = -this.ox / this.k; this.R = 390 - this.L; this.U = -this.oy / this.k; this.D = (h - this.oy) / this.k;
  }
  load(def) {
    this.def = def; this.layout(false);
    this.q('.info h2').textContent = def.name; this.q('.info p').textContent = def.how;
    this.idle();
  }
  /* 新开一局 */
  make(demo) {
    this.demo = demo; this.level = Math.max(1, Math.floor(+Store.d.lv[this.def.id]) || 1); this.best = Store.d.best[this.def.id] || 0;
    this.fx = []; this.timers = []; this.t = 0; this.shk = 0; this.over = null; this.msg = null; this.gest = null; this.botWait = 0.6; this.held = false;
    this.hudA = this.hudB = null; this.hud('', '');
    this.o = this.def.make(this);
  }
  setState(s) { this.state = s; this.el.dataset.s = s; }
  idle() {
    this.layout(false); this.make(true); this.setState('idle');
    const d = Store.d, id = this.def.id;
    this.q('.info small').textContent = this.def.kind === 'level' ? `第 ${this.level} 关` : this.best ? `最高 ${this.best}${this.def.unit || ''}` : '还没有记录';
    Feed.sync();
  }
  play() {
    Snd.unlock(); this.layout(false); this.make(false); this.setState('play'); this.playT = 0; this.s('go');
    if (!Store.d.seen[this.def.id]) { Store.d.seen[this.def.id] = 1; Store.save(); }
    this.say(this.def.how, 2.6); Feed.sync();
  }
  /* 按实际时间推进 */
  frame(dt) {
    if (!this.def) return;
    dt = Math.min(dt, 0.05); this.t += dt;
    if (!this.over) {
      if (this.demo) this.runBot(dt);
      const n = dt > 0.022 ? 2 : 1; for (let i = 0; i < n && !this.over; i++) if (this.o.update) this.o.update(dt / n);
      if (this.state === 'play') this.playT += dt;
    } else if ((this.over.t -= dt) <= 0 && !this.over.done) { this.over.done = true; this.demo ? this.make(true) : this.showResult(); }
    for (let i = this.timers.length - 1; i >= 0; i--) { const m = this.timers[i]; if ((m.t -= dt) <= 0) { this.timers.splice(i, 1); m.f(); } }
    for (const p of this.fx) { p.a += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.g) p.vy += p.g * dt; }
    this.fx = this.fx.filter(p => p.a < p.life); this.shk = Math.max(0, this.shk - dt * 28);
    if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
    this.draw();
  }
  draw() {
    const c = this.c, k = this.k * this.dpr; if (!this.def || !k) return;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#111'; c.fillRect(0, 0, this.cv.width, this.cv.height);
    const sx = this.shk ? rnd(-this.shk, this.shk) : 0, sy = this.shk ? rnd(-this.shk, this.shk) : 0;
    this.base = [k, 0, 0, k, (this.ox + sx) * this.dpr, (this.oy + sy) * this.dpr]; c.setTransform(...this.base);
    c.save(); this.o.draw(c); c.restore(); c.globalAlpha = 1;
    for (const p of this.fx.some(q => q.word) ? this.fx.filter(q => !q.word).concat(this.fx.filter(q => q.word)) : this.fx) {
      const u = 1 - p.a / p.life;
      if (p.clip) { const n = FXN[p.clip], t = p.a / p.life, i = n > 1 ? Math.min(n - 1, t * n | 0) : 0; if (p.add) c.globalCompositeOperation = 'lighter'; c.globalAlpha = n > 1 ? 1 : Math.min(1, (1 - t) * 2) * 0.6; Fxs.put(c, p.clip + i, p.x, p.y, p.w * (n > 1 ? 1 : 0.7 + Math.min(0.3, t * 1.5)), p.col, p.spin ? p.a * 0.9 : p.rot); c.globalCompositeOperation = 'source-over'; continue; }
      if (p.word) { const t = p.a, k = t < 0.12 ? 0.3 + t / 0.12 * 0.95 : t < 0.22 ? 1.25 - (t - 0.12) * 2.5 : 1 + Math.sin(t * 9) * 0.02; c.globalAlpha = Math.min(1, u * 5); Fxs.put(c, p.word, p.x, p.y - Math.max(0, t - 0.7) * 60, p.w * k); continue; }
      if (p.s) { c.globalAlpha = Math.min(1, u * 2); txt(c, p.s, p.x, p.y, p.z * (p.a < 0.12 ? 0.6 + p.a / 0.12 * 0.5 : 1), p.col, { st: 'rgba(20,20,40,.75)' }); }
      else if (p.ring) { c.globalAlpha = u; c.lineWidth = 4 * u + 1; c.strokeStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.ring * (1 - u * 0.7), 0, TAU); c.stroke(); }
      else { c.globalAlpha = Math.min(1, u * 1.9); const z = p.z * (0.45 + u * 0.55); if (p.k) { c.save(); c.translate(p.x, p.y); c.rotate(p.a * p.k); c.fillStyle = p.col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.785, q = i % 2 ? z * 0.42 : z * 1.7; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore(); } else { disc(c, p.x, p.y, z, p.col); disc(c, p.x - z * 0.3, p.y - z * 0.3, z * 0.35, 'rgba(255,255,255,.7)'); } }
    }
    c.globalAlpha = 1;
    if (this.msg && this.state === 'play') {
      c.font = `700 15px ${FONT}`; const w = Math.min(366, c.measureText(this.msg.s).width + 30), a = Math.min(1, this.msg.t * 3);
      c.globalAlpha = a * 0.82; const y = this.def.msgY || 8; box(c, 195 - w / 2, y, w, 32, 16, '#15161c'); c.globalAlpha = a; txt(c, this.msg.s, 195, y + 16, 15, '#fff', { w: 700 }); c.globalAlpha = 1;
    }
  }
  /* ---- 提供给游戏用的接口 ---- */
  bg(c, a, b) { const g = c.createLinearGradient(0, this.U, 0, this.D); g.addColorStop(0, a); g.addColorStop(1, b || a); c.fillStyle = g; c.fillRect(this.L - 12, this.U - 12, this.R - this.L + 24, this.D - this.U + 24); }
  /* 不动的背景先画好一张，每帧直接贴 */
  /* 整屏背景图：保持比例铺满，慢慢呼吸 */
  pic(c, name, a, b) {
    const q = Bgs.get(name); if (!q.ok) { this.bg(c, a || '#6fb1ff', b || '#3f5fd8'); return false; }
    const w = this.R - this.L + 24, h = this.D - this.U + 24, W = q.img.naturalWidth, H = q.img.naturalHeight, k = Math.max(w / W, h / H), z = 1; c.drawImage(q.img, (W - w / k * z) / 2, (H - h / k * z) / 2, w / k * z, h / k * z, this.L - 12, this.U - 12, w, h); return true;
  }
  /* 播放一段特效：名字、位置、大小、颜色、时长 */
  fxp(name, x, y, w, col, dur = 0.42, rot = 0, add = true) { if (this.fx.length < 260) this.fx.push({ clip: name, x, y, w, col, a: 0, life: dur, rot, add }); }
  /* 弹出立体大字 */
  word(s, y = this.H * 0.34, w = 260) { this.fx = this.fx.filter(p => !p.word && p.clip !== 'Rays'); this.fx.push({ clip: 'Rays', x: 195, y, w: w * 1.35, col: '#ffe98a', a: 0, life: 0.9, add: true, spin: 1 }); this.fx.push({ word: 'w' + s, x: 195, y, w, a: 0, life: 1 }); }
  /* 连击：越连越夸张 */
  praise(n, y) { const L = ['不错', '漂亮', '厉害', '太棒了', '完美']; if (n < 1) return; this.word(L[Math.min(4, n - 1)], y, 210 + Math.min(4, n) * 18); if (n > 2) this.shake(4 + n); if (n > 3) this.fxp('Confetti', 195, this.H * 0.48, 400, null, 1.1, 0, false); }
  pre(fn) { let key = '', d; return k => { const n = [this.L, this.R, this.U, this.D, this.k * this.dpr, Object.values(Bgs.m).filter(b => b.ok).length].join(); if (n !== key) { key = n; d = this.pre0(fn); } d(k); }; } /* 屏幕尺寸变了就重画 */
  pre0(fn) {
    const p = 14, w = this.R - this.L + p * 2, h = this.D - this.U + p * 2, q = this.k * this.dpr, x = this.L - p, y = this.U - p, cv = this.bgCv || (this.bgCv = document.createElement('canvas')); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q); const c = cv.getContext('2d');
    c.setTransform(q, 0, 0, q, -x * q, -y * q); c.save(); fn(c); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-over'; const e = Math.ceil(p * q); c.drawImage(cv, e, e, cv.width - e * 2, cv.height - e * 2, 0, 0, cv.width, cv.height); return k => k.drawImage(cv, x, y, w, h);
  }
  s(n) { if (!this.demo) Snd.play(n); }
  buzz(ms) { if (!this.demo && Snd.on && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* 不支持就跳过 */ } }
  burst(x, y, col, n = 10, v = 150) {
    if (this.fx.length > 260) return; if (n >= 6 && this.fx.length < 150) this.fx.push({ clip: 'Boom', x, y, w: 46 + n * 4.6 + v * 0.13, col: shadeHex(col.length === 7 ? col : '#ffffff', 0.35), a: 0, life: 0.38, add: true, rot: rnd(0, 6) });
    for (let i = 0; i < n; i++) { const a = rnd(0, TAU), s = rnd(v * 0.3, v); this.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, g: 420, a: 0, life: rnd(0.4, 0.85), z: rnd(2.4, 6.4), col: i % 4 === 3 ? '#ffffff' : col, k: i % 3 === 0 ? rnd(-9, 9) : 0 }); }
  }
  ring(x, y, col, r = 40) { this.fx.push({ x, y, ring: r, a: 0, life: 0.4, col }); }
  text(x, y, s, col = '#fff', z = 20) { this.fx.push({ x: clamp(x, 40, 350), y, vy: -48, s, col, z, a: 0, life: 0.95 }); }
  shake(n) { this.shk = Math.max(this.shk, n); }
  say(s, t = 1.8) { this.msg = { s, t }; }
  after(t, f) { this.timers.push({ t, f }); }
  hud(a, b) {
    a = String(a ?? ''); b = String(b ?? '');
    if (a !== this.hudA) { this.hudA = a; this.q('.ha').innerHTML = hud(a); }
    if (b !== this.hudB) { this.hudB = b; this.q('.hb').innerHTML = hud(b); }
  }
  end(win, score = 0, note = '') {
    if (this.over) return; score = Math.max(0, Math.round(score));
    if (this.held) { this.held = false; if (this.o.up) this.o.up(this.px, this.py); }
    this.over = { win, score, note, t: win ? 1.15 : 0.8 };
    this.s(win ? 'win' : 'lose'); this.buzz(win ? 30 : 60);
    if (win) { this.word('过关了', this.H * 0.36, 300); this.fxp('Confetti', 195, this.H * 0.45, 440, null, 1.15, 0, false); for (let i = 0; i < 4; i++) this.after(i * 0.12, () => this.burst(rnd(60, 330), rnd(80, this.H * 0.55), pick(PAL), 14, 240)); } else this.fxp('Puff', 195, this.H * 0.42, 260, null, 0.5, 0, false);
    if (this.demo) return;
    const d = Store.d, id = this.def.id;
    if (this.def.kind === 'level') { if (win) d.lv[id] = this.level + 1; }
    else if (score > this.best) { d.best[id] = score; this.over.record = this.best > 0; }
    d.sec[id] = (d.sec[id] || 0) + Math.round(this.playT || 0); Store.save();
  }
  showResult() {
    const o = this.over, lv = this.def.kind === 'level';
    this.q('.card h3').textContent = lv ? (o.win ? '过关了' : '差一点') : (o.record ? '新纪录' : '这局结束');
    this.q('.num').textContent = lv ? `第 ${this.level} 关` : `${o.score}${this.def.unit || ''}`;
    this.q('.card p').textContent = o.note || (lv ? (o.win ? '下一关会难一点' : '再试一次就好') : `最高 ${Math.max(this.best, o.score)}${this.def.unit || ''}`);
    this.q('.again').textContent = lv && o.win ? '下一关' : '再来一局'; const good = lv ? o.win : o.record || o.win; this.q('.card').classList.toggle('good', !!good); const t = this.q('.trophy'); t.width = t.height = 240; const k = t.getContext('2d'); im(k, good ? 'trophy' : lv ? 'clock' : 'coin', 120, 122, 226); this.setState('over'); Feed.sync();
  }
  /* ---- 输入：屏幕坐标 → 游戏坐标 ---- */
  pt(e) { const r = this.el.getBoundingClientRect(); return [(e.clientX - r.left - this.ox) / this.k, (e.clientY - r.top - this.oy) / this.k]; }
  down(x, y) { if (this.over) return; this.held = true; this.px = x; this.py = y; if (this.o.down) this.o.down(x, y); }
  move(x, y) { if (this.over || !this.held) return; this.px = x; this.py = y; if (this.o.move) this.o.move(x, y); }
  up(x, y) { if (!this.held) return; this.held = false; if (!this.over && this.o.up) this.o.up(x, y); }
  /* ---- 模拟玩家：预览时自动玩，走的是同一套输入 ---- */
  runBot(dt) {
    if (!this.gest) { if ((this.botWait -= dt) > 0) return; const a = this.o.bot && this.o.bot(); if (!a) { this.botWait = 0.12; return; } this.gest = { ...a, t: 0 }; this.down(...a.p[0]); return; }
    const a = this.gest; if ((a.t += dt * 1000) >= a.ms) { const e = a.p[a.p.length - 1]; this.move(...e); this.up(...e); this.gest = null; this.botWait = a.wait || 0; return; }
    const u = a.t / a.ms * (a.p.length - 1), i = Math.min(a.p.length - 1, Math.floor(u)), n = a.p[Math.min(a.p.length - 1, i + 1)];
    if (a.p.length > 1) this.move(lerp(a.p[i][0], n[0], u - i), lerp(a.p[i][1], n[1], u - i));
  }
}

/* ---------- 刷流 ---------- */
/* 第一轮的出场顺序：不同类型岔开 */
const ORDER = ['blast', 'hole', 'mob', 'yarn', 'soap', 'snake', 'candy', 'sled', 'arrow', 'wash', 'bus', 'paper', 'tiles', 'micro', 'pizza', 'braina', 'popit', 'maze', 'dozer', 'repair', 'tapaway', 'prank', 'rings', 'spinner', 'sheep', 'tidy', 'blast9', 'brainb', 'toybox', 'icetile'];
const byId = Object.create(null);
/* 每个游戏的图标：贴图名、底色、大小；没有现成贴图的单独画 */
const ICON = {
  blast: [c => [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 2]].forEach(([x, y, i]) => bev(c, 12 + x * 25, 24 + y * 25, 25, PAL[i])), '#3f5bff'], blast9: ['gem', '#a42fff'], candy: ['cd0', '#5fd8ff'], yarn: ['spool#ff5a86', '#ff8f7a', 1.15], bus: ['bus21#ffb02e', '#3fc06a', 1.7],
  arrow: [c => arrowIcon(c, '#2b3a67'), '#bfe8ff'], maze: [c => arrowIcon(c, '#ffc233'), '#5a2fd0'], tapaway: [c => { block(c, 20, 18, 60, 64, '#ffffff', 14, 8); c.save(); c.translate(50, 47); arrowShape(c, 19, '#2f8dff'); c.restore(); }, '#2f6bff'], rings: [c => [[36, 52, '#ff5a5f', 0.6], [64, 52, '#2f9bff', 3.6]].forEach(([x, y, col, a]) => { for (const [w, k] of [[12, shade(col, -0.25)], [8, col]]) { c.beginPath(); c.arc(x, y, 22, a, a + 5.2); c.lineWidth = w; c.lineCap = 'round'; c.strokeStyle = k; c.stroke(); } }), '#ffd35a'],
  tiles: ['berry', '#7a4fe0'], sheep: ['panda', '#5fd04a'], icetile: ['blossom', '#17b088'], braina: ['light', '#ffb02f'], brainb: ['eleph', '#4fb4ff'], prank: ['hd0_shock', '#ff6f8a'], hole: [c => { oval(c, 50, 62, 36, 22, '#7a5cff'); oval(c, 50, 62, 32, 19, '#14101f'); im(c, 'car1#ee4540', 50, 42, 74, 0.5); }, '#8ccb68'], mob: ['mob#2b8cff', '#ffb12f', 1.15], snake: ['snk#ff5a3a', '#3a2fc0'], sled: ['peng#ff4f8a', '#3fb8ff', 1.15], paper: ['cube#ff6fa3', '#2fd6c4', 1.2], pizza: ['pizza', '#ff8a3a', 1.05],
  dozer: ['dz2', '#4fa0ff', 1.3], soap: ['ore#ff8fc0', '#8f7aff', 1.05], wash: ['spray#35b0f0', '#2fc8e8'], popit: ['dome#a55fe0', '#ffd23a'], repair: ['L_mbox', '#ff9f4a'], spinner: ['L_spin#7a5cff', '#ffb83a'], tidy: ['teddy', '#8f7aff'], toybox: ['L_croc', '#ff9a3a'], micro: ['clock', '#7fd3f7'] };
function arrowShape(c, z, col) { c.beginPath(); c.moveTo(0, -z); c.lineTo(z, 0); c.lineTo(z * 0.42, 0); c.lineTo(z * 0.42, z); c.lineTo(-z * 0.42, z); c.lineTo(-z * 0.42, 0); c.lineTo(-z, 0); c.closePath(); c.fillStyle = col; c.fill(); }
function arrowIcon(c, col) { c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = col; c.beginPath(); c.moveTo(24, 74); c.lineTo(24, 38); c.lineTo(60, 38); c.stroke(); c.beginPath(); c.moveTo(60, 22); c.lineTo(80, 38); c.lineTo(60, 54); c.closePath(); c.fill(); c.beginPath(); c.moveTo(48, 74); c.lineTo(76, 74); c.stroke(); }
function icon(id) { const [a, bg, k = 1] = ICON[id], v = document.createElement('canvas'); v.width = v.height = 160; const c = v.getContext('2d'); c.fillStyle = bg; c.fillRect(0, 0, 160, 160); const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(0,0,40,.16)'); c.fillStyle = g; c.fillRect(0, 0, 160, 160); c.globalAlpha = 0.3; Fxs.put(c, 'Rays0', 80, 80, 250, '#ffffff'); c.globalAlpha = 1; c.scale(1.6, 1.6); typeof a === 'string' ? im(c, a, 50, 51, 92 * k) : a(c); return v; }
const Feed = {
  list: [], pos: 0, mode: 'all', slides: [], cur: null, moved: false, anim: false, dy: 0, h: 0,
  init() {
    GAMES.forEach(g => byId[g.id] = g);
    this.track = $('#track'); this.rail = $('#rail');
    for (let i = 0; i < 3; i++) { const s = new Stage(); this.slides.push(s); this.track.append(s.el); }
    const want = location.hash.slice(1); if (byId[want]) this.list = [want];
    this.input(); this.show();
  },
  /* 选下一个：先把没刷到的都过一遍，之后按喜欢和游玩时长加权，近期刷过的不重复 */
  nextId() {
    if (this.mode === 'like') { const L = GAMES.filter(g => Store.d.like[g.id]).map(g => g.id); if (L.length) { const last = this.list[this.list.length - 1]; return L[(L.indexOf(last) + 1) % L.length]; } this.mode = 'all'; }
    const used = new Set(this.list), fresh = ORDER.find(i => !used.has(i)); if (fresh) return fresh;
    const near = new Set(this.list.slice(-14)), tagSec = {}; let sum = 1;
    GAMES.forEach(g => { const s = Store.d.sec[g.id] || 0; tagSec[g.tag] = (tagSec[g.tag] || 0) + s; sum += s; });
    const C = GAMES.filter(g => !near.has(g.id)).map(g => [g.id, 1 + (Store.d.like[g.id] ? 2 : 0) + 4 * (tagSec[g.tag] || 0) / sum]);
    let r = Math.random() * C.reduce((a, b) => a + b[1], 0); for (const [id, w] of C) if ((r -= w) <= 0) return id; return C[0][0];
  },
  at(i) { while (this.list.length <= i) this.list.push(this.nextId()); return this.list[i]; },
  /* 摆好 上一个 / 当前 / 下一个 */
  show() {
    this.h = this.track.clientHeight || innerHeight; const want = [this.pos - 1, this.pos, this.pos + 1], free = this.slides.filter(s => !want.includes(s.i));
    for (const i of want) {
      if (i < 0) continue; const id = this.at(i); let s = this.slides.find(s => s.i === i && s.def && s.def.id === id);
      if (!s) { s = free.pop() || this.slides.find(s => !want.includes(s.i) || s.def.id !== this.list[s.i]); s.i = i; s.load(byId[id]); s.draw(); if (byId[id].bg) [].concat(byId[id].bg).forEach(b => Bgs.get(b)); }
      s.el.style.transform = `translateY(${(i - this.pos) * 100}%)`; s.el.classList.toggle('on', i === this.pos); if (i === this.pos) this.cur = s;
    }
    this.slides.forEach(s => { if (!want.includes(s.i) || s.i < 0) { s.i = -9; s.el.style.transform = 'translateY(300%)'; s.el.classList.remove('on'); } });
    this.setY(0, false); if (this.cur.state !== 'idle' || !this.cur.demo) this.cur.idle(); this.sync();
    try { history.replaceState(null, '', location.pathname + location.search + '#' + this.cur.def.id); } catch (e) { /* 个别内置浏览器不允许 */ }
  },
  reset(ids) { this.list = ids; this.pos = 0; this.slides.forEach(s => { s.i = -9; }); this.show(); },
  setY(y, smooth) { this.dy = y; this.track.style.transition = smooth ? 'transform .26s cubic-bezier(.2,.8,.25,1)' : 'none'; this.track.style.transform = `translate3d(0,${y}px,0)`; },
  go(d) {
    if (this.anim) return; if (d < 0 && this.pos === 0) { this.setY(0, true); return; }
    this.anim = true; if (this.cur.state === 'play') this.cur.setState('idle'); this.setY(-d * this.h, true);
    setTimeout(() => { this.anim = false; this.pos += d; this.show(); if (Store.d.tip < 3) { Store.d.tip++; Store.save(); } }, 270);
  },
  sync() {
    if (!this.cur || !this.cur.def) return; const s = this.cur.state; document.body.dataset.s = s;
    $('#like').classList.toggle('yes', !!Store.d.like[this.cur.def.id]); $('#like').setAttribute('aria-pressed', !!Store.d.like[this.cur.def.id]);
    $('#snd').classList.toggle('off', !Snd.on); $('#tabAll').classList.toggle('sel', this.mode === 'all'); $('#tabLike').classList.toggle('sel', this.mode === 'like');
    $('#tip').classList.toggle('show', Store.d.tip < 1 && s === 'idle');
  },
  input() {
    const root = $('#feed'); let p = null;
    root.addEventListener('pointerdown', e => {
      Snd.unlock(); if (p || this.anim || (e.pointerType === 'mouse' && e.button)) return;
      const s = this.cur, onBtn = e.target.closest('button'), strip = e.target.closest('.strip'); this.moved = false;
      p = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), ly: e.clientY, lt: performance.now(), v: 0, btn: !!onBtn, game: s.state === 'play' && !strip && !onBtn, drag: false };
      if (p.game) { s.down(...s.pt(e)); e.preventDefault(); }
    });
    addEventListener('pointermove', e => {
      if (!p || e.pointerId !== p.id) return; const s = this.cur;
      if (p.game) { s.move(...s.pt(e)); return; }
      const dy = e.clientY - p.y; if (!p.drag && Math.abs(dy) > 9 && Math.abs(dy) > Math.abs(e.clientX - p.x)) { p.drag = true; this.moved = true; }
      if (p.drag) { const now = performance.now(); if (now > p.lt) p.v = 0.6 * p.v + 0.4 * (e.clientY - p.ly) / (now - p.lt); p.ly = e.clientY; p.lt = now; this.setY(dy > 0 && this.pos === 0 ? dy * 0.25 : clamp(dy, -this.h, this.h), false); }
    });
    const done = (e, cancel) => {
      Snd.unlock(); if (!p || e.pointerId !== p.id) return; const q = p, s = this.cur; p = null;
      if (q.game) { s.up(...s.pt(e)); return; }
      if (q.drag) { const dy = e.clientY - q.y, idle = performance.now() - q.lt > 90, v = idle ? 0 : q.v; setTimeout(() => this.moved = false, 60); if (!cancel && (Math.abs(dy) > this.h * 0.18 || (Math.abs(v) > 0.35 && Math.abs(dy) > 24 && v * dy > 0))) this.go(dy < 0 ? 1 : -1); else this.setY(0, true); return; }
      if (!cancel && !q.btn && s.state === 'idle' && hyp(e.clientX - q.x, e.clientY - q.y) < 14) s.play();
    };
    addEventListener('pointerup', e => done(e, false)); addEventListener('pointercancel', e => done(e, true));
    root.addEventListener('touchmove', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    root.addEventListener('contextmenu', e => e.preventDefault());
    let wheel = 0; root.addEventListener('wheel', e => { const n = performance.now(); if (this.cur.state === 'play' || n - wheel < 650 || Math.abs(e.deltaY) < 12) return; wheel = n; this.go(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    addEventListener('keydown', e => { if ($('#sheet').classList.contains('open')) { if (e.key === 'Escape') Sheet.close(); return; } if (this.cur.state === 'play') { if (e.key === 'Escape') this.cur.idle(); return; } if (e.key === 'ArrowDown') this.go(1); if (e.key === 'ArrowUp') this.go(-1); if (e.key === 'Enter' && document.activeElement === document.body) this.cur.play(); });
    const click = (id, f) => $(id).addEventListener('click', () => { if (!this.moved && !this.anim) f(); });
    click('#like', () => { const id = this.cur.def.id; if (Store.d.like[id]) delete Store.d.like[id]; else { Store.d.like[id] = 1; Snd.play('good'); } Store.save(); this.sync(); });
    click('#snd', () => { Snd.on = !Snd.on; Store.d.snd = Snd.on; Store.save(); if (Snd.on) { Snd.unlock(); Snd.play('good'); } toast(Snd.on ? '声音已打开' : '声音已关闭'); this.sync(); });
    click('#all', () => Sheet.open()); click('#share', share);
    click('#tabAll', () => { if (this.mode !== 'all') { this.mode = 'all'; this.reset([]); } });
    click('#tabLike', () => { const L = GAMES.filter(g => Store.d.like[g.id]); if (!L.length) { toast('还没有收藏，点右边的爱心就能收藏'); return; } if (this.mode !== 'like') { this.mode = 'like'; this.reset([L[0].id]); } });
  }
};
let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1900); }
async function share() {
  const g = Feed.cur.def, url = location.href.split('?')[0].split('#')[0] + '#' + g.id;
  if (navigator.share) { try { await navigator.share({ title: g.name, text: `来玩「${g.name}」`, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('链接已复制'); } catch (e) { toast(url); }
}
/* 全部游戏 */
const Sheet = {
  open() {
    $('#grid').innerHTML = ''; for (const id of ORDER) { const g = byId[id], b = document.createElement('button'), i = icon(id), n = document.createElement('b'), s = document.createElement('small'); n.textContent = g.name; s.textContent = g.kind === 'level' ? `第 ${Store.d.lv[id] || 1} 关` : Store.d.best[id] ? `最高 ${Store.d.best[id]}` : g.tag; b.append(i, n, s); b.onclick = () => { this.close(); Feed.mode = 'all'; Feed.list.splice(Feed.pos + 1, Infinity, id); Feed.slides.forEach(s => { if (s.i > Feed.pos) s.i = -9; }); Feed.show(); Feed.go(1); }; $('#grid').append(b); }
    if (Feed.cur.state === 'play') Feed.cur.idle(); $('#sheet').classList.add('open'); $('#close').focus({ preventScroll: true });
  },
  close() { $('#sheet').classList.remove('open'); }
};
$('#close').onclick = () => Sheet.close(); $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') Sheet.close(); });

/* ---------- 主循环 ---------- */
let last = 0, errs = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = (t - last) / 1000; last = t; if (document.hidden || !Feed.cur || dt <= 0) return;
  if ($('#sheet').classList.contains('open')) return;
  try { Feed.cur.frame(dt); } catch (e) { if (TEST) throw e; console.error(e); if (++errs < 20) { try { Feed.cur.idle(); } catch (x) { Feed.go(1); } } }
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!Feed.track) return; Feed.h = Feed.track.clientHeight; Feed.slides.forEach(s => { if (!s.def || s.i < 0) return; if (s.state === 'idle') { s.layout(false); s.make(true); } else s.layout(true); s.draw(); }); }, 120); });
Art.load(v => { $('#bar').style.transform = `scaleX(${v})`; }).then(() => { Feed.init(); document.body.classList.add('ready'); requestAnimationFrame(loop); if (TEST) window.__ready = 1; }).catch(e => { $('#load p').textContent = '素材没加载出来，点一下重试'; $('#load').onclick = () => location.reload(); console.error(e); });
if (TEST) window.__t = { ICON, ORDER, icon, Art, Feed, Store, GAMES, byId, Snd };
