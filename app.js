{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SHAPES = {
  heart: 'M50 88C20 66 6 50 6 32 6 18 17 8 30 8c10 0 16 6 20 14 4-8 10-14 20-14 13 0 24 10 24 24 0 18-14 34-44 56z',
};

/* ---------- 저장 ---------- */
let store = {};
try { store = JSON.parse(localStorage.getItem('mallang') || '{}') || {}; } catch (e) {}
let saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem('mallang', JSON.stringify(store)); } catch (e) {} }, 300); };
let soundOn = store.sound !== false;
// 진동 세기: 3 강, 2 중, 1 약, 0 끔 (예전 켬/끔 설정도 이어받아요)
let vibLv = Number.isInteger(store.vlv) ? store.vlv : (store.vibe === false ? 0 : 3);

/* ---------- 소리 (Web Audio로 직접 합성) ---------- */
let ac = null, noiseBuf = null, out = null;
function audio(force) {
  if (!soundOn && !force) return null;
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const n = ac.sampleRate * 0.6;
      // 전체 볼륨을 키우고, 리미터로 찢어지는 소리 없이 크게
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 8; comp.ratio.value = 10;
      comp.attack.value = 0.002; comp.release.value = 0.12;
      out = ac.createGain(); out.gain.value = 3.2;
      out.connect(comp).connect(ac.destination);
      noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  } catch (e) { return null; }
}
// 아이폰 무음 스위치를 무시하려면 '미디어 재생' 세션으로 바꿔야 해요
let silentEl = null;
function unmuteIOS() {
  if (!soundOn) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    if (!silentEl) {
      const n = 4000, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
      const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      silentEl = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
      silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.preload = 'auto';
    }
    if (silentEl.paused && !document.hidden) silentEl.play().catch(() => {});
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) silentEl?.pause(); });
for (const ev of ['touchend', 'pointerdown', 'keydown']) addEventListener(ev, () => { audio(); unmuteIOS(); }, { capture: true, passive: true });

function tone({ f = 440, f2 = f, t = 0.08, type = 'sine', vol = 0.3, delay = 0 }) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  const pm = typeof lastFx !== 'undefined' && performance.now() - lastFx < 600 ? pitchMul : 1;
  o.frequency.setValueAtTime(f * pm, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(f2 * pm, 20), t0 + t);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  o.connect(g).connect(out);
  o.start(t0); o.stop(t0 + t + 0.03);
}
function noise({ t = 0.05, freq = 2000, q = 1, type = 'bandpass', vol = 0.3, delay = 0 }) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + delay;
  const s = a.createBufferSource(); s.buffer = noiseBuf;
  const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  s.connect(fl).connect(g).connect(out);
  s.start(t0, Math.random() * Math.max(0, 0.55 - t)); s.stop(t0 + t + 0.03);
}
const sfx = {
  pop() { const p = rnd(.85, 1.2); noise({ t: .045, freq: 1700 * p, q: .9, vol: .7 }); tone({ f: 950 * p, f2: 180, t: .05, type: 'triangle', vol: .22 }); },
  popIn() { const p = rnd(.9, 1.1); tone({ f: 330 * p, f2: 120, t: .08, vol: .45 }); noise({ t: .03, freq: 900, vol: .25 }); },
  popOut() { const p = rnd(.9, 1.1); tone({ f: 200 * p, f2: 460 * p, t: .08, vol: .38 }); noise({ t: .025, freq: 1400, vol: .18 }); },
  click(hi) { noise({ t: .018, freq: hi ? 4800 : 3600, type: 'highpass', vol: .5 }); tone({ f: hi ? 2400 : 1900, f2: 1500, t: .014, type: 'square', vol: .05 }); },
  clack() { noise({ t: .014, freq: 2800, q: 2, vol: .35 }); },
  thock() { tone({ f: 160, f2: 70, t: .1, vol: .5 }); tone({ f: 520, f2: 260, t: .06, type: 'triangle', vol: .2 }); noise({ t: .05, freq: 600, type: 'lowpass', vol: .45 }); },
  tick() { noise({ t: .009, freq: 5200, type: 'highpass', vol: .45 }); tone({ f: 1700, f2: 1500, t: .01, vol: .06 }); },
  boing(k = 1) { tone({ f: 170, f2: 520 * k, t: .2, vol: .32 }); tone({ f: 340, f2: 1000 * k, t: .14, vol: .07 }); },
  squish() { noise({ t: .16, freq: 700, q: 2, vol: .6 }); tone({ f: 380, f2: 150, t: .14, vol: .25 }); },
  bounce(v) { tone({ f: rnd(260, 340), f2: 120, t: .07, vol: .1 + .45 * v }); },
  whoosh() { noise({ t: .18, freq: 900, q: .6, vol: .25 }); },
  stamp() { tone({ f: 140, f2: 55, t: .15, vol: .55 }); tone({ f: 480, f2: 220, t: .07, type: 'triangle', vol: .22 }); noise({ t: .06, freq: 800, type: 'lowpass', vol: .5 }); },
  chime() { [660, 880, 1320].forEach((f, i) => tone({ f, f2: f, t: .25, type: 'triangle', vol: .18, delay: i * .09 })); },
};

/* ---------- 진동 ---------- */
const hapL = $('#hapl');
let lastBuzz = 0;
function buzz(ms = 8) {
  if (!vibLv) return;
  const now = performance.now();
  if (now - lastBuzz < 30) return;
  lastBuzz = now;
  // 짧은 진동은 약하게 느껴져서, 세기에 따라 길게 늘려요 (웹에는 세기 조절이 없어서 길이로 조절)
  const d = Math.min(150, Math.round(Math.max([0, 12, 25, 40][vibLv], ms * [0, 1.5, 3, 5][vibLv])));
  try { if (navigator.vibrate) { navigator.vibrate(d); return; } } catch (e) {}
  try { hapL.click(); } catch (e) {} // iOS Safari 18+: 스위치 체크박스 누르면 햅틱이 나요
}

/* ---------- 콕콕 카운터 ---------- */
const countEl = $('#count');
const showCount = () => { countEl.textContent = `콕콕 ${(store.n || 0).toLocaleString()}번`; const pg = document.getElementById('pgb'); if (pg) pg.style.width = ((store.n || 0) % 1000) / 10 + '%'; };
function hit() {
  store.n = (store.n || 0) + 1; showCount(); save();
  if (store.n % 1000 === 0) celebrate(`콕콕 ${store.n.toLocaleString()}번! ${CHEERS[Math.floor(Math.random() * CHEERS.length)]}`);
}
showCount();

function fx(name, ms, arg) { bumpCombo(); sfx[name]?.(arg); buzz(ms); hit(); }

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* ---------- 이모티콘 스타일 얼굴 ----------
   요즘 인기 이모티콘들의 공통점을 따랐어요: 두꺼운 손그림 테두리, 멀리 떨어진 작은 점눈,
   작은 'ㅅ' 입, 빗금(///) 볼터치, 그리고 과장된 표정(반짝눈, 글썽, 당황, 멍) */
const INK = '#3b2a2f';
const EXPRS = ['dot', 'sparkle', 'happy', 'wink', 'blank', 'tear', 'shock'];
const pickExpr = (list = EXPRS) => list[Math.floor(Math.random() * list.length)];
function emoFace(ctx, x, y, r, expr = 'dot', o = {}) {
  const ex = r * (o.ex || .34), lw = Math.max(2, r * .055), P = Math.PI;
  if (expr === 'none') return;
  ctx.save(); ctx.translate(x, y);
  ctx.lineCap = ctx.lineJoin = 'round';
  const ink = () => { ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = lw; };
  const line = (...p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke(); };
  const circ = (cx, cy, rr, fill) => { ctx.beginPath(); ctx.arc(cx, cy, rr, 0, P * 2); fill ? ctx.fill() : ctx.stroke(); };
  // 빗금 볼터치
  if (!o.noBlush) for (const s of [-1, 1]) {
    const bx = s * ex * 1.55, by = r * .2;
    ctx.fillStyle = 'rgba(255,120,160,.42)'; ctx.beginPath(); ctx.ellipse(bx, by, r * .15, r * .085, 0, 0, P * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(225,70,120,.8)'; ctx.lineWidth = Math.max(1.2, lw * .45);
    for (let k = -1; k <= 1; k++) line(bx + k * r * .06 - r * .022, by + r * .045, bx + k * r * .06 + r * .022, by - r * .045);
  }
  ink();
  const mouthS = () => line(-r * .085, r * .25, 0, r * .15, r * .085, r * .25);   // ㅅ
  const mouthW = () => { ctx.beginPath(); ctx.arc(-r * .05, r * .16, r * .05, 0, P); ctx.arc(r * .05, r * .16, r * .05, 0, P); ctx.stroke(); }; // ω
  switch (expr) {
    case 'sparkle': // 반짝반짝 큰 눈
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(s * ex, 0, r * .11, r * .135, 0, 0, P * 2); ctx.fill();
        ctx.fillStyle = '#fff'; circ(s * ex + r * .035, -r * .05, r * .045, 1); circ(s * ex - r * .035, r * .045, r * .022, 1); ctx.fillStyle = INK;
      }
      mouthW(); break;
    case 'happy': // ^ ^ 활짝
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * ex, r * .06, r * .09, P * 1.15, P * 1.85); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-r * .11, r * .14); ctx.quadraticCurveTo(0, r * .42, r * .11, r * .14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7f9f'; ctx.beginPath(); ctx.ellipse(0, r * .27, r * .055, r * .035, 0, 0, P * 2); ctx.fill(); break;
    case 'wink': // 찡긋
      circ(-ex, 0, r * .065, 1);
      line(ex - r * .09, -r * .05, ex + r * .07, 0, ex - r * .09, r * .05);
      mouthS(); ctx.fillStyle = '#ff7f9f'; ctx.beginPath(); ctx.ellipse(r * .02, r * .27, r * .04, r * .05, 0, 0, P * 2); ctx.fill(); break;
    case 'blank': // ㅇㅅㅇ 멍
      for (const s of [-1, 1]) circ(s * ex, 0, r * .085, 0);
      mouthS(); break;
    case 'tear': // ㅠㅠ 감동
      for (const s of [-1, 1]) {
        line(s * ex - r * .11, -r * .02, s * ex + r * .11, -r * .02);
        ctx.fillStyle = '#8fd0ff'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s * ex - r * .05 - r * .035, r * .02, r * .07, r * .26, r * .035) : ctx.rect(s * ex - r * .085, r * .02, r * .07, r * .26); ctx.fill();
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(s * ex + r * .05 - r * .035, r * .02, r * .07, r * .2, r * .035) : ctx.rect(s * ex + r * .015, r * .02, r * .07, r * .2); ctx.fill(); ink();
      }
      line(-r * .1, r * .26, -r * .035, r * .21, r * .035, r * .26, r * .1, r * .21); break;
    case 'shock': // 헉 + 땀
      for (const s of [-1, 1]) circ(s * ex, 0, r * .075, 0);
      ctx.beginPath(); ctx.ellipse(0, r * .24, r * .05, r * .07, 0, 0, P * 2); ctx.stroke();
      ctx.fillStyle = '#8fd0ff'; ctx.strokeStyle = '#4fa3e0'; ctx.lineWidth = Math.max(1.2, lw * .5);
      ctx.beginPath(); const sx = ex * 1.75, sy = -r * .32; ctx.moveTo(sx, sy - r * .12); ctx.quadraticCurveTo(sx + r * .09, sy + r * .02, sx, sy + r * .06); ctx.quadraticCurveTo(sx - r * .09, sy + r * .02, sx, sy - r * .12); ctx.fill(); ctx.stroke(); break;
    case 'squeeze': // > < 꾹
      line(-ex - r * .09, -r * .08, -ex + r * .07, 0, -ex - r * .09, r * .08);
      line(ex + r * .09, -r * .08, ex - r * .07, 0, ex + r * .09, r * .08);
      ctx.beginPath(); ctx.ellipse(0, r * .22, r * .06, r * .08, 0, 0, P * 2); ctx.fill(); break;
    default: // 점눈 + ㅅ
      for (const s of [-1, 1]) circ(s * ex, 0, r * .065, 1);
      mouthS();
  }
  ctx.restore();
}
// 지금 그린 경로에 손그림 테두리
const inkLine = (ctx, r) => { ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.2, r * .06); ctx.lineJoin = 'round'; ctx.stroke(); };

/* ---------- 손맛 보상: 꽃가루, 콤보, 축하 ---------- */
const fxc = document.getElementById('fxc'), fxx = fxc.getContext('2d');
let parts = [], fxRun = false, lastPt = { x: innerWidth / 2, y: innerHeight / 2 };
addEventListener('pointerdown', e => { lastPt = { x: e.clientX, y: e.clientY }; }, true);
const PCOL = ['#ff8fb1', '#ffd66b', '#7fdcbc', '#8ccaff', '#c3a6ff', '#ffa877'];
function confetti(x = lastPt.x, y = lastPt.y, n = 40, power = 1) {
  if (reduceMotion.matches) n = Math.min(n, 8);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(180, 520) * power;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * power, r: rnd(4, 8), rot: rnd(0, 6), vr: rnd(-10, 10), c: PCOL[i % PCOL.length], s: i % 3, life: rnd(.9, 1.5) });
  }
  if (!fxRun) { fxRun = true; let t0 = performance.now(); const tick = now => {
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (fxc.width !== Math.round(innerWidth * dpr)) { fxc.width = Math.round(innerWidth * dpr); fxc.height = Math.round(innerHeight * dpr); }
    fxx.setTransform(dpr, 0, 0, dpr, 0, 0); fxx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 900 * dt; p.vx *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
      fxx.save(); fxx.globalAlpha = Math.min(1, p.life * 2); fxx.translate(p.x, p.y); fxx.rotate(p.rot); fxx.fillStyle = p.c;
      if (p.s === 0) fxx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      else if (p.s === 1) { fxx.beginPath(); fxx.arc(0, 0, p.r / 2.2, 0, 7); fxx.fill(); }
      else { fxx.scale(p.r / 90, p.r / 90); fxx.translate(-50, -50); fxx.fill(new Path2D(SHAPES.heart)); }
      fxx.restore();
    }
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    if (parts.length) requestAnimationFrame(tick); else { fxx.clearRect(0, 0, innerWidth, innerHeight); fxRun = false; }
  }; requestAnimationFrame(tick); }
}
function floatText(text, x = lastPt.x, y = lastPt.y, big) {
  const el = document.createElement('span');
  el.className = 'ftx' + (big ? ' ftx-lg' : ''); el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px';
  el.style.setProperty('--c', PCOL[Math.floor(Math.random() * PCOL.length)]);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}
const toastEl = document.getElementById('toast');
let toastT = 0;
function toast(text) {
  toastEl.textContent = text; toastEl.classList.remove('on'); void toastEl.offsetWidth; toastEl.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
}
function fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, f2: f, t: .22, type: 'triangle', vol: .2, delay: i * .08 })); }
function celebrate(text, x, y) { toast(text); confetti(x ?? innerWidth / 2, y ?? innerHeight * .35, 90, 1.2); fanfare(); buzz(40); }
// 빠르게 연속으로 누르면 콤보! 소리도 점점 높아져요
let combo = 0, lastFx = 0, pitchMul = 1;
function bumpCombo() {
  const now = performance.now();
  combo = now - lastFx < 480 ? combo + 1 : 1; lastFx = now;
  pitchMul = 1 + Math.min(combo, 24) * 0.018;
  if (combo >= 5 && combo % 5 === 0) {
    floatText(`${combo} 콤보!`, lastPt.x, lastPt.y - 30, combo >= 15);
    tone({ f: 880 + combo * 12, f2: 1320 + combo * 12, t: .12, type: 'triangle', vol: .14 });
  }
}
const CHEERS = ['손끝 장인!', '도파민 충전 완료!', '멈출 수가 없어요!', '말랑 마스터!', '오늘 손맛 최고!', '콕콕 천재!'];

/* ---------- 소리/진동 토글 ---------- */
const sndB = $('#snd'), vibB = $('#vib');
const paintTg = () => {
  sndB.setAttribute('aria-pressed', soundOn); sndB.textContent = soundOn ? '소리 켬' : '소리 끔';
  vibB.setAttribute('aria-pressed', vibLv > 0); vibB.textContent = ['진동 끔', '진동 약', '진동 중', '진동 강'][vibLv];
};
sndB.addEventListener('click', () => { soundOn = !soundOn; store.sound = soundOn; save(); paintTg(); if (soundOn) { unmuteIOS(); sfx.click(true); } else silentEl?.pause(); });
vibB.addEventListener('click', () => { vibLv = (vibLv + 3) % 4; store.vlv = vibLv; save(); paintTg(); lastBuzz = 0; buzz(20); });
paintTg();

// 누르는 순간 반응 (포인터) + 키보드 클릭도 받기
function press(el, sel, fn) {
  el.addEventListener('pointerdown', e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });
  el.addEventListener('click', e => { if (e.detail !== 0) return; const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });
}

/* ---------- 뽁뽁이 ---------- */
{
  const bw = $('#bw'), left = $('#bwLeft'), N = 30;
  let n = N, refill = 0;
  const fill = () => { bw.innerHTML = Array.from({ length: N }, () => '<button class="bb" aria-label="뽁뽁이"></button>').join(''); n = N; paint(); };
  const paint = () => left.textContent = n ? `${n}개 남음` : '다 터뜨렸어요!';
  press(bw, '.bb', b => {
    if (b.classList.contains('pop')) return;
    b.classList.add('pop'); b.setAttribute('aria-label', '터진 뽁뽁이');
    fx('pop', 12); n--; paint();
    if (!n) { const r0 = bw.getBoundingClientRect(); celebrate('뽁뽁이 완벽 정복!', r0.left + r0.width / 2, r0.top + r0.height / 2); clearTimeout(refill); refill = setTimeout(() => { sfx.chime(); fill(); }, 1100); }
  });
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
  press(pi, '.pd', d => {
    if (busy) return;
    const isIn = d.classList.toggle('in');
    d.setAttribute('aria-pressed', isIn);
    n += isIn ? -1 : 1;
    fx(isIn ? 'popIn' : 'popOut', 10); paint();
    if (!n) { const r0 = pi.getBoundingClientRect(); confetti(r0.left + r0.width / 2, r0.top + r0.height / 2, 60); floatText('전부 쏙!', r0.left + r0.width / 2, r0.top + r0.height / 2, true); setTimeout(flip, 450); }
  });
  $('#piFlip').addEventListener('click', flip);
  // 처음 몇 개는 눌러둔 상태로 시작
  [3, 8, 14, 15, 21, 28].forEach(i => { domes[i].classList.add('in'); domes[i].setAttribute('aria-pressed', 'true'); n--; });
  paint();
}

/* ---------- 캔버스 공통 ---------- */
function setupCanvas(cv, onSize, kind = '2d') {
  let gl = null;
  if (kind === 'gl') try { gl = cv.getContext('webgl', { antialias: true, premultipliedAlpha: false }); } catch (e) {}
  const ctx = gl ? null : cv.getContext('2d');
  const o = { cv, ctx, gl, w: 0, h: 0, vis: true };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    o.w = cv.clientWidth; o.h = cv.clientHeight;
    cv.width = Math.round(o.w * dpr); cv.height = Math.round(o.h * dpr);
    o.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    onSize?.(o);
  };
  const ro = new ResizeObserver(size); ro.observe(cv);
  const io = new IntersectionObserver(es => { o.vis = es[0].isIntersecting; }); io.observe(cv);
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  o.pos = pos;
  return o;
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
    if (Math.hypot(b.vx, b.vy) > 500) sfx.whoosh();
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

/* ---------- 새 소리 ---------- */
Object.assign(sfx, {
  squelch(v) { noise({ t: .09, freq: 260 + v * 500, q: 3, vol: .35 + v * .3 }); },
  blub(d = 0) { const f = rnd(500, 800); tone({ f, f2: f * 1.8, t: .05, vol: .2, delay: d }); },
  zip(k) { noise({ t: .012, freq: rnd(2600, 4200), q: 3, vol: .3 + .25 * k }); tone({ f: 1200, f2: 900, t: .008, type: 'square', vol: .04 }); },
  puff() { noise({ t: .22, freq: 380, type: 'lowpass', vol: .8 }); tone({ f: 260, f2: 110, t: .14, vol: .22 }); noise({ t: .07, freq: 1200, q: .7, vol: .15 }); },
  rise() { noise({ t: .5, freq: 700, q: .8, vol: .16 }); tone({ f: 230, f2: 360, t: .45, vol: .12 }); },
  sugar() { for (let i = 0; i < 8; i++) noise({ t: .01, freq: rnd(5000, 8000), type: 'highpass', vol: .25, delay: i * rnd(.02, .05) }); },
});

/* 지퍼 속 친구들: 굵은 테두리 + 단순한 말랑 몸 + 다양한 표정 */
const zEll = (ctx, x, y, rx, ry, col, rot = 0, line = true) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill(); if (line) inkLine(ctx, Math.max(rx, ry)); };
const zTri = (ctx, pts, col, r) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.lineTo(pts[6], pts[7]); ctx.closePath(); ctx.fill(); inkLine(ctx, r); };
const ZCHARS = [
  { name: '말랑이', bg: '#fff4c7', dot: '#ffe08a', ink: '#e85d8a', draw(ctx, x, y, r, e) {
    ctx.fillStyle = '#ff9dbb'; ctx.beginPath(); ctx.moveTo(x - r, y + r * .55); ctx.bezierCurveTo(x - r * 1.05, y - r * .9, x + r * 1.05, y - r * .9, x + r, y + r * .55); ctx.quadraticCurveTo(x, y + r * .95, x - r, y + r * .55); ctx.fill(); inkLine(ctx, r);
    zEll(ctx, x - r * .45, y - r * .35, r * .16, r * .08, 'rgba(255,255,255,.75)', -.5, false); emoFace(ctx, x, y + r * .08, r, e); } },
  { name: '여우', bg: '#fff0e0', dot: '#ffdcb8', ink: '#e07a2e', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) zTri(ctx, [x + s * r * .95, y - r * .15, x + s * r * 1.05, y - r * 1.05, x + s * r * .78, y - r * 1.12, x + s * r * .25, y - r * .62], '#ffa45c', r);
    zEll(ctx, x, y + r * .1, r * 1.05, r * .82, '#ffa45c');
    ctx.fillStyle = '#fff8f0'; ctx.beginPath(); ctx.ellipse(x, y + r * .42, r * .78, r * .48, 0, Math.PI, 0, true); ctx.fill();
    zEll(ctx, x, y + r * .1, r * .06, r * .045, INK, 0, false); emoFace(ctx, x, y - r * .02, r, e, { ex: .42 }); } },
  { name: '감자', bg: '#f3ecff', dot: '#e2d6fb', ink: '#a2793c', draw(ctx, x, y, r, e) {
    ctx.fillStyle = '#e9c27f'; ctx.beginPath(); ctx.moveTo(x - r * .95, y);
    ctx.bezierCurveTo(x - r * 1.05, y - r * .85, x - r * .2, y - r * 1.02, x + r * .35, y - r * .85);
    ctx.bezierCurveTo(x + r * 1.05, y - r * .7, x + r * 1.1, y + r * .3, x + r * .8, y + r * .65);
    ctx.bezierCurveTo(x + r * .4, y + r * 1.05, x - r * .6, y + r * .95, x - r * .85, y + r * .55);
    ctx.quadraticCurveTo(x - r * 1.0, y + r * .3, x - r * .95, y); ctx.fill(); inkLine(ctx, r);
    for (const [a, b] of [[-.55, -.5], [.55, -.45], [.6, .45], [-.5, .55]]) zEll(ctx, x + a * r, y + b * r, r * .05, r * .035, '#c79a52', 0, false);
    emoFace(ctx, x, y + r * .02, r, e); } },
  { name: '토끼', bg: '#dcf6ec', dot: '#b9ecd8', ink: '#3fae86', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) { zEll(ctx, x + s * r * .4, y - r * 1.02, r * .22, r * .58, '#fff', s * .15); zEll(ctx, x + s * r * .4, y - r * .98, r * .1, r * .4, '#ffc9d8', s * .15, false); }
    zEll(ctx, x, y + r * .12, r, r * .86, '#fff'); emoFace(ctx, x, y + r * .05, r, e); } },
  { name: '곰돌이', bg: '#fde8d6', dot: '#f8d1b0', ink: '#b3713f', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) { zEll(ctx, x + s * r * .7, y - r * .62, r * .3, r * .3, '#c98b5e'); zEll(ctx, x + s * r * .7, y - r * .62, r * .15, r * .15, '#f0c6a0', 0, false); }
    zEll(ctx, x, y + r * .1, r, r * .88, '#c98b5e'); zEll(ctx, x, y + r * .3, r * .34, r * .25, '#f3d6b8', 0, false);
    zEll(ctx, x, y + r * .2, r * .09, r * .065, INK, 0, false); emoFace(ctx, x, y - r * .04, r, e, { ex: .38 }); } },
  { name: '고양이', bg: '#e3eeff', dot: '#c9dcfb', ink: '#4f7fd0', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) zTri(ctx, [x + s * r * .92, y - r * .1, x + s * r * .9, y - r * .85, x + s * r * .72, y - r * .98, x + s * r * .2, y - r * .7], '#f7f3f0', r);
    zEll(ctx, x, y + r * .12, r, r * .84, '#f7f3f0');
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + r * .12, r, r * .84, 0, 0, Math.PI * 2); ctx.clip(); zEll(ctx, x + r * .6, y - r * .5, r * .55, r * .45, '#ffb36b', 0, false); ctx.restore();
    ctx.beginPath(); ctx.ellipse(x, y + r * .12, r, r * .84, 0, 0, Math.PI * 2); inkLine(ctx, r);
    emoFace(ctx, x, y + r * .02, r, e);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    for (const s of [-1, 1]) for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * r * .78, y + r * .26 + k * r * .05); ctx.lineTo(x + s * r * 1.12, y + r * .22 + k * r * .12); ctx.stroke(); } } },
  { name: '병아리', bg: '#e1f4ff', dot: '#c4e6fb', ink: '#e0a21a', draw(ctx, x, y, r, e) {
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, r * .05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - r * .78); ctx.quadraticCurveTo(x - r * .1, y - r * 1.05, x + r * .05, y - r * 1.1); ctx.moveTo(x + r * .05, y - r * .8); ctx.quadraticCurveTo(x + r * .15, y - r * 1.0, x + r * .28, y - r * 1.02); ctx.stroke();
    zEll(ctx, x, y + r * .08, r * .98, r * .92, '#ffd84d');
    emoFace(ctx, x, y, r, e);
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.moveTo(x - r * .12, y + r * .1); ctx.lineTo(x + r * .12, y + r * .1); ctx.lineTo(x, y + r * .26); ctx.closePath(); ctx.fill(); inkLine(ctx, r * .5); } },
  { name: '개구리', bg: '#ffe8f0', dot: '#ffd0df', ink: '#4fa83a', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) zEll(ctx, x + s * r * .5, y - r * .55, r * .32, r * .3, '#9be08a');
    zEll(ctx, x, y + r * .15, r * 1.05, r * .76, '#9be08a');
    for (const s of [-1, 1]) { zEll(ctx, x + s * r * .5, y - r * .58, r * .17, r * .16, '#fff', 0, false); zEll(ctx, x + s * r * .5, y - r * .56, r * .08, r * .09, INK, 0, false); }
    emoFace(ctx, x, y + r * .02, r, e, { ex: .5 }); } },
  { name: '유령', bg: '#ece4ff', dot: '#d9cbfb', ink: '#8a67de', draw(ctx, x, y, r, e) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - r, y + r * .7); ctx.lineTo(x - r, y); ctx.arc(x, y, r, Math.PI, 0); ctx.lineTo(x + r, y + r * .7);
    for (let k = 0; k < 4; k++) { const x0 = x + r - k * r / 2; ctx.quadraticCurveTo(x0 - r / 4, y + r * 1.05, x0 - r / 2, y + r * .7); }
    ctx.closePath(); ctx.fill(); inkLine(ctx, r); emoFace(ctx, x, y, r, e); } },
  { name: '찹쌀떡', bg: '#fff1dc', dot: '#fde0b4', ink: '#c07a3a', draw(ctx, x, y, r, e) {
    ctx.fillStyle = '#fffdf9'; ctx.beginPath(); ctx.moveTo(x - r * 1.1, y + r * .6); ctx.bezierCurveTo(x - r * 1.2, y - r * .7, x + r * 1.2, y - r * .7, x + r * 1.1, y + r * .6); ctx.quadraticCurveTo(x, y + r * .8, x - r * 1.1, y + r * .6); ctx.fill(); inkLine(ctx, r);
    for (let k = 0; k < 7; k++) zEll(ctx, x + Math.cos(k * 2.3) * r * .7, y - r * .25 + Math.sin(k * 1.7) * r * .2, r * .03, r * .03, '#e8dcd2', 0, false);
    emoFace(ctx, x, y + r * .12, r, e, { ex: .38 }); } },
];

/* ---------- 나만의 캐릭터 (그림판) ---------- */
const MK_SIZE = 512, MK_MAX = 6, MK_KEY = 'mallang-mine';
let mine = [];
try { mine = JSON.parse(localStorage.getItem(MK_KEY) || '[]') || []; } catch (e) { mine = []; }
const mineImgCache = new Map();
function mineImg(m) {
  let im = mineImgCache.get(m.id);
  if (!im || im._src !== m.data) { im = new Image(); im._src = m.data; im.src = m.data; mineImgCache.set(m.id, im); }
  return im;
}
function saveMine() {
  try { localStorage.setItem(MK_KEY, JSON.stringify(mine)); return true; }
  catch (e) { return false; }
}
// 지퍼에 나오는 전체 친구 = 기본 친구 + 내 캐릭터
const MINE_BG = [['#fff4f8', '#ffd6e6'], ['#eef8ff', '#cfe8fb'], ['#f1fbf3', '#cdeed6'], ['#fff7e6', '#fde3b0'], ['#f4efff', '#ddd0fb'], ['#fff0ec', '#fdd3c6']];
function zPool() {
  return ZCHARS.concat(mine.map((m, i) => ({
    name: m.name, bg: MINE_BG[i % 6][0], dot: MINE_BG[i % 6][1], ink: '#e85d8a', mine: true,
    draw(ctx, x, y, r) { const im = mineImg(m); if (im.complete && im.naturalWidth) ctx.drawImage(im, x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6); },
  })));
}
{
  const cv = $('#mkc'), ctx = cv.getContext('2d', { willReadFrequently: true });
  const msg = $('#mkMsg'), nameIn = $('#mkName');
  const COLORS = ['#3b2a2f', '#ffffff', '#ff8fb1', '#ff6f9c', '#ffa45c', '#ffd84d', '#9be08a', '#7fdcbc', '#8ccaff', '#c3a6ff', '#c98b5e', '#e9c27f'];
  const st = { tool: 'pen', size: 14, color: COLORS[0], undo: [], editId: null, ptrs: new Map() };
  const say = t => { msg.textContent = t; };
  // 색 고르기
  $('#mkCols').innerHTML = COLORS.map((c, i) => `<button class="sw2" style="--c:${c}" data-c="${c}" aria-label="색 ${i + 1}" aria-pressed="${i === 0}"></button>`).join('');
  press($('#mkCols'), '.sw2', b => {
    st.color = b.dataset.c; $$('#mkCols .sw2').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (st.tool === 'eraser') setTool('pen');
    sfx.click(true);
  });
  const setTool = t => { st.tool = t; $$('#mkTools [data-t]').forEach(x => x.setAttribute('aria-pressed', x.dataset.t === t)); };
  press($('#mkTools'), '[data-t]', b => { setTool(b.dataset.t); sfx.click(true); });
  press($('#mkTools'), '[data-s]', b => { st.size = +b.dataset.s; $$('#mkTools [data-s]').forEach(x => x.setAttribute('aria-pressed', x === b)); sfx.click(false); });
  const snap = () => { st.undo.push(ctx.getImageData(0, 0, MK_SIZE, MK_SIZE)); if (st.undo.length > 25) st.undo.shift(); };
  $('#mkUndo').addEventListener('click', () => { const d = st.undo.pop(); if (d) { ctx.putImageData(d, 0, 0); sfx.whoosh(); } else say('더 되돌릴 게 없어요.'); });
  $('#mkClear').addEventListener('click', () => { snap(); ctx.clearRect(0, 0, MK_SIZE, MK_SIZE); st.editId = null; nameIn.value = ''; sfx.whoosh(); say('새 종이예요!'); });
  // 밑그림 몸통 (기본 친구들의 몸만)
  $('#mkBases').innerHTML = ZCHARS.map((c, i) => `<button class="pick" data-i="${i}">${esc(c.name)}</button>`).join('');
  press($('#mkBases'), '[data-i]', b => {
    snap(); ctx.clearRect(0, 0, MK_SIZE, MK_SIZE);
    ZCHARS[+b.dataset.i].draw(ctx, 256, 286, 165, 'none');
    fx('popOut', 10); say('밑그림 완성! 얼굴을 붙이거나 색을 칠해보세요.');
  });
  // 얼굴 스티커
  const FACES = [['dot', '점눈'], ['sparkle', '반짝'], ['happy', '활짝'], ['wink', '찡긋'], ['blank', '멍'], ['tear', '감동'], ['shock', '헉']];
  $('#mkFaces').innerHTML = FACES.map(([e, n]) => `<button class="pick" data-e="${e}">${n}</button>`).join('');
  press($('#mkFaces'), '[data-e]', b => { snap(); emoFace(ctx, 256, 290, 165, b.dataset.e); fx('stamp', 12); });
  // 그리기 (손가락 여러 개도 따로따로)
  const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * MK_SIZE / r.width, y: (e.clientY - r.top) * MK_SIZE / r.height }; };
  const stroke = (a, b, c) => {
    ctx.save();
    ctx.globalCompositeOperation = st.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = st.color; ctx.lineWidth = st.tool === 'eraser' ? st.size * 1.8 : st.size; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.beginPath();
    if (!a) { ctx.moveTo(b.x, b.y); ctx.lineTo(c.x + .01, c.y); }
    else { ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.quadraticCurveTo(b.x, b.y, (b.x + c.x) / 2, (b.y + c.y) / 2); }
    ctx.stroke(); ctx.restore();
  };
  cv.addEventListener('pointerdown', e => {
    const p = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    if (st.tool === 'fill') { snap(); flood(Math.floor(p.x), Math.floor(p.y), st.color); fx('blub', 8); return; }
    if (!st.ptrs.size) snap();
    st.ptrs.set(e.pointerId, { a: null, b: p, n: 0 });
    stroke(null, p, p);
  });
  cv.addEventListener('pointermove', e => {
    const f = st.ptrs.get(e.pointerId); if (!f) return;
    const p = pt(e);
    if (Math.hypot(p.x - f.b.x, p.y - f.b.y) < 2) return;
    stroke(f.a || f.b, f.b, p); f.a = f.b; f.b = p;
    if (++f.n % 6 === 0) { noise({ t: .02, freq: st.tool === 'eraser' ? 1800 : 3400, q: 1, vol: .08 }); }
  });
  const up = e => { if (st.ptrs.delete(e.pointerId) && !st.ptrs.size) hit(); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // 채우기 (페인트 통)
  function flood(x0, y0, hex) {
    const img = ctx.getImageData(0, 0, MK_SIZE, MK_SIZE), d = img.data, W = MK_SIZE;
    const i0 = (y0 * W + x0) * 4, t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]];
    const c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16), 255];
    const same = i => Math.abs(d[i] - t[0]) + Math.abs(d[i + 1] - t[1]) + Math.abs(d[i + 2] - t[2]) + Math.abs(d[i + 3] - t[3]) * 2 < 90;
    if (t[0] === c[0] && t[1] === c[1] && t[2] === c[2] && t[3] === 255) return;
    const seen = new Uint8Array(W * W), stack = [x0, y0];
    while (stack.length) {
      const y = stack.pop(), x = stack.pop();
      let l = x; while (l >= 0 && !seen[y * W + l] && same((y * W + l) * 4)) l--; l++;
      let r = x; while (r < W && !seen[y * W + r] && same((y * W + r) * 4)) r++;
      for (let k = l; k < r; k++) {
        const i = (y * W + k) * 4; seen[y * W + k] = 1;
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
        if (y > 0 && !seen[(y - 1) * W + k] && same(((y - 1) * W + k) * 4)) stack.push(k, y - 1);
        if (y < W - 1 && !seen[(y + 1) * W + k] && same(((y + 1) * W + k) * 4)) stack.push(k, y + 1);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const isEmpty = () => { const d = ctx.getImageData(0, 0, MK_SIZE, MK_SIZE).data; for (let i = 3; i < d.length; i += 16) if (d[i]) return false; return true; };
  // 저장하고 놀이에 넣기
  $('#mkSave').addEventListener('click', () => {
    if (isEmpty()) return say('먼저 그려주세요!');
    const name = (nameIn.value.trim() || '내 친구').slice(0, 8), data = cv.toDataURL('image/png');
    const old = mine.findIndex(m => m.id === st.editId);
    if (old < 0 && mine.length >= MK_MAX) return say(`캐릭터는 ${MK_MAX}개까지예요. 아래에서 하나를 지우고 저장해주세요.`);
    const item = { id: st.editId || 'm' + Date.now().toString(36), name, data };
    if (old >= 0) mine[old] = item; else mine.push(item);
    if (!saveMine()) { if (old < 0) mine.pop(); return say('저장 공간이 부족해요. 다른 캐릭터를 지우고 다시 해주세요.'); }
    st.editId = item.id; renderMine();
    celebrate(`${name} 완성! 지퍼를 열면 만날 수 있어요`);
    say('저장했어요! 지퍼 친구와 통통 공에 나와요.');
  });
  // 이미지로 저장: 내려받기 + (앱 안이라 내려받기가 막혀도) 길게 눌러 저장할 수 있게 크게 보여줘요
  const modal = $('#imgModal');
  $('#mkExport').addEventListener('click', () => {
    if (isEmpty()) return say('먼저 그려주세요!');
    const data = cv.toDataURL('image/png'), name = (nameIn.value.trim() || '내캐릭터').slice(0, 8);
    $('#imgOut').src = data;
    const a = $('#imgDl'); a.href = data; a.download = `${name}_512.png`;
    cv.toBlob(b => { lastBlob = b; }, 'image/png');
    modal.hidden = false; sfx.chime();
  });
  // claude.ai 안에서는 내려받기 기능을 통해 저장해요 (일반 웹사이트에서는 그냥 링크로)
  let dlNs = null, lastBlob = null;
  try { window.claude?.use?.('downloads').then(n => { dlNs = n; }, () => {}); } catch (e) {}
  $('#imgDl').addEventListener('click', async e => {
    if (!dlNs) return;
    e.preventDefault();
    const a = e.currentTarget;
    try { await dlNs.save({ filename: a.download, data: lastBlob || Uint8Array.from(atob(a.href.split(',')[1]), c => c.charCodeAt(0)) }); toast('이미지를 저장했어요!'); }
    catch (err) { if (err?.code !== 'declined') toast('여기서는 저장이 안 돼요. 그림을 길게 눌러 저장해주세요.'); }
  });
  $('#imgClose').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', e => { if (e.target === modal) modal.hidden = true; });
  // 이미지 불러오기: 512×512 PNG 규격. 다른 크기도 자동으로 맞춰요
  $('#mkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return say('PNG, JPG, WEBP 이미지만 올릴 수 있어요.');
    if (f.size > 2 * 1024 * 1024) return say('2MB 이하 이미지만 올릴 수 있어요.');
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => {
      snap(); ctx.clearRect(0, 0, MK_SIZE, MK_SIZE);
      const s = Math.min(MK_SIZE / im.naturalWidth, MK_SIZE / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (MK_SIZE - w) / 2, (MK_SIZE - h) / 2, w, h);
      URL.revokeObjectURL(url);
      const ok = im.naturalWidth === MK_SIZE && im.naturalHeight === MK_SIZE && f.type === 'image/png';
      say(ok ? '규격에 딱 맞는 캐릭터예요! 이름을 정하고 저장해보세요.' : `${im.naturalWidth}×${im.naturalHeight} 이미지라서 512×512에 맞게 넣었어요.`);
      const stem = f.name.replace(/\.[^.]+$/, '').replace(/_512$/, '');
      if (!nameIn.value) nameIn.value = stem.slice(0, 8);
      st.editId = null; fx('popOut', 10);
    };
    im.onerror = () => { URL.revokeObjectURL(url); say('이미지를 읽지 못했어요.'); };
    im.src = url;
  });
  // 내 캐릭터 목록
  function renderMine() {
    $('#mineN').textContent = `${mine.length}/${MK_MAX}`;
    const box = $('#mine');
    if (!mine.length) { box.innerHTML = '<p class="hint">아직 없어요. 그리고 저장하면 여기에 모여요.</p>'; return; }
    box.innerHTML = mine.map(m => `<div class="mi" data-id="${esc(m.id)}"><img alt="" src="${m.data}"><b></b><span><button class="mini" data-a="edit">고치기</button><button class="mini" data-a="del">지우기</button></span></div>`).join('');
    box.querySelectorAll('.mi').forEach((el, i) => { el.querySelector('b').textContent = mine[i].name; });
  }
  $('#mine').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.closest('.mi').dataset.id, m = mine.find(x => x.id === id); if (!m) return;
    if (b.dataset.a === 'edit') {
      const im = new Image(); im.onload = () => { snap(); ctx.clearRect(0, 0, MK_SIZE, MK_SIZE); ctx.drawImage(im, 0, 0, MK_SIZE, MK_SIZE); }; im.src = m.data;
      st.editId = id; nameIn.value = m.name; say(`${m.name}을(를) 고치는 중이에요. 저장하면 바뀌어요.`);
      cv.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (b.textContent === '정말?') {
      mine = mine.filter(x => x.id !== id); saveMine(); mineImgCache.delete(id);
      if (st.editId === id) st.editId = null;
      renderMine(); sfx.whoosh();
    } else { b.textContent = '정말?'; setTimeout(() => { if (b.isConnected) b.textContent = '지우기'; }, 2500); }
  });
  renderMine();
  window.mkRenderMine = renderMine;
}

/* ---------- 지퍼 ---------- */
// 내 캐릭터가 있으면 40% 확률로 내 캐릭터가 나와요
function nextFriend(cur) {
  const n0 = ZCHARS.length, pool = zPool();
  let n, k = 0;
  do n = mine.length && Math.random() < .4 ? n0 + Math.floor(Math.random() * mine.length) : Math.floor(Math.random() * n0); while (n === cur && ++k < 20);
  return n;
}
const Z = { expr: 'sparkle', ch: Math.floor(Math.random() * ZCHARS.length), opened: false, p: 0.32, off: 0, drag: false, idx: -1, tab: 0, tabV: 0, lastY: 0, end: 0 };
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
    store.friends = Array.isArray(store.friends) ? store.friends : [];
    const r0 = zc.cv.getBoundingClientRect();
    if (Z.ch >= ZCHARS.length) { floatText(`${zPool()[Z.ch].name} 등장!`, r0.left + r0.width / 2, r0.top + r0.height * .25, true); confetti(r0.left + r0.width / 2, r0.top + r0.height * .3, 60, 1); fanfare(); }
    else if (!store.friends.includes(Z.ch)) { store.friends.push(Z.ch); save(); celebrate(`새 친구 발견! ${ZCHARS[Z.ch].name} (${store.friends.length}/${ZCHARS.length})`, r0.left + r0.width / 2, r0.top + r0.height * .3); }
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
  M.count++; mCount.textContent = `${M.count}번 쭉`;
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

/* ---------- 메인 루프 ---------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (bc.w && !ballsSeeded) {
    ballsSeeded = true;
    for (let i = 0; i < 6; i++) addBall(bc.w * (0.15 + i * 0.14), bc.h * rnd(.2, .6), rnd(-80, 80));
  }
  const sub = 4, h = dt / sub;
  if (jc.vis && jc.w) { for (let i = 0; i < sub; i++) stepJelly(h); drawJelly(); }
  if (bc.vis && bc.w) { for (let i = 0; i < sub; i++) stepBalls(h); drawBalls(); }
  if (sc.vis && sc.w) { for (let i = 0; i < sub; i++) stepSlime(h * 0.38); drawSlime(); } // 슬라임은 느긋하게
  if (zc.vis && zc.w) { stepZip(dt); drawZip(); }
  if (sd.vis && sd.w) stepSand(dt);
  if (mc.vis && mc.w) { for (let i = 0; i < 2; i++) stepMallow(dt / 2); drawMallow(); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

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
    $$('.pick').forEach(x => x.setAttribute('aria-pressed', x === b));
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
    total++; paint();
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


/* ---------- 메뉴 + 추천 ---------- */
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-8" cy="0" r="2.4" fill="#3b2a2f"/><circle cx="8" cy="0" r="2.4" fill="#3b2a2f"/><path d="M-2.6 6l2.6-3 2.6 3" stroke="#3b2a2f" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-13" cy="5" rx="4" ry="2.3" fill="#ff7aa0" opacity=".45"/><ellipse cx="13" cy="5" rx="4" ry="2.3" fill="#ff7aa0" opacity=".45"/><path d="M-15 6.5l1.5-3M-12.5 6.5l1.5-3M11 6.5l1.5-3M13.5 6.5l1.5-3" stroke="#e0467a" stroke-width="1" stroke-linecap="round"/></g>`;
const TOY_ABOUT = {"bubble": "포장용 뽁뽁이를 손가락으로 하나씩 터뜨리는 놀이예요. 누를 때마다 높이가 조금씩 다른 뽁 소리가 나서 질리지 않아요. 전부 터뜨리면 축하와 함께 새 뽁뽁이가 깔려요.", "popit": "무지개색 실리콘 장난감 팝잇을 화면으로 옮겼어요. 동그란 버튼을 쏙쏙 눌러 들어가게 하고, 전부 누르면 판이 뒤집혀서 처음부터 다시 누를 수 있어요.", "jelly": "말랑한 젤리를 찌르고 당기는 놀이예요. 누른 자리가 쑥 들어갔다가 출렁출렁 돌아오고, 두 손가락으로 벌리면 납작하게 퍼져요. 맛을 바꾸면 색도 바뀌어요.", "balls": "통통 튀는 공을 던지고 받는 놀이예요. 화면을 누르면 공이 생기고, 잡아서 휙 던지면 벽에 부딪혀 통통 튀어요. 여러 손가락으로 공을 동시에 잡을 수 있어요.", "clicky": "딸깍거리는 스위치와 키보드 키, 커다란 버튼을 모아둔 놀이예요. 기계식 키보드처럼 또각또각 소리가 나고, 큰 버튼을 누르면 하트가 퐁퐁 튀어나와요.", "dial": "틱틱 돌아가는 다이얼이에요. 손잡이를 잡고 돌리면 눈금마다 틱 소리와 진동이 나고, 끝까지 돌리면 탁 걸리는 느낌이 나요.", "stamp": "종이에 도장을 쾅쾅 찍는 놀이예요. 모양과 색을 골라 원하는 곳에 찍고, 꾹 누르는 손맛을 느껴보세요.", "slime": "반짝이는 슬라임을 손가락으로 휘젓는 놀이예요. 진짜 슬라임처럼 천천히 흐르고, 지나간 자리는 느긋하게 다시 메워져요. 색마다 반짝이와 투명도가 달라요.", "zipper": "지퍼를 위아래로 열고 닫는 놀이예요. 이빨이 하나씩 맞물릴 때마다 지익 소리가 나고, 끝까지 열면 안에 숨어 있던 친구가 튀어나와요. 친구는 도감에 모여요.", "mallow": "말랑한 마시멜로를 양옆으로 쭈욱 늘리는 놀이예요. 한쪽 끝을 잡아당기거나 두 손가락으로 양쪽을 잡고 벌리면 가운데가 가늘어지며 늘어나요. 놓으면 통 하고 돌아와요.", "maker": "나만의 캐릭터를 그리는 그림판이에요. 펜과 채우기로 그리고, 밑그림 몸통과 얼굴 스티커로 쉽게 꾸밀 수 있어요. 저장한 캐릭터는 지퍼 친구와 통통 공으로 나타나요.", "sand": "고운 모래를 손가락이나 갈퀴로 긁는 놀이예요. 긁은 자리에 홈이 파이고 양옆으로 모래가 쌓이며, 사각사각 모래 소리가 나요. 다 긁었으면 평평하게 다시 고를 수 있어요."};
const TOYS = [
  { id: 'bubble', name: '뽁뽁이', desc: '톡톡 터뜨리는 비닐', c: '#dcefff',
    svg: [[28, 28], [60, 28], [92, 28], [28, 62], [60, 62], [92, 62]].map(([x, y], i) => i === 4 ? dot(x, y, 12, '#b6d6f0') + `<path d="M${x - 5} ${y - 3}l4 4 6-5" stroke="#8fbfe5" stroke-width="2" fill="none"/>` : dot(x, y, 14, '#b9dcfa') + dot(x - 4, y - 5, 4.5, '#fff')).join('') },
  { id: 'popit', name: '팝잇', desc: '쏙쏙 눌리는 무지개', c: '#ffe1ea',
    svg: '<rect x="8" y="6" width="104" height="78" rx="20" fill="#fff"/>' + ['#ff8fb1', '#ffa877', '#ffd66b', '#7fdcbc', '#8ccaff', '#c3a6ff'].map((c, i) => dot(30 + (i % 3) * 30, 30 + Math.floor(i / 3) * 30, 12, c) + (i === 4 ? dot(30 + 30, 60, 8, '#0002') : dot(26 + (i % 3) * 30, 26 + Math.floor(i / 3) * 30, 3.5, '#fff8'))).join('') },
  { id: 'jelly', name: '말랑 젤리', desc: '찌르면 출렁출렁', c: '#ffe4ee',
    svg: '<ellipse cx="60" cy="80" rx="36" ry="5" fill="#e8a9bd" opacity=".5"/><path d="M60 14c26 0 42 24 42 46 0 16-14 20-42 20s-42-4-42-20c0-22 16-46 42-46z" fill="#ff8fb1"/><ellipse cx="44" cy="30" rx="10" ry="5" fill="#fff" opacity=".75" transform="rotate(-30 44 30)"/>' + face(60, 54) },
  { id: 'balls', name: '통통 공', desc: '던지면 통통 튀어요', c: '#fff3c9',
    svg: '<ellipse cx="60" cy="82" rx="46" ry="4" fill="#e8c66b" opacity=".4"/>' + [[34, 64, 16, '#ff8fb1'], [70, 40, 18, '#7fdcbc'], [94, 68, 13, '#8ccaff']].map(([x, y, r, c]) => dot(x, y, r, c) + dot(x - r * .35, y - r * .4, r * .25, '#fff') + face(x, y + 2, r / 22)).join('') },
  { id: 'clicky', name: '딸깍 버튼', desc: '스위치와 키캡', c: '#dcf7ec',
    svg: '<rect x="14" y="14" width="56" height="28" rx="14" fill="#7fdcbc"/><circle cx="56" cy="28" r="11" fill="#fff"/><rect x="18" y="52" width="30" height="30" rx="8" fill="#e4d2da"/><rect x="18" y="48" width="30" height="28" rx="8" fill="#ffd6e3"/><rect x="56" y="52" width="30" height="30" rx="8" fill="#e8d9a8"/><rect x="56" y="48" width="30" height="28" rx="8" fill="#fff1c2"/><circle cx="96" cy="30" r="16" fill="#ff6f9c"/><circle cx="91" cy="25" r="4" fill="#fff9"/>' },
  { id: 'dial', name: '틱틱 다이얼', desc: '한 칸씩 틱틱', c: '#ece4ff',
    svg: Array.from({ length: 13 }, (_, k) => { const a = (-225 + k * 22.5) * Math.PI / 180; return dot(60 + Math.cos(a) * 38, 46 + Math.sin(a) * 38, 3.5, k < 7 ? '#ff8fb1' : '#fff'); }).join('') + '<circle cx="60" cy="48" r="27" fill="#a88ae8"/><circle cx="60" cy="45" r="27" fill="#e6dcff"/><circle cx="60" cy="45" r="18" fill="#fff"/><circle cx="72" cy="30" r="4" fill="#ff6f9c"/>' },
  { id: 'stamp', name: '도장 쾅', desc: '아무 데나 쾅쾅', c: '#ffe6dc',
    svg: `<rect x="16" y="10" width="88" height="70" rx="6" fill="#fffdf8" transform="rotate(-4 60 45)"/><g fill="#ff6f9c" transform="translate(30 24) scale(.3)"><path d="${SHAPES.heart}"/></g><g fill="#5fb2f5" transform="translate(62 40) scale(.28) rotate(12 50 50)"><path d="M50 5l12.6 28.4 31 3.2-23.2 20.8 6.6 30.4L50 72.2 23 87.8l6.6-30.4L6.4 36.6l31-3.2z"/></g>` },
  { id: 'slime', name: '슬라임', desc: '반질반질 쭈욱 늘어나요', c: '#ffd9ea', isNew: true,
    svg: '<path d="M14 40c0-18 18-26 46-26s46 8 46 26c0 12-6 16-8 26-1 8-6 8-7 0-2-8-6-6-8 2-2 10-9 10-10 0-1-6-6-6-9 0-2 6-8 6-9-2-1-6-6-6-10 0-4 8-12 6-12-4 0-8-9-12-9-22z" fill="#ff8fb1"/><ellipse cx="40" cy="26" rx="16" ry="5" fill="#fff" opacity=".6"/>' + dot(70, 34, 2, '#fff') + dot(52, 44, 1.6, '#ffe27a') + dot(84, 46, 2, '#fff') + dot(32, 46, 1.6, '#fff') },
  { id: 'zipper', name: '지퍼', desc: '지이익 열고 닫기', c: '#fff4c7', isNew: true,
    svg: '<path d="M0 0h60L60 90H0z" fill="#ffb3c9"/><path d="M120 0H60v90h60z" fill="#ffa9c2"/><path d="M38 0L60 52 82 0z" fill="#fff4c7"/>' + Array.from({ length: 12 }, (_, k) => { const y = 4 + k * 7.5, s = y < 52 ? (52 - y) * .42 : 0, side = k % 2 ? 1 : -1; return `<rect x="${side < 0 ? 52 - s : 56 + s}" y="${y - 2.5}" width="12" height="5" rx="2" fill="#f2cf5b"/>`; }).join('') + '<path d="M48 46h24l-3 16H51z" fill="#f6d77a"/><rect x="53" y="58" width="14" height="24" rx="6" fill="#ff6f9c"/>' },
  { id: 'sand', name: '모래 긁기', desc: '사각사각 홈 파기', c: '#f6ead6', isNew: true,
    svg: '<rect x="8" y="10" width="104" height="70" rx="14" fill="#e9cda0"/><path d="M20 30c20-14 40 14 60 0s22-6 26 0" stroke="#f6e5c6" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M20 30c20-14 40 14 60 0s22-6 26 0" stroke="#c19c64" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M20 31c20-14 40 14 60 0s22-6 26 0" stroke="#d4b27e" stroke-width="4" fill="none" stroke-linecap="round"/>' + [52, 60, 68].map(y => `<path d="M18 ${y}q44 -10 86 4" stroke="#f6e5c6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M18 ${y}q44 -10 86 4" stroke="#c19c64" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('') },
  { id: 'mallow', name: '마시멜로', desc: '양옆으로 쭈욱 늘리기', c: '#e2f2ff', isNew: true,
    svg: '<ellipse cx="60" cy="74" rx="52" ry="8" fill="#fff"/><path d="M22 52c0-14 8-20 18-20 8 0 14 4 20 4s12-4 20-4c10 0 18 6 18 20s-8 20-18 20c-8 0-14-3-20-3s-12 3-20 3c-10 0-18-6-18-20z" fill="#fffdfb" stroke="#3b2a2f" stroke-width="3"/>' + face(60, 50, .9) + '<path d="M6 52h8M106 52h8M8 44l6 3M112 44l-6 3M8 60l6-3M112 60l-6-3" stroke="#ff8fb1" stroke-width="2.5" stroke-linecap="round"/>' },
  { id: 'maker', name: '나만의 캐릭터', desc: '그려서 놀이에 등장시키기', c: '#fff0d6', isNew: true,
    svg: '<rect x="18" y="10" width="62" height="70" rx="10" fill="#fff" stroke="#3b2a2f" stroke-width="3"/><path d="M49 66c-16 0-22-8-22-18 0-12 10-22 22-22s22 10 22 22c0 10-6 18-22 18z" fill="#ffd84d" stroke="#3b2a2f" stroke-width="3"/>' + face(49, 48, .75) + '<g transform="rotate(35 92 46)"><rect x="86" y="14" width="12" height="52" rx="5" fill="#8ccaff" stroke="#3b2a2f" stroke-width="3"/><path d="M86 66l6 12 6-12z" fill="#ffe1c4" stroke="#3b2a2f" stroke-width="3" stroke-linejoin="round"/></g>' },
];
const tileHTML = t => `<a class="tile" href="#${t.id}"><span class="pic" style="--c:${t.c}">${t.isNew ? '<span class="tag">새로 나옴</span>' : ''}<svg viewBox="0 0 120 90" aria-hidden="true">${t.svg}</svg></span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></a>`;
$('#tiles').innerHTML = TOYS.map(tileHTML).join('');
document.addEventListener('pointerdown', e => { if (e.target.closest('.tile, .back')) { sfx.popOut(); buzz(8); } });

store.seen = Array.isArray(store.seen) ? store.seen : [];
function route() {
  const id = location.hash.slice(1), t = TOYS.find(x => x.id === id);
  document.body.classList.toggle('playing', !!t);
  $('#menu').hidden = !!t; $('#play').hidden = !t;
  for (const x of TOYS) $('#t-' + x.id).hidden = x !== t;
  if (t) {
    if (!store.seen.includes(t.id)) { store.seen.push(t.id); save(); }
    // 아직 안 해본 놀이를 먼저, 나머지는 섞어서
    const others = TOYS.filter(x => x !== t).sort(() => Math.random() - .5);
    others.sort((a, b) => store.seen.includes(a.id) - store.seen.includes(b.id));
    $('#recs').innerHTML = others.slice(0, 3).map(tileHTML).join('');
    document.title = `${t.name} · 말랑뽁 놀이터`;
    const ab = $('#aboutToy'); ab.innerHTML = '<h3></h3><p></p>'; ab.querySelector('h3').textContent = `${t.name} 놀이는요`; ab.querySelector('p').textContent = TOY_ABOUT[t.id] || '';
  } else { document.title = '말랑뽁 놀이터'; renderDex(); }
  scrollTo({ top: 0, behavior: 'instant' });
}
function renderDex() {
  const found = Array.isArray(store.friends) ? store.friends : [];
  document.getElementById('dexN').textContent = `${found.length}/${ZCHARS.length}`;
  const box = document.getElementById('dex');
  box.innerHTML = ZCHARS.map((c, i) => `<div class="dx${found.includes(i) ? ' got' : ''}" style="--bg:${c.bg}"><canvas width="160" height="160"></canvas><b>${found.includes(i) ? esc(c.name) : '???'}</b></div>`).join('');
  box.querySelectorAll('canvas').forEach((cv, i) => {
    const x = cv.getContext('2d');
    if (found.includes(i)) ZCHARS[i].draw(x, 80, 88, 46, 'happy');
    else { x.fillStyle = '#e9dce3'; x.beginPath(); x.arc(80, 84, 46, 0, 7); x.fill(); x.fillStyle = '#b89aa8'; x.font = '44px Jua, sans-serif'; x.textAlign = 'center'; x.fillText('?', 80, 100); }
  });
}
document.getElementById('dexGo').addEventListener('click', () => { location.hash = 'zipper'; });
/* 전체화면: 지원하면 진짜 전체화면, 아이폰처럼 안 되면 화면 꽉 채우기 */
const fsSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
function setFs(on) {
  document.body.classList.toggle('fs', on);
  $$('.fsb').forEach(b => { b.textContent = on ? '✕ 닫기' : '⛶ 전체화면'; b.setAttribute('aria-pressed', on); });
  const de = document.documentElement, cur = document.fullscreenElement || document.webkitFullscreenElement;
  if (on && !cur && fsSupported) (de.requestFullscreen || de.webkitRequestFullscreen).call(de)?.catch?.(() => {});
  if (!on && cur) (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {});
}
for (const t of TOYS) {
  const h2 = $('#t-' + t.id + ' h2'); if (!h2) continue;
  const hd = document.createElement('div'); hd.className = 'thead';
  h2.replaceWith(hd); hd.appendChild(h2);
  const b = document.createElement('button'); b.className = 'btn fsb'; b.type = 'button'; b.textContent = '⛶ 전체화면'; b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => { setFs(!document.body.classList.contains('fs')); sfx.popOut(); buzz(8); });
  hd.appendChild(b);
}
const fsChange = () => { if (!(document.fullscreenElement || document.webkitFullscreenElement) && document.body.classList.contains('fs')) setFs(false); };
document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange);
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('fs')) setFs(false); });
addEventListener('hashchange', () => { if (document.body.classList.contains('fs')) setFs(false); });
/* 놀이를 만지는 동안 화면이 같이 움직이지 않게 (카카오톡 같은 앱 속 브라우저는 CSS만으로는 안 막혀요) */
{
  const PLAY = '.cv, .dw, .sheet, .pi, .paper, .cl';
  const onPlay = e => e.target instanceof Element && e.target.closest(PLAY);
  document.addEventListener('touchmove', e => { if (onPlay(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  // 캔버스는 누르는 순간부터 막아요: 길게 누르기 메뉴, 두 번 탭 확대, 당겨서 새로고침도 같이 막혀요
  document.addEventListener('touchstart', e => { if (e.target instanceof Element && e.target.closest('.cv') && e.cancelable) e.preventDefault(); }, { passive: false });
}
addEventListener('hashchange', route);
route();
// 처음 오면: 진동 켜고 즐기라는 안내
{
  const intro = document.getElementById('intro');
  if (!store.intro) intro.hidden = false;
  document.getElementById('introOk').addEventListener('click', () => {
    intro.hidden = true; store.intro = 1; save();
    buzz(40); fanfare(); confetti(innerWidth / 2, innerHeight * .45, 70);
  });
}

/* 마스코트도 눌러보기 */
$('.mascot').addEventListener('pointerdown', e => {
  const m = e.currentTarget.querySelector('.mbody');
  m.style.animation = 'none'; void m.getBoundingClientRect(); m.style.animation = '';
  fx('boing', 12, 1.2);
});
}
