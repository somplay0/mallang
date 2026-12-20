/* ---------- 새 놀이 4가지: 친구 합치기, 번쩍 뽁뽁, 말랑 건반, 숨쉬기 구슬 ---------- */

/* 친구 합치기: 같은 친구끼리 닿으면 더 큰 친구가 돼요. 계산은 360×480 크기의 가상 상자에서 해요 */
const MG = { W: 360, H: 480, LINE: 84, R: [15, 20, 27, 34, 42, 51, 61, 72, 84, 97], list: [], aim: 180, cur: 0, next: 1, cool: 0, score: 0, danger: 0, over: false, ptr: null };
const MG_FR = ['병아리', '찹쌀떡', '딸기', '개구리', '토끼', '고양이', '여우', '곰돌이', '판다', '황금말랑'].map(n => ZCHARS.find(c => c.name === n));
const mgc = setupCanvas($('#mgc'));
const mgView = () => { const s = Math.min(mgc.w / MG.W, mgc.h / MG.H); return { s, x: (mgc.w - MG.W * s) / 2, y: (mgc.h - MG.H * s) / 2 }; };
const mgPick = () => { const r = Math.random(); return r < .4 ? 0 : r < .7 ? 1 : r < .9 ? 2 : 3; };
const mgSprites = [];
function mgSprite(lv) { // 미리 그려두면 공이 많아도 부드러워요
  if (mgSprites[lv]) return mgSprites[lv];
  const c = document.createElement('canvas'), q = 220; c.width = c.height = q;
  const x = c.getContext('2d'), ch = MG_FR[lv], r = q / 2 - 5;
  const g = x.createRadialGradient(q * .36, q * .3, r * .1, q / 2, q / 2, r); g.addColorStop(0, '#fff'); g.addColorStop(.45, ch.bg); g.addColorStop(1, ch.dot);
  x.fillStyle = g; x.beginPath(); x.arc(q / 2, q / 2, r, 0, 7); x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
  ch.draw(x, q / 2, q / 2 + r * .1, r * .62, ['dot', 'happy', 'sparkle', 'wink', 'blank'][lv % 5]);
  return (mgSprites[lv] = c);
}
function mgPaint() { $('#mgScore').textContent = `${MG.score.toLocaleString()}점`; $('#mgBest').textContent = `최고 ${(store.best.merge || 0).toLocaleString()}점`; $('#mgNew').textContent = MG.over ? '다시 하기' : '새로 시작'; }
function mgReset() { Object.assign(MG, { list: [], cur: mgPick(), next: mgPick(), cool: 0, score: 0, danger: 0, over: false, ptr: null, aim: 180 }); mgPaint(); }
function mgDrop() {
  if (MG.cool > 0 || MG.over) return;
  const r = MG.R[MG.cur];
  MG.list.push({ lv: MG.cur, x: clamp(MG.aim, r, MG.W - r) + rnd(-.5, .5), y: 42, vx: 0, vy: 60, r, age: 0, ang: 0, sq: 0 });
  MG.cur = MG.next; MG.next = mgPick(); MG.cool = .5; fx('popOut', 8);
}
function mgScore(v) { MG.score += v; store.best.merge = Math.max(store.best.merge || 0, MG.score); track('merge', MG.score, true); mgPaint(); }
function mgMerge(a, b) {
  a.dead = b.dead = true;
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, lv = a.lv + 1, v = mgView(), r0 = mgc.cv.getBoundingClientRect();
  const sx = r0.left + v.x + x * v.s, sy = r0.top + v.y + y * v.s;
  mgScore(lv * (lv + 1) / 2 + (lv === MG.R.length ? 100 : 0)); fx('squish', 10 + lv * 2); tone({ f: 330 * 2 ** (lv / 7), f2: 660 * 2 ** (lv / 7), t: .16, type: 'triangle', vol: .2 });
  confetti(sx, sy, 5 + lv * 3, .4 + lv * .06);
  if (lv === MG.R.length) { celebrate('황금말랑 둘이 만났어요! +100점', sx, sy); return; }
  if (lv >= 6) floatText(`${MG_FR[lv].name}!`, sx, sy - 20, true);
  MG.list.push({ lv, x, y, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, r: MG.R[lv - 1], age: 1, ang: 0, sq: .3 });
}
function mgStep(dt) {
  const { W, H, list: L } = MG, sub = 4, h = dt / sub;
  MG.cool -= dt;
  for (let s = 0; s < sub; s++) {
    for (const b of L) {
      b.r += Math.min(MG.R[b.lv] - b.r, 160 * h); b.vy += 1500 * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r; if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
        const d = Math.hypot(dx, dy) || .01; if (d >= m) continue;
        const ma = a.r * a.r, mb = b.r * b.r, k = (m - d) / d / (ma + mb);
        a.x -= dx * k * mb; a.y -= dy * k * mb; b.x += dx * k * ma; b.y += dy * k * ma;
      }
      for (const b of L) { b.x = clamp(b.x, b.r, W - b.r); if (b.y > H - b.r) b.y = H - b.r; }
    }
    for (const b of L) {
      b.vx = clamp((b.x - b.px) / h, -700, 700) * (1 - 1.2 * h); b.vy = clamp((b.y - b.py) / h, -400, 1100);
      if (Math.abs(b.vx) < 2) b.vx = 0;
      b.ang += (b.x - b.px) / b.r;
    }
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.lv !== b.lv || a.dead || b.dead) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + 1) mgMerge(a, b);
  }
  MG.list = MG.list.filter(b => !b.dead);
  let high = false;
  for (const b of MG.list) { b.age += dt; b.sq *= Math.pow(.001, dt); if (b.age > 1.5 && b.y - b.r < MG.LINE && Math.abs(b.vy) < 80) high = true; }
  MG.danger = high ? MG.danger + dt : Math.max(0, MG.danger - dt * 2);
  if (MG.danger > 1.6) {
    MG.over = true; MG.ptr = null; mgPaint(); sfx.boing(.5); buzz(40);
    toast(MG.score && MG.score >= store.best.merge ? `새 기록! ${MG.score}점` : `${MG.score}점! 조금만 더!`); if (MG.score && MG.score >= store.best.merge) confetti(innerWidth / 2, innerHeight * .35, 70);
  }
}
function mgDraw() {
  const { ctx, w, h } = mgc, v = mgView(), T = performance.now();
  ctx.clearRect(0, 0, w, h); ctx.save(); ctx.translate(v.x, v.y); ctx.scale(v.s, v.s);
  ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.rect(0, 0, MG.W, MG.H); ctx.fill();
  const hot = MG.danger > .2;
  ctx.setLineDash([8, 8]); ctx.lineWidth = 2.5; ctx.strokeStyle = hot ? `rgba(230,50,90,${.5 + .5 * Math.sin(T / 80)})` : '#f3c9a8'; ctx.beginPath(); ctx.moveTo(0, MG.LINE); ctx.lineTo(MG.W, MG.LINE); ctx.stroke(); ctx.setLineDash([]);
  if (!MG.over) {
    const r = MG.R[MG.cur], x = clamp(MG.aim, r, MG.W - r);
    ctx.globalAlpha = MG.cool > 0 ? .35 : 1;
    ctx.strokeStyle = '#f7dcc6'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 42 + r); ctx.lineTo(x, MG.H); ctx.stroke();
    ctx.drawImage(mgSprite(MG.cur), x - r, 42 - r, r * 2, r * 2); ctx.globalAlpha = 1;
  }
  for (const b of MG.list) {
    const k = clamp(b.sq, 0, .3); ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 + k * .5, 1 - k * .5); ctx.rotate(Math.sin(b.ang) * .5);
    ctx.drawImage(mgSprite(b.lv), -b.r, -b.r, b.r * 2, b.r * 2); ctx.restore();
  }
  ctx.font = '15px Jua, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#86606f'; ctx.fillText('다음', MG.W - 42, 24); ctx.drawImage(mgSprite(MG.next), MG.W - 36, 5, 28, 28);
  if (MG.over) {
    ctx.fillStyle = 'rgba(74,43,58,.6)'; ctx.fillRect(0, 0, MG.W, MG.H); ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.font = '34px Jua, sans-serif'; ctx.fillText('상자가 꽉 찼어요', MG.W / 2, 210); ctx.font = '26px Jua, sans-serif'; ctx.fillText(`${MG.score.toLocaleString()}점`, MG.W / 2, 252);
  }
  ctx.restore();
}
{
  const cv = mgc.cv, aim = e => { const v = mgView(); MG.aim = clamp((mgc.pos(e).x - v.x) / v.s, 0, MG.W); };
  cv.addEventListener('pointerdown', e => { if (MG.ptr !== null || MG.over) return; MG.ptr = e.pointerId; cv.setPointerCapture(e.pointerId); aim(e); });
  cv.addEventListener('pointermove', e => { if (!MG.over && (MG.ptr === e.pointerId || (MG.ptr === null && e.pointerType === 'mouse'))) aim(e); });
  cv.addEventListener('pointerup', e => { if (MG.ptr !== e.pointerId) return; MG.ptr = null; aim(e); mgDrop(); });
  cv.addEventListener('pointercancel', e => { if (MG.ptr === e.pointerId) MG.ptr = null; });
  cv.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); MG.aim = clamp(MG.aim + (e.key === 'ArrowLeft' ? -12 : 12), 0, MG.W); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) mgDrop(); }
  });
  $('#mgNew').addEventListener('click', () => { mgReset(); sfx.whoosh(); });
  mgReset();
  loopers.push(dt => { if (!mgc.vis || !mgc.w) return; if (!MG.over) mgStep(Math.min(dt, .033)); mgDraw(); });
}

/* 번쩍 뽁뽁: 30초 동안 반짝이는 것만 터뜨려요 */
{
  const box = $('#rushBox'), N = 12, TIME = 30;
  box.innerHTML = Array.from({ length: N }, (_, i) => `<button class="rb" data-i="${i}" aria-label="빈 칸 ${i + 1}"><i></i></button>`).join('');
  const el = [...box.children], R = { on: false, t: 0, next: 0, score: 0, run: 0, cells: Array.from({ length: N }, () => null) };
  const NAME = { hot: '반짝이', gold: '황금', spike: '뾰족이' };
  const set = (i, type, life = 0) => {
    R.cells[i] = type && { type, left: life }; el[i].className = 'rb' + (type ? ' ' + type : ''); el[i].setAttribute('aria-label', type ? `${NAME[type]} ${i + 1}` : `빈 칸 ${i + 1}`);
  };
  const paint = () => { $('#ruScore').textContent = `${R.score}점`; $('#ruBest').textContent = `최고 ${store.best.rush || 0}점`; $('#ruT').style.width = (R.on ? R.t / TIME * 100 : 100) + '%'; $('#ruGo').textContent = R.on ? '그만하기' : '시작!'; };
  const stop = finished => {
    if (!R.on) return; R.on = false; el.forEach((_, i) => set(i, null));
    if (finished) {
      const best = R.score > (store.best.rush || 0); if (best) store.best.rush = R.score;
      track('rush', R.score, true);
      const pay = Math.floor(R.score / 10); if (pay) addCoins(pay);
      if (best) celebrate(`새 기록! ${R.score}점 (+${pay}별)`); else { toast(`${R.score}점! (+${pay}별)`); sfx.chime(); }
    }
    paint();
  };
  const tap = b => {
    if (!R.on) return; const i = +b.dataset.i, c = R.cells[i]; if (!c) { R.run = 0; sfx.clack(); return; }
    set(i, null); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160);
    if (c.type === 'spike') { R.score = Math.max(0, R.score - 3); R.run = 0; sfx.thock(); buzz(40); floatText('앗 따가! -3', lastPt.x, lastPt.y - 20); }
    else { R.run++; const v = (c.type === 'gold' ? 3 : 1) + (R.run % 10 === 0 ? 2 : 0); R.score += v; fx('pop', c.type === 'gold' ? 22 : 12); if (v > 1) floatText(`+${v}`, lastPt.x, lastPt.y - 20, v > 3); if (c.type === 'gold') sfx.chime(); }
    paint();
  };
  press(box, '.rb', tap);
  $('#ruGo').addEventListener('click', () => { if (R.on) return stop(false); Object.assign(R, { on: true, t: TIME, next: .3, score: 0, run: 0 }); paint(); sfx.chime(); });
  onLeave.push(() => stop(false));
  loopers.push(dt => {
    if (!R.on) return;
    R.t -= dt; if (R.t <= 0) return stop(true);
    const k = 1 - R.t / TIME; // 갈수록 빨라져요
    R.cells.forEach((c, i) => { if (c && (c.left -= dt) <= 0) { if (c.type !== 'spike') R.run = 0; set(i, null); } });
    if ((R.next -= dt) <= 0) {
      R.next = .62 - .34 * k;
      const free = R.cells.map((c, i) => c ? -1 : i).filter(i => i >= 0);
      if (free.length > 3) { const r = Math.random(), type = r < .1 ? 'gold' : r < .1 + .08 + .12 * k ? 'spike' : 'hot'; set(free[Math.floor(Math.random() * free.length)], type, (type === 'gold' ? 1.1 : 1.6) - .6 * k); }
    }
    $('#ruT').style.width = R.t / TIME * 100 + '%';
  });
  paint();
}

/* 말랑 건반: 연주, 녹음, 반복 재생, 따라 치기 */
{
  const box = $('#pianoBox'), NOTES = ['도', '레', '미', '파', '솔', '라', '시', '도'], FREQ = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  const COL = ['#ff9db9', '#ffb488', '#ffdc7a', '#b9e58a', '#86dfc1', '#92ccff', '#b3a8ff', '#e2a5f5'];
  box.innerHTML = NOTES.map((n, i) => `<button class="pk" data-i="${i}" style="--c:${COL[i]};--h:${100 - i * 5}%" aria-label="${n}${i === 7 ? ' 높은음' : ''}"><span>${n}</span><small>${i + 1}</small></button>`).join('');
  const keys = [...box.children];
  // 모두 오래된 전래 선율이에요
  const SONGS = {
    star: ['반짝반짝 작은 별', '1155665' + '4433221' + '5544332' + '5544332' + '1155665' + '4433221'],
    plane: ['비행기', '3212333' + '222' + '333' + '3212333' + '22321'],
    bee: ['나비야', '533422' + '1234555' + '5333422' + '1355333' + '2222234' + '3333345' + '533422' + '1355333'],
  };
  const INST = {
    box: f => { tone({ f: f * 2, t: .9, type: 'triangle', vol: .16, raw: true }); tone({ f: f * 4, t: .35, vol: .05, raw: true }); },
    mallet: f => { tone({ f, t: .35, vol: .34, raw: true }); tone({ f: f * 4, t: .07, vol: .1, raw: true }); },
    jelly: f => { tone({ f: f * .8, f2: f, t: .12, vol: .26, raw: true }); tone({ f, t: .4, vol: .22, raw: true, delay: .07 }); },
    synth: f => tone({ f: f / 2, t: .3, type: 'square', vol: .09, raw: true }),
  };
  const P = { inst: 'box', rec: null, play: null, guide: null };
  const light = (k, cls, ms) => { k.classList.add(cls); clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove(cls), ms); };
  const sound = i => { INST[P.inst](FREQ[i]); light(keys[i], 'dn', 150); };
  const say = t => { $('#pnMsg').textContent = t; };
  const hint = () => { keys.forEach(k => k.classList.remove('next')); if (P.guide) keys[P.guide.s[P.guide.at] - 1].classList.add('next'); };
  const paint = () => {
    $('#pnRec').textContent = P.rec ? '■ 녹음 끝내기' : '● 녹음'; $('#pnRec').setAttribute('aria-pressed', !!P.rec);
    $('#pnPlay').textContent = P.play ? '■ 멈추기' : '▶ 반복 재생'; $('#pnPlay').disabled = !store.song.length || !!P.rec;
    $$('#pnSongs [data-g]').forEach(b => b.setAttribute('aria-pressed', P.guide?.id === b.dataset.g));
  };
  const hitKey = b => {
    const i = +b.dataset.i; sound(i); buzz(6); hit(); track('note');
    if (P.rec && P.rec.ev.length < 400) { if (!P.rec.ev.length) P.rec.t = 0; P.rec.ev.push({ t: +P.rec.t.toFixed(3), i }); }
    const g = P.guide;
    if (g && i === g.s[g.at] - 1) {
      if (++g.at >= g.s.length) { const n = SONGS[g.id][0]; P.guide = null; track('song'); celebrate(`${n} 완주!`); say('멋진 연주였어요!'); paint(); }
      else say(`${SONGS[g.id][0]} ${g.at} / ${g.s.length}`);
      hint();
    }
  };
  press(box, '.pk', hitKey); slide(box, '.pk', hitKey);
  addEventListener('keydown', e => { if (curToy === 'piano' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-8]$/.test(e.key)) hitKey(keys[e.key - 1]); });
  press($('#pnInst'), '.pick', b => { P.inst = b.dataset.p; $$('#pnInst .pick').forEach(x => x.setAttribute('aria-pressed', x === b)); INST[P.inst](FREQ[2]); });
  $('#pnSongs').innerHTML = Object.entries(SONGS).map(([id, [n]]) => `<button class="pick" data-g="${id}" aria-pressed="false">${n}</button>`).join('');
  $('#pnSongs').addEventListener('click', e => {
    const b = e.target.closest('[data-g]'); if (!b) return; const id = b.dataset.g;
    P.guide = P.guide?.id === id ? null : { id, at: 0, s: [...SONGS[id][1]].map(Number) };
    say(P.guide ? '빛나는 건반을 차례대로 눌러보세요.' : ''); hint(); paint();
  });
  const endRec = () => { const r = P.rec; P.rec = null; if (!r) return; if (!r.ev.length) { say('아무것도 누르지 않아서 저장하지 않았어요.'); return; } store.song = r.ev; store.songLen = Math.min(60.9, Math.max(r.t, r.ev[r.ev.length - 1].t + .4)); save(); say('녹음했어요! 반복 재생을 눌러보세요.'); };
  $('#pnRec').addEventListener('click', () => { if (P.rec) endRec(); else { P.play = null; P.rec = { t: 0, ev: [] }; say('녹음 중이에요. 첫 음부터 저장돼요. (최대 60초)'); } paint(); });
  $('#pnPlay').addEventListener('click', () => { P.play = P.play ? null : { t: 0, at: 0 }; say(P.play ? '위에 같이 연주해도 좋아요.' : ''); paint(); });
  onLeave.push(() => { if (P.rec) endRec(); P.play = null; P.guide = null; hint(); paint(); });
  loopers.push(dt => {
    if (P.rec) { P.rec.t += dt; if (P.rec.ev.length && P.rec.t > 60) { endRec(); paint(); } }
    const q = P.play; if (!q) return;
    q.t += dt; while (q.at < store.song.length && store.song[q.at].t <= q.t) sound(store.song[q.at++].i);
    if (q.t >= store.songLen) { q.t = 0; q.at = 0; }
  });
  paint();
}

/* 숨쉬기 구슬 */
{
  const c = setupCanvas($('#brc')), IN = '들이마셔요', HOLD = '잠깐 멈춰요', OUT = '내쉬어요';
  const MODES = { easy: [[IN, 4, 1], [OUT, 6, 0]], box: [[IN, 4, 1], [HOLD, 4, 1], [OUT, 4, 0], [HOLD, 4, 0]], deep: [[IN, 4, 1], [HOLD, 7, 1], [OUT, 8, 0]] };
  const B2 = { mode: 'easy', on: false, i: 0, t: 0, v: 0, from: 0, n: 0, lock: null };
  const paint = () => { $('#brGo').textContent = B2.on ? '멈추기' : '시작하기'; $('#brN').textContent = `${B2.n}번 숨쉬었어요`; };
  const enter = i => {
    B2.i = i; B2.t = 0; B2.from = B2.v; const [name, sec] = MODES[B2.mode][i];
    $('#brSay').textContent = name; buzz(8);
    if (name === IN) tone({ f: 220, f2: 330, t: sec, vol: .07, attack: sec * .5, raw: true }); else if (name === OUT) tone({ f: 330, f2: 196, t: sec, vol: .07, attack: sec * .3, raw: true });
  };
  const stop = () => { B2.on = false; $('#brSay').textContent = ''; B2.lock?.release?.().catch(() => {}); B2.lock = null; paint(); };
  $('#brGo').addEventListener('click', () => {
    if (B2.on) return stop();
    B2.on = true; B2.v = 0; enter(0); paint();
    navigator.wakeLock?.request('screen').then(l => { if (B2.on) B2.lock = l; else l.release(); }, () => {}); // 숨쉬는 동안 화면이 꺼지지 않게
  });
  press($('#brModes'), '.pick', b => { B2.mode = b.dataset.m; $$('#brModes .pick').forEach(x => x.setAttribute('aria-pressed', x === b)); if (B2.on) { B2.v = 0; enter(0); } sfx.click(true); });
  onLeave.push(() => { if (B2.on) stop(); });
  loopers.push(dt => {
    if (!c.vis || !c.w) return;
    const T = performance.now() / 1000, { ctx, w, h } = c; let left = 0;
    if (B2.on) {
      const ph = MODES[B2.mode][B2.i]; B2.t += dt; const k = Math.min(1, B2.t / ph[1]), e = .5 - .5 * Math.cos(Math.PI * k);
      B2.v = B2.from + (ph[2] - B2.from) * e; left = Math.ceil(ph[1] - B2.t);
      if (B2.t >= ph[1]) { const n = (B2.i + 1) % MODES[B2.mode].length; if (!n) { B2.n++; track('breath'); hit(); paint(); } enter(n); }
    } else B2.v += (.35 + (calm() ? 0 : Math.sin(T * 1.2) * .06) - B2.v) * Math.min(1, dt * 2);
    const R0 = Math.min(w, h), r = R0 * (.16 + .17 * B2.v), x = w / 2, y = h / 2;
    ctx.clearRect(0, 0, w, h);
    for (let i = 3; i > 0; i--) { ctx.fillStyle = `rgba(150,130,235,${.11 + .03 * (3 - i)})`; ctx.beginPath(); ctx.arc(x, y, r * (1 + i * .13 * (.4 + B2.v)), 0, 7); ctx.fill(); }
    const g = ctx.createRadialGradient(x - r * .4, y - r * .5, r * .1, x, y, r * 1.1); g.addColorStop(0, '#f6f0ff'); g.addColorStop(.6, '#c8b6ff'); g.addColorStop(1, '#9f8af0');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); inkLine(ctx, R0 * .2);
    emoFace(ctx, x, y, r * .85, B2.on ? 'happy' : 'dot');
    ctx.textAlign = 'center'; ctx.fillStyle = '#5a4790'; ctx.font = '26px Jua, sans-serif';
    ctx.fillText(B2.on ? `${MODES[B2.mode][B2.i][0]} ${Math.max(1, left)}` : '준비되면 시작해요', x, h - 22);
  });
  paint();
}
