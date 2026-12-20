/* ---------- 기록, 하루 미션, 업적, 꾸미기 ----------
   놀이들은 track('이벤트', 값)만 부르고, 나머지는 모두 여기서 처리해요. */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayBefore = (k, n = 1) => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - n)); };
let curToy = null; // 지금 열려 있는 놀이 (라우터가 바꿔요)

const MISSIONS = [
  { id: 'tap', ev: 'tap', n: 300, text: '콕콕 300번 만지기', go: 'bubble' },
  { id: 'sheet', ev: 'sheet', n: 2, text: '뽁뽁이 2장 다 터뜨리기', go: 'bubble' },
  { id: 'popit', ev: 'popit', n: 2, text: '팝잇 2번 전부 누르기', go: 'popit' },
  { id: 'zip', ev: 'zip', n: 4, text: '지퍼 4번 활짝 열기', go: 'zipper' },
  { id: 'combo', ev: 'combo', n: 20, text: '20 콤보 만들기', go: 'popit' },
  { id: 'stamp', ev: 'stamp', n: 25, text: '도장 25개 찍기', go: 'stamp' },
  { id: 'toys', ev: 'toys', n: 4, text: '서로 다른 놀이 4개 해보기', go: '' },
  { id: 'throw', ev: 'throw', n: 8, text: '공 8번 휙 던지기', go: 'balls' },
  { id: 'stretch', ev: 'stretch', n: 10, text: '마시멜로 10번 늘리기', go: 'mallow' },
  { id: 'merge', ev: 'merge', n: 400, text: '친구 합치기 400점 넘기', go: 'merge' },
  { id: 'rush', ev: 'rush', n: 30, text: '번쩍 뽁뽁 30점 넘기', go: 'rush' },
  { id: 'note', ev: 'note', n: 40, text: '건반 40번 누르기', go: 'piano' },
  { id: 'breath', ev: 'breath', n: 3, text: '숨쉬기 3번 하기', go: 'breathe' },
];
const MISSION_PAY = 20, ALL_PAY = 30, TAPS_PER_COIN = 40;

const ACHS = [
  { id: 'tap1', icon: '👆', name: '첫 100콕', desc: '콕콕 100번', v: () => store.n, n: 100, pay: 10 },
  { id: 'tap2', icon: '✨', name: '손끝 장인', desc: '콕콕 3,000번', v: () => store.n, n: 3000, pay: 40 },
  { id: 'tap3', icon: '👑', name: '콕콕 대왕', desc: '콕콕 20,000번', v: () => store.n, n: 20000, pay: 150 },
  { id: 'combo', icon: '⚡', name: '번개 손가락', desc: '30 콤보 만들기', v: () => store.life.combo, n: 30, pay: 30 },
  { id: 'combo2', icon: '🌪️', name: '콤보 태풍', desc: '100 콤보 만들기', v: () => store.life.combo, n: 100, pay: 80 },
  { id: 'sheet', icon: '🫧', name: '뽁뽁이 정복자', desc: '뽁뽁이 20장', v: () => store.life.sheet, n: 20, pay: 40 },
  { id: 'fr5', icon: '🐰', name: '친구 사귀기', desc: '도감 친구 5명', v: () => store.friends.length, n: 5, pay: 20 },
  { id: 'fr10', icon: '🎒', name: '인기쟁이', desc: '도감 친구 12명', v: () => store.friends.length, n: 12, pay: 50 },
  { id: 'frall', icon: '🏆', name: '도감 완성', desc: '도감 친구 모두', v: () => store.friends.length, n: FRIEND_MAX, pay: 200 },
  { id: 'toys', icon: '🧸', name: '호기심 대장', desc: '모든 놀이 해보기', v: () => store.seen.length, n: 16, pay: 50 },
  { id: 'draw', icon: '🎨', name: '꼬마 화가', desc: '내 캐릭터 저장하기', v: () => store.life.draw, n: 1, pay: 20 },
  { id: 'st3', icon: '🔥', name: '3일 연속', desc: '3일 이어서 놀기', v: () => store.streak.best, n: 3, pay: 30 },
  { id: 'st7', icon: '🌈', name: '일주일 개근', desc: '7일 이어서 놀기', v: () => store.streak.best, n: 7, pay: 100 },
  { id: 'merge', icon: '🫂', name: '합치기 고수', desc: '친구 합치기 1,500점', v: () => store.best.merge, n: 1500, pay: 60 },
  { id: 'rush', icon: '⏱️', name: '순발력 왕', desc: '번쩍 뽁뽁 60점', v: () => store.best.rush, n: 60, pay: 60 },
  { id: 'note', icon: '🎹', name: '말랑 연주자', desc: '건반 500번', v: () => store.life.note, n: 500, pay: 40 },
  { id: 'breath', icon: '🍃', name: '고요한 마음', desc: '숨쉬기 20번', v: () => store.life.breath, n: 20, pay: 40 },
  { id: 'shop', icon: '🎀', name: '멋쟁이', desc: '꾸미기 3개 모으기', v: () => store.own.length, n: 3, pay: 30 },
];

// 고유 id는 '종류:값', 값이 빈 것은 처음부터 가진 기본 꾸미기예요
const SHOP = [
  { k: 'theme', t: '색 테마', items: [
    { v: '', name: '딸기우유', price: 0, sw: ['#ffe8f0', '#ffd3e2', '#d93f72'] },
    { v: 'soda', name: '소다', price: 60, sw: ['#e4f1ff', '#cbe3fd', '#2a6db5'] },
    { v: 'mint', name: '민트', price: 60, sw: ['#e0f6ed', '#c3ecdc', '#1b7a5a'] },
    { v: 'lavender', name: '라벤더', price: 90, sw: ['#efe8ff', '#ded0ff', '#7a52cc'] },
    { v: 'choco', name: '초코', price: 90, sw: ['#f6ebe0', '#ebd6c2', '#a8582e'] },
    { v: 'night', name: '밤하늘', price: 150, sw: ['#1d1a33', '#3a3560', '#ff9dbb'] } ] },
  { k: 'sound', t: '소리 팩', items: [
    { v: '', name: '기본', price: 0, em: '🔔' },
    { v: 'water', name: '물방울', price: 70, em: '💧' },
    { v: 'wood', name: '나무', price: 70, em: '🪵' },
    { v: 'soft', name: '소곤소곤', price: 70, em: '🌙' },
    { v: 'retro', name: '오락실', price: 100, em: '🕹️' } ] },
  { k: 'tap', t: '터치 효과', items: [
    { v: '', name: '없음', price: 0, em: '👆' },
    { v: 'heart', name: '하트', price: 50, em: '💗' },
    { v: 'star', name: '별', price: 50, em: '⭐' },
    { v: 'bubble', name: '비눗방울', price: 80, em: '🫧' } ] },
];
const owned = (k, v) => !v || store.own.includes(`${k}:${v}`);
// 가지고 있지 않은 꾸미기가 저장돼 있으면 기본으로
for (const g of SHOP) if (!g.items.some(i => i.v === store.eq[g.k]) || !owned(g.k, store.eq[g.k])) store.eq[g.k] = '';

/* 날짜로 정해지는 오늘의 미션 3개 */
function missionsOf(key) {
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const rand = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; };
  const pool = [...MISSIONS], res = [];
  while (res.length < 3) res.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return res;
}
function rollDay() {
  const k = dayKey();
  if (store.day.d !== k) { store.day = { d: k, ev: {}, toys: [], claimed: [], told: [] }; save(); }
  return store.day;
}
const missionVal = m => Math.min(m.n, rollDay().ev[m.ev] || 0);
const canClaim = () => {
  const d = rollDay(), ms = missionsOf(d.d);
  return ms.filter(m => missionVal(m) >= m.n && !d.claimed.includes(m.id)).length + (ms.every(m => d.claimed.includes(m.id)) && !d.claimed.includes('all') ? 1 : 0);
};

function addCoins(n) { store.coins += n; save(); paintCoins(); }
function paintCoins() {
  $$('.coinN').forEach(e => { e.textContent = store.coins.toLocaleString(); });
  const c = canClaim(), b = $('#navDot'); if (b) { b.hidden = !c; b.textContent = c; }
}

/* max=true면 더하지 않고 최고 기록만 남겨요 */
function track(ev, v = 1, max = false) {
  const d = rollDay();
  for (const o of [d.ev, store.life]) o[ev] = max ? Math.max(o[ev] || 0, v) : (o[ev] || 0) + v;
  for (const m of missionsOf(d.d)) if (m.ev === ev && d.ev[ev] >= m.n && !d.told.includes(m.id)) {
    d.told.push(m.id); toast(`미션 완료! ${m.text}`); tone({ f: 784, f2: 1175, t: .2, type: 'triangle', vol: .18, raw: true }); paintCoins();
  }
  checkAchs(); save();
}
function checkAchs() {
  for (const a of ACHS) if (!store.ach.includes(a.id) && (a.v() || 0) >= a.n) {
    store.ach.push(a.id); addCoins(a.pay); toast(`${a.icon} 업적 달성! ${a.name} (+${a.pay}별)`);
  }
}
/* hit()이 부를 때마다: 오늘 기록, 놀이별 기록, 연속 출석, 별 */
function onTap() {
  const d = rollDay(), k = d.d;
  if (store.streak.last !== k) {
    const s = store.streak;
    s.n = s.last === dayBefore(k) ? s.n + 1 : 1; s.last = k; s.best = Math.max(s.best, s.n);
    const pay = 5 + Math.min(s.n, 7) * 5; addCoins(pay);
    toast(s.n > 1 ? `${s.n}일 연속으로 놀러 왔어요! +${pay}별` : `오늘도 반가워요! +${pay}별`);
  }
  store.hist[k] = (store.hist[k] || 0) + 1;
  const ks = Object.keys(store.hist); if (ks.length > 90) delete store.hist[ks.sort()[0]];
  if (curToy) store.tc[curToy] = (store.tc[curToy] || 0) + 1;
  if (store.n % TAPS_PER_COIN === 0) addCoins(1);
  track('tap');
}

/* ---------- 꾸미기 적용 ---------- */
const THEME_BAR = { '': '#ffd3e2', soda: '#cbe3fd', mint: '#c3ecdc', lavender: '#ded0ff', choco: '#ebd6c2', night: '#2a2549' };
function applyLook() {
  document.documentElement.dataset.theme = store.eq.theme;
  document.documentElement.classList.toggle('calm', store.calm);
  $('meta[name=theme-color]').content = THEME_BAR[store.eq.theme] || THEME_BAR[''];
}
applyLook();
const TAP_KIND = { heart: 2, star: 3, bubble: 4 };
addEventListener('pointerdown', e => {
  const k = TAP_KIND[store.eq.tap];
  if (k && !calm() && e.target instanceof Element && e.target.closest('.toy')) confetti(e.clientX, e.clientY, 4, .45, k);
}, true);

/* ---------- 화면: 미션 ---------- */
const bar = (v, n) => `<span class="pbar"><i style="width:${Math.min(100, v / n * 100)}%"></i></span>`;
function renderMissions() {
  const d = rollDay(), ms = missionsOf(d.d), all = ms.every(m => d.claimed.includes(m.id));
  $('#msList').innerHTML = ms.map(m => {
    const v = missionVal(m), done = v >= m.n, got = d.claimed.includes(m.id);
    return `<li class="ms${got ? ' got' : ''}"><div><b>${m.text}</b>${bar(v, m.n)}<small>${v.toLocaleString()} / ${m.n.toLocaleString()}</small></div>${
      got ? '<span class="msok">받았어요</span>' : done ? `<button class="btn go sm" data-claim="${m.id}">+${MISSION_PAY}별 받기</button>` : `<a class="btn" href="#${m.go}">하러 가기</a>`}</li>`;
  }).join('') + `<li class="ms${d.claimed.includes('all') ? ' got' : ''}"><div><b>미션 3개 모두 끝내기</b>${bar(ms.filter(m => d.claimed.includes(m.id)).length, 3)}<small>${ms.filter(m => d.claimed.includes(m.id)).length} / 3</small></div>${
    d.claimed.includes('all') ? '<span class="msok">받았어요</span>' : `<button class="btn go sm" data-claim="all" ${all ? '' : 'disabled'}>+${ALL_PAY}별 받기</button>`}</li>`;
  const s = store.streak, k = d.d, live = s.last === k || s.last === dayBefore(k), n = live ? s.n : 0;
  $('#stN').textContent = `${n}일`;
  $('#stMsg').textContent = s.last === k ? '오늘 출석했어요. 내일도 만나요!' : n ? '오늘 한 번만 만져도 이어져요.' : '아무 놀이나 한 번 만지면 시작돼요.';
  const done = Math.min(n, 7);
  $('#stDays').innerHTML = Array.from({ length: 7 }, (_, i) => `<i class="${i < done ? 'on' : ''}">${i + 1}</i>`).join('');
  $('#achN').textContent = `${store.ach.length}/${ACHS.length}`;
  $('#achs').innerHTML = ACHS.map(a => {
    const got = store.ach.includes(a.id), v = Math.min(a.n, a.v() || 0);
    return `<div class="ac${got ? ' got' : ''}"><span class="aci" aria-hidden="true">${a.icon}</span><b>${a.name}</b><small>${a.desc}</small>${got ? `<small class="acd">달성 +${a.pay}별</small>` : bar(v, a.n) + `<small>${v.toLocaleString()} / ${a.n.toLocaleString()}</small>`}</div>`;
  }).join('');
}
$('#msList').addEventListener('click', e => {
  const b = e.target.closest('[data-claim]'); if (!b) return;
  const d = rollDay(), id = b.dataset.claim, ms = missionsOf(d.d);
  if (d.claimed.includes(id)) return;
  const m = ms.find(x => x.id === id);
  if (id === 'all' ? !ms.every(x => d.claimed.includes(x.id)) : !m || missionVal(m) < m.n) return renderMissions(); // 자정이 지났을 때
  d.claimed.push(id); addCoins(id === 'all' ? ALL_PAY : MISSION_PAY);
  fanfare(); buzz(20); confetti(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 40, .8);
  renderMissions();
});

/* ---------- 화면: 꾸미기 ---------- */
function renderShop() {
  $('#shopBox').innerHTML = SHOP.map(g => `<h3 class="sub">${g.t}</h3><div class="shopg">${g.items.map(i => {
    const own = owned(g.k, i.v), on = store.eq[g.k] === i.v;
    const pic = i.sw ? `<span class="swp" style="background:${i.sw[0]}"><i style="background:${i.sw[1]}"></i><i style="background:${i.sw[2]}"></i></span>` : `<span class="swp em" aria-hidden="true">${i.em}</span>`;
    return `<div class="si${on ? ' on' : ''}">${pic}<b>${i.name}</b><button class="btn" data-k="${g.k}" data-v="${i.v}" ${on ? 'disabled' : ''}>${on ? '쓰는 중' : own ? '쓰기' : `${i.price}별`}</button>${g.k === 'sound' ? `<button class="mini" data-try="${i.v}">들어보기</button>` : ''}</div>`;
  }).join('')}</div>`).join('');
}
function sampleSound() { sfx.pop(); setTimeout(() => sfx.popIn(), 170); setTimeout(() => sfx.boing(), 340); }
$('#shopBox').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.try != null) { const old = store.eq.sound; store.eq.sound = b.dataset.try; sampleSound(); setTimeout(() => { if (store.eq.sound === b.dataset.try) store.eq.sound = old; }, 500); return; }
  const { k, v } = b.dataset, it = SHOP.find(g => g.k === k)?.items.find(i => i.v === v); if (!it) return;
  if (!owned(k, v)) {
    if (store.coins < it.price) { toast(`별이 ${it.price - store.coins}개 더 필요해요`); sfx.thock(); return; }
    store.own.push(`${k}:${v}`); addCoins(-it.price); confetti(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 50); fanfare(); checkAchs();
  }
  store.eq[k] = v; save(); applyLook(); renderShop();
  if (k === 'sound') sampleSound(); else sfx.popOut();
  if (TAP_KIND[v] && k === 'tap') confetti(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 8, .6, TAP_KIND[v]);
});

/* ---------- 화면: 내 기록 + 설정 ---------- */
function renderMe() {
  const k = rollDay().d, days = Array.from({ length: 14 }, (_, i) => dayBefore(k, 13 - i)), vals = days.map(d => store.hist[d] || 0);
  const label = d => { const [, m, dd] = d.split('-').map(Number); return `${m}월 ${dd}일`; };
  const nf = n => (n || 0).toLocaleString();
  $('#tiles4').innerHTML = [['모두 합쳐', `${nf(store.n)}번`], ['오늘', `${nf(store.hist[k])}번`], ['최고 콤보', nf(store.life.combo)], ['최장 연속', `${store.streak.best}일`], ['합치기 최고', `${nf(store.best.merge)}점`], ['번쩍 최고', `${nf(store.best.rush)}점`]]
    .map(([a, b]) => `<div class="stt"><small>${a}</small><b>${b}</b></div>`).join('');
  const top = Math.max(...vals, 1), step = 10 ** Math.floor(Math.log10(top)), max = Math.max(4, [1, 2, 4, 5, 10].map(x => x * step).find(x => x >= top));
  $('#chart').innerHTML = `<div class="cgrid" aria-hidden="true"><span>${nf(max)}</span><span>${nf(max / 2)}</span><span>0</span></div><div class="cbars">${
    vals.map((v, i) => `<button class="cb" data-tip="${label(days[i])} · ${nf(v)}번" aria-label="${label(days[i])} ${nf(v)}번"><i style="height:${v ? Math.max(2, v / max * 100) : 0}%"></i></button>`).join('')}</div><div class="cx" aria-hidden="true"><span>${label(days[0])}</span><span>${label(days[7])}</span><span>오늘</span></div><div class="ctip" hidden></div>`;
  $('#chartT').innerHTML = `<tr><th>날짜</th><th>콕콕</th></tr>` + days.map((d, i) => `<tr><td>${label(d)}</td><td>${nf(vals[i])}번</td></tr>`).reverse().join('');
  const fav = Object.entries(store.tc).map(([id, n]) => [TOYS.find(t => t.id === id), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $('#fav').innerHTML = fav.length ? fav.map(([t, n]) => `<li><a href="#${t.id}">${t.name}</a>${bar(n, fav[0][1])}<span>${nf(n)}번</span></li>`).join('') : '<li class="hint">아직 기록이 없어요. 아무 놀이나 만져보세요!</li>';
  $('#vol').value = Math.round(store.vol * 100); $('#volN').textContent = `${$('#vol').value}%`; $('#calm').checked = store.calm;
}
{
  const c = $('#chart');
  const show = e => {
    const b = e.target.closest?.('.cb'), tip = c.querySelector('.ctip'); if (!tip) return;
    tip.hidden = !b; if (!b) return;
    tip.textContent = b.dataset.tip; const r = b.getBoundingClientRect(), r0 = c.getBoundingClientRect();
    tip.style.left = clamp(r.left + r.width / 2 - r0.left, 60, r0.width - 60) + 'px';
  };
  for (const ev of ['pointerover', 'focusin', 'pointerdown']) c.addEventListener(ev, show);
  c.addEventListener('pointerleave', show); c.addEventListener('focusout', show);

  $('#vol').addEventListener('input', e => { store.vol = e.target.value / 100; $('#volN').textContent = `${e.target.value}%`; if (out) out.gain.value = 3.2 * store.vol; save(); });
  $('#vol').addEventListener('change', () => sfx.pop());
  $('#calm').addEventListener('change', e => { store.calm = e.target.checked; applyLook(); save(); });

  const say = t => { $('#bkMsg').textContent = t; };
  $('#bkSave').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'mallang-pro', v: 1, store, mine })], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `말랑뽁_백업_${dayKey()}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000); say('백업 파일을 만들었어요. 다른 기기에서 불러올 수 있어요.');
  });
  let pending = null;
  $('#bkFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; pending = null; $('#bkGo').hidden = true; if (!f) return;
    if (f.size > 10 * 1024 * 1024) return say('파일이 너무 커요.');
    try {
      const j = JSON.parse(await f.text());
      if (j?.app !== 'mallang-pro' || !isObj(j.store)) throw 0;
      pending = { store: cleanStore(j.store), mine: cleanMine(j.mine) };
      say(`콕콕 ${pending.store.n.toLocaleString()}번, 친구 ${pending.store.friends.length}명, 캐릭터 ${pending.mine.length}개가 든 백업이에요. 지금 기록은 이걸로 바뀌어요.`);
      $('#bkGo').hidden = false;
    } catch (err) { say('말랑뽁 백업 파일이 아니에요.'); }
  });
  const replaceAll = (s, m) => {
    const oldS = store, oldM = mine; store = s; mine = m;
    if (saveMine() && saveNow()) { location.hash = ''; location.reload(); return; }
    store = oldS; mine = oldM; saveMine(); saveNow(); say('저장 공간이 부족해서 바꾸지 못했어요. 기록은 그대로예요.');
  };
  $('#bkGo').addEventListener('click', () => { if (pending) replaceAll(pending.store, pending.mine); });
  let sure = 0;
  $('#wipe').addEventListener('click', e => {
    if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = '정말 모두 지울까요? 한 번 더'; setTimeout(() => { e.target.textContent = '기록 모두 지우기'; }, 4000); return; }
    replaceAll(cleanStore({ intro: 1 }), []);
  });
}
