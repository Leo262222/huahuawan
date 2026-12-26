'use strict';
/* 益智类 15 款。关卡都由“先有解法再出题”的方式生成，保证能过 */

/* 近景人物：身体和头分开，换表情只换头 */
function person(c, x, y, k, o = {}) {
  c.save(); c.translate(x, y); c.scale(k, k); if (o.rot) c.rotate(o.rot); oval(c, 0, 56, 26, 6, 'rgba(40,20,10,.2)');
  const m = o.mood === 'happy' ? 'ok' : o.mood || 'ok', h = { '#d9a441': 1, '#22252b': 2, '#b5482c': 3 }[o.hair] || 0;
  im(c, 'body' + (o.col || '#2f9bff'), 0, 20, 88); im(c, o.bald ? 'hd9_shock' : `hd${h}_${o.look && m === 'ok' ? 'look' : m}`, 0, -27, 62); c.restore();
}
const hearts = n => '♥'.repeat(Math.max(0, n));

/* ================= 拼方块 / 宝石拼块 ================= */
const SHAPES = ['1', '11', '111', '1111', '11111', '1/1', '1/1/1', '1/1/1/1', '1/1/1/1/1', '11/11', '111/111', '11/11/11', '111/111/111', '10/11', '01/11', '11/10', '11/01', '100/111', '001/111', '111/100', '111/001', '10/10/11', '01/01/11', '11/10/10', '11/01/01', '110/011', '011/110', '10/11/01', '01/11/10', '111/010', '010/111', '10/11/10', '01/11/01', '100/100/111', '111/001/001'].map(s => {
  const r = s.split('/'), cells = []; r.forEach((a, y) => [...a].forEach((v, x) => { if (v === '1') cells.push([x, y]); })); return { cells, w: r[0].length, h: r.length };
});
function blocksGame(S, lv) {
  const N = 8, cs = Math.floor(Math.min(45, (S.H - 176) / N)), bx = (390 - cs * N) / 2, by = 44 + Math.max(0, (S.H - 580) * 0.3), ty = by + cs * N + 12, ps = Math.min(23, (S.H - ty - 8) / 5), LIFT = 46;
  const occ = new Uint8Array(64), col = Array(64).fill(null), gem = new Uint8Array(64); let tray = [], held = null, score = 0, combo = 0, gems = 0, fade = [];
  const fit = (o, p, gx, gy) => gx >= 0 && gy >= 0 && gx + p.w <= N && gy + p.h <= N && p.cells.every(([x, y]) => !o[(gy + y) * N + gx + x]);
  const full = o => { const L = []; for (let i = 0; i < N; i++) { let a = 1, b = 1; for (let j = 0; j < N; j++) { a &= o[i * N + j]; b &= o[j * N + i]; } if (a) L.push(Array.from({ length: N }, (_, j) => i * N + j)); if (b) L.push(Array.from({ length: N }, (_, j) => j * N + i)); } return L; };
  /* 找最好的落点，发牌和模拟玩家都用它 */
  function best(o, p) {
    let r = null;
    for (let gy = 0; gy <= N - p.h; gy++) for (let gx = 0; gx <= N - p.w; gx++) {
      if (!fit(o, p, gx, gy)) continue; const t = o.slice(); p.cells.forEach(([x, y]) => t[(gy + y) * N + gx + x] = 1);
      const L = full(t); let v = L.length * 34; L.forEach(l => l.forEach(i => { if (gem[i]) v += 25; })); L.forEach(l => l.forEach(i => t[i] = 0));
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (t[y * N + x]) { v -= 0.5; continue; } let k = 0; for (const [dx, dy] of DIR4) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= N || b >= N || t[b * N + a]) k++; } v -= k === 4 ? 9 : k === 3 ? 3 : k * 0.4; }
      if (!r || v > r.v) r = { v, gx, gy, t };
    }
    return r;
  }
  function deal() {
    for (let k = 0; k < 24; k++) {
      const a = [0, 1, 2].map(() => ({ ...pick(SHAPES), c: pick(PAL) })); let o = occ, ok = true;
      for (const p of a) { const b = best(o, p); if (!b) { ok = false; break; } o = b.t; }
      if (ok || k === 23) { tray = a; return; }
    }
  }
  if (lv) {
    const rows = new Uint8Array(N), cols = new Uint8Array(N), all = shuffle([...Array(64).keys()]), n = Math.min(24, 10 + S.level * 2), g = Math.min(14, 4 + S.level); let k = 0;
    for (const i of all) { if (k >= n) break; const x = i % N, y = i / N | 0; if (rows[y] > 4 || cols[x] > 4) continue; rows[y]++; cols[x]++; occ[i] = 1; col[i] = '#8a93ad'; if (k < g) { gem[i] = 1; gems++; } k++; }
  }
  deal();
  const at = (x, y) => ({ gx: Math.round((x - held.p.w * cs / 2 - bx) / cs), gy: Math.round((y - LIFT - held.p.h * cs - by) / cs) });
  function drop() {
    const { p, i } = held, { gx, gy } = at(held.x, held.y); held = null; if (!fit(occ, p, gx, gy)) { S.s('tick'); return; }
    tray[i] = null; p.cells.forEach(([x, y]) => { const k = (gy + y) * N + gx + x; occ[k] = 1; col[k] = p.c; }); score += p.cells.length; S.s('put');
    const L = full(occ), kill = new Set(L.flat());
    if (L.length) {
      combo++; const pts = L.length * L.length * 10 * combo; score += pts; S.s(L.length > 1 || combo > 1 ? 'good' : 'pop'); S.buzz(15); if (L.length > 1) S.shake(5);
      kill.forEach(k => { const x = bx + (k % N + 0.5) * cs, y = by + ((k / N | 0) + 0.5) * cs; fade.push({ x, y, c: col[k], t: 0.25 }); if (gem[k]) { gem[k] = 0; gems--; S.burst(x, y, '#7df3ff', 9); } else S.burst(x, y, col[k], 3, 90); occ[k] = 0; col[k] = null; });
      S.text(195, by + cs * 4, (combo > 1 ? `连消 ${combo}  ` : '') + '+' + pts, '#ffe35a', 26);
    } else combo = 0;
    if (lv && gems <= 0) return S.end(true, score);
    if (tray.every(t => !t)) deal();
    if (!tray.some(t => t && best(occ, t))) { S.say('放不下了', 2); S.end(false, score, lv ? '' : '没有空位了'); }
  }
  return {
    down(x, y) { if (y < ty - 14) return; const i = clamp(Math.floor(x / 130), 0, 2); if (tray[i]) { held = { p: tray[i], i, x, y }; S.s('tick'); } },
    move(x, y) { if (held) { held.x = x; held.y = y; } }, up() { if (held) drop(); },
    update(dt) { fade = fade.filter(f => (f.t -= dt) > 0); S.hud(lv ? `宝石 ${gems}` : score, lv ? `第 ${S.level} 关` : S.best ? `最高 ${S.best}` : ''); },
    draw(c) {
      lv ? S.bg(c, '#3b2a72', '#1d1846') : S.bg(c, '#3f59b5', '#273a86'); box(c, bx - 6, by - 6, cs * N + 12, cs * N + 12, 12, 'rgba(10,14,44,.55)');
      let pre = null, hot = new Set(); if (held) { const a = at(held.x, held.y); if (fit(occ, held.p, a.gx, a.gy)) { pre = new Set(held.p.cells.map(([x, y]) => (a.gy + y) * N + a.gx + x)); const t = occ.slice(); pre.forEach(i => t[i] = 1); hot = new Set(full(t).flat()); } }
      for (let i = 0; i < 64; i++) {
        const x = bx + i % N * cs, y = by + (i / N | 0) * cs; box(c, x + 1, y + 1, cs - 2, cs - 2, 5, 'rgba(255,255,255,.06)');
        if (occ[i]) bev(c, x, y, cs, hot.has(i) ? held.p.c : col[i]); else if (pre && pre.has(i)) { c.globalAlpha = 0.45; bev(c, x, y, cs, held.p.c); c.globalAlpha = 1; }
        if (gem[i]) im(c, 'gem', x + cs / 2, y + cs / 2 - 1, cs * 0.92);
      }
      for (const f of fade) { c.globalAlpha = f.t * 4; const r = cs * (0.5 + (0.25 - f.t)); box(c, f.x - r, f.y - r, r * 2, r * 2, 6, '#fff'); c.globalAlpha = 1; }
      tray.forEach((p, i) => { if (!p || (held && held.i === i)) return; const x0 = 65 + i * 130 - p.w * ps / 2, y0 = (ty + S.H) / 2 - p.h * ps / 2; c.globalAlpha = best(occ, p) ? 1 : 0.35; p.cells.forEach(([x, y]) => bev(c, x0 + x * ps, y0 + y * ps, ps, p.c)); c.globalAlpha = 1; });
      if (held) { const p = held.p, x0 = held.x - p.w * cs / 2, y0 = held.y - LIFT - p.h * cs; p.cells.forEach(([x, y]) => bev(c, x0 + x * cs, y0 + y * cs, cs, p.c)); }
    },
    bot() { let r = null; tray.forEach((p, i) => { if (!p) return; const b = best(occ, p); if (b && (!r || b.v > r.b.v)) r = { b, p, i }; }); if (!r) return null; return drag(65 + r.i * 130, (ty + S.H) / 2, bx + (r.b.gx + r.p.w / 2) * cs, by + (r.b.gy + r.p.h) * cs + LIFT, 420, 0.25); }
  };
}
game({ id: 'blast', name: '拼方块', tag: '益智', kind: 'score', unit: ' 分', how: '拖方块上去，填满一行或一列就消除', make: S => blocksGame(S, false) });
game({ id: 'blast9', name: '宝石拼块', tag: '益智', kind: 'level', how: '拼满带宝石的行或列，收集所有宝石', make: S => blocksGame(S, true) });

/* ================= 糖果三消 ================= */
const CANDY = ['#ff4d5e', '#ffb52e', '#35c46a', '#2f8dff', '#b45cff', '#ff7a2e'];
const candyDraw = (c, x, y, r, t, sp) => im(c, sp === '*' ? 'cdx' : 'cd' + t + sp, x, y, r * 2.24);
game({ id: 'candy', name: '糖果对对碰', tag: '三消', kind: 'level', how: '滑动交换相邻糖果，三个一样就消除',
  make(S) {
    const W = 7, H = 8, cs = Math.floor(Math.min(53, (S.H - 62) / H)), bx = (390 - cs * W) / 2, by = 46 + Math.max(0, (S.H - 62 - cs * H) * 0.35), nc = S.level < 4 ? 5 : 6, goal = Math.min(2700, 1500 + S.level * 110);
    let g = [], st = 'idle', moves = 18, score = 0, chain = 0, sw = null, grab = null, wait = 0, hit = null;
    const mk = t => ({ t, sp: '', dx: 0, dy: 0 }), cell = (x, y) => g[y] && g[y][x];
    const runs = () => {
      const R = []; for (let y = 0; y < H; y++) for (let x = 0; x < W;) { const t = g[y][x].sp === '*' ? -1 : g[y][x].t; let e = x + 1; while (e < W && g[y][e].t === t && g[y][e].sp !== '*' && t >= 0) e++; if (e - x >= 3) R.push({ h: 1, c: Array.from({ length: e - x }, (_, i) => [x + i, y]) }); x = e; }
      for (let x = 0; x < W; x++) for (let y = 0; y < H;) { const t = g[y][x].sp === '*' ? -1 : g[y][x].t; let e = y + 1; while (e < H && g[e][x].t === t && g[e][x].sp !== '*' && t >= 0) e++; if (e - y >= 3) R.push({ h: 0, c: Array.from({ length: e - y }, (_, i) => [x, y + i]) }); y = e; }
      return R;
    };
    const flip = (a, b) => { const t = g[a[1]][a[0]]; g[a[1]][a[0]] = g[b[1]][b[0]]; g[b[1]][b[0]] = t; };
    function options() { const O = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const a = [x, y], b = [x + dx, y + dy]; if (!cell(...b)) continue; if (cell(...a).sp === '*' || cell(...b).sp === '*') { O.push({ a, b, v: 30 }); continue; } flip(a, b); const r = runs(); if (r.length) O.push({ a, b, v: r.reduce((s, q) => s + q.c.length * q.c.length + (q.c.some(([i, j]) => g[j][i].sp) ? 12 : 0), 0) + y * 0.2 }); flip(a, b); } return O; }
    function fill() { do { g = Array.from({ length: H }, () => Array.from({ length: W }, () => mk(ri(0, nc - 1)))); for (let k = 0; k < 40; k++) { const r = runs(); if (!r.length) break; r.forEach(q => { const [x, y] = q.c[1]; g[y][x].t = ri(0, nc - 1); }); } } while (runs().length || !options().length); }
    fill(); g.forEach((r, y) => r.forEach(o => { o.dy = -S.H * 0.6 - (H - y) * 14; }));  st = 'fall';
    function pop(set, make) {
      const q = [...set]; for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = q[i] / W | 0, o = g[y][x], add = (a, b) => { const k = b * W + a; if (!set.has(k)) { set.add(k); q.push(k); } }; if (o.sp === 'h') for (let a = 0; a < W; a++) add(a, y); if (o.sp === 'v') for (let b = 0; b < H; b++) add(x, b); if (o.sp === '*') { const t = o.want ?? ri(0, nc - 1); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) if (g[b][a].t === t && g[b][a].sp !== '*') add(a, b); } if (o.sp) S.shake(5); }
      chain++; const pts = set.size * 20 * chain; score += pts; S.s(chain > 1 || set.size > 4 ? 'good' : 'pop'); S.buzz(10); let sx = 0, sy = 0;
      set.forEach(k => { const x = bx + (k % W + 0.5) * cs, y = by + ((k / W | 0) + 0.5) * cs; sx += x; sy += y; S.burst(x, y, CANDY[g[k / W | 0][k % W].t] || '#fff', 4, 110); });
      S.text(sx / set.size, sy / set.size, (chain > 1 ? `${chain} 连  ` : '') + '+' + pts, '#fff', 20 + Math.min(10, chain * 2)); hit = { set, make }; st = 'clear'; wait = 0.13;
    }
    function resolve() {
      const R = runs(); if (R.length) { const set = new Set(), make = []; R.forEach(q => { q.c.forEach(([x, y]) => set.add(y * W + x)); if (q.c.length > 3) { const at = q.c.find(([x, y]) => sw && ((sw.a[0] === x && sw.a[1] === y) || (sw.b[0] === x && sw.b[1] === y))) || q.c[q.c.length >> 1]; make.push({ at, sp: q.c.length > 4 ? '*' : q.h ? 'h' : 'v', t: g[at[1]][at[0]].t }); } }); sw = null; pop(set, make); return true; } return false;
    }
    function settle() { st = 'idle'; chain = 0; if (score >= goal) return S.end(true, score, `得到 ${score} 分`); if (moves <= 0) return S.end(false, score, `还差 ${goal - score} 分`); if (!options().length) { S.say('没有能动的了，重新洗牌'); fill(); } }
    function swap(a, b) { if (!cell(...b)) return; flip(a, b); const A = cell(...a), B = cell(...b), dx = (b[0] - a[0]) * cs, dy = (b[1] - a[1]) * cs; B.dx = -dx; B.dy = -dy; A.dx = dx; A.dy = dy; sw = { a, b }; st = 'swap'; S.s('tick'); }
    return {
      down(x, y) { if (st !== 'idle') return; const gx = Math.floor((x - bx) / cs), gy = Math.floor((y - by) / cs); if (cell(gx, gy)) grab = { gx, gy, x, y }; },
      move(x, y) { if (!grab || st !== 'idle') return; const dx = x - grab.x, dy = y - grab.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < cs * 0.4) return; const d = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]; const a = [grab.gx, grab.gy]; grab = null; swap(a, [a[0] + d[0], a[1] + d[1]]); }, up() { grab = null; },
      update(dt) {
        S.hud(`${score} / ${goal}`, `剩 ${moves} 步`); let busy = false; const v = (st === 'swap' || st === 'back' ? 6.5 : 13) * cs * dt;
        for (const r of g) for (const o of r) { if (o.dx) { o.dx = Math.abs(o.dx) <= v ? 0 : o.dx - Math.sign(o.dx) * v; busy = true; } if (o.dy) { o.dy = Math.abs(o.dy) <= v ? 0 : o.dy - Math.sign(o.dy) * v; busy = true; } }
        if (st === 'clear') { if ((wait -= dt) > 0) return; const { set, make } = hit; hit = null; const keep = new Map(make.map(m => [m.at[1] * W + m.at[0], m])); for (let x = 0; x < W; x++) { let n = 0; const colu = []; for (let y = H - 1; y >= 0; y--) { const k = y * W + x; if (set.has(k) && !keep.has(k)) { n++; continue; } let o = g[y][x]; if (keep.has(k)) { const m = keep.get(k); o = mk(m.t); o.sp = m.sp; } o.dy = -n * cs; colu.push(o); } for (let i = 0; i < n; i++) { const o = mk(ri(0, nc - 1)); o.dy = -n * cs; colu.push(o); } colu.forEach((o, i) => g[H - 1 - i][x] = o); } st = 'fall'; return; }
        if (busy || st === 'idle') return;
        if (st === 'swap') { const A = cell(...sw.a), B = cell(...sw.b); if (A.sp === '*' || B.sp === '*') { moves--; const s = A.sp === '*' ? A : B, o = s === A ? B : A; s.want = o.sp === '*' ? undefined : o.t; pop(new Set([sw.a[1] * W + sw.a[0], sw.b[1] * W + sw.b[0]]), []); sw = null; } else if (runs().length) { moves--; resolve(); } else { const { a, b } = sw; swap(b, a); sw = null; st = 'back'; } }
        else if (st === 'back') st = 'idle'; else if (st === 'fall' && !resolve()) settle();
      },
      draw(c) {
        S.bg(c, '#ff9ec4', '#a35bd6'); box(c, bx - 7, by - 7, cs * W + 14, cs * H + 14, 16, 'rgba(70,20,90,.5)'); c.save(); c.beginPath(); c.rect(bx - 7, by - 7, cs * W + 14, cs * H + 14); c.clip();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((x + y) % 2) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(bx + x * cs, by + y * cs, cs, cs); } const o = g[y][x], z = hit && hit.set.has(y * W + x) ? Math.max(0.1, wait / 0.13) : grab && grab.gx === x && grab.gy === y ? 1.1 : 1; candyDraw(c, bx + (x + 0.5) * cs + o.dx, by + (y + 0.5) * cs + o.dy, Math.max(4, Math.round(cs * 0.43 * z)), o.sp === '*' ? -1 : o.t, o.sp); }
        c.restore();
      },
      bot() { if (st !== 'idle') return null; const o = options().sort((a, b) => b.v - a.v)[0]; if (!o) return null; const f = p => [bx + (p[0] + 0.5) * cs, by + (p[1] + 0.5) * cs]; return drag(...f(o.a), ...f(o.b), 160, 0.35); }
    };
  } });

/* ================= 拆毛线：从图案底边往上抽线 ================= */
const YARN = ['#e5383b', '#ff8a3c', '#ffc933', '#58b84a', '#2f7d3a', '#3fa7ea', '#2b5fb8', '#8e5bd0', '#ff8fb3', '#9a5f35', '#fbf4e8', '#3a3540', '#a3abb8', '#f2c08c'], YBG = ['#8fd6f0', '#ffdf8f', '#c9b8ff', '#b2e3a6', '#ffc2cf'], YPIC = ['apple', 'duck', 'cat', 'mush', 'berry', 'frog', 'fox', 'panda', 'sunf', 'pig', 'lady', 'lion', 'cherry', 'koala', 'bfly', 'monkey', 'chick', 'melon'];
game({ id: 'yarn', name: '拆毛线', tag: '益智', kind: 'level', how: '点线轴，把图上同色的毛线抽下来',
  make(S) {
    const N = 20, cs = Math.min(17, (S.H * 0.47) / N), px = 195 - N * cs / 2, py = 10, SY = py + N * cs + 44, K = 5, GY = SY + 66, gh = Math.min(66, (S.H - GY - 4) / 2.5), CAP = 5, pic = YPIC[(S.level - 1) % YPIC.length], bg = YBG[S.level % 5], g = [];
    { const u = 4, cv = document.createElement('canvas'); cv.width = cv.height = N * u; const k = cv.getContext('2d', { willReadFrequently: true }); im(k, pic, N * u / 2, N * u / 2, N * u * 1.12); const d = k.getImageData(0, 0, N * u, N * u).data, C = YARN.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), cnt = {}, D = (a, b) => (a[0] - b[0]) ** 2 * 1.2 + (a[1] - b[1]) ** 2 * 1.6 + (a[2] - b[2]) ** 2;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = [0, 0, 0], a = 0; for (let j = 0; j < u; j++) for (let i = 0; i < u; i++) { const q = ((y * u + j) * N * u + x * u + i) * 4, w = d[q + 3] / 255; a += w; for (let z = 0; z < 3; z++) s[z] += d[q + z] * w; } let b = -1; if (a > u * u * 0.45) { const v = s.map(t => t / a); let m = 1e12; C.forEach((c, i) => { const e = D(c, v); if (e < m) { m = e; b = i; } }); cnt[b] = (cnt[b] || 0) + 1; } g.push(b); }
      const keep = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, Math.min(6, 3 + (S.level >> 1))).map(Number); for (let i = 0; i < g.length; i++) if (g[i] >= 0 && !keep.includes(g[i])) g[i] = keep.slice().sort((a, b) => D(C[a], C[g[i]]) - D(C[b], C[g[i]]))[0]; }
    const col = i => i < 0 ? bg : YARN[i]; let seq = null; /* 先模拟拆一遍，得到一定能过的线轴顺序 */
    for (let lim = 3; !seq; lim += 0.008) { const G = g.slice(), ptr = Array(N).fill(N - 1), un = {}, act = [], out = [], big = Math.max(18, 30 - S.level); G.forEach(c => un[c] = (un[c] || 0) + 1); let left = N * N, bad = false; while (left && !bad) { for (let go = true; go;) { go = false; for (let x = 0; x < N; x++) while (ptr[x] >= 0) { const a = act.find(a => a.c === G[ptr[x] * N + x]); if (!a) break; ptr[x]--; left--; go = true; if (--a.n <= 0) act.splice(act.indexOf(a), 1); } } if (!left) break; if (act.length >= Math.min(CAP, lim | 0)) { bad = true; break; } const ex = {}; ptr.forEach((p, x) => { if (p >= 0) { const c = G[p * N + x]; ex[c] = (ex[c] || 0) + 1; } }); const L = Object.keys(ex).sort((a, b) => ex[b] - ex[a]), c = +(Math.random() < 0.65 ? L[0] : pick(L)); let n = big; if (un[c] - n < big * 0.5) n = un[c]; un[c] -= n; act.push({ c, n }); out.push({ c, n }); } if (!bad) seq = out; if (lim > 9) break; }
    const cols = Array.from({ length: K }, () => []), order = []; (seq || []).forEach((q, i) => { const k = i < K ? i : pick(cols.map((v, j) => [v.length, j]).sort((a, b) => a[0] - b[0]).slice(0, 3))[1]; cols[k].push({ ...q, m: q.n }); order.push(k); });
    const ptr = Array(N).fill(N - 1); let left = N * N, slot = Array(CAP).fill(null), step = 0, gone = [], stuck = 0; const Q = 2, cv = document.createElement('canvas'), kx = cv.getContext('2d'); cv.width = cv.height = Math.ceil(N * cs * Q); kx.scale(Q, Q);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = col(g[y * N + x]), X = x * cs, Y = y * cs; kx.fillStyle = shade(c, -0.2); kx.fillRect(X, Y, cs + 0.3, cs + 0.3); kx.lineCap = 'round'; for (const [w, q, o] of [[cs * 0.42, c, 0], [cs * 0.13, shade(c, 0.3), -cs * 0.09]]) { kx.lineWidth = w; kx.strokeStyle = q; kx.beginPath(); kx.moveTo(X + cs * 0.22, Y + cs * 0.2 + o); kx.lineTo(X + cs * 0.44, Y + cs * 0.8 + o); kx.moveTo(X + cs * 0.78, Y + cs * 0.2 + o); kx.lineTo(X + cs * 0.56, Y + cs * 0.8 + o); kx.stroke(); } }
    const sx = i => 195 + (i - 2) * 68, cx = k => 195 + (k - 2) * 72, back = S.pre(c => { const q = c.createLinearGradient(0, S.U, 0, S.D); q.addColorStop(0, '#fff1d8'); q.addColorStop(1, '#ffc98f'); c.fillStyle = q; c.fillRect(S.L, S.U, S.R - S.L, S.D - S.U); block(c, px - 14, py - 14, N * cs + 28, N * cs + 32, '#c98a4c', 14, 7); box(c, px - 4, py - 4, N * cs + 8, N * cs + 8, 6, '#f6ead6'); c.fillStyle = 'rgba(150,110,70,.2)'; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) c.fillRect(px + x * cs + cs / 2 - 1, py + y * cs + cs / 2 - 1, 2, 2); block(c, 20, SY - 31, 350, 66, '#a86a3a', 18, 6); for (let i = 0; i < CAP; i++) box(c, sx(i) - 29, SY - 25, 58, 50, 12, '#7f4a24'); });
    const label = (c, n, x, y, z) => txt(c, n, x, y, z, '#fff', { st: 'rgba(50,20,20,.75)', sw: 4 });
    return {
      down(x, y) { if (y < GY - 26) return; const k = clamp(Math.round((x - 195) / 72 + 2), 0, K - 1), i = slot.findIndex(a => !a), q = cols[k][0]; if (!q) return; if (i < 0) { S.s('bad'); S.say('线架满了'); return; } cols[k].shift(); slot[i] = { ...q, f: 0, x0: cx(k), y0: GY + 10, tm: 0, lx: ri(0, N - 1), pt: null }; S.s('tick'); S.buzz(6); },
      update(dt) {
        let work = false; slot.forEach((a, i) => { if (!a) return; if (a.f < 1) { a.f = Math.min(1, a.f + dt * 5); work = true; return; } a.tm += dt; a.pt = null; let b = -1, bd = 99; for (let x = 0; x < N; x++) if (ptr[x] >= 0 && g[ptr[x] * N + x] === a.c) { const d = Math.abs(x - a.lx); if (d < bd) { bd = d; b = x; } } if (b < 0) return; work = true; a.pt = [px + (b + 0.5) * cs, py + (ptr[b] + 0.5) * cs]; if (a.tm < 0.026) return; a.tm = 0; a.lx = b; kx.clearRect(b * cs - 0.2, ptr[b] * cs - 0.2, cs + 0.4, cs + 0.6); ptr[b]--; left--; a.n--; if (a.n % 3 === 0) S.s('cut'); if (a.n <= 0) { slot[i] = null; gone.push({ c: a.c, x: sx(i), t: 0 }); S.s('good'); S.buzz(12); S.burst(sx(i), SY, col(a.c), 12); } });
        gone.forEach(q => q.t += dt * 2.6); gone = gone.filter(q => q.t < 1); S.hud(`${Math.round((1 - left / N / N) * 100)}%`, `第 ${S.level} 关`); if (!left) return S.end(true, 0, '一整幅都拆完了'); stuck = !work && slot.every(a => a) ? stuck + dt : 0; if (stuck > 0.5) S.end(false, 0, '线架满了，抽不动了'); this.idle = !work;
      },
      draw(c) {
        back(c); c.drawImage(cv, px, py, N * cs, N * cs); for (let i = 0; i < CAP; i++) { const a = slot[i]; if (!a || !a.pt) continue; const w = Math.sin(S.t * 34 + i) * 13, X = sx(i), Y = SY - 14; for (const [z, q] of [[4.6, shade(col(a.c), -0.25)], [2.8, col(a.c)]]) { c.beginPath(); c.moveTo(a.pt[0], a.pt[1]); c.bezierCurveTo(a.pt[0] + w, a.pt[1] + 40, X - w, Y - 44, X, Y); c.lineWidth = z; c.lineCap = 'round'; c.strokeStyle = q; c.stroke(); } }
        slot.forEach((a, i) => { if (!a) return; const x = lerp(a.x0, sx(i), a.f), y = lerp(a.y0, SY + 21, a.f) - Math.sin(a.f * Math.PI) * 26; st(c, 'spool' + col(a.c), x + (a.pt ? Math.sin(S.t * 40) * 1.2 : 0), y, 62); label(c, a.n, x, y - 16, 16); }); gone.forEach(q => { c.globalAlpha = 1 - q.t; st(c, 'spool' + col(q.c), q.x, SY + 21 - q.t * 60, 62 * (1 + q.t * 0.3)); c.globalAlpha = 1; });
        cols.forEach((q, k) => { for (let j = Math.min(q.length, 3) - 1; j >= 0; j--) { const y = GY + 34 + j * gh; if (y > S.D + 40) continue; c.globalAlpha = j ? 0.62 : 1; st(c, 'spool' + col(q[j].c), cx(k), y, j ? 58 : 70); c.globalAlpha = 1; label(c, q[j].n, cx(k), y - 18, j ? 14 : 17); } if (q.length > 3) txt(c, '+' + (q.length - 3), cx(k) + 28, GY - 14, 12, '#9a5a2c'); });
      },
      bot() { if (!this.idle || step >= order.length || slot.some(a => a && a.f < 1)) return null; this.idle = false; return tap(cx(order[step++]), GY + 14, 0.25); }
    };
  } });

/* ================= 巴士接客 ================= */
const carDraw = (c, x, y, L, d, col, k) => im(c, `bus${L}${d}${col}`, x, y, k * 3.67);
const roofArrow = (c, x, y, d) => { c.save(); c.translate(x, y); c.rotate(d * Math.PI / 2); c.beginPath(); c.moveTo(0, -11); c.lineTo(8, 0); c.lineTo(3, 0); c.lineTo(3, 11); c.lineTo(-3, 11); c.lineTo(-3, 0); c.lineTo(-8, 0); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore(); };
game({ id: 'bus', name: '巴士接客', tag: '益智', kind: 'level', how: '点没被挡住的车，接走同颜色的乘客',
  make(S) {
    const G = 6, k = Math.floor(Math.min(56, (S.H - 178) / G)), gx = (390 - k * G) / 2, gy = 170 + (S.H - 178 - k * G) / 2, NS = 5, CAP = 4, want = Math.min(13, 5 + S.level), nc = Math.min(7, 3 + (S.level >> 1));
    let cars = [], line = [], ok = false;
    const cells = v => Array.from({ length: v.L }, (_, i) => [v.x + DIR4[v.d][0] * -i, v.y + DIR4[v.d][1] * -i]);
    const free = (v, L) => { const s = new Set(L.filter(o => o !== v).flatMap(o => cells(o).map(p => p[1] * 20 + p[0]))); let [x, y] = [v.x, v.y]; for (;;) { x += DIR4[v.d][0]; y += DIR4[v.d][1]; if (x < 0 || y < 0 || x >= G || y >= G) return true; if (s.has(y * 20 + x)) return false; } };
    for (let t = 0; t < 40 && !ok; t++) { cars = []; for (let i = 0; i < 500 && cars.length < want; i++) { const v = { x: ri(0, G - 1), y: ri(0, G - 1), d: ri(0, 3), L: Math.random() < 0.25 ? 3 : 2, c: PAL[ri(0, nc - 1)] }, P = cells(v); if (P.some(([x, y]) => x < 0 || y < 0 || x >= G || y >= G || cars.some(o => cells(o).some(p => p[0] === x && p[1] === y))) || !free(v, cars)) continue; cars.push(v); } ok = cars.length >= want - 1; }
    const order = cars.slice().reverse(); { let park = [], i = 0; while (i < order.length || park.length) { if (i < order.length && (park.length < 1 || (park.length < NS - 1 && Math.random() < 0.45))) park.push({ c: order[i++].c, n: 0 }); else { const b = park.find(p => p.c === pick(park).c) || park[0], first = park.find(p => p.c === b.c); for (let q = ri(1, 3); q > 0 && first.n < CAP; q--) { first.n++; line.push(first.c); } park = park.filter(p => p.n < CAP); } } }
    const slots = Array(NS).fill(null), total = line.length; let go = [], board = 0, walk = [], leave = [], jam = 0; const back = S.pre(c => { const g = c.createLinearGradient(0, S.U, 0, S.D); g.addColorStop(0, '#a8d98a'); g.addColorStop(1, '#86c56b'); c.fillStyle = g; c.fillRect(S.L, S.U, S.R - S.L, S.D - S.U); box(c, 22, 24, 346, 56, 26, '#e9dcc3'); box(c, 22, 20, 346, 56, 26, '#f7eedb'); c.fillStyle = '#5f6878'; c.fillRect(S.L, 82, S.R - S.L, 80); c.fillStyle = '#6d7687'; c.fillRect(S.L, 82, S.R - S.L, 74); for (let i = 0; i < NS; i++) { const x = 195 + (i - 2) * 68; rr(c, x - 26, 88, 52, 64, 9); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.75)'; c.setLineDash([8, 6]); c.stroke(); c.setLineDash([]); } box(c, gx - 13, gy - 9, k * G + 26, k * G + 28, 20, '#9aa4b5'); box(c, gx - 13, gy - 13, k * G + 26, k * G + 26, 20, '#c6cedb'); for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) disc(c, gx + (i + 0.5) * k, gy + (j + 0.5) * k, 3, 'rgba(255,255,255,.7)'); }); const px = i => 195 + (i - 2) * 68, PY = 122;
    return {
      down(x, y) {
        const a = Math.floor((x - gx) / k), b = Math.floor((y - gy) / k), v = cars.find(o => cells(o).some(p => p[0] === a && p[1] === b)); if (!v) return;
        if (!free(v, cars)) { v.sh = 0.3; S.s('bad'); return; } const i = slots.findIndex(s => !s); if (i < 0) { S.say('车位满了'); S.s('bad'); return; }
        cars = cars.filter(o => o !== v); const cx = gx + (v.x + 0.5 - DIR4[v.d][0] * (v.L - 1) / 2) * k, cy = gy + (v.y + 0.5 - DIR4[v.d][1] * (v.L - 1) / 2) * k, m = { v, i, t: 0, x: cx, y: cy, n: 0, seq: S.t }; slots[i] = m;
        const ex = cx + DIR4[v.d][0] * (G + 1) * k, ey = cy + DIR4[v.d][1] * (G + 1) * k, side = cx < 195 ? 12 : 378; m.path = [[cx, cy]]; if (v.d === 0) m.path.push([cx, gy - 24]); else if (v.d === 2) m.path.push([cx, Math.min(ey, S.H - 8)], [side, S.H - 8], [side, gy - 24]); else m.path.push([clamp(ex, 12, 378), cy], [clamp(ex, 12, 378), gy - 24]); m.path.push([px(i), gy - 24], [px(i), PY]); go.push(m); S.s('go');
      },
      update(dt) {
        cars.forEach(v => { if (v.sh) v.sh = Math.max(0, v.sh - dt); });
        for (const m of go) { let d = 900 * dt; while (d > 0 && m.path.length > 1) { const [a, b] = m.path[1], l = hyp(a - m.x, b - m.y); if (l <= d) { m.x = a; m.y = b; m.path.shift(); d -= l; } else { m.dir = Math.abs(a - m.x) > Math.abs(b - m.y) ? (a > m.x ? 1 : 3) : (b > m.y ? 2 : 0); m.x += (a - m.x) / l * d; m.y += (b - m.y) / l * d; d = 0; } } if (m.path.length < 2) { m.in = true; S.s('put'); } } go = go.filter(m => !m.in);
        board -= dt; if (line.length && board <= 0) { const m = slots.filter(s => s && s.in && s.v.c === line[0] && s.n < CAP).sort((a, b) => a.seq - b.seq)[0]; if (m) { m.n++; walk.push({ c: line.shift(), m, t: 0 }); board = 0.09; S.s('tick'); jam = 0; } else if (slots.every(s => s && s.in) && !walk.length) { jam += dt; if (jam > 0.7) S.end(false, 0, '车位满了，没人能上车'); } }
        for (const w of walk) w.t += dt * 5; walk = walk.filter(w => w.t < 1);
        slots.forEach((m, i) => { if (m && m.n >= CAP && !walk.some(w => w.m === m)) { slots[i] = null; leave.push({ m, t: 0 }); S.s('good'); S.burst(px(i), PY, m.v.c, 10); } }); leave.forEach(l => l.t += dt * 1.6); leave = leave.filter(l => l.t < 1);
        S.hud(`还剩 ${line.length} 人`, `第 ${S.level} 关`); if (!line.length && !walk.length && slots.every(s => !s)) S.end(true, 0);
      },
      draw(c) {
        back(c); const spot = i => i < 15 ? [345 - i * 21, 68] : [51 + (i - 15) * 21, 42]; for (let i = Math.min(line.length, 30) - 1; i >= 0; i--) { const [x, y] = spot(i); oval(c, x, y, 9, 3.5, 'rgba(20,30,50,.22)'); st(c, 'mob' + line[i], x, y + Math.abs(Math.sin(S.t * 4 + i)) * -2, 38); }
        cars.slice().sort((a, b) => a.y - b.y).forEach(v => { const o = v.sh ? Math.sin(v.sh * 70) * 4 : 0, x = gx + (v.x + 0.5 - DIR4[v.d][0] * (v.L - 1) / 2) * k + DIR4[v.d][0] * o, y = gy + (v.y + 0.5 - DIR4[v.d][1] * (v.L - 1) / 2) * k + DIR4[v.d][1] * o; oval(c, x + 2, y + 5, (v.d % 2 ? v.L * k : k) * 0.46, (v.d % 2 ? k : v.L * k) * 0.44, 'rgba(30,40,60,.18)'); carDraw(c, x, y, v.L, v.d, v.c, k); roofArrow(c, x, y - 7, v.d); });
        const seats = (x, y, n, col) => { for (let i = 0; i < CAP; i++) { disc(c, x + (i % 2 ? 6.5 : -6.5), y - 11 + (i >> 1) * 13, 5, shade(col, -0.42)); if (i < n) disc(c, x + (i % 2 ? 6.5 : -6.5), y - 11 + (i >> 1) * 13, 4.4, '#fff'); } };
        slots.forEach(m => { if (!m) return; carDraw(c, m.x, m.y, 2, m.in ? 0 : m.dir ?? m.v.d, m.v.c, 36); if (m.in) seats(m.x, m.y, m.n - walk.filter(w => w.m === m).length, m.v.c); });
        leave.forEach(l => carDraw(c, l.m.x + l.t * l.t * 420, l.m.y, 2, 1, l.m.v.c, 38)); for (const w of walk) st(c, 'mob' + w.c, lerp(345, w.m.x, w.t), lerp(68, w.m.y + 8, w.t) - Math.sin(w.t * Math.PI) * 14, 38);
      },
      bot() { const v = order.find(o => cars.includes(o)); if (!v || !slots.some(s => !s)) return null; return tap(gx + (v.x + 0.5) * k, gy + (v.y + 0.5) * k, 0.45); }
    };
  } });

/* ================= 箭头类三款 ================= */
const MASKS = {
  heart: (x, y) => { x *= 1.18; y = -y * 1.18 + 0.12; const a = x * x + y * y - 0.72; return a * a * a - x * x * y * y * y * 1.1 <= 0.012; },
  round: (x, y) => x * x + y * y <= 1.02,
  star: (x, y) => { const a = Math.atan2(x, -y), r = hyp(x, y); return r <= 0.62 + 0.42 * Math.cos(5 * a); },
  cat: (x, y) => (x * x + (y - 0.2) * (y - 0.2) * 1.25 <= 0.86) || (Math.abs(Math.abs(x) - 0.62) < 0.32 && y < -0.1 && y > -1 + Math.abs(Math.abs(x) - 0.62) * 1.6),
  house: (x, y) => y < -0.1 ? Math.abs(x) <= (y + 1.05) * 1.1 : Math.abs(x) <= 0.78,
  diamond: (x, y) => Math.abs(x) + Math.abs(y) <= 1.08
};
function arrowsGame(S, o) {
  const W = o.w, H = o.h, cs = Math.min(360 / W, (S.H - 56) / H, 50), bx = (390 - cs * W) / 2, by = 44 + (S.H - 56 - cs * H) / 2, own = new Int16Array(W * H).fill(-1), inn = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (!o.mask || o.mask((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1));
  const A = []; let life = 3, out = [], left = 0, time = o.time || 0, streak = 0;
  for (let n = 0, stop = 0; n < 2600 && stop < 700; n++) {
    const hx = ri(0, W - 1), hy = ri(0, H - 1), d = ri(0, 3), [dx, dy] = DIR4[d]; stop++; if (!inn(hx, hy) || own[hy * W + hx] >= 0) continue; const ray = new Set(); let x = hx + dx, y = hy + dy, clear = true;
    while (x >= 0 && y >= 0 && x < W && y < H) { if (own[y * W + x] >= 0) { clear = false; break; } ray.add(y * W + x); x += dx; y += dy; } if (!clear) continue;
    const P = [[hx, hy]]; let cx = hx - dx, cy = hy - dy; const len = ri(2, o.len), can = (a, b) => inn(a, b) && own[b * W + a] < 0 && !ray.has(b * W + a) && !P.some(p => p[0] === a && p[1] === b); if (!can(cx, cy)) continue; P.push([cx, cy]); let ld = [-dx, -dy];
    while (P.length < len) { const c = shuffle(DIR4.map(v => [cx + v[0], cy + v[1], v])).filter(v => can(v[0], v[1])); if (!c.length) break; const s = Math.random() < 0.45 && c.find(v => v[2][0] === ld[0] && v[2][1] === ld[1]) || c[0]; cx = s[0]; cy = s[1]; ld = s[2]; P.push([cx, cy]); }
    P.forEach(([a, b]) => own[b * W + a] = A.length); A.push({ P, d, c: o.cols[A.length % o.cols.length], sh: 0 }); stop = 0;
  }
  left = A.length; const live = new Set(A);
  const blocked = a => { let [x, y] = a.P[0]; const [dx, dy] = DIR4[a.d]; for (x += dx, y += dy; x >= 0 && y >= 0 && x < W && y < H; x += dx, y += dy) { const v = own[y * W + x]; if (v >= 0) return A[v]; } return null; };
  const X = x => bx + (x + 0.5) * cs, Y = y => by + (y + 0.5) * cs;
  /* 沿自己的身体滑出去：路径=尾→头→一直往前 */
  function path(c, a, s) {
    const T = a.P.slice().reverse().map(p => [X(p[0]), Y(p[1])]), [dx, dy] = DIR4[a.d], h = T[T.length - 1]; T.push([h[0] + dx * 1400, h[1] + dy * 1400]); const len = (a.P.length - 1) * cs + cs * 0.12; let pos = 0; const from = s, to = s + len, Q = [];
    for (let i = 0; i < T.length - 1; i++) { const l = hyp(T[i + 1][0] - T[i][0], T[i + 1][1] - T[i][1]), at = u => [lerp(T[i][0], T[i + 1][0], u), lerp(T[i][1], T[i + 1][1], u)]; if (pos + l > from && pos < to) { if (!Q.length) Q.push(at(Math.max(0, (from - pos) / l))); Q.push(at(Math.min(1, (to - pos) / l))); } pos += l; if (pos > to) break; }
    const e = Q[Q.length - 1], w = cs * o.thick; c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [col, ox, ww] of [[o.edge || 'rgba(0,0,0,.22)', 2.5, w], [a.red ? '#ff4455' : a.c, 0, w]]) { c.beginPath(); Q.forEach((p, i) => i ? c.lineTo(p[0], p[1] + ox) : c.moveTo(p[0], p[1] + ox)); c.lineWidth = ww; c.strokeStyle = col; c.stroke(); const z = cs * 0.36; c.beginPath(); c.moveTo(e[0] + dx * z, e[1] + dy * z + ox); c.lineTo(e[0] - dy * z, e[1] + dx * z + ox); c.lineTo(e[0] + dy * z, e[1] - dx * z + ox); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = cs * 0.1; c.stroke(); }
  }
  return {
    down(x, y) {
      const gx = Math.floor((x - bx) / cs), gy = Math.floor((y - by) / cs); let a = gx >= 0 && gy >= 0 && gx < W && gy < H && own[gy * W + gx] >= 0 ? A[own[gy * W + gx]] : null; if (!a) { let bd = cs * 0.8; live.forEach(v => v.P.forEach(p => { const d = hyp(X(p[0]) - x, Y(p[1]) - y); if (d < bd) { bd = d; a = v; } })); } if (!a) return; const b = blocked(a);
      if (b) { a.sh = 0.4; a.red = 1; b.sh = 0.25; life--; streak = 0; S.s('bad'); S.shake(5); S.buzz(40); if (life <= 0) S.end(false, 0, '点错 3 次了'); return; }
      a.P.forEach(p => own[p[1] * W + p[0]] = -1); live.delete(a); out.push({ a, s: 0 }); streak++; left--; S.s(streak % 5 === 0 ? 'good' : 'pop'); if (streak % 5 === 0) S.text(x, y - 20, `连对 ${streak}`, o.hi || '#ffe35a', 20); if (!left) S.end(true, 0);
    },
    update(dt) { out.forEach(q => q.s += dt * (380 + q.s * 5)); out = out.filter(q => q.s < 1200); live.forEach(a => { if (a.sh > 0) { a.sh -= dt; if (a.sh <= 0) a.red = 0; } }); if (o.time) { time -= dt; if (time <= 0) S.end(false, 0, '时间到了'); } S.hud(`剩 ${left} 支`, hearts(life) + (o.time ? `  ${Math.ceil(Math.max(0, time))} 秒` : '')); },
    draw(c) { S.bg(c, o.bg[0], o.bg[1]); if (o.card) { box(c, bx - 8, by - 8, cs * W + 16, cs * H + 16, 20, o.card); } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inn(x, y)) disc(c, X(x), Y(y), 2, o.dot); live.forEach(a => { c.save(); if (a.sh > 0) c.translate(Math.sin(a.sh * 60) * 3 * Math.abs(DIR4[a.d][0]), Math.sin(a.sh * 60) * 3 * Math.abs(DIR4[a.d][1])); path(c, a, 0); c.restore(); }); out.forEach(q => path(c, q.a, q.s)); },
    bot() { for (const a of live) if (!blocked(a)) return tap(X(a.P[0][0]), Y(a.P[0][1]), 0.28); return null; }
  };
}
game({ id: 'arrow', name: '箭头出逃', tag: '益智', kind: 'level', how: '点前方没阻挡的箭头，让它们全部飞走', make: S => arrowsGame(S, { w: Math.min(10, 5 + (S.level + 1 >> 1)), h: Math.min(13, 6 + (S.level + 1 >> 1)), len: Math.min(9, 4 + (S.level >> 1)), thick: 0.2, cols: ['#2b3a67'], edge: 'rgba(43,58,103,.12)', bg: ['#f7f8fc', '#dfe5f5'], dot: '#c9d1e6', hi: '#ff8a3c' }) });
game({ id: 'maze', name: '图案箭头', tag: '益智', kind: 'level', how: '限时把图案里的箭头全部点飞', make: S => { const k = Object.keys(MASKS), n = Math.min(15, 9 + (S.level >> 1)); return arrowsGame(S, { w: n, h: n, mask: MASKS[k[(S.level - 1) % k.length]], len: 7, thick: 0.3, cols: PAL, bg: ['#24304f', '#121829'], dot: 'rgba(255,255,255,.18)', time: 60 + S.level * 6 }); } });

game({ id: 'tapaway', name: '点点飞块', tag: '益智', kind: 'level', how: '方块只能朝箭头飞走，炸弹能炸开一圈',
  make(S) {
    const W = Math.min(8, 5 + (S.level >> 1)), H = Math.min(10, 6 + (S.level >> 1)), cs = Math.floor(Math.min(358 / W, (S.H - 60) / H, 54)), bx = (390 - cs * W) / 2, by = 46 + (S.H - 60 - cs * H) / 2, g = Array.from({ length: H }, () => Array(W).fill(null)); let life = 3, out = [], left = 0;
    const has = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g[y][x];
    { const m = Array.from({ length: H }, () => Array(W).fill(1)), pal = shuffle(PAL.slice()).slice(0, 4); for (let i = 0; i < S.level % 4; i++) { m[ri(1, H - 2)][ri(1, W - 2)] = 0; } const clear = (x, y, d) => { for (let a = x + DIR4[d][0], b = y + DIR4[d][1]; a >= 0 && b >= 0 && a < W && b < H; a += DIR4[d][0], b += DIR4[d][1]) if (m[b][a]) return false; return true; };
      for (;;) { const C = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x]) for (let d = 0; d < 4; d++) if (clear(x, y, d)) C.push([x, y, d]); if (!C.length) break; const [x, y, d] = pick(C); m[y][x] = 0; g[y][x] = { d, c: pal[(x + y * 3 + ri(0, 1)) % 4], sh: 0, bomb: S.level > 1 && Math.random() < 0.05 }; left++; } }
    const front = (x, y) => { const { d } = g[y][x]; for (let a = x + DIR4[d][0], b = y + DIR4[d][1]; a >= 0 && b >= 0 && a < W && b < H; a += DIR4[d][0], b += DIR4[d][1]) if (g[b][a]) return g[b][a]; return null; };
    const kill = (x, y) => { const o = g[y][x]; g[y][x] = null; left--; return o; };
    function boom(x, y) { kill(x, y); S.ring(bx + (x + 0.5) * cs, by + (y + 0.5) * cs, '#fff', cs * 2.4); S.shake(9); S.buzz(40); S.s('bad'); for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if (has(a, b)) { S.burst(bx + (a + 0.5) * cs, by + (b + 0.5) * cs, g[b][a].c, 9, 220); g[b][a].bomb ? boom(a, b) : kill(a, b); } }
    const face = (c, o, x, y) => { block(c, x + 1, y + 1, cs - 2, cs - 1, o.bomb ? '#ffd9d2' : '#ffffff', 10, 6); if (o.bomb) { im(c, 'bomb', x + cs / 2, y + cs / 2 - 3, cs * 0.86); return; } c.save(); c.translate(x + cs / 2, y + cs / 2 - 2.5); c.rotate(o.d * Math.PI / 2); const z = cs * 0.24; c.beginPath(); c.moveTo(0, -z); c.lineTo(z, 0); c.lineTo(z * 0.4, 0); c.lineTo(z * 0.4, z); c.lineTo(-z * 0.4, z); c.lineTo(-z * 0.4, 0); c.lineTo(-z, 0); c.closePath(); c.fillStyle = o.c; c.fill(); c.restore(); };
    return {
      down(x, y) { const a = Math.floor((x - bx) / cs), b = Math.floor((y - by) / cs); if (!has(a, b)) return; const o = g[b][a]; if (o.bomb) boom(a, b); else if (front(a, b)) { o.sh = 0.3; front(a, b).sh = 0.2; life--; S.s('bad'); S.buzz(40); if (life <= 0) return S.end(false, 0, '点错 3 次了'); } else { kill(a, b); out.push({ o, x: bx + a * cs, y: by + b * cs, v: 200 }); S.s('pop'); S.burst(x, y, o.c, 4, 80); } if (left <= 0) S.end(true, 0); },
      update(dt) { out.forEach(q => { q.v += 2600 * dt; q.x += DIR4[q.o.d][0] * q.v * dt; q.y += DIR4[q.o.d][1] * q.v * dt; }); out = out.filter(q => q.x > -120 && q.x < 500 && q.y > S.U - 90 && q.y < S.D + 60); g.forEach(r => r.forEach(o => { if (o && o.sh > 0) o.sh -= dt; })); S.hud(`剩 ${left} 块`, hearts(life)); },
      draw(c) { S.bg(c, '#1d49b0', '#0e1f5c'); box(c, bx - 12, by - 12, cs * W + 24, cs * H + 24, 18, '#35e39a'); box(c, bx - 9, by - 9, cs * W + 18, cs * H + 18, 15, '#0d1a4a'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) box(c, bx + x * cs + 2, by + y * cs + 2, cs - 4, cs - 4, 7, 'rgba(255,255,255,.05)'); g.forEach((r, y) => r.forEach((o, x) => { if (o) face(c, o, bx + x * cs + (o.sh > 0 ? Math.sin(o.sh * 60) * 3 : 0), by + y * cs); })); out.forEach(q => face(c, q.o, q.x, q.y)); },
      bot() { const L = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] && (g[y][x].bomb || !front(x, y))) L.push([x, y]); if (!L.length) return null; const [x, y] = pick(L); return tap(bx + (x + 0.5) * cs, by + (y + 0.5) * cs, 0.18); }
    };
  } });

/* ================= 转圆环 ================= */
game({ id: 'rings', name: '转环解扣', tag: '益智', kind: 'level', how: '转动圆环，让缺口对准白点就能解开',
  make(S) {
    const n = Math.min(12, 2 + S.level), gw = 4, gh = Math.min(6, Math.floor((S.H - 60) / 78)), R = Math.min(56, (S.H - 60) / (gh * 1.5 + 0.6)), sp = R * 1.5, GAP = 0.5, TOL = 0.3, P = [[1, gh >> 1]]; while (P.length < Math.min(n, gw * gh)) { const [x, y] = pick(P), [dx, dy] = pick(DIR4), a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < gw && b < gh && !P.some(p => p[0] === a && p[1] === b)) P.push([a, b]); }
    const mx = (Math.min(...P.map(p => p[0])) + Math.max(...P.map(p => p[0]))) / 2, my = (Math.min(...P.map(p => p[1])) + Math.max(...P.map(p => p[1]))) / 2, V = P.map((p, i) => ({ i, x: 195 + (p[0] - mx) * sp, y: 40 + (S.H - 40) / 2 + (p[1] - my) * sp, a: ri(0, 11) * TAU / 12, c: PAL[i % PAL.length], ice: false, gx: p[0], gy: p[1] })), E = [];
    V.forEach(a => V.forEach(b => { if (a.i < b.i && Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy) === 1) { const s = (a.i + b.i) % 2 ? 1 : -1, mxx = (a.x + b.x) / 2, myy = (a.y + b.y) / 2, h = Math.sqrt(R * R - sp * sp / 4) * s; E.push({ a, b, x: mxx + (a.y - b.y) / sp * h, y: myy + (b.x - a.x) / sp * h }); } }));
    const ang = (v, e) => Math.atan2(e.y - v.y, e.x - v.x), opens = (v, e) => Math.abs(angDiff(v.a, ang(v, e))) < TOL, isOpen = e => opens(e.a, e) || opens(e.b, e), of = v => E.filter(e => e.a === v || e.b === v), other = (e, v) => e.a === v ? e.b : e.a;
    if (S.level > 3) V.forEach(v => { if (Math.random() < 0.28 && of(v).every(e => !other(e, v).ice)) v.ice = true; });
    V.forEach(v => { for (let k = 0; k < 12 && of(v).some(e => opens(v, e)); k++) v.a += TAU / 12; }); let live = V.slice(), fly = [], turn = null, moves = E.length + 4;
    function check() { for (let again = true; again;) { again = false; for (const v of live) { const L = of(v); if (L.every(isOpen)) { live = live.filter(o => o !== v); for (const e of L) E.splice(E.indexOf(e), 1); fly.push({ v, t: 0 }); S.s('good'); S.burst(v.x, v.y, v.c, 14); again = true; break; } } } if (!live.length) S.end(true, 0); else if (moves <= 0) S.end(false, 0, '步数用完了'); }
    const ringDraw = (c, v, k = 1, on) => { const r = R * k; c.lineCap = 'round'; for (const [w, col, o] of [[15, 'rgba(0,0,0,.16)', 4], [14, shade(v.ice ? '#9fb4c8' : v.c, -0.25), 1.5], [11, v.ice ? '#b9cbdb' : v.c, 0], [3, 'rgba(255,255,255,.45)', -2.5]]) { c.beginPath(); c.arc(v.x, v.y + (o > 0 ? o : 0), r + (o < 0 ? o + 0 : 0), v.a + GAP, v.a + TAU - GAP); c.lineWidth = w + (on && w === 11 ? 2 : 0); c.strokeStyle = col; c.stroke(); } if (v.ice) txt(c, '锁', v.x, v.y, 15, '#6a7f95'); };
    return {
      down(x, y) { let b = null, bd = R * 1.3; live.forEach(v => { const d = hyp(v.x - x, v.y - y); if (d < bd) { bd = d; b = v; } }); if (!b) return; if (b.ice) { S.s('bad'); S.say('带锁的转不动，转它旁边的'); return; } turn = { v: b, l: Math.atan2(y - b.y, x - b.x), sum: 0, a0: b.a }; },
      move(x, y) { if (!turn) return; const a = Math.atan2(y - turn.v.y, x - turn.v.x), d = angDiff(a, turn.l); turn.l = a; turn.sum += Math.abs(d); const q = Math.floor(turn.v.a / 0.26); turn.v.a += d; if (Math.floor(turn.v.a / 0.26) !== q) S.s('tick'); },
      up() { if (!turn) return; const v = turn.v; let bd = 0.42, ba = null; of(v).forEach(e => { const d = Math.abs(angDiff(v.a, ang(v, e))); if (d < bd) { bd = d; ba = ang(v, e); } }); if (ba !== null) v.a = ba; const used = turn.sum > 0.12 || Math.abs(angDiff(v.a, turn.a0)) > 0.01; turn = null; if (used) { moves--; S.s('put'); check(); } },
      update(dt) { fly.forEach(f => f.t += dt * 1.7); fly = fly.filter(f => f.t < 1); S.hud(`剩 ${live.length} 环`, `${moves} 步`); },
      draw(c) { S.bg(c, '#fff3df', '#ffcf95'); live.forEach(v => ringDraw(c, v, 1, turn && turn.v === v)); E.forEach(e => { const o = isOpen(e); disc(c, e.x, e.y, 9, o ? '#2fc98a' : '#fff'); disc(c, e.x, e.y, 5, o ? '#fff' : '#ff8a3c'); }); fly.forEach(f => { c.globalAlpha = 1 - f.t; const v = { ...f.v, y: f.v.y - f.t * f.t * 260 }; ringDraw(c, v, 1 + f.t * 0.3); c.globalAlpha = 1; }); },
      bot() { const v = live.slice().sort((a, b) => of(a).filter(e => !isOpen(e)).length - of(b).filter(e => !isOpen(e)).length || a.i - b.i)[0]; if (!v) return null; const L = of(v), shut = L.filter(e => !isOpen(e)); if (!shut.length) return null; const iced = shut.find(e => other(e, v).ice), e = iced || shut[0], mine = !v.ice && (iced || (!L.some(q => opens(v, q)) && !L.some(q => other(q, v).ice))), u = mine ? v : other(e, v); const d = angDiff(ang(u, e), u.a), s0 = 0.7, p = []; for (let i = 0; i <= 12; i++) p.push([u.x + Math.cos(s0 + d * i / 12) * R * 0.5, u.y + Math.sin(s0 + d * i / 12) * R * 0.5]); return { p, ms: 420, wait: 0.35 }; }
    };
  } });

/* ================= 三张消除三款 ================= */
const FACES = { fruit: 'apple lemon grapes melon berry peach pine kiwi cherry coco carrot corn'.split(' '), pet: 'dog cat bunny panda fox frog pig monkey lion cow koala chick'.split(' '), park: 'blossom clover cactus mush bfly lady sunf maple snail bee rainbow star'.split(' ') };
function tilesGame(S, o) {
  const TW = 46, TH = 50, rows = clamp(Math.floor((S.H - 178) / TH), 5, 8), ox = 195 - 3.5 * TW, oy = 50 + Math.max(0, (S.H - 178 - rows * TH) / 2), TY = S.H - 68, n = o.n(S.level) * 3, kinds = Math.min(12, o.k(S.level)); let T = [];
  if (o.pile) { /* 中间一大叠，两边各一摞盲盒 */
    const side = Math.min(9, 3 + S.level); for (let s = 0; s < 2; s++) for (let i = 0; i < side; i++) T.push({ x: s ? 6 - i * 0.13 : i * 0.13, y: rows - 1, z: i, side: 1 });
    for (let z = 0; T.length < n && z < 14; z++) { const off = z % 2 * 0.5, C = []; for (let y = 0; y < rows - 1 - z % 2; y++) for (let x = 0; x < 7 - z % 2; x++) C.push([x + off, y + off]); shuffle(C).slice(0, Math.min(n - T.length, 16)).forEach(p => T.push({ x: p[0], y: p[1], z })); }
  } else for (let z = 0; T.length < n && z < 14; z++) { const off = z % 2 * 0.5, C = []; for (let y = 0; y < rows - z % 2; y++) for (let x = 0; x < 3.5; x++) { const a = x + off; if (a <= 3) C.push([a, y + off]); } shuffle(C); let c = 0; for (const [x, y] of C) { if (T.length >= n || c >= 18) break; T.push({ x, y, z }); c++; if (x !== 3 && T.length < n) { T.push({ x: 6 - x, y, z }); c++; } } }
  T.length -= T.length % 3; T.forEach((t, i) => { t.id = i; t.ice = 0; t.px = ox + t.x * TW; t.py = oy + t.y * TH; }); T.sort((a, b) => a.z - b.z || a.y - b.y);
  const covers = (a, b) => a !== b && a.z > b.z && Math.abs(a.x - b.x) < 0.95 && Math.abs(a.y - b.y) < 0.95 && !!a.side === !!b.side, up = new Map(T.map(t => [t, T.filter(a => covers(a, t))]));
  const sol = []; { const rest = new Set(T), tray = {}; let m = T.length, step = 0, mt = 0; const mAt = [], openAt = new Map(); const isUp = t => up.get(t).every(a => !rest.has(a)); T.forEach(t => { if (isUp(t)) openAt.set(t, 0); });
    while (m) { const t = pick([...rest].filter(isUp)), P = Object.keys(tray), need = P.reduce((s, k) => s + 3 - tray[k], 0), sz = P.reduce((s, k) => s + tray[k], 0); let k; if (P.length && (need >= m || sz >= 5 || Math.random() < o.easy)) k = +pick(sz >= 6 ? P.filter(q => tray[q] === 2) : P); else { do k = ri(0, kinds - 1); while (tray[k] && need >= m); } t.k = k; tray[k] = (tray[k] || 0) + 1; const before = mt - (openAt.get(t) || 0); if (o.ice && before > 0 && Math.random() < o.ice) t.ice = Math.min(2, before); if (tray[k] === 3) { delete tray[k]; mt++; } rest.delete(t); m--; sol.push(t); rest.forEach(a => { if (!openAt.has(a) && isUp(a)) openAt.set(a, mt); }); } }
  const back = S.pre(c => { S.bg(c, o.bg[0], o.bg[1]); o.scene(c, S); }), F = FACES[o.face]; let live = new Set(T), tray = [], fly = [], hist = [], step = 0, tools = { a: 1, b: 1, c: 1 }; const B = [['a', '移出三张'], ['b', '撤回'], ['c', '洗牌']].map((q, i) => ({ k: q[0], n: q[1], x: 195 + (i - 1) * 118 - 52, y: S.H - 118, w: 104, h: 34, f: 13 }));
  const open = t => up.get(t).every(a => !live.has(a)), sx = i => 195 + (i - 3) * 50; const tileW = 44;
  const face = (c, t, x, y, dim, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); put(c, spr('tl' + o.back + F[t.k], tileW, 50, k => { box(k, 0, 3, tileW, 49, 10, 'rgba(10,20,50,.28)'); box(k, 0, 0, tileW, 50, 10, shade(o.back, -0.12)); box(k, 0, 0, tileW, 47, 10, o.back); box(k, 0, 0, tileW, 42, 10, '#ffffff'); rr(k, 2, 2, tileW - 4, 38, 8); k.lineWidth = 1.2; k.strokeStyle = 'rgba(120,140,180,.22)'; k.stroke(); im(k, F[t.k], tileW / 2, 21, 39); }), 0, 0); if (t.ice > 0) { c.globalAlpha = 0.62; box(c, 0, 0, tileW, 48, 9, t.ice > 1 ? '#8fd4ff' : '#bfe8ff'); c.globalAlpha = 1; line(c, 8, 12, 16, 24, 2, '#fff'); line(c, 30, 8, 36, 18, 2, '#fff'); } if (dim) { rr(c, 0, 0, tileW, 48, 9); c.fillStyle = 'rgba(20,24,40,.5)'; c.fill(); } c.restore(); };
  function choose(t) { if (tray.length >= 7) return; live.delete(t); let i = tray.length; for (let j = tray.length - 1; j >= 0; j--) if (tray[j].k === t.k) { i = j + 1; break; } tray.splice(i, 0, t); t.f = 0; t.fx = t.px; t.fy = t.py; hist.push(t); S.s('tick'); }
  return {
    down(x, y) {
      const b = B.find(b => inBox(x, y, b)); if (b) { if (tools[b.k] <= 0) return; if (b.k === 'c') { const L = [...live], ks = shuffle(L.map(t => t.k)); L.forEach((t, i) => t.k = ks[i]); sol.length = 0; } else { const m = b.k === 'a' ? 3 : 1, back = b.k === 'b' ? hist.slice(-1).filter(t => tray.includes(t)) : tray.slice(0, m); if (!back.length) return; back.forEach((t, i) => { tray.splice(tray.indexOf(t), 1); if (b.k === 'a') { t.px = 195 + (i - 1) * 52 - 22; t.py = oy + (rows - 1) * TH; t.z = 99; up.set(t, []); t.x = -9; } live.add(t); }); sol.length = 0; T.sort((a, b) => a.z - b.z || a.y - b.y); } tools[b.k]--; S.s('good'); return; }
      for (let i = T.length - 1; i >= 0; i--) { const t = T[i]; if (!live.has(t) || !inBox(x, y, { x: t.px, y: t.py, w: tileW, h: 48 })) continue; if (!open(t)) { S.s('bad'); return; } if (t.ice > 0) { S.s('bad'); S.say('冻住了，消掉别的会化开'); return; } choose(t); return; }
    },
    update(dt) {
      tray.forEach((t, i) => { t.f = Math.min(1, t.f + dt * 6); const tx = sx(i) - tileW / 2, ty = TY; t.cx = lerp(t.fx, tx, t.f); t.cy = lerp(t.fy, ty, t.f); if (t.f >= 1) { t.fx = tx; } });
      if (tray.every(t => t.f >= 1)) { const c = {}; tray.forEach(t => c[t.k] = (c[t.k] || 0) + 1); const k = Object.keys(c).find(k => c[k] >= 3); if (k !== undefined) { const L = tray.filter(t => t.k === +k).slice(0, 3); L.forEach(t => { S.burst(t.cx + 22, t.cy + 20, '#ffe35a', 7); }); tray = tray.filter(t => !L.includes(t)); hist = []; S.s('good'); S.buzz(12); live.forEach(t => { if (t.ice > 0 && open(t)) { t.ice--; S.burst(t.px + 22, t.py + 22, '#bfe8ff', 6); } }); if (!live.size && !tray.length) S.end(true, 0); } else if (tray.length >= 7) S.end(false, 0, '槽满了'); }
      if (!S.over && o.ice && live.size && tray.every(t => t.f >= 1) && [...live].every(t => !open(t) || t.ice > 0)) live.forEach(t => { if (open(t)) t.ice = 0; }); S.hud(`剩 ${live.size} 张`, `第 ${S.level} 关`);
    },
    draw(c) { back(c); T.forEach(t => { if (live.has(t)) face(c, t, t.px, t.py, !open(t)); }); box(c, 14, TY - 8, 362, 64, 16, 'rgba(0,0,0,.32)'); for (let i = 0; i < 7; i++) box(c, sx(i) - 22, TY, 44, 48, 9, 'rgba(255,255,255,.14)'); B.forEach(b => btn(c, b, `${b.n} ${tools[b.k]}`, '#ff8a3c', tools[b.k] > 0)); tray.forEach(t => face(c, t, t.cx ?? t.fx, t.cy ?? t.fy)); },
    bot() { if (tray.some(t => t.f < 1)) return null; let t = sol[step]; if (t && live.has(t)) { if (t.ice > 0 || !open(t)) return null; step++; } else { const L = [...live].filter(a => open(a) && !a.ice), cnt = k => tray.filter(a => a.k === k).length; t = L.sort((a, b) => cnt(b.k) - cnt(a.k))[0]; if (!t) return null; } /* 找没被别的牌压住点击的位置 */ for (const [a, b] of [[22, 22], [8, 8], [36, 8], [8, 40], [36, 40]]) { const X = t.px + a, Y = t.py + b, top = T.filter(q => live.has(q) && inBox(X, Y, { x: q.px, y: q.py, w: tileW, h: 48 })).pop(); if (top === t) return tap(X, Y, 0.2); } return tap(t.px + 22, t.py + 22, 0.2); }
  };
}
game({ id: 'tiles', name: '水果三连', tag: '消除', kind: 'level', how: '点亮着的牌，三张一样就消除', make: S => tilesGame(S, { n: l => Math.min(24, 5 + l), k: l => Math.min(8, 4 + (l / 4 | 0)), easy: 0.72, face: 'fruit', back: '#86a9e0', bg: ['#5b4aa8', '#ffb27a'], scene: (c, S) => { disc(c, 290, S.H * 0.52, 46, 'rgba(255,236,180,.85)'); hills(c, S, S.H * 0.66, 110, '#8a5aa8', 1); hills(c, S, S.H * 0.76, 90, '#6a4794', 3.4); hills(c, S, S.H * 0.9, 80, '#4a3478', 5.2); } }) });
game({ id: 'sheep', name: '叠叠动物', tag: '消除', kind: 'level', how: '三张一样就消除，两边的牌只能看见最上面', make: S => tilesGame(S, { n: l => Math.min(30, 8 + l * 2), k: l => Math.min(9, 4 + (l / 3 | 0)), easy: 0.68, pile: 1, face: 'pet', back: '#7cb84a', bg: ['#bfe9ff', '#e9f8d2'], scene: (c, S) => { im(c, 'cloud', 80, 50, 120); im(c, 'cloud', 320, 110, 90); hills(c, S, S.H * 0.5, 90, '#a9db84', 2); hills(c, S, S.H * 0.66, 80, '#8bcb66', 4.6); hills(c, S, S.H * 0.84, 60, '#74b852', 1.1); st(c, 'ctree', 34, S.H * 0.62, 90); st(c, 'ctree', 362, S.H * 0.56, 70); } }) });
game({ id: 'icetile', name: '花园冰牌', tag: '消除', kind: 'level', how: '三张一样就消除，每消一组冰会化一层', make: S => tilesGame(S, { n: l => Math.min(24, 5 + l), k: l => Math.min(8, 4 + (l / 4 | 0)), easy: 0.72, ice: 0.3, face: 'park', back: '#5f8f6a', bg: ['#1f6b50', '#0b3328'], scene: (c, S) => { for (let i = 0; i < 26; i++) { const l = i % 2, x = l ? S.R + rnd(-26, 14) : S.L + rnd(-14, 26), y = rnd(S.U, S.D); c.save(); c.translate(x, y); c.rotate(l ? Math.PI + rnd(-0.7, 0.7) : rnd(-0.7, 0.7)); oval(c, 34, 0, 44, 12, shade('#2f8a5f', rnd(-0.4, 0.05))); line(c, 0, 0, 70, 0, 1.5, 'rgba(190,240,200,.25)'); c.restore(); } for (let i = 0; i < 26; i++) disc(c, rnd(S.L, S.R), rnd(S.U, S.D), rnd(1, 2.6), 'rgba(255,240,170,.5)'); } }) });

/* ================= 脑洞和恶搞：小场景 ================= */
function sceneGame(S, L, o) {
  const q = L[(S.level - 1) % L.length], O = []; let life = 5, wrong = 0, grab = null, done = false; const Y = f => 128 + f * (S.H - 178);
  const A = { S, O, t: 0, Y, H: S.H, add(e, x, y, s = 50, p = {}) { const b = { e, x, y, s, r: 0, a: 1, ...p }; b.hx = b.x; b.hy = b.y; O.push(b); return b; },
    rm(b) { const i = O.indexOf(b); if (i >= 0) O.splice(i, 1); }, near: (a, b, d = 48) => hyp(a.x - b.x, a.y - b.y) < d,
    win(note) { if (done) return; done = true; A.note = note; S.s('good'); S.after(o.slow || 0.35, () => S.end(true, 0, note || '')); },
    miss(x = 195, y = S.H / 2, s = '再想想') { if (done) return; life--; wrong++; S.text(x, y, s, '#ff5a5f', 22); S.s('bad'); S.buzz(40); S.shake(4); if (life <= 0) S.end(false, 0, '提示：' + q.tip); },
    nums(list, ok) { list.forEach((n, i) => A.add('', 195 + (i - (list.length - 1) / 2) * 82, S.H - 44, 62, { t: String(n), btn: '#2f9bff', tap: b => n === ok ? A.win() : A.miss(b.x, b.y - 40) })); A.bot = () => { const b = O.find(b => b.t === String(ok) && b.btn); return tap(b.x, b.y, 0.6); }; } };
  q.f(A); const hit = (x, y) => { for (let i = O.length - 1; i >= 0; i--) { const b = O[i]; if (b.off || (!b.tap && !b.drag)) continue; if (b.w ? Math.abs(x - b.x) < b.w / 2 + 4 && Math.abs(y - b.y) < b.h / 2 + 4 : hyp(x - b.x, y - b.y) < Math.max(26, b.s * 0.62)) return b; } return null; };
  return {
    down(x, y) { if (done) return; const b = hit(x, y); if (!b) { if (A.blank) A.blank(x, y); return; } if (b.drag) { grab = { b, dx: b.x - x, dy: b.y - y, m: 0 }; O.splice(O.indexOf(b), 1); O.push(b); S.s('tick'); if (b.pick) b.pick(b); } else b.tap(b, x, y); },
    move(x, y) { if (!grab) return; const b = grab.b; grab.m += Math.abs(x + grab.dx - b.x) + Math.abs(y + grab.dy - b.y); if (b.drag !== 'y') b.x = clamp(x + grab.dx, -30, 420); if (b.drag !== 'x') b.y = clamp(y + grab.dy, 0, S.H + 30); if (b.moved && !done) b.moved(b); },
    up() { if (!grab) return; const { b, m } = grab; grab = null; if (done) return; if (m < 8 && b.tap) b.tap(b); else if (b.drop) { if (b.drop(b) === false) { b.x = b.hx; b.y = b.hy; } } },
    update(dt) { A.t += dt; if (A.update && !done) A.update(dt); if (A.always) A.always(dt); S.hud(hearts(life), `第 ${S.level} 关`); },
    draw(c) {
      S.bg(c, o.bg[0], o.bg[1]); if (A.back) A.back(c); const qh = wrap(c, q.q, 195, 64, 22, 340, o.ink || '#22252b');
      for (const b of O) { if (b.a <= 0) continue; c.save(); c.globalAlpha = b.a; c.translate(b.x, b.y); if (b.r) c.rotate(b.r); if (b.draw) b.draw(c, b); else if (b.btn) { block(c, -(b.w || b.s) / 2, -(b.h || b.s) / 2, b.w || b.s, b.h || b.s, b.btn, 14, 6); txt(c, b.t, 0, -2, b.f || 24, b.ink || '#fff'); } else if (b.t) txt(c, b.t, 0, 0, b.s, b.ink || '#22252b'); else im(c, b.e, 0, 0, b.s * 1.24); c.restore(); }
      if (A.front) A.front(c); if (wrong >= 2 && !done) { box(c, 30, 74 + qh, 330, 28, 14, 'rgba(0,0,0,.55)'); txt(c, '提示：' + q.tip, 195, 88 + qh, 13.5, '#fff', { w: 600 }); }
    },
    bot() { return done || grab || !A.bot ? null : A.bot(); }
  };
}
const dragTo = (a, b, dy = 0) => drag(a.x, a.y, b.x, b.y + dy, 520, 0.5);
const wrongTap = A => b => A.miss(b.x, b.y - 30);
const BRAIN_A = [
  { q: '点最大的动物', tip: '看真实的大小，不是画的大小', f(A) { const e = A.add('eleph', 292, A.Y(0.78), 34, { tap: () => A.win('画得再小，大象也最大') }); A.add('mouse', 110, A.Y(0.25), 104, { tap: wrongTap(A) }); A.add('cat', 280, A.Y(0.28), 70, { tap: wrongTap(A) }); A.add('ant', 112, A.Y(0.76), 86, { tap: wrongTap(A) }); A.bot = () => tap(e.x, e.y); } },
  { q: '让天黑下来', tip: '把太阳拖走', f(A) { let k = 0; A.back = c => { if (k) { c.globalAlpha = k; A.S.bg(c, '#1b2350', '#0d1230'); c.globalAlpha = k; for (let i = 0; i < 24; i++) disc(c, i * 97 % 390, 60 + i * 61 % (A.H * 0.5), 1.8, '#fff'); c.globalAlpha = 1; } box(c, -80, A.H * 0.78, 560, 500, 40, '#69b65a'); }; const s = A.add('sun', 195, A.Y(0.2), 96, { drag: 1, moved: b => { const d = hyp(b.x - 195, b.y - A.Y(0.2)); k = Math.min(1, d / 220); }, drop: b => { if (b.x < 20 || b.x > 370 || b.y > A.H * 0.8) { b.a = 0; k = 1; A.win('太阳下山了'); } } }); A.add('house', 280, A.Y(0.75), 90); A.bot = () => drag(s.x, s.y, 70, A.H * 0.95, 700); } },
  { q: '一共有几只鸭子？', tip: '云后面藏着一只，把云拖开', f(A) { A.add('duck', 90, A.Y(0.35), 58); A.add('duck', 200, A.Y(0.62), 58); A.add('duck', 300, A.Y(0.3), 58); A.add('duck', 96, A.Y(0.72), 40); A.add('cloud', 96, A.Y(0.7), 96, { drag: 1 }); A.nums([2, 3, 4, 5], 4); } },
  { q: '帮小鸡出壳', tip: '蛋要多敲几下', f(A) { let n = 0; const e = A.add('egg', 195, A.Y(0.45), 130, { tap: b => { n++; A.S.s('pop'); A.S.burst(b.x, b.y, '#fff', 6); b.r = n % 2 ? 0.12 : -0.12; if (n >= 6) { b.e = 'hatch'; b.r = 0; A.win('出来了'); } } }); A.bot = () => tap(e.x, e.y, 0.12); } },
  { q: '按从小到大的顺序点', tip: '看数字，别看字的大小', f(A) { const v = shuffle([3, 8, 12, 25]), z = shuffle([40, 60, 84, 108]), P = [[100, 0.25], [285, 0.3], [110, 0.72], [285, 0.76]]; let i = 0; const s = v.slice().sort((a, b) => a - b); v.forEach((n, k) => A.add('', P[k][0], A.Y(P[k][1]), z[k], { t: String(n), n, ink: PAL[k], tap: b => { if (b.n !== s[i]) { A.miss(b.x, b.y - 30); return; } i++; b.a = 0.25; b.off = 1; A.S.s('pop'); if (i > 3) A.win(); } })); A.bot = () => { const b = A.O.find(b => b.n === s[i]); return b && tap(b.x, b.y, 0.35); }; } },
  { q: '把 6 变成 9', tip: '点一下数字，让它转过来', f(A) { const b = A.add('', 195, A.Y(0.45), 190, { t: '6', ink: '#2f6bff', tap: b => { b.r += Math.PI / 2; A.S.s('tick'); if (Math.abs(b.r - Math.PI) < 0.1) A.win('倒过来就是 9'); } }); A.bot = () => tap(b.x, b.y, 0.4); } },
  { q: '兔子饿了，给它吃胡萝卜', tip: '胡萝卜藏在草丛里', f(A) { const r = A.add('bunny', 95, A.Y(0.4), 92), k = A.add('carrot', 290, A.Y(0.75), 48, { drag: 1, drop: b => { if (A.near(b, r, 70)) { b.a = 0; r.s = 112; A.win('吃饱了'); } } }), g = A.add('tree', 290, A.Y(0.7), 118, { drag: 1 }); let n = 0; A.bot = () => { n++; return hyp(g.x - k.x, g.y - k.y) < 80 ? drag(g.x, g.y, 200, A.Y(0.05), 500, 0.4) : dragTo(k, r); }; } },
  { q: '什么都别点，等 4 秒', tip: '真的什么都不用点', f(A) { let t = 4; const B = A.add('', 195, A.Y(0.5), 150, { t: '点我！', btn: '#ff5a5f', w: 190, h: 90, f: 34, tap: b => { A.miss(b.x, b.y - 60, '说了别点'); t = 4; } }); A.update = dt => { t -= dt; B.r = Math.sin(A.t * 9) * 0.04; if (t <= 0) A.win('忍住了'); }; A.front = c => txt(c, Math.max(0, t).toFixed(1), 195, A.Y(0.85), 40, '#22252b'); A.bot = () => null; } },
  { q: '找出不一样的那只', tip: '有一只没睁眼', f(A) { const k = ri(0, 15); let g = null; for (let i = 0; i < 16; i++) { const b = A.add(i === k ? 'doze' : 'smile', 75 + i % 4 * 80, A.Y(0.12) + (i >> 2) * Math.min(78, (A.H - 210) / 4), 52, { tap: i === k ? () => A.win() : wrongTap(A) }); if (i === k) g = b; } A.bot = () => tap(g.x, g.y); } },
  { q: '叫醒他', tip: '把公鸡拖到他耳边', f(A) { let m = 'sleep'; const p = A.add('', 200, A.Y(0.55), 90, { draw: c => { person(c, 0, 0, 1.5, { mood: m, rot: m === 'sleep' ? 0.2 : 0 }); if (m === 'sleep') txt(c, 'Zzz', 58, -62 + Math.sin(A.t * 3) * 5, 22, '#5a6bb0'); }, tap: b => A.miss(b.x, b.y - 70, '推不醒') }), r = A.add('rooster', 320, A.Y(0.85), 62, { drag: 1, drop: b => { if (A.near(b, p, 90)) { m = 'shock'; A.S.shake(8); A.win('喔喔喔！'); } } }); A.add('feather', 70, A.Y(0.88), 44, { drag: 1, drop: b => { if (A.near(b, p, 80)) { A.miss(b.x, b.y, '他翻了个身'); return false; } } }); A.bot = () => dragTo(r, p, -20); } },
  { q: '点 5 次绿色按钮，别点别的', tip: '颜色会换，看清楚再点', f(A) { let n = 0, sw = 0; const C = ['#2fc98a', '#ff5a5f'], a = A.add('', 110, A.Y(0.5), 110, { t: '0', btn: C[0] }), b = A.add('', 280, A.Y(0.5), 110, { t: '0', btn: C[1] }), f = q => { if (q.btn !== C[0]) { A.miss(q.x, q.y - 60); return; } n++; a.t = b.t = String(n); A.S.s('pop'); if (n >= 5) A.win(); }; a.tap = b.tap = f; A.update = dt => { if ((sw += dt) > 1.3) { sw = 0; [a.btn, b.btn] = [b.btn, a.btn]; } }; A.bot = () => { if (sw > 1.05) return null; const q = a.btn === C[0] ? a : b; return tap(q.x, q.y, 0.2); }; } },
  { q: '哪杯水最多？', tip: '石头占了地方，把石头拿出来看', f(A) { const D = [[80, 0.9, 1], [195, 0.7, 0], [310, 0.55, 0]], cup = (x, l, i) => A.add('', x, A.Y(0.42), 90, { w: 88, h: 130, draw(c) { const v = i === 0 && out ? 0.4 : l; box(c, -40, 55 - 110 * v, 80, 110 * v, 8, '#6cc6ff'); c.lineWidth = 5; c.strokeStyle = '#7b8aa5'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-42, -62); c.lineTo(-40, 58); c.lineTo(40, 58); c.lineTo(42, -62); c.stroke(); }, tap: b => i === 1 ? A.win('拿掉石头就看出来了') : A.miss(b.x, b.y - 70) }); let out = false; const C = D.map((d, i) => cup(d[0], d[1], i)); A.add('rock', 80, A.Y(0.42) + 24, 56, { drag: 1, moved: b => { if (hyp(b.x - 80, b.y - A.Y(0.42) - 24) > 70) out = true; } }); A.bot = () => tap(C[1].x, C[1].y - 40, 0.5); } }
];
const BRAIN_B = [
  { q: '把灯全部打开', tip: '点一盏，旁边的也会跟着变', f(A) { const n = 3, s = Array(9).fill(true), P = []; const f = i => { const x = i % 3, y = i / 3 | 0; [[0, 0], ...DIR4].forEach(([a, b]) => { const u = x + a, v = y + b; if (u >= 0 && v >= 0 && u < n && v < n) s[v * 3 + u] = !s[v * 3 + u]; }); }; for (const i of shuffle([...Array(9).keys()]).slice(0, 3)) { f(i); P.push(i); } const g = Math.min(100, (A.H - 190) / 3); for (let i = 0; i < 9; i++) A.add('', 195 + (i % 3 - 1) * 100, A.Y(0.08) + g * 0.35 + (i / 3 | 0) * g, 70, { draw: c => { if (s[i]) disc(c, 0, 0, 42, 'rgba(255,220,80,.35)'); disc(c, 0, 0, 31, s[i] ? '#ffd23f' : '#56607a'); oval(c, -9, -12, 9, 6, 'rgba(255,255,255,.5)'); }, tap: () => { f(i); const k = P.indexOf(i); if (k >= 0) P.splice(k, 1); else P.push(i); A.S.s('tick'); if (s.every(v => v)) A.win('全亮了'); } }); A.bot = () => P.length ? tap(195 + (P[0] % 3 - 1) * 100, A.Y(0.08) + g * 0.35 + (P[0] / 3 | 0) * g, 0.45) : null; } },
  { q: '猫藏在哪？', tip: '把箱子搬开看看', f(A) { const k = ri(0, 3), P = [[100, 0.25], [290, 0.25], [100, 0.7], [290, 0.7]], c = A.add('cat', P[k][0], A.Y(P[k][1]), 58, { tap: () => A.win('找到了') }), B = P.map((p, i) => A.add('carton', p[0], A.Y(p[1]), 104, { drag: 1 })); let i = 0; A.bot = () => { const b = A.O.filter(o => o.e === 'carton').find(b => hyp(b.x - c.x, b.y - c.y) < 60); return b ? drag(b.x, b.y, 195, A.Y(0.48), 420, 0.3) : tap(c.x, c.y); }; } },
  { q: '3 秒内点满 12 下', tip: '一个手指快速连点，别按住', f(A) { let n = 0, t = 0, on = false; const b = A.add('', 195, A.Y(0.48), 170, { t: '开始', btn: '#ff8a3c', f: 40, tap: b => { if (!on) { on = true; t = 3; n = 0; } n++; b.t = String(n); A.S.s('pop'); if (n >= 12) A.win('手速真快'); } }); A.update = dt => { if (on && (t -= dt) <= 0) { on = false; b.t = '再来'; A.miss(195, A.Y(0.2), '慢了一点'); } }; A.front = c => { if (on) txt(c, t.toFixed(1) + ' 秒', 195, A.Y(0.9), 26, '#22252b'); }; A.bot = () => tap(b.x, b.y, 0.04); } },
  { q: '把苹果都放进篮子', tip: '树上还有一个，摇一摇树', f(A) { let n = 0; const k = A.add('basket', 195, A.Y(0.86), 92), ap = (x, y) => A.add('apple', x, y, 42, { drag: 1, drop: b => { if (A.near(b, k, 72)) { b.a = 0; b.off = 1; n++; A.S.s('pop'); if (n >= 3) A.win(); } } }); let shook = 0; const tr = A.add('tree', 270, A.Y(0.28), 150, { tap: b => { shook++; b.r = shook % 2 ? 0.08 : -0.08; A.S.s('tick'); if (shook === 3) ap(300, A.Y(0.62)); } }); ap(70, A.Y(0.35)); ap(120, A.Y(0.58)); A.bot = () => { if (shook < 3) return tap(tr.x, tr.y, 0.3); const b = A.O.find(o => o.e === 'apple' && !o.off); return b && dragTo(b, k); }; } },
  { q: '图里有几个三角形？', tip: '大的那个也要算', f(A) { A.back = c => { const y0 = A.Y(0.02), h = Math.min(230, A.H - 260), w = h * 0.6, y1 = y0 + h; c.lineJoin = 'round'; c.lineWidth = 6; c.strokeStyle = '#2b3a67'; c.beginPath(); c.moveTo(195, y0); c.lineTo(195 + w, y1); c.lineTo(195 - w, y1); c.closePath(); c.moveTo(195 - w / 2, y0 + h / 2); c.lineTo(195 + w / 2, y0 + h / 2); c.lineTo(195, y1); c.closePath(); c.stroke(); }; A.nums([4, 5, 6, 7], 5); } },
  { q: '让车停下来', tip: '点红绿灯', f(A) { let red = false, x = -60; const l = A.add('', 320, A.Y(0.3), 84, { w: 60, h: 130, draw: c => { box(c, -24, -56, 48, 112, 14, '#2e3446'); disc(c, 0, -28, 17, red ? '#ff4455' : '#5a2a33'); disc(c, 0, 22, 17, red ? '#244a38' : '#36d68a'); }, tap: () => { red = true; A.S.s('tick'); A.win('红灯停'); } }), k = A.add('tcar#ee4540', 0, A.Y(0.72), 74, { tap: b => A.miss(b.x, b.y - 40, '拦不住') }); A.back = c => { c.fillStyle = '#8a92a5'; c.fillRect(-90, A.Y(0.72) - 38, 580, 92); }; A.update = dt => { x += 130 * dt; if (x > 440) x = -60; k.x = 390 - x; }; A.bot = () => tap(l.x, l.y); } },
  { q: '谁偷吃了蛋糕？', tip: '看看谁嘴边有奶油', f(A) { const k = ri(0, 2); [0, 1, 2].forEach(i => A.add('', 75 + i * 120, A.Y(0.62), 70, { w: 80, h: 130, draw: c => { person(c, 0, 0, 1.15, { col: PAL[i + 1], hair: ['#4a3222', '#d9a441', '#22252b'][i] }); if (i === k) { disc(c, 8, -13, 5, '#fff'); disc(c, 13, -10, 3.4, '#ffe9f0'); } }, tap: b => i === k ? A.win('嘴都没擦干净') : A.miss(b.x, b.y - 70, '不是我') })); A.add('cake', 195, A.Y(0.16), 70); A.bot = () => tap(75 + k * 120, A.Y(0.62)); } },
  { q: '让两边一样重', tip: '把一个砝码拖到另一边', f(A) { const W = [5, 1, 2, 2].map((w, i) => A.add('', i < 3 ? 60 + i * 44 : 300, 0, 30 + w * 3, { w0: w, side: i < 3 ? 0 : 1, draw: (c, b) => { const z = 24 + b.w0 * 4; block(c, -z / 2, -z / 2, z, z, '#ff8a3c', 8, 4); txt(c, b.w0, 0, -1, 17); }, drag: 1, drop: b => { b.side = b.x < 195 ? 0 : 1; A.S.s('put'); const s = [0, 0]; W.forEach(w => s[w.side] += w.w0); if (s[0] === s[1]) A.win('平了'); place(); } })); let tilt = 0; const place = () => [0, 1].forEach(s => W.filter(w => w.side === s).forEach((w, i, L) => { w.hx = w.x = (s ? 290 : 100) + (i - (L.length - 1) / 2) * 46; })); place(); const held = new Set(); W.forEach(w => { w.pick = b => held.add(b); const d = w.drop; w.drop = b => { held.delete(b); d(b); }; }); A.always = () => { const s = [0, 0]; W.forEach(w => { if (!held.has(w)) s[w.side] += w.w0; }); tilt = lerp(tilt, clamp((s[1] - s[0]) * 0.03, -0.2, 0.2), 0.1); W.forEach(w => { if (!held.has(w)) w.y = A.Y(0.5) + Math.sin(tilt) * (w.x - 195) - 26 - w.w0 * 2; }); }; A.back = c => { c.save(); c.translate(195, A.Y(0.5)); box(c, -12, 6, 24, 90, 6, '#7b8aa5'); c.rotate(tilt); box(c, -180, -8, 360, 14, 7, '#54607c'); c.restore(); }; /* 左 5+1+2 右 2：把 1 和 2 移过去 */ A.bot = () => { const b = W.find(w => w.side === 0 && w.w0 < 5); return b && drag(b.x, b.y, 320, b.y, 500, 0.5); }; } },
  { q: '现在 3 点，把钟拨到 6 点', tip: '点表盘，一次走一小时', f(A) { let h = 3; const b = A.add('', 195, A.Y(0.45), 200, { draw: c => { disc(c, 0, 4, 104, 'rgba(0,0,0,.2)'); disc(c, 0, 0, 102, '#ff8a3c'); disc(c, 0, 0, 90, '#fff'); for (let i = 1; i <= 12; i++) txt(c, i, Math.sin(i * TAU / 12) * 72, -Math.cos(i * TAU / 12) * 72, 18, '#22252b'); line(c, 0, 0, 0, -58, 5, '#7b8aa5'); line(c, 0, 0, Math.sin(h * TAU / 12) * 40, -Math.cos(h * TAU / 12) * 40, 8, '#22252b'); disc(c, 0, 0, 7, '#ff5a5f'); }, tap: () => { h++; A.S.s('tick'); if (h === 6) A.win('六点整'); } }); A.bot = () => tap(b.x, b.y, 0.4); } },
  { q: '只剪断一根绳，救下气球', tip: '剪绑着石头的那根', f(A) { const D = [['ballo#ff5a6e', 80, 0], ['rock', 195, 1], ['gift#a55fe0', 310, 0]], y = A.Y(0.3); let cut = false; const b = A.add('ballo#ff5a6e', 195, y - 20, 92), it = D.map(d => A.add(d[1] === 195 ? 'rock' : d[0] === 'ballo#ff5a6e' ? 'feather' : 'bow', d[1], A.Y(0.72), 54)); A.front = c => { it.forEach((o, i) => { if (!(cut && i === 1)) line(c, b.x, b.y + 42, o.x, o.y - 26, 3, '#8a6a4a'); }); }; D.forEach((d, i) => A.add('scis', (195 + d[1]) / 2 + (i === 1 ? 24 : 0), A.Y(0.54), 38, { tap: s => { if (i === 1) { cut = true; A.always = dt => { b.y -= 60 * dt; it[1].y += 260 * dt; }; A.win('飞起来了'); } else A.miss(s.x, s.y - 30); } })); A.bot = () => tap(219, A.Y(0.54)); } },
  { q: '10 - 3 × 2 = ？', tip: '先算乘法', f(A) { A.add('', 195, A.Y(0.35), 58, { t: '10 - 3 × 2' }); A.nums([14, 4, 7, 5], 4); } },
  { q: '点颜色是“红”的字', tip: '看颜色，不看字的意思', f(A) { const T = shuffle(['红', '蓝', '绿', '黄']), C = shuffle(['#e23b46', '#2f7bff', '#1fa968', '#e0a100']); if (T[C.indexOf('#e23b46')] === '红') T.push(T.shift()); let g; T.forEach((t, i) => { const ok = C[i] === '#e23b46', b = A.add('', i % 2 ? 285 : 105, A.Y(i < 2 ? 0.25 : 0.72), 92, { t, ink: C[i], tap: ok ? () => A.win() : wrongTap(A) }); if (ok) g = b; }); A.bot = () => tap(g.x, g.y, 0.4); } }
];
game({ id: 'braina', name: '脑筋急转弯', tag: '脑洞', kind: 'level', how: '答案往往和你第一眼想的不一样', make: S => sceneGame(S, BRAIN_A, { bg: ['#fff7dc', '#ffe3a3'] }) });
game({ id: 'brainb', name: '疯狂脑洞', tag: '脑洞', kind: 'level', how: '仔细看图，动手试试再下结论', make: S => sceneGame(S, BRAIN_B, { bg: ['#e8f7ff', '#b7dcf5'] }) });

/* 恶搞：趁对方没看你时动手 */
function victim(A, x, fy, o = {}) {
  const v = A.add('', x, A.Y(fy), 90, { mood: 'ok', look: 0, cy: rnd(0, 1), draw: (c, b) => { person(c, 0, 0, 1.5, { mood: b.mood, look: b.look, col: o.col || '#ff8a3c', hair: o.hair, bald: b.bald }); if (b.look && b.mood === 'ok') { txt(c, '!', 0, -78, 30, '#ff4455', { st: '#fff' }); } } });
  if (o.watch) A.update = dt => { v.cy += dt; const k = v.cy % 3.4, was = v.look; v.look = k > 2.1 ? 1 : 0; v.warn = k > 1.6 && k <= 2.1; if (v.look && A.holding) { A.holding = false; A.miss(v.x, v.y - 90, '被发现了'); } if (o.more) o.more(dt); };
  return v;
}
/* 可拖的恶搞道具：被看见时还拿着就算失误 */
function propTo(A, e, x, y, s, target, dist, done, off = [0, 0]) {
  const b = A.add(e, x, y, s, { drag: 1, pick: () => { A.holding = true; }, moved: b => { if (!A.holding && !A.free) { b.x = b.hx; b.y = b.hy; } }, drop: b => { const ok = (A.holding || A.free) && hyp(b.x - target.x - off[0], b.y - target.y - off[1]) < dist; A.holding = false; if (ok) done(b); else return false; } });
  A.bot = () => { const v = A.watcher; if (v && (v.look || v.cy % 3.4 > 1.3)) return null; return drag(b.x, b.y, target.x + off[0], target.y + off[1], 560, 0.5); }; return b;
}
const roomBack = (A, a, b) => c => { const y = A.Y(0.2); box(c, 34, y - 34, 96, 88, 8, '#fff'); box(c, 41, y - 27, 82, 74, 4, '#a9dcf2'); c.fillStyle = '#fff'; c.fillRect(79, y - 27, 6, 74); c.fillRect(41, y + 7, 82, 6); box(c, 262, y - 22, 62, 50, 5, shade(a, -0.15)); box(c, 267, y - 17, 52, 40, 3, '#fff6e0'); im(c, 'sunf', 293, y + 3, 34); c.fillStyle = b; c.fillRect(-90, A.Y(0.66), 580, 900); c.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 9; i++) c.fillRect(-90, A.Y(0.66) + 14 + i * 30, 580, 13); c.fillStyle = a; c.fillRect(-90, A.Y(0.66) - 9, 580, 9); };
const PRANKS = [
  { q: '让睡着的老板打喷嚏', tip: '把羽毛拖到他鼻子上', f(A) { A.back = roomBack(A, '#b98a5a', '#e0b98a'); A.free = true; const v = victim(A, 200, 0.6); v.mood = 'sleep'; A.front = c => { if (v.mood === 'sleep') txt(c, 'Zzz', 268, A.Y(0.6) - 82, 24, '#5a6bb0'); }; const w = A.add('bucket', 330, A.Y(0.88), 54, { drag: 1, drop: b => { if (A.near(b, v, 90)) { A.miss(b.x, b.y, '太狠了，换一个'); return false; } } }); propTo(A, 'feather', 70, A.Y(0.88), 54, v, 62, () => { v.mood = 'shock'; A.S.burst(v.x, v.y - 20, '#bfe8ff', 24, 240); A.S.shake(8); A.win('阿——嚏！'); }, [0, -24]); } },
  { q: '趁他不注意，往咖啡里加盐', tip: '他头上冒感叹号时别拿东西', f(A) { A.back = c => { roomBack(A, '#5f7fa8', '#9fbbe0')(c); box(c, 150, A.Y(0.8), 220, 20, 8, '#8a5a3c'); }; const v = A.watcher = victim(A, 90, 0.58, { watch: 1, col: '#2f9bff' }), cup = A.add('cup', 280, A.Y(0.8) - 24, 60); propTo(A, 'salt', 330, A.Y(0.12), 50, cup, 62, b => { b.a = 0; v.mood = 'shock'; v.look = 0; A.S.burst(v.x + 20, v.y - 20, '#8a5a3c', 18, 200); A.win('噗——好咸！'); }); } },
  { q: '让走过来的人滑一跤', tip: '把香蕉皮放在他前面的路上', f(A) { A.back = roomBack(A, '#77a85a', '#b5d989'); A.free = true; const v = victim(A, -30, 0.7, { col: '#a56bff' }); let peel = null, fall = 0; A.update = dt => { if (!fall) { v.x += 74 * dt; v.r = Math.sin(A.t * 9) * 0.06; if (v.x > 430) v.x = -40; if (peel && Math.abs(v.x - peel.x) < 22) { fall = 1; v.mood = 'shock'; A.S.shake(8); A.win('哎哟！'); } } }; A.always = dt => { if (fall) { v.r = Math.max(-1.5, v.r - 7 * dt); v.y = Math.min(A.Y(0.78), v.y + 60 * dt); } }; const b = A.add('banana', 320, A.Y(0.12), 54, { drag: 1, drop: b => { if (Math.abs(b.y - A.Y(0.84)) < 70) { b.y = A.Y(0.84); b.s = 40; peel = b; A.S.s('put'); } else return false; } }); A.bot = () => peel ? null : drag(b.x, b.y, v.x > 200 ? 90 : 300, A.Y(0.84), 500, 0.6); } },
  { q: '拔掉他的电脑插头', tip: '插头在右下角，趁他盯着屏幕时拔', f(A) { A.back = c => { roomBack(A, '#54607c', '#8a93ad')(c); box(c, 190, A.Y(0.36), 130, 84, 10, '#2e3446'); box(c, 198, A.Y(0.36) + 8, 114, 62, 6, on ? '#36d68a' : '#111'); if (on) txt(c, 'GAME', 255, A.Y(0.36) + 40, 20, '#0d3b26'); line(c, 255, A.Y(0.36) + 84, p.x, p.y, 4, '#22252b'); }; let on = true; const v = A.watcher = victim(A, 95, 0.55, { watch: 1, col: '#2fc98a' }), p = A.add('plug', 330, A.Y(0.86), 54, { drag: 1, pick: () => { A.holding = true; }, moved: b => { if (!A.holding) { b.x = b.hx; b.y = b.hy; } else if (hyp(b.x - b.hx, b.y - b.hy) > 80) { on = false; v.mood = 'mad'; v.look = 0; A.S.shake(6); A.win('我马上就通关了！'); } }, drop: () => { A.holding = false; return on ? false : undefined; } }); A.bot = () => v.look || v.cy % 3.4 > 1.3 ? null : drag(p.x, p.y, 210, A.Y(0.95), 420, 0.5); } },
  { q: '让水球正好砸中他', tip: '等他走到正下方再点水球', f(A) { A.back = roomBack(A, '#d98c5f', '#f3c39b'); const v = victim(A, 60, 0.7, { col: '#ff5a5f' }); let dir = 1, vy = 0, drop = false; const b = A.add('ballo#ff5a6e', 195, A.Y(0.05), 62, { tap: () => { if (!drop) { drop = true; vy = 60; A.S.s('go'); } } }); A.update = dt => { v.x += dir * 105 * dt; if (v.x > 340) dir = -1; if (v.x < 50) dir = 1; v.r = Math.sin(A.t * 10) * 0.05; if (drop) { vy += 1100 * dt; b.y += vy * dt; if (Math.abs(b.x - v.x) < 42 && b.y > v.y - 62) { b.a = 0; v.mood = 'shock'; A.S.burst(b.x, b.y, '#4fb8ff', 30, 300); A.S.shake(8); A.win('透心凉'); } else if (b.y > A.H + 20) { b.y = b.hy; drop = false; A.miss(b.x, A.Y(0.5), '没砸中'); } } }; A.bot = () => { if (drop) return null; let x = v.x, d = dir, t = 0, y = b.y, w = 60; while (y < v.y - 62 && t < 3) { w += 1100 / 60; y += w / 60; x += d * 105 / 60; if (x > 340) d = -1; if (x < 50) d = 1; t += 1 / 60; } return Math.abs(x + d * 9 - b.x) < 16 ? tap(b.x, b.y, 0.4) : null; }; } },
  { q: '在他坐下前放好放屁垫', tip: '把垫子拖到椅子上，动作要快', f(A) { A.back = roomBack(A, '#8f6fb8', '#cbb2e6'); A.free = true; const ch = A.add('chair', 285, A.Y(0.72), 96), v = victim(A, 40, 0.66, { col: '#ffc233' }); let sit = 0, on = false; A.update = dt => { if (sit) return; v.x += (on ? 120 : 26) * dt; if (v.x > 262) { if (on) { sit = 1; v.mood = 'shock'; A.S.burst(285, A.Y(0.75), '#9ad05a', 22, 200); A.S.shake(6); A.win('噗——'); } else { A.miss(v.x, v.y - 90, '他坐下了'); v.x = 40; } } }; propTo(A, 'cush', 100, A.Y(0.08), 52, ch, 66, b => { b.a = 0; b.off = 1; on = true; A.S.s('put'); }, [0, 0]); const g = A.bot; A.bot = () => on ? null : g(); } },
  { q: '让他的假发飞走', tip: '把风扇拖到他旁边', f(A) { A.back = roomBack(A, '#4fa3a0', '#a5dcd6'); A.free = true; const v = victim(A, 250, 0.58, { col: '#3a4058', hair: '#d9a441' }); let wig = null; A.always = dt => { if (wig) { wig.x += 150 * dt; wig.y -= 110 * dt; wig.r += 6 * dt; } }; A.front = c => { if (wig) { c.save(); c.translate(wig.x, wig.y); c.rotate(wig.r); oval(c, 0, 0, 32, 17, '#d9a441'); c.restore(); } }; const f = A.add('', 70, A.Y(0.84), 60, { draw: c => { box(c, -5, 10, 10, 34, 4, '#54607c'); box(c, -20, 40, 40, 8, 4, '#54607c'); disc(c, 0, -6, 29, '#7b8aa5'); disc(c, 0, -6, 25, '#e8f1fb'); for (let i = 0; i < 3; i++) { const a = A.t * 14 + i * TAU / 3; oval(c, Math.cos(a) * 11, -6 + Math.sin(a) * 11, 9, 9, '#2f9bff'); } }, drag: 1, drop: b => { if (b.x > 100 && b.x < 215 && Math.abs(b.y - v.y) < 110) { v.bald = true; v.mood = 'shock'; wig = { x: v.x, y: v.y - 60, r: 0 }; A.win('原来是假的'); } else return false; } }); A.add('apple', 330, A.Y(0.1), 46, { drag: 1, drop: b => { if (A.near(b, v, 90)) { A.miss(b.x, b.y, '他吃掉了'); return false; } } }); A.bot = () => drag(f.x, f.y, 160, v.y, 600, 0.5); } },
  { q: '把蜘蛛放到他的枕头上', tip: '趁他刷牙没回头的时候', f(A) { A.back = c => { roomBack(A, '#5a6bb0', '#97a5dd')(c); box(c, 205, A.Y(0.74), 170, 60, 14, '#e8edff'); }; const v = A.watcher = victim(A, 85, 0.56, { watch: 1, col: '#26c6da' }), pl = A.add('', 250, A.Y(0.72), 60, { draw: c => { box(c, -34, -18, 68, 34, 15, 'rgba(0,0,0,.15)'); box(c, -34, -20, 68, 34, 15, '#fff'); } }); propTo(A, 'spider', 320, A.Y(0.1), 48, pl, 62, b => { b.x = pl.x; b.y = pl.y - 8; v.look = 0; v.mood = 'shock'; A.S.shake(9); A.win('啊啊啊！'); }); } }
];
game({ id: 'prank', name: '整蛊大师', tag: '脑洞', kind: 'level', how: '找到能整他的东西，别被他看见', make: S => sceneGame(S, PRANKS, { bg: ['#fff1df', '#ffd9b0'], slow: 1.1 }) });
