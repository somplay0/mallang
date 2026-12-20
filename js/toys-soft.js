/* ---------- 지퍼 ---------- */
// 내 캐릭터가 있으면 40% 확률로 내 캐릭터가 나와요
// 레어 친구는 드물게, 아직 못 만난 친구는 조금 더 자주 나와요
function nextFriend(cur) {
  const n0 = ZCHARS.length;
  if (mine.length && Math.random() < .4) { const n = n0 + Math.floor(Math.random() * mine.length); if (n !== cur) return n; }
  const w = ZCHARS.map((c, i) => i === cur ? 0 : (c.rare ? .25 : 1) * (store.friends.includes(i) ? 1 : 2));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < n0; i++) if (w[i] && (r -= w[i]) <= 0) return i;
  return cur === 0 ? 1 : 0;
}
const Z = { expr: 'sparkle', ch: nextFriend(-1), opened: false, p: 0.32, off: 0, drag: false, idx: -1, tab: 0, tabV: 0, lastY: 0, end: 0 };
const zc = setupCanvas($('#zc'));
const zGeo = () => { const top = 26, bot = zc.h - 70; return { top, bot, cx: zc.w / 2, pitch: 11, max: Math.min(zc.w * 0.36, 150) }; };
const zState = $('#zState');
const paintZ = () => zState.textContent = Z.p < 0.02 ? '꽉 닫힘' : Z.p > 0.98 ? '활짝 열림!' : Z.p > 0.5 ? '반 넘게 열림' : '조금 열림';
paintZ();
zc.cv.addEventListener('pointerdown', e => {
  if (Z.drag) return;
  const p = zc.pos(e), g = zGeo(); zc.cv.setPointerCapture(e.pointerId);
  const sy = g.top + Z.p * (g.bot - g.top);
  if (Z.drag) return;
  Z.drag = true; Z.id = e.pointerId; Z.off = Math.abs(p.y - sy) < 60 ? p.y - sy : 0;
  if (!Z.off) Z.off = 0;
  fx('click', 8, true);
});
zc.cv.addEventListener('pointermove', e => {
  if (!Z.drag || e.pointerId !== Z.id) return;
  const p = zc.pos(e), g = zGeo();
  const y = clamp(p.y - Z.off, g.top, g.bot);
  const np = (y - g.top) / (g.bot - g.top);
  Z.tabV += (np - Z.p) * 60;
  Z.p = np;
  const idx = Math.floor((y - g.top) / g.pitch);
  if (Z.idx < 0) Z.idx = idx;
  if (idx !== Z.idx) {
    const k = Math.min(1, Math.abs(idx - Z.idx) / 4);
    Z.idx = idx; sfx.zip(k); buzz(4); hit();
  }
  if (Z.p >= 1 && Z.end !== 1) {
    Z.end = 1; Z.expr = pickExpr(['sparkle', 'happy', 'wink', 'dot', 'blank', 'tear', 'shock']);
    sfx.chime(); sfx.boing(1.3); buzz(25);
    track('zip');
    const r0 = zc.cv.getBoundingClientRect();
    if (Z.ch >= ZCHARS.length) { floatText(`${zPool()[Z.ch].name} 등장!`, r0.left + r0.width / 2, r0.top + r0.height * .25, true); confetti(r0.left + r0.width / 2, r0.top + r0.height * .3, 60, 1); fanfare(); }
    else if (!store.friends.includes(Z.ch)) { store.friends.push(Z.ch); save(); track('friends', store.friends.length, true); celebrate(`${ZCHARS[Z.ch].rare ? '레어 친구 발견!!' : '새 친구 발견!'} ${ZCHARS[Z.ch].name} (${store.friends.length}/${ZCHARS.length})`, r0.left + r0.width / 2, r0.top + r0.height * .3); }
    else confetti(r0.left + r0.width / 2, r0.top + r0.height * .3, 24, .7);
  }
  else if (Z.p <= 0 && Z.end !== -1) {
    Z.end = -1; sfx.thock(); buzz(20);
    if (Z.opened) { Z.ch = nextFriend(Z.ch); Z.opened = false; } // 다음 친구로
  }
  else if (Z.p > 0.03 && Z.p < 0.97) Z.end = 0;
  if (Z.p > 0.35) Z.opened = true;
  paintZ();
});
const zUp = e => { if (e.pointerId === Z.id) Z.drag = false; };
zc.cv.addEventListener('pointerup', zUp);
zc.cv.addEventListener('pointercancel', zUp);

function stepZip(dt) {
  Z.tabV += (-Z.tab * 90 - Z.tabV * 6) * dt; Z.tab += Z.tabV * dt;
  const t = Z.p > 0.97 ? 1 : 0; // 통통 튀어나오는 스프링
  Z.rvV = (Z.rvV || 0) + ((t - (Z.rv || 0)) * (t ? 160 : 260) - (Z.rvV || 0) * (t ? 9 : 22)) * dt; Z.rv = (Z.rv || 0) + Z.rvV * dt;
  if (!t && Z.rv < 0) { Z.rv = 0; Z.rvV = 0; }
}
function drawZip() {
  const { ctx, w, h } = zc, g = zGeo(), { top, bot, cx, pitch, max } = g;
  const sy = top + Z.p * (bot - top);
  const sep = y => y < sy ? Math.min(max, (sy - y) * 0.34) : 0;
  ctx.clearRect(0, 0, w, h);
  // 안감 + 숨은 친구 (닫을 때마다 바뀌어요)
  const pool = zPool(); if (Z.ch >= pool.length) Z.ch = 0;
  const ch = pool[Z.ch];
  ctx.fillStyle = ch.bg; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ch.dot;
  for (let y = 10; y < h; y += 26) for (let x = (y / 26 % 2) * 13; x < w; x += 26) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); }
  const fy = top + (bot - top) * 0.28, r = Math.min(54, max * 0.5);
  // 천 (양쪽)
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side < 0 ? 0 : w, 0);
    for (let y = 0; y <= h; y += 6) ctx.lineTo(cx + side * (sep(y) + 9), y);
    ctx.lineTo(side < 0 ? 0 : w, h); ctx.closePath();
    ctx.fillStyle = side < 0 ? '#ffb3c9' : '#ffa9c2'; ctx.fill();
    // 테이프
    ctx.beginPath();
    for (let y = 0; y <= h; y += 6) ctx.lineTo(cx + side * (sep(y) + 9), y);
    for (let y = h; y >= 0; y -= 6) ctx.lineTo(cx + side * (sep(y) + 21), y);
    ctx.closePath(); ctx.fillStyle = '#f48fae'; ctx.fill();
    // 바느질
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 6) ctx.lineTo(cx + side * (sep(y) + 30), y);
    ctx.stroke(); ctx.setLineDash([]);
  }
  // 이빨
  const n = Math.ceil(h / pitch) + 1;
  for (let k = -1; k < n; k++) {
    const y = k * pitch + (top % pitch);
    const side = k % 2 ? 1 : -1, s = sep(y);
    const x0 = side < 0 ? cx - s - 13 : cx + s - 3;
    const tg = ctx.createLinearGradient(0, y - 4, 0, y + 4);
    tg.addColorStop(0, '#fffbe6'); tg.addColorStop(1, '#f2cf5b');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, y - 4, 16, 8, 3) : ctx.rect(x0, y - 4, 16, 8); ctx.fill();
  }
  // 슬라이더
  ctx.save(); ctx.translate(cx, sy);
  ctx.fillStyle = 'rgba(120,40,70,.18)'; ctx.beginPath(); ctx.ellipse(3, 26, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createLinearGradient(-20, 0, 20, 0);
  bg.addColorStop(0, '#f6d77a'); bg.addColorStop(.45, '#fff6d6'); bg.addColorStop(1, '#e7b93c');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.moveTo(-22, -20); ctx.lineTo(22, -20); ctx.quadraticCurveTo(24, 10, 13, 24); ctx.lineTo(-13, 24); ctx.quadraticCurveTo(-24, 10, -22, -20); ctx.fill();
  ctx.strokeStyle = '#d9a42c'; ctx.lineWidth = 1.5; ctx.stroke();
  // 손잡이
  ctx.translate(0, 14); ctx.rotate(clamp(Z.tab, -.6, .6));
  ctx.fillStyle = '#ff6f9c';
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-14, 0, 28, 52, 12) : ctx.rect(-14, 0, 28, 52); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.globalAlpha = .55; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9, 5, 6, 30, 3) : 0; ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  const hp = new Path2D(SHAPES.heart); ctx.translate(-7, 28); ctx.scale(.14, .14); ctx.fill(hp);
  ctx.restore();
  // 끝까지 열었을 때만 친구가 쏙 튀어나와요 (열리는 중에는 안 보여요)
  if (Z.rv > 0.02) {
    const fy = top + (bot - top) * 0.3, r = Math.min(58, w * 0.14), sc0 = Math.max(0, Z.rv);
    ctx.save();
    ctx.translate(cx, fy + (1 - Math.min(1, sc0)) * r * 1.2);
    ctx.scale(sc0, sc0);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(0, r * .15, r * 1.45, r * 1.38, 0, 0, Math.PI * 2); ctx.fill();
    const bob = Math.sin(performance.now() / 300) * r * 0.04;
    ch.draw(ctx, 0, bob, r, Z.expr);
    ctx.font = `${Math.round(r * .4)}px Jua, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff'; ctx.strokeText(`${ch.name} 까꿍!`, 0, r * 1.85);
    ctx.fillStyle = ch.ink; ctx.fillText(`${ch.name} 까꿍!`, 0, r * 1.85);
    ctx.restore();
  }
}

/* ---------- 슬라임 (WebGL로 윤기·투명감·기포) ---------- */
const slimes = [
  { name: '버블껌 슬라임', base: [255, 120, 170], hi: [255, 214, 230], deep: [200, 50, 115], glit: 0 },
  { name: '민트 글리터 슬라임', base: [80, 205, 165], hi: [215, 252, 238], deep: [25, 140, 110], glit: 1 },
  { name: '하늘 클리어 슬라임', base: [125, 185, 250], hi: [228, 243, 255], deep: [50, 110, 215], glit: 0 },
  { name: '레몬 슬라임', base: [255, 205, 70], hi: [255, 247, 210], deep: [220, 150, 15], glit: 0 },
  { name: '라벤더 글리터 슬라임', base: [170, 140, 245], hi: [240, 232, 255], deep: [110, 80, 205], glit: 1 },
];
const S = { C: 36, R: 26, p: [], ptrs: new Map(), fl: (store.slime | 0) % slimes.length, cellA: 1, sqT: 0, m: 12, dx: 1, dy: 1 };
const sc = setupCanvas($('#sc'), o => {
  if (!o.w) return;
  const { C, R, m } = S; S.p = [];
  S.dx = (o.w - 2 * m) / (C - 1); S.dy = (o.h - 2 * m) / (R - 1);
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const x = m + S.dx * i, y = m + S.dy * j;
    S.p.push({ rx: x, ry: y, x, y, vx: 0, vy: 0, dent: 0, pin: i === 0 || j === 0 || i === C - 1 || j === R - 1 });
  }
  S.cellA = S.dx * S.dy;
}, 'gl');
$('#sName').textContent = slimes[S.fl].name;
$('#sNext').addEventListener('click', () => {
  S.fl = (S.fl + 1) % slimes.length; store.slime = S.fl; save();
  $('#sName').textContent = slimes[S.fl].name; fx('squish', 10);
});
// 손가락이 지나가는 자리를 밀어내고, 주변은 손가락을 따라 끌려가요
function slimeTouch(x, y, dx, dy, poke) {
  const core = Math.min(sc.w, sc.h) * 0.06 + 10, sig = core * 1.7;
  for (const q of S.p) {
    if (q.pin) continue;
    let ox = q.x - x, oy = q.y - y, d = Math.hypot(ox, oy);
    if (d > sig * 3.2) continue;
    const w = Math.exp(-(d * d) / (2 * sig * sig));
    // 바로 움직이지 않고 속도로 전달돼서 천천히 따라와요 (반응 0.5배)
    q.x += dx * w * 0.12; q.y += dy * w * 0.12;
    q.vx += dx * w * 3.2; q.vy += dy * w * 3.2;
    ox = q.x - x; oy = q.y - y; d = Math.hypot(ox, oy) || 0.01;
    if (d < core) { const push = (core - d) * (poke ? 0.9 : 0.55); q.x += ox / d * push * 0.2; q.y += oy / d * push * 0.2; q.vx += ox / d * push * 3.5; q.vy += oy / d * push * 3.5; } // 밀려남
    const dt0 = 11 * Math.exp(-(d * d) / (2 * (core * 0.8) ** 2));
    if (dt0 > q.dent) q.dent += (dt0 - q.dent) * 0.07; // 천천히 꺼짐
  }
}
sc.cv.addEventListener('pointerdown', e => {
  if (!S.p.length) return;
  const p = sc.pos(e); sc.cv.setPointerCapture(e.pointerId);
  S.ptrs.set(e.pointerId, p);
  slimeTouch(p.x, p.y, 0, 0, true);
  fx('squish', 12);
});
sc.cv.addEventListener('pointermove', e => {
  const last = S.ptrs.get(e.pointerId); if (!last) return;
  const p = sc.pos(e), dx = p.x - last.x, dy = p.y - last.y, sp = Math.hypot(dx, dy);
  // 빠르게 움직여도 매끄럽게: 잘게 나눠서 적용
  const n = Math.max(1, Math.ceil(sp / 6));
  for (let i = 1; i <= n; i++) slimeTouch(last.x + dx * i / n, last.y + dy * i / n, dx / n, dy / n, false);
  S.ptrs.set(e.pointerId, p);
  const now = performance.now();
  if (sp > 2 && now - S.sqT > 85) { S.sqT = now; sfx.squelch(clamp(sp / 30, 0, 1)); buzz(5); if (Math.random() < .3) sfx.blub(); }
});
const sUp = e => {
  if (!S.ptrs.delete(e.pointerId)) return;
  for (let i = 0; i < 3; i++) sfx.blub(.05 + i * rnd(.06, .12));
  buzz(10);
};
sc.cv.addEventListener('pointerup', sUp);
sc.cv.addEventListener('pointercancel', sUp);

function stepSlime(dt) {
  const { C, R, p } = S;
  for (const q of S.ptrs.values()) slimeTouch(q.x, q.y, 0, 0, false); // 손가락이 머무는 자리는 계속 눌려 있어요
  for (let j = 1; j < R - 1; j++) for (let i = 1; i < C - 1; i++) {
    const q = p[j * C + i];
    q.dent *= 1 - 0.9 * dt;
    const l = p[j * C + i - 1], r = p[j * C + i + 1], u = p[(j - 1) * C + i], d = p[(j + 1) * C + i];
    const ax = (q.rx - q.x) * 3 + (l.x + r.x + u.x + d.x - 4 * q.x) * 110;
    const ay = (q.ry - q.y) * 3 + (l.y + r.y + u.y + d.y - 4 * q.y) * 110;
    q.vx = (q.vx + ax * dt) * (1 - 6 * dt);
    q.vy = (q.vy + ay * dt) * (1 - 6 * dt);
  }
  const m = S.m + 4;
  for (const q of p) if (!q.pin) { q.x = clamp(q.x + q.vx * dt, m, sc.w - m); q.y = clamp(q.y + q.vy * dt, m, sc.h - m); }
}

const SL_VS = `
attribute vec2 a_pos; attribute vec2 a_uv; attribute vec3 a_n; attribute float a_th;
uniform vec2 u_res;
varying vec2 v_uv; varying vec3 v_n; varying float v_th;
void main(){ v_uv=a_uv; v_n=a_n; v_th=a_th; vec2 c=a_pos/u_res*2.0-1.0; gl_Position=vec4(c.x,-c.y,0.0,1.0); }`;
const SL_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv; varying vec3 v_n; varying float v_th;
uniform vec3 u_base, u_hi, u_deep, u_bg; uniform vec2 u_size; uniform float u_glit;
float hash(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),u.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),u.x), u.y); }
vec2 bubbles(vec2 p, float cell, float thr){
  vec2 g=p/cell; vec2 c=floor(g); vec2 f=fract(g);
  if(hash(c)>thr) return vec2(0.0);
  vec2 ctr=0.3+0.4*vec2(hash(c+3.1),hash(c+7.7));
  float r=0.12+0.18*hash(c+1.7);
  float d=length(f-ctr);
  float rim=smoothstep(r,r-0.04,d)*smoothstep(r-0.14,r-0.04,d);
  float body=smoothstep(r,r-0.03,d);
  float spot=smoothstep(r*0.3,r*0.08,length(f-ctr+vec2(r*0.4,r*0.4)));
  return vec2(rim*0.6+body*0.12, spot);
}
void main(){
  vec2 p=v_uv*u_size;
  vec3 n=normalize(v_n);
  vec2 rp=p/26.0; float e=0.06;
  float n0=noise(rp), n1=noise(rp+vec2(e,0.0)), n2=noise(rp+vec2(0.0,e));
  n=normalize(n+vec3(n0-n1,n0-n2,0.0)*1.6);
  vec3 L=normalize(vec3(-0.45,-0.65,0.9)); vec3 V=vec3(0.0,0.0,1.0); vec3 H=normalize(L+V);
  float ndl=max(dot(n,L),0.0), ndh=max(dot(n,H),0.0);
  float spec=pow(ndh,140.0)*1.2+pow(ndh,26.0)*0.16;
  vec3 Rf=reflect(-V,n); vec2 wp=Rf.xy-vec2(-0.34,-0.44);
  float win=smoothstep(0.12,0.08,abs(wp.x))*smoothstep(0.2,0.15,abs(wp.y));
  float fres=pow(1.0-clamp(n.z,0.0,1.0),2.5);
  float th=clamp(v_th,0.15,2.6);
  vec3 col=mix(u_hi,u_base,smoothstep(0.25,0.95,th));
  col=mix(col,u_deep,smoothstep(1.05,2.2,th)*0.55);
  col*=0.8+0.3*ndl;
  col=mix(u_bg*0.9+u_hi*0.1,col,smoothstep(0.12,0.6,th));
  vec2 b1=bubbles(p,48.0,0.3), b2=bubbles(p+vec2(17.0,9.0),20.0,0.22);
  col=mix(col,u_hi,clamp(b1.x+b2.x*0.8,0.0,1.0));
  col+=(b1.y+b2.y)*0.55;
  float gl=0.0;
  if(u_glit>0.5){ vec2 g=p/7.0; vec2 c=floor(g);
    if(hash(c+19.0)>0.88){ vec2 ctr=vec2(hash(c+2.0),hash(c+5.0)); float d=length(fract(g)-ctr);
      float tw=pow(max(dot(n,normalize(vec3(hash(c+9.0)-0.5,hash(c+11.0)-0.5,0.55))),0.0),14.0);
      gl=smoothstep(0.3,0.0,d)*(0.35+2.2*tw); } }
  col+=vec3(spec+win*0.45+fres*0.22+gl);
  vec2 hs=u_size*0.5; vec2 dd=abs(p-hs)-(hs-vec2(22.0));
  float sd=length(max(dd,0.0))+min(max(dd.x,dd.y),0.0)-22.0;
  col+=smoothstep(-7.0,-1.0,sd)*0.14;
  gl_FragColor=vec4(min(col,vec3(1.0)),smoothstep(0.8,-0.8,sd));
}`;
let SG = null;
function slimeGL() {
  const gl = sc.gl;
  if (SG || !gl) return SG;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  try {
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, SL_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, SL_FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const { C, R } = S, idx = [];
    for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
      const a = j * C + i, b = a + 1, c = a + C + 1, d = a + C;
      idx.push(a, b, c, a, c, d);
    }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const vb = gl.createBuffer();
    const data = new Float32Array(C * R * 8);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    const loc = n => gl.getAttribLocation(pr, n), u = n => gl.getUniformLocation(pr, n);
    SG = { pr, ib, vb, data, count: idx.length, a: { pos: loc('a_pos'), uv: loc('a_uv'), n: loc('a_n'), th: loc('a_th') },
      u: { res: u('u_res'), size: u('u_size'), base: u('u_base'), hi: u('u_hi'), deep: u('u_deep'), bg: u('u_bg'), glit: u('u_glit') },
      cell: new Float32Array((C - 1) * (R - 1)), H: new Float32Array(C * R), T: new Float32Array(C * R) };
  } catch (err) { console.warn('slime webgl', err); sc.gl = null; sc.ctx = sc.cv.getContext('2d'); }
  return SG;
}
function drawSlime() {
  if (!S.p.length) return;
  const g = slimeGL();
  if (!g) return drawSlime2D();
  const gl = sc.gl, { C, R, p, m } = S, f = slimes[S.fl];
  // 칸 넓이 -> 두께
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
    const a = p[j * C + i], b = p[j * C + i + 1], c = p[(j + 1) * C + i + 1], d = p[(j + 1) * C + i];
    g.cell[j * (C - 1) + i] = Math.abs((c.x - a.x) * (d.y - b.y) - (c.y - a.y) * (d.x - b.x)) / 2 / S.cellA;
  }
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    let s = 0, k = 0;
    for (let jj = j - 1; jj <= j; jj++) for (let ii = i - 1; ii <= i; ii++)
      if (ii >= 0 && jj >= 0 && ii < C - 1 && jj < R - 1) { s += g.cell[jj * (C - 1) + ii]; k++; }
    const th = clamp(k / s, 0.15, 2.6);
    const bulge = Math.sqrt(Math.sin(Math.PI * i / (C - 1)) * Math.sin(Math.PI * j / (R - 1)));
    g.T[j * C + i] = th;
    g.H[j * C + i] = (8 + 16 * bulge) * th - p[j * C + i].dent * 1.8;
  }
  const D = g.data;
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const k = j * C + i, q = p[k];
    const l = Math.max(i - 1, 0), r = Math.min(i + 1, C - 1), u = Math.max(j - 1, 0), d = Math.min(j + 1, R - 1);
    const gx = (g.H[j * C + r] - g.H[j * C + l]) / ((r - l) * S.dx);
    const gy = (g.H[d * C + i] - g.H[u * C + i]) / ((d - u) * S.dy);
    const nl = Math.hypot(gx, gy, 1);
    const o = k * 8;
    D[o] = q.x; D[o + 1] = q.y; D[o + 2] = i / (C - 1); D[o + 3] = j / (R - 1);
    D[o + 4] = -gx / nl; D[o + 5] = -gy / nl; D[o + 6] = 1 / nl; D[o + 7] = g.T[k];
  }
  gl.viewport(0, 0, sc.cv.width, sc.cv.height);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.useProgram(g.pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D);
  const at = (loc, n, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off); };
  at(g.a.pos, 2, 0); at(g.a.uv, 2, 8); at(g.a.n, 3, 16); at(g.a.th, 1, 28);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib);
  const c3 = v => v.map(x => x / 255);
  gl.uniform2f(g.u.res, sc.w, sc.h);
  gl.uniform2f(g.u.size, sc.w - 2 * m, sc.h - 2 * m);
  gl.uniform3fv(g.u.base, c3(f.base)); gl.uniform3fv(g.u.hi, c3(f.hi)); gl.uniform3fv(g.u.deep, c3(f.deep));
  gl.uniform3fv(g.u.bg, c3([244, 230, 238])); gl.uniform1f(g.u.glit, f.glit);
  gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
}
// WebGL이 안 되는 기기용 간단 버전
function drawSlime2D() {
  const { ctx, w, h } = sc, { C, R, p, m } = S, f = slimes[S.fl];
  if (!ctx) return;
  const dpr = sc.cv.width / w; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.save(); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(m, m, w - 2 * m, h - 2 * m, 22) : ctx.rect(m, m, w - 2 * m, h - 2 * m); ctx.clip();
  ctx.fillStyle = `rgb(${f.base})`; ctx.fillRect(0, 0, w, h);
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < C - 1; i++) {
    const a = p[j * C + i], b = p[j * C + i + 1], c = p[(j + 1) * C + i + 1], d = p[(j + 1) * C + i];
    const st = Math.abs((c.x - a.x) * (d.y - b.y) - (c.y - a.y) * (d.x - b.x)) / 2 / S.cellA;
    const t = clamp((st - 1) * 0.9, -0.6, 1);
    ctx.fillStyle = ctx.strokeStyle = `rgb(${t >= 0 ? mix(f.base, f.hi, t * .9) : mix(f.base, f.deep, -t * .6)})`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

/* ---------- 모래 긁기 ---------- */
const sands = [
  { name: '포근 베이지 모래', c: [233, 205, 160] },
  { name: '딸기 모래', c: [246, 180, 198] },
  { name: '민트 모래', c: [160, 220, 194] },
  { name: '라벤더 모래', c: [198, 184, 242] },
];
const DS = { tool: 'finger', fl: (store.sand | 0) % sands.length, pats: null, a: null, b: null, dist: 0, t: 0 };
const sd = setupCanvas($('#sdc'), o => { if (o.w) sandReset(); });
const shade = (c, k) => `rgb(${c.map(v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))})`;
function sandPats() {
  const c = sands[DS.fl].c, mk = k => {
    const o = document.createElement('canvas'); o.width = o.height = 96;
    const x = o.getContext('2d');
    x.fillStyle = shade(c, k); x.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 1500; i++) { x.fillStyle = shade(c, k + rnd(-.13, .13)); x.fillRect(Math.random() * 96, Math.random() * 96, rnd(.6, 1.6), rnd(.6, 1.6)); }
    return sd.ctx.createPattern(o, 'repeat');
  };
  DS.pats = { base: mk(0), ridge: mk(.1), wall: mk(-.2), floor: mk(-.09), rim: mk(-.05) };
}
function sandReset() {
  if (!sd.w) return;
  sandPats();
  const { ctx, w, h } = sd, c = sands[DS.fl].c;
  ctx.fillStyle = DS.pats.base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 7; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(60, 160), g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, shade(c, i % 2 ? .08 : -.06).replace('rgb', 'rgba').replace(')', ',.35)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  $('#sdName').textContent = sands[DS.fl].name;
}
// hist: 최근 지나간 점들 (마지막이 지금 위치). 둔덕은 새 구간에만, 홈은 최근 경로 전체에 다시 그려서 매끄럽게
function carve(hist, W) {
  const { ctx } = sd, P = DS.pats, n = hist.length, c = hist[n - 1], b = hist[Math.max(0, n - 2)];
  ctx.lineCap = ctx.lineJoin = 'round';
  const poly = (pts, width, style, off = 0) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath();
    pts.forEach((q, i) => i ? ctx.lineTo(q.x + off, q.y + off) : ctx.moveTo(q.x + off, q.y + off));
    if (pts.length === 1) ctx.lineTo(pts[0].x + off + .01, pts[0].y + off);
    ctx.stroke();
  };
  poly([b, c], W + 12, P.rim, 1.5);   // 둔덕 그림자
  poly([b, c], W + 9, P.ridge, -1);   // 밀려난 둔덕
  // 벽은 최근 26px, 바닥은 그보다 길게 다시 그려야 끝자국(줄무늬)이 안 남아요
  let i0 = n - 1, len = 0;
  while (i0 > 0 && len < 26) { len += Math.hypot(hist[i0].x - hist[i0 - 1].x, hist[i0].y - hist[i0 - 1].y); i0--; }
  poly(hist.slice(i0), W, P.wall);    // 파인 벽
  poly(hist, W * 0.55, P.floor, W * 0.12); // 바닥
}
function crumbs(b, c, W) {
  const { ctx } = sd, P = DS.pats, dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
  for (let i = 0; i < 3; i++) {
    const s = Math.random() < .5 ? -1 : 1, off = W / 2 + rnd(4, 13), r = rnd(1, 2.8);
    const x = c.x + nx * s * off + rnd(-d, 0) * dx / d, y = c.y + ny * s * off + rnd(-d, 0) * dy / d;
    ctx.fillStyle = P.wall; ctx.beginPath(); ctx.arc(x + .8, y + .8, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.ridge; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}
function sandStroke(hist) {
  const n = hist.length, c = hist[n - 1], b = hist[Math.max(0, n - 2)];
  if (DS.tool === 'finger') { carve(hist, 20); if (n > 1) crumbs(b, c, 20); return; }
  const dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 12, ny = dx / d * 12;
  for (const k of [-1, 0, 1]) carve(hist.map(q => ({ x: q.x + nx * k, y: q.y + ny * k })), 6);
  if (n > 1) crumbs(b, c, 30);
}
/* 진짜 모래 소리: 알갱이가 부딪히는 '사각사각' (작은 딱딱 소리 수천 개) + 쓸리는 '쉬익' */
let sandBuf = null, sandV = null;
function sandBuffer(a) {
  if (sandBuf) return sandBuf;
  const sr = a.sampleRate, n = sr * 2, b = a.createBuffer(1, n, sr), d = b.getChannelData(0);
  let i = 0;
  while (i < n) {
    i += Math.floor(-Math.log(1 - Math.random()) * sr / 1400); // 초당 약 1400개 알갱이
    const cluster = Math.random() < .12 ? 2 + Math.floor(Math.random() * 5) : 1; // 가끔 우수수
    for (let c = 0; c < cluster && i < n; c++) {
      const amp = Math.random() ** 2 * (Math.random() < .5 ? -1 : 1), len = 8 + Math.floor(Math.random() * 30);
      for (let k = 0; k < len && i + k < n; k++) d[i + k] += amp * (Math.random() * 2 - 1) * Math.exp(-k / (len / 4));
      i += Math.floor(Math.random() * sr / 3000);
    }
  }
  return (sandBuf = b);
}
function sandStart() {
  const a = audio(); if (!a || sandV) return;
  const crack = a.createBufferSource(); crack.buffer = sandBuffer(a); crack.loop = true;
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1200;
  const bp = a.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = 3500; bp.gain.value = 5; bp.Q.value = .8;
  const g1 = a.createGain(); g1.gain.value = 0;
  crack.connect(hp).connect(bp).connect(g1).connect(out);
  const hiss = a.createBufferSource(); hiss.buffer = noiseBuf; hiss.loop = true;
  const lp = a.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 1400; lp.Q.value = .6;
  const g2 = a.createGain(); g2.gain.value = 0;
  hiss.connect(lp).connect(g2).connect(out);
  crack.start(0, Math.random() * 1.5); hiss.start(0, Math.random() * .3);
  sandV = { crack, hiss, g1, g2, hp, lp, bp };
}
function sandSpeed(v) { // v: 0~1
  if (!sandV || !ac) return;
  const t = ac.currentTime, rake = DS.tool === 'rake';
  for (const [g, val] of [[sandV.g1, (rake ? 1.1 : .85) * v], [sandV.g2, (rake ? .12 : .22) * v * v]]) {
    g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(val, t, .02); g.gain.setTargetAtTime(0, t + .07, .06);
  }
  sandV.crack.playbackRate.setTargetAtTime(.75 + v * .6, t, .03);
  sandV.lp.frequency.setTargetAtTime((rake ? 2200 : 900) + v * 1600, t, .03);
  sandV.bp.frequency.setTargetAtTime((rake ? 5200 : 3200) + v * 1500, t, .03);
}
function sandStop() {
  if (!sandV) return;
  const v = sandV; sandV = null;
  const t = ac.currentTime;
  for (const g of [v.g1, v.g2]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .04); }
  setTimeout(() => { try { v.crack.stop(); v.hiss.stop(); } catch (e) {} }, 300);
}
sfx.sand = () => { // 콕 찍을 때 '사박'
  const a = audio(); if (!a) return;
  const s = a.createBufferSource(); s.buffer = sandBuffer(a);
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
  const g = a.createGain(); const t = a.currentTime;
  g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + .12);
  s.connect(hp).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + .14);
  noise({ t: .1, freq: 700, q: .7, vol: .12 });
};
DS.ptrs = new Map();
sd.cv.addEventListener('pointerdown', e => {
  if (!DS.pats) return;
  const p = sd.pos(e); sd.cv.setPointerCapture(e.pointerId);
  DS.ptrs.set(e.pointerId, { hist: [p], b: p, tool: { ...p }, fin: p, dist: 0, up: false });
  sandStroke([p]);
  fx('sand', 8); sandStart();
});
sd.cv.addEventListener('pointermove', e => {
  const f = DS.ptrs.get(e.pointerId); if (f && !f.up) f.fin = sd.pos(e);
});
const sdUp = e => { const f = DS.ptrs.get(e.pointerId); if (f && !f.up) { f.up = true; hit(); } };
sd.cv.addEventListener('pointerup', sdUp);
sd.cv.addEventListener('pointercancel', sdUp);
function stepSand(dt) {
  if (!DS.ptrs.size) return;
  const k = 1 - Math.exp(-dt * 8); // 약 0.12초 늦게 따라가요
  let fast = 0;
  for (const [id, f] of DS.ptrs) {
    f.tool.x += (f.fin.x - f.tool.x) * k; f.tool.y += (f.fin.y - f.tool.y) * k;
    const d = Math.hypot(f.tool.x - f.b.x, f.tool.y - f.b.y);
    if (d >= 3) {
      const p = { ...f.tool };
      f.hist.push(p);
      // 최근 약 50px 경로만 남겨요
      let len = 0;
      for (let i = f.hist.length - 1; i > 0; i--) { len += Math.hypot(f.hist[i].x - f.hist[i - 1].x, f.hist[i].y - f.hist[i - 1].y); if (len > 50) { f.hist.splice(0, i - 1); break; } }
      sandStroke(f.hist);
      f.b = p; f.dist += d;
      fast = Math.max(fast, d / dt);
      if (f.dist > 18 && performance.now() - DS.t > 40) { DS.t = performance.now(); f.dist = 0; buzz(3); }
    }
    if (f.up && Math.hypot(f.fin.x - f.tool.x, f.fin.y - f.tool.y) < 1.5) DS.ptrs.delete(id);
  }
  if (fast) sandSpeed(clamp(fast / 1100, 0.15, 1));
  if (!DS.ptrs.size) sandStop();
}
press($('#sdTools'), '.pick', b => {
  DS.tool = b.dataset.t;
  $$('#sdTools .pick').forEach(x => x.setAttribute('aria-pressed', x === b));
  fx('click', 8, true);
});
$('#sdNext').addEventListener('click', () => { DS.fl = (DS.fl + 1) % sands.length; store.sand = DS.fl; save(); sandReset(); sfx.whoosh(); });
$('#sdFlat').addEventListener('click', () => { sandReset(); sfx.whoosh(); buzz(15); });

/* ---------- 마시멜로 (말랑이처럼 양옆으로 쭈욱) ---------- */
const M = { c: ['#fffdfb', '#e9ddd4', '#ffffff'], count: 0, dust: [], grabs: new Map(), last: 0, len: 0 };
const mc = setupCanvas($('#mc'), o => {
  if (!o.w) return;
  const W = Math.min(o.w * 0.44, 210), H = W * 0.66, cx = o.w / 2, base = o.h * 0.66;
  const S0 = W - H, y = base - H / 2;
  Object.assign(M, { W, H, S0, cx, base });
  M.rest = { L: { x: cx - S0 / 2, y }, R: { x: cx + S0 / 2, y } };
  M.L = { x: cx - S0 / 2, y, vx: 0, vy: 0 }; M.R = { x: cx + S0 / 2, y, vx: 0, vy: 0 };
  M.C = { x: cx, y, vx: 0, vy: 0 };
  M.grabs.clear();
});
const mCount = $('#mCount');
const mHeld = k => [...M.grabs.values()].find(g => g.end === k);
mc.cv.addEventListener('pointerdown', e => {
  if (!M.L || M.grabs.size >= 2) return;
  const p = mc.pos(e); mc.cv.setPointerCapture(e.pointerId);
  const mid = (M.L.x + M.R.x) / 2;
  let end = p.x < mid ? 'L' : 'R';
  if (mHeld(end)) end = end === 'L' ? 'R' : 'L';
  const E = M[end];
  M.grabs.set(e.pointerId, { end, ox: E.x - p.x, oy: E.y - p.y, tx: E.x, ty: E.y });
  M.count++; track('stretch'); mCount.textContent = `${M.count}번 쭉`;
  fx('squish', 12);
});
mc.cv.addEventListener('pointermove', e => {
  const g = M.grabs.get(e.pointerId); if (!g) return;
  const p = mc.pos(e);
  g.tx = clamp(p.x + g.ox, 16, mc.w - 16); g.ty = clamp(p.y + g.oy, 16, mc.h - 16);
});
const mUp = e => {
  if (!M.grabs.delete(e.pointerId)) return;
  if (!M.grabs.size) { const st = M.len / (M.S0 + M.H); if (st > 1.15 || st < .9) { sfx.boing(.6 + st * .25); buzz(14); M.expr = pickExpr(['dot', 'sparkle', 'happy', 'wink', 'tear']); } if (st > 2.2) { const r0 = mc.cv.getBoundingClientRect(); floatText('쭈우우욱~!', r0.left + r0.width / 2, r0.top + r0.height * .3, true); confetti(r0.left + r0.width / 2, r0.top + r0.height * .4, 30, .8); } }
};
mc.cv.addEventListener('pointerup', mUp);
mc.cv.addEventListener('pointercancel', mUp);
$('#mShake').addEventListener('click', () => {
  for (let i = 0; i < 30; i++) M.dust.push({ x: (M.L.x + M.R.x) / 2 + rnd(-.6, .6) * M.W, y: rnd(-20, 10), vx: rnd(-15, 15), vy: rnd(40, 140), life: 1.6, r: rnd(1.2, 3) });
  fx('sugar', 10);
});
function stepMallow(dt) {
  if (!M.L) return;
  const gL = mHeld('L'), gR = mHeld('R');
  const spring = (E, tx, ty, k, c) => {
    E.vx += ((tx - E.x) * k - E.vx * c) * dt; E.vy += ((ty - E.y) * k - E.vy * c) * dt;
    E.x += E.vx * dt; E.y += E.vy * dt;
  };
  for (const [k, g, other, og] of [['L', gL, 'R', gR], ['R', gR, 'L', gL]]) {
    const E = M[k], r = M.rest[k];
    if (g) spring(E, g.tx, g.ty, 300, 28);                       // 손가락을 따라감
    else if (og) {                                                // 반대쪽을 당기면 이쪽도 반대로 늘어나요
      const ro = M.rest[other];
      spring(E, r.x - (og.tx - ro.x) * 0.6, r.y + (og.ty - ro.y) * 0.3, 70, 10);
    } else spring(E, r.x, r.y, 32, 5);                            // 놓으면 말랑하게 천천히 돌아와요
  }
  const len = Math.hypot(M.R.x - M.L.x, M.R.y - M.L.y);
  const sag = Math.max(0, len - M.S0) * (M.grabs.size ? 0.22 : 0.1);
  spring(M.C, (M.L.x + M.R.x) / 2, (M.L.y + M.R.y) / 2 + sag, 90, 8);
  M.len = len + M.H;
  if (M.grabs.size && Math.abs(M.len - M.last) > 12) {
    const up = M.len > M.last; M.last = M.len;
    const f = 130 + M.len * 0.6;
    tone({ f, f2: f * (up ? 1.1 : .92), t: .08, type: 'triangle', vol: .12 });
    noise({ t: .06, freq: 500 + M.len * 2, q: 2, vol: .1 });
    buzz(6);
  }
  for (const d of M.dust) { d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt * .55; }
  M.dust = M.dust.filter(d => d.life > 0 && d.y < mc.h);
}
function mallowShape() {
  const { L, R, C, H, S0 } = M, N = 32, pts = [];
  let arc = 0, prev = null;
  for (let k = 0; k <= N; k++) {
    const t = k / N, u = 1 - t;
    const x = u * u * L.x + 2 * u * t * C.x + t * t * R.x, y = u * u * L.y + 2 * u * t * C.y + t * t * R.y;
    let tx = 2 * u * (C.x - L.x) + 2 * t * (R.x - C.x), ty = 2 * u * (C.y - L.y) + 2 * t * (R.y - C.y);
    const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    if (prev) arc += Math.hypot(x - prev.x, y - prev.y);
    prev = { x, y };
    pts.push({ t, x, y, tx, ty, nx: ty, ny: -tx }); // n: 위쪽
  }
  const lam = (arc + H) / (S0 + H);
  const mid = clamp(Math.pow(lam, -0.95), 0.16, 1.4), endF = clamp(Math.pow(lam, -0.3), 0.55, 1.15);
  for (const p of pts) {
    const neck = Math.pow(Math.sin(Math.PI * p.t), 0.8);
    p.w = H / 2 * (1 + (mid - 1) * neck) * (1 + (endF - 1) * (1 - neck));
  }
  return { pts, lam };
}
function drawMallow() {
  const { ctx, w, h } = mc;
  ctx.clearRect(0, 0, w, h);
  if (!M.L) return;
  const { base, W, H, c } = M;
  const plateY = base + 8;
  ctx.fillStyle = '#c9def0'; ctx.beginPath(); ctx.ellipse(w / 2, plateY + 6, w * 0.46, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(w / 2, plateY, w * 0.44, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8ccaff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(w / 2, plateY, w * 0.38, 12, 0, 0, Math.PI * 2); ctx.stroke();
  const { pts, lam } = mallowShape(), a = pts[0], z = pts[pts.length - 1];
  // 그림자 (들어 올리면 옅어져요)
  const lift = clamp((base - Math.max(...pts.map(p => p.y + p.w))) / 120, 0, 1);
  ctx.fillStyle = `rgba(110,150,190,${.28 * (1 - lift * .7)})`;
  ctx.beginPath(); ctx.ellipse((a.x + z.x) / 2, plateY - 2, Math.abs(z.x - a.x) / 2 + H * .45, 9, 0, 0, Math.PI * 2); ctx.fill();
  // 윤곽: 윗변 -> 오른쪽 끝 -> 아랫변 -> 왼쪽 끝
  const body = new Path2D(), K = 14;
  pts.forEach((p, i) => i ? body.lineTo(p.x + p.nx * p.w, p.y + p.ny * p.w) : body.moveTo(p.x + p.nx * p.w, p.y + p.ny * p.w));
  for (let k = 1; k < K; k++) { const an = Math.PI / 2 - Math.PI * k / K; body.lineTo(z.x + z.nx * z.w * Math.sin(an) + z.tx * z.w * Math.cos(an) * 1.05, z.y + z.ny * z.w * Math.sin(an) + z.ty * z.w * Math.cos(an) * 1.05); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; body.lineTo(p.x - p.nx * p.w, p.y - p.ny * p.w); }
  for (let k = 1; k < K; k++) { const an = -Math.PI / 2 - Math.PI * k / K; body.lineTo(a.x + a.nx * a.w * Math.sin(an) + a.tx * a.w * Math.cos(an) * 1.05, a.y + a.ny * a.w * Math.sin(an) + a.ty * a.w * Math.cos(an) * 1.05); }
  body.closePath();
  ctx.fillStyle = c[0]; ctx.fill(body);
  ctx.save(); ctx.clip(body);
  // 끝 둥근 부분까지 음영이 이어지도록 양끝을 늘린 선
  const ext = [{ ...a, x: a.x - a.tx * a.w * 1.2, y: a.y - a.ty * a.w * 1.2 }, ...pts, { ...z, x: z.x + z.tx * z.w * 1.2, y: z.y + z.ty * z.w * 1.2 }];
  const band = (p0, p1, style) => {
    const pts = ext;
    ctx.beginPath();
    pts.forEach((p, i) => i ? ctx.lineTo(p.x + p.nx * p.w * p0, p.y + p.ny * p.w * p0) : ctx.moveTo(p.x + p.nx * p.w * p0, p.y + p.ny * p.w * p0));
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; ctx.lineTo(p.x + p.nx * p.w * p1, p.y + p.ny * p.w * p1); }
    ctx.closePath(); ctx.fillStyle = style; ctx.fill();
  };
  band(-1.4, -0.3, 'rgba(205,180,165,.22)');    // 아래 그늘
  band(-1.4, -0.72, 'rgba(205,180,165,.2)');
  band(0.42, 0.75, 'rgba(255,255,255,.9)');      // 위쪽 윤기
  // 늘어나면 보이는 결
  const fa = clamp((lam - 1.25) / 1.3, 0, 0.55);
  if (fa > 0) {
    ctx.lineWidth = 1;
    for (let k = -4; k <= 4; k++) {
      const f = k / 5;
      ctx.strokeStyle = k % 2 ? `rgba(200,172,160,${fa})` : `rgba(255,255,255,${fa * 1.2})`;
      ctx.beginPath();
      pts.slice(5, -5).forEach((p, i) => { const o = p.w * f; i ? ctx.lineTo(p.x + p.nx * o, p.y + p.ny * o) : ctx.moveTo(p.x + p.nx * o, p.y + p.ny * o); });
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke(body);
  // 얼굴: 가운데에서 같이 늘어나요
  const fp = pts[pts.length >> 1], R = H / 2;
  ctx.save();
  ctx.translate(fp.x, fp.y); ctx.rotate(Math.atan2(fp.ty, fp.tx));
  ctx.scale(clamp(Math.pow(lam, 0.55), .75, 2), clamp(fp.w / R, .4, 1.25));
  const tense = M.grabs.size && (lam > 1.15 || lam < 0.9);
  emoFace(ctx, 0, 0, R, tense ? 'squeeze' : M.expr || 'dot', { ex: .5 });
  ctx.restore();
  for (const d of M.dust) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, d.life)})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
}
