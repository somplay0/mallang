const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SHAPES = {
  heart: 'M50 88C20 66 6 50 6 32 6 18 17 8 30 8c10 0 16 6 20 14 4-8 10-14 20-14 13 0 24 10 24 24 0 18-14 34-44 56z',
};

/* ---------- 저장 ---------- */
const STORE_KEY = 'mallang-pro', OLD_KEY = 'mallang';
const FRIEND_MAX = 18; // 도감 친구 수 (friends.js의 ZCHARS 길이와 같아야 해요)
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, d = 0) => Number.isFinite(v) && v >= 0 ? v : d;
const numMap = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([k, v]) => /^[\w-]{1,20}$/.test(k) && Number.isFinite(v) && v >= 0));
const strList = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && /^[\w:-]{1,30}$/.test(x)))] : [];
// 저장된 값이 깨졌거나 남이 만든 백업 파일이어도 안전한 모양으로 맞춰요
function cleanStore(o) {
  o = isObj(o) ? o : {};
  const day = isObj(o.day) ? o.day : {}, st = isObj(o.streak) ? o.streak : {}, eq = isObj(o.eq) ? o.eq : {};
  const str = v => typeof v === 'string' && /^[\w-]{1,20}$/.test(v) ? v : '';
  return {
    n: Math.floor(num(o.n)), coins: Math.floor(num(o.coins)),
    sound: o.sound !== false, vlv: [0, 1, 2, 3].includes(o.vlv) ? o.vlv : (o.vibe === false ? 0 : 3),
    vol: Math.min(1, num(o.vol, 1)), calm: o.calm === true, intro: o.intro ? 1 : 0,
    flavor: Math.floor(num(o.flavor)), slime: Math.floor(num(o.slime)), sand: Math.floor(num(o.sand)),
    friends: Array.isArray(o.friends) ? [...new Set(o.friends.filter(i => Number.isInteger(i) && i >= 0 && i < FRIEND_MAX))] : [],
    seen: strList(o.seen), own: strList(o.own), ach: strList(o.ach),
    eq: { theme: str(eq.theme), sound: str(eq.sound), tap: str(eq.tap) },
    life: numMap(o.life), tc: numMap(o.tc), best: numMap(o.best), hist: numMap(o.hist),
    day: { d: str(day.d), ev: numMap(day.ev), toys: strList(day.toys), claimed: strList(day.claimed), told: strList(day.told) },
    streak: { n: Math.floor(num(st.n)), best: Math.floor(num(st.best)), last: str(st.last) },
    song: Array.isArray(o.song) ? o.song.filter(e => isObj(e) && Number.isFinite(e.t) && e.t >= 0 && e.t < 61 && Number.isInteger(e.i) && e.i >= 0 && e.i < 8).slice(0, 400).map(e => ({ t: e.t, i: e.i })) : [],
    songLen: Math.min(61, num(o.songLen)),
  };
}
const readKey = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
// 처음이면 같은 주소에 있던 기본판 기록을 이어받아요 (기본판 기록은 그대로 둬요)
let store = cleanStore(readKey(STORE_KEY) || readKey(OLD_KEY));
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); return true; } catch (e) { return false; } };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 300); };
addEventListener('pagehide', () => { if (saveT) saveNow(); });
let soundOn = store.sound;
// 진동 세기: 3 강, 2 중, 1 약, 0 끔 (예전 켬/끔 설정도 이어받아요)
let vibLv = store.vlv;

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
      out = ac.createGain(); out.gain.value = 3.2 * store.vol;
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

/* 소리 팩: 모든 놀이 소리의 음색을 통째로 바꿔요. raw 소리(멜로디, 숨쉬기)는 그대로 나요 */
const PACKS = {
  basic: {},
  water: { tone: o => ({ ...o, type: 'sine', f2: Math.max(o.f, o.f2 ?? o.f) * 1.7, t: o.t * 1.1 }), noise: o => ({ ...o, vol: o.vol * .3, freq: o.freq * .5, type: 'bandpass', q: 3 }) },
  wood: { tone: o => ({ ...o, type: 'triangle', f: o.f * .7, f2: (o.f2 ?? o.f) * .62, t: Math.min(o.t, .09), vol: o.vol * 1.2 }), noise: o => ({ ...o, type: 'bandpass', freq: clamp(o.freq * .4, 300, 1400), q: 4, t: Math.min(o.t, .05), vol: o.vol * .9 }) },
  retro: { tone: o => ({ ...o, type: 'square', vol: o.vol * .35 }), noise: o => ({ ...o, vol: o.vol * .25, freq: o.freq * 1.2 }) },
  soft: { tone: o => ({ ...o, type: 'sine', f: o.f * .75, f2: (o.f2 ?? o.f) * .75, vol: o.vol * .45 }), noise: o => ({ ...o, type: 'lowpass', freq: Math.min(o.freq, 900), vol: o.vol * .6 }) },
};
const pack = () => PACKS[store.eq.sound] || PACKS.basic;
function tone(o0) {
  const a = audio(); if (!a) return;
  o0 = { t: 0.08, vol: 0.3, f: 440, ...o0 };
  const { f, f2 = f, t, type = 'sine', vol, delay = 0, raw, attack = 0.004 } = !o0.raw && pack().tone ? pack().tone(o0) : o0;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type;
  const pm = !raw && performance.now() - lastFx < 600 ? pitchMul : 1;
  o.frequency.setValueAtTime(f * pm, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(f2 * pm, 20), t0 + t);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, .0002), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
  o.connect(g).connect(out);
  o.start(t0); o.stop(t0 + t + 0.03);
}
function noise(o0) {
  const a = audio(); if (!a) return;
  o0 = { t: 0.05, freq: 2000, vol: 0.3, ...o0 };
  const { t, freq, q = 1, type = 'bandpass', vol, delay = 0 } = pack().noise ? pack().noise(o0) : o0;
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
const CHEERS = ['손끝 장인!', '도파민 충전 완료!', '멈출 수가 없어요!', '말랑 마스터!', '오늘 손맛 최고!', '콕콕 천재!'];
const showCount = () => { countEl.textContent = `콕콕 ${(store.n || 0).toLocaleString()}번`; const pg = document.getElementById('pgb'); if (pg) pg.style.width = ((store.n || 0) % 1000) / 10 + '%'; };
function hit() {
  store.n++; showCount(); save(); onTap();
  if (store.n % 1000 === 0) celebrate(`콕콕 ${store.n.toLocaleString()}번! ${CHEERS[Math.floor(Math.random() * CHEERS.length)]}`);
}
showCount();

function fx(name, ms, arg) { bumpCombo(); sfx[name]?.(arg); buzz(ms); hit(); }

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => reduceMotion.matches || store.calm; // 화면 효과 줄이기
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
// kind: 0 종이, 1 동그라미, 2 하트, 3 별, 4 비눗방울 (없으면 0~2를 섞어요)
const P2 = { heart: new Path2D(SHAPES.heart), star: new Path2D('M50 5l12.6 28.4 31 3.2-23.2 20.8 6.6 30.4L50 72.2 23 87.8l6.6-30.4L6.4 36.6l31-3.2z') };
function confetti(x = lastPt.x, y = lastPt.y, n = 40, power = 1, kind) {
  if (calm()) n = Math.min(n, 8);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, Math.PI * 2), v = rnd(180, 520) * power;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * power, r: kind == null ? rnd(4, 8) : rnd(8, 15), rot: kind == null ? rnd(0, 6) : rnd(-.4, .4), vr: kind == null ? rnd(-10, 10) : rnd(-2, 2), c: PCOL[Math.floor(Math.random() * PCOL.length)], s: kind ?? i % 3, life: rnd(.9, 1.5) });
  }
  if (!fxRun) { fxRun = true; let t0 = performance.now(); const tick = now => {
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (fxc.width !== Math.round(innerWidth * dpr)) { fxc.width = Math.round(innerWidth * dpr); fxc.height = Math.round(innerHeight * dpr); }
    fxx.setTransform(dpr, 0, 0, dpr, 0, 0); fxx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += (p.s === 4 ? -60 : 900) * dt; p.vx *= 1 - 1.5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
      fxx.save(); fxx.globalAlpha = Math.min(1, p.life * 2); fxx.translate(p.x, p.y); fxx.rotate(p.rot); fxx.fillStyle = p.c;
      if (p.s === 0) fxx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
      else if (p.s === 1) { fxx.beginPath(); fxx.arc(0, 0, p.r / 2.2, 0, 7); fxx.fill(); }
      else if (p.s === 4) { fxx.lineWidth = 2; fxx.strokeStyle = p.c; fxx.beginPath(); fxx.arc(0, 0, p.r / 1.6, 0, 7); fxx.stroke(); fxx.fillStyle = '#fffb'; fxx.beginPath(); fxx.arc(-p.r * .2, -p.r * .2, p.r * .12, 0, 7); fxx.fill(); }
      else { fxx.scale(p.r / 90, p.r / 90); fxx.translate(-50, -50); fxx.fill(p.s === 3 ? P2.star : P2.heart); }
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
// 미션, 업적 알림이 한꺼번에 와도 하나씩 차례로 보여줘요
const toastQ = []; let toastBusy = false;
function toast(text) { if (toastQ.length < 5) toastQ.push(text); if (!toastBusy) nextToast(); }
function nextToast() {
  const text = toastQ.shift(); if (text == null) { toastBusy = false; return; }
  toastBusy = true; toastEl.textContent = text; void toastEl.offsetWidth; toastEl.classList.add('on');
  setTimeout(() => { toastEl.classList.remove('on'); setTimeout(nextToast, 260); }, toastQ.length ? 1300 : 2000);
}
function fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone({ f, f2: f, t: .22, type: 'triangle', vol: .2, delay: i * .08 })); }
function celebrate(text, x, y) { toast(text); confetti(x ?? innerWidth / 2, y ?? innerHeight * .35, 90, 1.2); fanfare(); buzz(40); }
// 빠르게 연속으로 누르면 콤보! 소리도 점점 높아져요
let combo = 0, lastFx = 0, pitchMul = 1;
function bumpCombo() {
  const now = performance.now();
  combo = now - lastFx < 480 ? combo + 1 : 1; lastFx = now;
  pitchMul = 1 + Math.min(combo, 24) * 0.018;
  track('combo', combo, true);
  if (combo >= 5 && combo % 5 === 0) {
    floatText(`${combo} 콤보!`, lastPt.x, lastPt.y - 30, combo >= 15);
    const up = Math.min(combo, 60) * 12; // 콤보가 아주 길어도 귀 아프지 않게
    tone({ f: 880 + up, f2: 1320 + up, t: .12, type: 'triangle', vol: .14 });
  }
}

/* ---------- 소리/진동 토글 ---------- */
const sndB = $('#snd'), vibB = $('#vib');
const paintTg = () => {
  sndB.setAttribute('aria-pressed', soundOn); sndB.title = soundOn ? '소리 켬' : '소리 끔'; sndB.setAttribute('aria-label', '소리');
  vibB.setAttribute('aria-pressed', vibLv > 0); vibB.title = ['진동 끔', '진동 약', '진동 중', '진동 강'][vibLv]; vibB.setAttribute('aria-label', vibB.title); vibB.dataset.lv = vibLv;
};
sndB.addEventListener('click', () => { soundOn = !soundOn; store.sound = soundOn; save(); paintTg(); if (soundOn) { unmuteIOS(); sfx.click(true); } else silentEl?.pause(); });
vibB.addEventListener('click', () => { vibLv = (vibLv + 3) % 4; store.vlv = vibLv; save(); paintTg(); lastBuzz = 0; buzz(20); });
paintTg();

// 누르는 순간 반응 (포인터) + 키보드 클릭도 받기
function press(el, sel, fn) {
  el.addEventListener('pointerdown', e => { const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });
  el.addEventListener('click', e => { if (e.detail !== 0) return; const t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); });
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

/* ---------- 새 소리 ---------- */
Object.assign(sfx, {
  squelch(v) { noise({ t: .09, freq: 260 + v * 500, q: 3, vol: .35 + v * .3 }); },
  blub(d = 0) { const f = rnd(500, 800); tone({ f, f2: f * 1.8, t: .05, vol: .2, delay: d }); },
  zip(k) { noise({ t: .012, freq: rnd(2600, 4200), q: 3, vol: .3 + .25 * k }); tone({ f: 1200, f2: 900, t: .008, type: 'square', vol: .04 }); },
  puff() { noise({ t: .22, freq: 380, type: 'lowpass', vol: .8 }); tone({ f: 260, f2: 110, t: .14, vol: .22 }); noise({ t: .07, freq: 1200, q: .7, vol: .15 }); },
  rise() { noise({ t: .5, freq: 700, q: .8, vol: .16 }); tone({ f: 230, f2: 360, t: .45, vol: .12 }); },
  sugar() { for (let i = 0; i < 8; i++) noise({ t: .01, freq: rnd(5000, 8000), type: 'highpass', vol: .25, delay: i * rnd(.02, .05) }); },
});

// 손가락을 떼지 않고 쓱 문질러도 눌리게 (press와 같이 써요)
function slide(el, sel, fn) {
  const at = new Map();
  el.addEventListener('pointerdown', e => at.set(e.pointerId, e.target.closest(sel)));
  el.addEventListener('pointermove', e => {
    if (!at.has(e.pointerId)) return;
    const t = document.elementFromPoint(e.clientX, e.clientY)?.closest(sel) || null;
    if (t === at.get(e.pointerId)) return;
    at.set(e.pointerId, t); lastPt = { x: e.clientX, y: e.clientY };
    if (t && el.contains(t)) fn(t, e);
  });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => at.delete(e.pointerId));
}
const loopers = []; // 매 프레임 불리는 함수들 (새 놀이가 등록해요)
const onLeave = []; // 놀이 화면을 떠날 때 불리는 함수들
