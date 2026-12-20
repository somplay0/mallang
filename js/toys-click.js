/* ---------- 뽁뽁이 ---------- */
{
  const bw = $('#bw'), left = $('#bwLeft'), N = 30;
  let n = N, refill = 0;
  const fill = () => { bw.innerHTML = Array.from({ length: N }, () => '<button class="bb" aria-label="뽁뽁이"></button>').join(''); n = N; paint(); };
  const paint = () => left.textContent = n ? `${n}개 남음` : '다 터뜨렸어요!';
  const popOne = b => {
    if (b.classList.contains('pop')) return;
    b.classList.add('pop'); b.setAttribute('aria-label', '터진 뽁뽁이');
    fx('pop', 12); n--; paint();
    if (!n) { track('sheet'); const r0 = bw.getBoundingClientRect(); celebrate('뽁뽁이 완벽 정복!', r0.left + r0.width / 2, r0.top + r0.height / 2); clearTimeout(refill); refill = setTimeout(() => { sfx.chime(); fill(); }, 1100); }
  };
  press(bw, '.bb', popOne); slide(bw, '.bb', popOne);
  $('#bwNew').addEventListener('click', () => { clearTimeout(refill); sfx.whoosh(); fill(); });
  fill();
}

/* ---------- 팝잇 ---------- */
{
  const pi = $('#pi'), left = $('#piLeft');
  const rows = ['#ff8fb1', '#ffa877', '#ffd66b', '#7fdcbc', '#8ccaff', '#c3a6ff'];
  let n = 36, busy = false;
  pi.innerHTML = rows.map(c => Array.from({ length: 6 }, () => `<button class="pd" style="--c:${c}" aria-label="팝잇" aria-pressed="false"></button>`).join('')).join('');
  const domes = $$('.pd');
  const paint = () => left.textContent = n ? `${n}개 남음` : '전부 쏙!';
  const flip = () => {
    busy = true; pi.classList.remove('flip'); void pi.offsetWidth; pi.classList.add('flip');
    sfx.whoosh();
    setTimeout(() => { domes.forEach(d => { d.classList.remove('in'); d.setAttribute('aria-pressed', 'false'); }); n = 36; paint(); sfx.chime(); }, 270);
    setTimeout(() => { busy = false; }, 560);
  };
  let dir = true; // 문지를 때는 처음 누른 방향으로만
  const pushOne = (d, e, sliding) => {
    if (busy || (sliding && d.classList.contains('in') === dir)) return;
    const isIn = d.classList.toggle('in'); if (!sliding) dir = isIn;
    d.setAttribute('aria-pressed', isIn);
    n += isIn ? -1 : 1;
    fx(isIn ? 'popIn' : 'popOut', 10); paint();
    if (!n) { busy = true; track('popit'); const r0 = pi.getBoundingClientRect(); confetti(r0.left + r0.width / 2, r0.top + r0.height / 2, 60); floatText('전부 쏙!', r0.left + r0.width / 2, r0.top + r0.height / 2, true); setTimeout(flip, 450); }
  };
  press(pi, '.pd', pushOne); slide(pi, '.pd', (d, e) => pushOne(d, e, true));
  $('#piFlip').addEventListener('click', () => { if (!busy) flip(); });
  // 처음 몇 개는 눌러둔 상태로 시작
  [3, 8, 14, 15, 21, 28].forEach(i => { domes[i].classList.add('in'); domes[i].setAttribute('aria-pressed', 'true'); n--; });
  paint();
}

/* ---------- 말랑 젤리 ---------- */
const flavors = [
  { name: '딸기맛', a: '#ffc2d4', b: '#ff7fa6', c: '#e85d8a' },
  { name: '메론맛', a: '#c9f5e2', b: '#62d3a8', c: '#3fb48a' },
  { name: '레몬맛', a: '#fff1b3', b: '#ffd04d', c: '#e9b021' },
  { name: '소다맛', a: '#cfe8ff', b: '#79bdf7', c: '#4f9de0' },
  { name: '포도맛', a: '#e6dbff', b: '#ad8cf5', c: '#8a67de' },
];
const J = {
  N: 32, pts: [], ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0,
  expr: 'dot', s: 0, sv: 0, ts: 0, down: false, sx: 0, sy: 0, fl: store.flavor | 0, blink: 0,
};
J.fl = J.fl % flavors.length;
for (let i = 0; i < J.N; i++) J.pts.push({ d: 0, v: 0 });
const jc = setupCanvas($('#jc'));
const jelly = () => {
  const R = Math.min(jc.w * 0.3, jc.h * 0.32);
  return { R, cx: jc.w / 2, cy: jc.h * 0.56 };
};
$('#jFlavor').textContent = flavors[J.fl].name;
$('#jNext').addEventListener('click', () => {
  J.fl = (J.fl + 1) % flavors.length; store.flavor = J.fl; save();
  $('#jFlavor').textContent = flavors[J.fl].name;
  J.sv -= 3; fx('boing', 10, 1.1);
});
J.ptrs = new Map();
jc.cv.addEventListener('pointerdown', e => {
  const p = jc.pos(e), { R, cx, cy } = jelly();
  jc.cv.setPointerCapture(e.pointerId);
  J.ptrs.set(e.pointerId, { sx: p.x - J.tx / 0.55, sy: p.y - J.ty / 0.55, x: p.x, y: p.y });
  J.down = true; J.ts = 0.16;
  if (J.ptrs.size === 2) { const [a, b] = [...J.ptrs.values()]; J.d0 = Math.hypot(b.x - a.x, b.y - a.y); }
  const ap = Math.atan2(p.y - cy, p.x - cx);
  const near = Math.hypot(p.x - cx, p.y - cy) < R * 1.3;
  J.pts.forEach((pt, i) => {
    let df = Math.abs(i / J.N * Math.PI * 2 - Math.PI - ap) % (Math.PI * 2);
    if (df > Math.PI) df = Math.PI * 2 - df;
    pt.v -= (near ? 380 : 160) * Math.exp(-(df * df) / 0.3);
  });
  fx('squish', 14);
});
jc.cv.addEventListener('pointermove', e => {
  const q = J.ptrs.get(e.pointerId); if (!q) return;
  const p = jc.pos(e), { R } = jelly();
  q.x = p.x; q.y = p.y;
  const all = [...J.ptrs.values()], n = all.length;
  const mx = all.reduce((s, v) => s + v.x - v.sx, 0) / n, my = all.reduce((s, v) => s + v.y - v.sy, 0) / n;
  J.tx = clamp(mx * 0.55, -R * 0.75, R * 0.75);
  J.ty = clamp(my * 0.55, -R * 0.75, R * 0.5);
  if (n >= 2) { // 두 손가락으로 벌리면 그 방향으로 늘어나요
    const [a, b] = all, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const k = (dx * dx - dy * dy) / (d * d);
    J.ts = clamp(0.1 + (d - J.d0) / R * 0.45 * k, -0.35, 0.35);
  }
});
const jUp = e => {
  const q = J.ptrs.get(e.pointerId); if (!q) return;
  J.ptrs.delete(e.pointerId);
  if (J.ptrs.size) { // 남은 손가락이 이어서 잡고 있어요
    for (const v of J.ptrs.values()) { v.sx = v.x - J.tx / 0.55; v.sy = v.y - J.ty / 0.55; }
    J.ts = 0.16; return;
  }
  J.down = false; J.expr = pickExpr(['dot', 'sparkle', 'happy', 'wink', 'blank', 'shock']);
  const pull = Math.hypot(J.ox, J.oy);
  J.tx = J.ty = 0; J.ts = 0; J.sv -= 2;
  sfx.boing(1 + pull / 200); buzz(pull > 20 ? 18 : 8);
};
jc.cv.addEventListener('pointerup', jUp);
jc.cv.addEventListener('pointercancel', jUp);

function stepJelly(dt) {
  J.sv += ((J.ts - J.s) * 260 - J.sv * 9) * dt; J.s += J.sv * dt;
  J.vx += ((J.tx - J.ox) * 140 - J.vx * 5) * dt; J.ox += J.vx * dt;
  J.vy += ((J.ty - J.oy) * 140 - J.vy * 5) * dt; J.oy += J.vy * dt;
  const P = J.pts, N = J.N;
  for (let i = 0; i < N; i++) {
    const p = P[i], a = P[(i + N - 1) % N].d, b = P[(i + 1) % N].d;
    p.v += (-p.d * 240 - p.v * 5 + (a + b - 2 * p.d) * 900) * dt;
  }
  for (const p of P) { p.d += p.v * dt; p.d = clamp(p.d, -60, 60); }
  if ((J.blink -= dt) < -3.5 - Math.random() * 3) J.blink = 0.12;
}
function drawJelly() {
  const { ctx, w, h } = jc, { R, cx, cy } = jelly(), f = flavors[J.fl];
  ctx.clearRect(0, 0, w, h);
  const s = clamp(J.s, -0.35, 0.35), rx = R * (1 + s), ry = R * (1 - s);
  const by = cy + R; // 바닥
  const c0y = by - ry;
  const pl = Math.hypot(J.ox, J.oy) || 1, ux = J.ox / pl, uy = J.oy / pl;
  // 그림자
  ctx.fillStyle = 'rgba(214,120,150,.18)';
  ctx.beginPath(); ctx.ellipse(cx + J.ox * 0.3, by + 6, rx * 1.05, R * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  // 몸통 점
  const pts = J.pts.map((p, i) => {
    const a = i / J.N * Math.PI * 2 - Math.PI;
    const dx = Math.cos(a), dy = Math.sin(a);
    const flat = dy > 0 ? 1 - 0.18 * dy * dy : 1; // 아래쪽은 살짝 납작
    const k = 0.3 + 0.7 * Math.max(0, dx * ux + dy * uy);
    let x = cx + dx * (rx + p.d) + J.ox * k;
    let y = c0y + dy * (ry + p.d) * flat + J.oy * k;
    if (y > by) y = by;
    return [x, y];
  });
  const path = () => {
    ctx.beginPath();
    const n = pts.length;
    let m = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
    ctx.moveTo(m[0], m[1]);
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
  };
  const g = ctx.createRadialGradient(cx - rx * 0.35 + J.ox * .5, c0y - ry * 0.45 + J.oy * .5, R * 0.1, cx, c0y, R * 1.3);
  g.addColorStop(0, f.a); g.addColorStop(0.6, f.b); g.addColorStop(1, f.c);
  path(); ctx.fillStyle = g; ctx.fill(); inkLine(ctx, R);
  // 아래 반사광
  ctx.save(); path(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.beginPath(); ctx.ellipse(cx + J.ox * .6, by - ry * 0.12, rx * 0.7, ry * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 하이라이트
  const hx = cx - rx * 0.42 + J.ox * 0.55, hy = c0y - ry * 0.48 + J.oy * 0.55;
  ctx.fillStyle = 'rgba(255,255,255,.78)';
  ctx.beginPath(); ctx.ellipse(hx, hy, R * 0.2, R * 0.1, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + R * 0.26, hy - R * 0.06, R * 0.045, 0, Math.PI * 2); ctx.fill();
  // 얼굴
  const fx0 = cx + J.ox * 0.7, fy0 = c0y + ry * 0.05 + J.oy * 0.7, e = R * 0.3 * (1 + s * 0.6);
  emoFace(ctx, fx0, fy0, R * (1 + s * 0.4), J.down ? 'squeeze' : J.blink > 0 ? 'happy' : J.expr, { ex: .3 });
}

/* ---------- 통통 공 ---------- */
const ballColors = [['#ffc2d4', '#ff7fa6'], ['#fff0a8', '#ffc93d'], ['#c9f5e2', '#4fcf9c'], ['#cfe8ff', '#6fb4f5'], ['#e6dbff', '#a585f2'], ['#ffd9c4', '#ff9a6b']];
const B = { list: [], grab: null, hist: [] };
const bc = setupCanvas($('#bc'), o => { for (const b of B.list) { b.x = clamp(b.x, b.r, o.w - b.r); b.y = clamp(b.y, b.r, o.h - b.r); } });
const bCount = $('#bCount');
const paintB = () => bCount.textContent = `공 ${B.list.length}개`;
function addBall(x, y, vx = rnd(-120, 120), vy = 0) {
  const r = rnd(20, 32);
  const [a, c] = ballColors[Math.floor(Math.random() * ballColors.length)];
  B.list.push({ x, y, vx, vy, r, a, c, sq: 0, ang: 0, lastHit: 0, mine: mine.length && Math.random() < .5 ? mine[Math.floor(Math.random() * mine.length)].id : null, expr: pickExpr(['dot', 'dot', 'sparkle', 'happy', 'wink', 'blank']) });
  if (B.list.length > 24) { const i = B.list.findIndex(b => !b.held); if (i >= 0) B.list.splice(i, 1); }
  paintB();
}
B.grabs = new Map();
bc.cv.addEventListener('pointerdown', e => {
  const p = bc.pos(e);
  bc.cv.setPointerCapture(e.pointerId);
  const hitB = [...B.list].reverse().find(b => !b.held && Math.hypot(b.x - p.x, b.y - p.y) < b.r + 8);
  if (hitB) {
    hitB.held = true;
    B.grabs.set(e.pointerId, { b: hitB, gx: p.x - hitB.x, gy: p.y - hitB.y, hist: [{ ...p, t: performance.now() }] });
    hitB.sq = -0.2; fx('squish', 10);
  } else {
    addBall(clamp(p.x, 30, bc.w - 30), clamp(p.y, 30, bc.h - 30));
    fx('popOut', 8);
  }
});
bc.cv.addEventListener('pointermove', e => {
  const g = B.grabs.get(e.pointerId); if (!g) return;
  const p = bc.pos(e), b = g.b;
  b.x = clamp(p.x - g.gx, b.r, bc.w - b.r); b.y = clamp(p.y - g.gy, b.r, bc.h - b.r);
  b.vx = b.vy = 0;
  g.hist.push({ ...p, t: performance.now() });
  if (g.hist.length > 6) g.hist.shift();
});
const bUp = e => {
  const g = B.grabs.get(e.pointerId); if (!g) return;
  B.grabs.delete(e.pointerId);
  const b = g.b; b.held = false;
  const h = g.hist, a = h[0], z = h[h.length - 1], dt = (z.t - a.t) / 1000;
  if (h.length > 1 && dt > 0 && performance.now() - z.t < 120) {
    b.vx = clamp((z.x - a.x) / dt, -2600, 2600); b.vy = clamp((z.y - a.y) / dt, -2600, 2600);
    if (Math.hypot(b.vx, b.vy) > 500) { sfx.whoosh(); track('throw'); }
  }
};
bc.cv.addEventListener('pointerup', bUp);
bc.cv.addEventListener('pointercancel', bUp);
$('#bClear').addEventListener('click', () => { B.list = []; B.grabs.clear(); paintB(); sfx.whoosh(); });
let ballsSeeded = false;

function stepBalls(dt) {
  const { w, h } = bc, G = 1700, now = performance.now();
  const L = B.list;
  for (const b of L) {
    if (b.held) continue;
    b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
    b.ang += b.vx * dt / b.r;
    let imp = 0;
    if (b.y > h - b.r) { imp = b.vy; b.y = h - b.r; b.vy *= -0.72; b.vx *= 0.985; if (Math.abs(b.vy) < 60) b.vy = 0; b.sq = Math.max(b.sq, clamp(imp / 2600, 0, 0.32)); }
    if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.7; }
    if (b.x < b.r) { imp = Math.max(imp, -b.vx); b.x = b.r; b.vx = Math.abs(b.vx) * 0.75; }
    if (b.x > w - b.r) { imp = Math.max(imp, b.vx); b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.75; }
    if (imp > 260 && now - b.lastHit > 70) { b.lastHit = now; sfx.bounce(clamp(imp / 2200, 0, 1)); if (imp > 900) buzz(6); }
    b.sq *= Math.pow(0.0008, dt);
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
    if (d >= m || d === 0) continue;
    const nx = dx / d, ny = dy / d, ov = m - d;
    const ga = !!a.held, gb = !!b.held;
    if (!ga) { a.x -= nx * ov * (gb ? 1 : .5); a.y -= ny * ov * (gb ? 1 : .5); }
    if (!gb) { b.x += nx * ov * (ga ? 1 : .5); b.y += ny * ov * (ga ? 1 : .5); }
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv < 0) {
      const k = -1.8 * rv / 2;
      if (!ga) { a.vx -= k * nx; a.vy -= k * ny; }
      if (!gb) { b.vx += k * nx; b.vy += k * ny; }
      if (-rv > 400 && now - a.lastHit > 70) { a.lastHit = now; sfx.bounce(clamp(-rv / 3000, 0, .7)); }
    }
  }
}
function drawBalls() {
  const { ctx, w, h } = bc;
  ctx.clearRect(0, 0, w, h);
  for (const b of B.list) {
    const lift = clamp((h - b.y - b.r) / h, 0, 1);
    ctx.fillStyle = `rgba(200,150,40,${0.18 * (1 - lift)})`;
    ctx.beginPath(); ctx.ellipse(b.x, h - 3, b.r * (1 - lift * .5), b.r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of B.list) {
    const sq = clamp(b.sq, -0.25, 0.32), sx = 1 + sq, sy = 1 - sq;
    ctx.save();
    ctx.translate(b.x, b.y + b.r * (1 - sy));
    ctx.scale(sx, sy);
    const mm = b.mine && mine.find(m => m.id === b.mine), mi = mm && mineImg(mm);
    if (mi && mi.complete && mi.naturalWidth) { ctx.rotate(Math.sin(b.ang) * 0.35); ctx.drawImage(mi, -b.r * 1.3, -b.r * 1.3, b.r * 2.6, b.r * 2.6); ctx.restore(); continue; }
    const g = ctx.createRadialGradient(-b.r * .35, -b.r * .4, b.r * .1, 0, 0, b.r * 1.1);
    g.addColorStop(0, b.a); g.addColorStop(1, b.c);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2); ctx.fill(); inkLine(ctx, b.r);
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(-b.r * .38, -b.r * .45, b.r * .22, b.r * .12, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(Math.sin(b.ang) * 0.35);
    emoFace(ctx, 0, b.r * .02, b.r, b.held || sq > .15 ? 'squeeze' : b.expr, { ex: .34 });
    ctx.restore();
  }
}

/* ---------- 딸깍 버튼 ---------- */
press($('.sws'), '.sw', s => {
  const on = s.getAttribute('aria-checked') !== 'true';
  s.setAttribute('aria-checked', on);
  fx('click', 12, on);
});
for (const k of $$('.key')) {
  const down = () => { if (k.classList.contains('dn')) return; k.classList.add('dn'); fx('click', 10, false); };
  const up = () => { if (!k.classList.contains('dn')) return; k.classList.remove('dn'); sfx.clack(); };
  k.addEventListener('pointerdown', e => { k.setPointerCapture?.(e.pointerId); down(); });
  k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up); k.addEventListener('lostpointercapture', up);
  k.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
  k.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
}
{
  const big = $('#big'), wrap = $('.bigwrap');
  const hearts = ['#ff6f9c', '#ffc93d', '#4fcf9c', '#6fb4f5', '#a585f2'];
  const burst = () => {
    for (let i = 0; i < 5; i++) {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'heart');
      s.innerHTML = `<path fill="${hearts[i]}" d="${SHAPES.heart}"/>`;
      s.style.left = `calc(50% - 11px + ${rnd(-30, 30)}px)`; s.style.top = '40%';
      s.style.setProperty('--dx', `${rnd(-70, 70)}px`); s.style.setProperty('--rot', `${rnd(-40, 40)}deg`);
      s.style.animationDelay = `${i * 30}ms`;
      wrap.appendChild(s);
      setTimeout(() => s.remove(), 1200);
    }
  };
  const down = () => { if (big.classList.contains('dn')) return; big.classList.add('dn'); fx('thock', 25); };
  const up = () => { if (!big.classList.contains('dn')) return; big.classList.remove('dn'); sfx.boing(1.3); burst(); };
  big.addEventListener('pointerdown', e => { big.setPointerCapture?.(e.pointerId); down(); });
  big.addEventListener('pointerup', up); big.addEventListener('pointercancel', up); big.addEventListener('lostpointercapture', up);
  big.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } });
  big.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
}

/* ---------- 틱틱 다이얼 ---------- */
{
  const knob = $('#knob'), dotsEl = $('#dots'), val = $('#dVal');
  const STEP = 15, MAX = 18, START = -135;
  dotsEl.innerHTML = Array.from({ length: MAX + 1 }, (_, k) => {
    const a = START + k * STEP;
    const c = `hsl(${340 + k * 4} 95% ${72 - k * 0.6}%)`;
    const r = a * Math.PI / 180, x = 50 + 46 * Math.sin(r), y = 50 - 46 * Math.cos(r);
    return `<i class="dot" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--t:scale(1);--c:${c}"></i>`;
  }).join('');
  const dots = $$('.dot');
  let rot = 6 * STEP, step = 6, drag = null, atEnd = false;
  const render = r => {
    knob.style.transform = `rotate(${START + r}deg)`;
    dots.forEach((d, k) => d.classList.toggle('on', k <= step));
    val.textContent = `${step}칸`; knob.setAttribute('aria-valuenow', step);
  };
  const ang = e => { const r = knob.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
  const setRot = r => {
    const lim = clamp(r, 0, MAX * STEP);
    const hitEnd = lim !== r;
    if (hitEnd && !atEnd) { sfx.thock(); buzz(20); if (r > 0) { const r0 = knob.getBoundingClientRect(); confetti(r0.left + r0.width / 2, r0.top + r0.height / 2, 20, .6); floatText('끝까지!', r0.left + r0.width / 2, r0.top); } }
    atEnd = hitEnd;
    rot = lim;
    const s = Math.round(rot / STEP);
    if (s !== step) { step = s; fx('tick', 6); }
    const near = step * STEP;
    render(near + (rot - near) * 0.4); // 칸에 착 붙는 느낌
  };
  let dragId = null;
  knob.addEventListener('pointerdown', e => { if (drag !== null) return; knob.setPointerCapture(e.pointerId); dragId = e.pointerId; drag = ang(e); knob.style.cursor = 'grabbing'; });
  knob.addEventListener('pointermove', e => {
    if (drag === null || e.pointerId !== dragId) return;
    const a = ang(e); let d = a - drag; if (d > 180) d -= 360; if (d < -180) d += 360; drag = a;
    setRot(rot + d);
  });
  const up = e => { if (drag === null || e.pointerId !== dragId) return; drag = null; rot = step * STEP; atEnd = false; knob.style.cursor = ''; render(rot); };
  knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
  knob.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d) return; e.preventDefault(); setRot(step * STEP + d * STEP); rot = step * STEP; render(rot);
  });
  render(rot);
}

/* ---------- 도장 쾅 ---------- */
{
  const paper = $('#paper'), cnt = $('#stCount'), picks = $('#picks');
  const inks = ['#ff6f9c', '#5fb2f5', '#3fc79a', '#f6b830', '#a78bfa', '#ff8a5c'];
  const art = {
    heart: `<path d="${SHAPES.heart}"/>`,
    star: '<path d="M50 5l12.6 28.4 31 3.2-23.2 20.8 6.6 30.4L50 72.2 23 87.8l6.6-30.4L6.4 36.6l31-3.2z" stroke-linejoin="round"/>',
    flower: '<g>' + [0, 72, 144, 216, 288].map(a => `<circle cx="50" cy="26" r="19" transform="rotate(${a} 50 50)"/>`).join('') + '</g><circle cx="50" cy="50" r="13" fill="#fffdf8"/><circle cx="50" cy="50" r="8"/>',
    paw: '<ellipse cx="50" cy="66" rx="24" ry="20"/><ellipse cx="22" cy="40" rx="10" ry="13" transform="rotate(-20 22 40)"/><ellipse cx="40" cy="22" rx="10" ry="13" transform="rotate(-6 40 22)"/><ellipse cx="60" cy="22" rx="10" ry="13" transform="rotate(6 60 22)"/><ellipse cx="78" cy="40" rx="10" ry="13" transform="rotate(20 78 40)"/>',
  };
  let shape = 'heart', ink = 0, total = 0;
  press(picks, '.pick', b => {
    shape = b.dataset.s;
    $$('#picks .pick').forEach(x => x.setAttribute('aria-pressed', x === b));
    fx('click', 8, true);
  });
  const paint = () => cnt.textContent = `${total}개 찍음`;
  const stampAt = (x, y) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100');
    s.setAttribute('fill', inks[ink]); s.setAttribute('stroke', inks[ink]);
    ink = (ink + 1) % inks.length;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--t', `rotate(${rnd(-22, 22).toFixed(1)}deg)`);
    s.style.transform = 'var(--t)';
    s.innerHTML = art[shape];
    paper.appendChild(s);
    const all = paper.querySelectorAll('svg');
    if (all.length > 80) all[0].remove();
    total++; paint(); track('stamp');
    fx('stamp', 18);
  };
  paper.addEventListener('pointerdown', e => {
    const r = paper.getBoundingClientRect();
    stampAt(e.clientX - r.left, e.clientY - r.top);
  });
  $('#stClear').addEventListener('click', () => { paper.innerHTML = ''; total = 0; paint(); sfx.whoosh(); });
  // 처음엔 몇 개 찍혀 있게
  const seed = () => {
    [['heart', .2, .3], ['star', .48, .62], ['paw', .78, .3], ['flower', .3, .75]].forEach(([sh, x, y]) => {
      shape = sh;
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('fill', inks[ink]); s.setAttribute('stroke', inks[ink]);
      ink = (ink + 1) % inks.length;
      s.style.left = x * 100 + '%'; s.style.top = y * 100 + '%';
      s.style.setProperty('--t', `rotate(${rnd(-18, 18).toFixed(1)}deg)`); s.style.transform = 'var(--t)';
      s.innerHTML = art[sh]; paper.appendChild(s);
    });
    shape = 'heart';
  };
  seed();
}
