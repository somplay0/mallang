/* ---------- 메뉴 자료, 화면 이동, 메인 루프 ---------- */
/* ---------- 메뉴 + 추천 ---------- */
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const face = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-8" cy="0" r="2.4" fill="#3b2a2f"/><circle cx="8" cy="0" r="2.4" fill="#3b2a2f"/><path d="M-2.6 6l2.6-3 2.6 3" stroke="#3b2a2f" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="-13" cy="5" rx="4" ry="2.3" fill="#ff7aa0" opacity=".45"/><ellipse cx="13" cy="5" rx="4" ry="2.3" fill="#ff7aa0" opacity=".45"/><path d="M-15 6.5l1.5-3M-12.5 6.5l1.5-3M11 6.5l1.5-3M13.5 6.5l1.5-3" stroke="#e0467a" stroke-width="1" stroke-linecap="round"/></g>`;
const TOY_ABOUT = {"bubble": "포장용 뽁뽁이를 손가락으로 하나씩 터뜨리는 놀이예요. 누를 때마다 높이가 조금씩 다른 뽁 소리가 나서 질리지 않아요. 전부 터뜨리면 축하와 함께 새 뽁뽁이가 깔려요.", "popit": "무지개색 실리콘 장난감 팝잇을 화면으로 옮겼어요. 동그란 버튼을 쏙쏙 눌러 들어가게 하고, 전부 누르면 판이 뒤집혀서 처음부터 다시 누를 수 있어요.", "jelly": "말랑한 젤리를 찌르고 당기는 놀이예요. 누른 자리가 쑥 들어갔다가 출렁출렁 돌아오고, 두 손가락으로 벌리면 납작하게 퍼져요. 맛을 바꾸면 색도 바뀌어요.", "balls": "통통 튀는 공을 던지고 받는 놀이예요. 화면을 누르면 공이 생기고, 잡아서 휙 던지면 벽에 부딪혀 통통 튀어요. 여러 손가락으로 공을 동시에 잡을 수 있어요.", "clicky": "딸깍거리는 스위치와 키보드 키, 커다란 버튼을 모아둔 놀이예요. 기계식 키보드처럼 또각또각 소리가 나고, 큰 버튼을 누르면 하트가 퐁퐁 튀어나와요.", "dial": "틱틱 돌아가는 다이얼이에요. 손잡이를 잡고 돌리면 눈금마다 틱 소리와 진동이 나고, 끝까지 돌리면 탁 걸리는 느낌이 나요.", "stamp": "종이에 도장을 쾅쾅 찍는 놀이예요. 모양과 색을 골라 원하는 곳에 찍고, 꾹 누르는 손맛을 느껴보세요.", "slime": "반짝이는 슬라임을 손가락으로 휘젓는 놀이예요. 진짜 슬라임처럼 천천히 흐르고, 지나간 자리는 느긋하게 다시 메워져요. 색마다 반짝이와 투명도가 달라요.", "zipper": "지퍼를 위아래로 열고 닫는 놀이예요. 이빨이 하나씩 맞물릴 때마다 지익 소리가 나고, 끝까지 열면 안에 숨어 있던 친구가 튀어나와요. 친구는 도감에 모여요.", "mallow": "말랑한 마시멜로를 양옆으로 쭈욱 늘리는 놀이예요. 한쪽 끝을 잡아당기거나 두 손가락으로 양쪽을 잡고 벌리면 가운데가 가늘어지며 늘어나요. 놓으면 통 하고 돌아와요.", "maker": "나만의 캐릭터를 그리는 그림판이에요. 펜과 채우기로 그리고, 밑그림 몸통과 얼굴 스티커로 쉽게 꾸밀 수 있어요. 저장한 캐릭터는 지퍼 친구와 통통 공으로 나타나요.", "merge": "동글동글한 친구를 상자에 떨어뜨려 같은 친구끼리 합치는 놀이예요. 병아리 둘이 만나면 찹쌀떡, 찹쌀떡 둘이 만나면 딸기가 돼요. 계속 합치면 황금말랑까지 만날 수 있어요.", "rush": "30초 동안 반짝이는 뽁뽁이를 재빨리 터뜨리는 놀이예요. 갈수록 빨라지고, 10번 연속으로 맞히면 덤으로 2점을 더 줘요. 끝나면 점수만큼 별도 받아요.", "piano": "말랑한 건반 여덟 개로 연주하는 놀이예요. 소리를 네 가지로 바꾸고, 내 연주를 녹음해 반복해서 틀어둔 채 그 위에 같이 연주할 수 있어요.", "breathe": "구슬이 커지고 작아지는 속도에 맞춰 천천히 숨 쉬는 놀이예요. 세 가지 빠르기 중에서 편한 걸 골라요.", "sand": "고운 모래를 손가락이나 갈퀴로 긁는 놀이예요. 긁은 자리에 홈이 파이고 양옆으로 모래가 쌓이며, 사각사각 모래 소리가 나요. 다 긁었으면 평평하게 다시 고를 수 있어요."};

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
  { id: 'slime', name: '슬라임', desc: '반질반질 쭈욱 늘어나요', c: '#ffd9ea',
    svg: '<path d="M14 40c0-18 18-26 46-26s46 8 46 26c0 12-6 16-8 26-1 8-6 8-7 0-2-8-6-6-8 2-2 10-9 10-10 0-1-6-6-6-9 0-2 6-8 6-9-2-1-6-6-6-10 0-4 8-12 6-12-4 0-8-9-12-9-22z" fill="#ff8fb1"/><ellipse cx="40" cy="26" rx="16" ry="5" fill="#fff" opacity=".6"/>' + dot(70, 34, 2, '#fff') + dot(52, 44, 1.6, '#ffe27a') + dot(84, 46, 2, '#fff') + dot(32, 46, 1.6, '#fff') },
  { id: 'zipper', name: '지퍼', desc: '지이익 열고 닫기', c: '#fff4c7',
    svg: '<path d="M0 0h60L60 90H0z" fill="#ffb3c9"/><path d="M120 0H60v90h60z" fill="#ffa9c2"/><path d="M38 0L60 52 82 0z" fill="#fff4c7"/>' + Array.from({ length: 12 }, (_, k) => { const y = 4 + k * 7.5, s = y < 52 ? (52 - y) * .42 : 0, side = k % 2 ? 1 : -1; return `<rect x="${side < 0 ? 52 - s : 56 + s}" y="${y - 2.5}" width="12" height="5" rx="2" fill="#f2cf5b"/>`; }).join('') + '<path d="M48 46h24l-3 16H51z" fill="#f6d77a"/><rect x="53" y="58" width="14" height="24" rx="6" fill="#ff6f9c"/>' },
  { id: 'sand', name: '모래 긁기', desc: '사각사각 홈 파기', c: '#f6ead6',
    svg: '<rect x="8" y="10" width="104" height="70" rx="14" fill="#e9cda0"/><path d="M20 30c20-14 40 14 60 0s22-6 26 0" stroke="#f6e5c6" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M20 30c20-14 40 14 60 0s22-6 26 0" stroke="#c19c64" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M20 31c20-14 40 14 60 0s22-6 26 0" stroke="#d4b27e" stroke-width="4" fill="none" stroke-linecap="round"/>' + [52, 60, 68].map(y => `<path d="M18 ${y}q44 -10 86 4" stroke="#f6e5c6" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M18 ${y}q44 -10 86 4" stroke="#c19c64" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('') },
  { id: 'mallow', name: '마시멜로', desc: '양옆으로 쭈욱 늘리기', c: '#e2f2ff',
    svg: '<ellipse cx="60" cy="74" rx="52" ry="8" fill="#fff"/><path d="M22 52c0-14 8-20 18-20 8 0 14 4 20 4s12-4 20-4c10 0 18 6 18 20s-8 20-18 20c-8 0-14-3-20-3s-12 3-20 3c-10 0-18-6-18-20z" fill="#fffdfb" stroke="#3b2a2f" stroke-width="3"/>' + face(60, 50, .9) + '<path d="M6 52h8M106 52h8M8 44l6 3M112 44l-6 3M8 60l6-3M112 60l-6-3" stroke="#ff8fb1" stroke-width="2.5" stroke-linecap="round"/>' },
  { id: 'maker', name: '나만의 캐릭터', desc: '그려서 놀이에 등장시키기', c: '#fff0d6',
    svg: '<rect x="18" y="10" width="62" height="70" rx="10" fill="#fff" stroke="#3b2a2f" stroke-width="3"/><path d="M49 66c-16 0-22-8-22-18 0-12 10-22 22-22s22 10 22 22c0 10-6 18-22 18z" fill="#ffd84d" stroke="#3b2a2f" stroke-width="3"/>' + face(49, 48, .75) + '<g transform="rotate(35 92 46)"><rect x="86" y="14" width="12" height="52" rx="5" fill="#8ccaff" stroke="#3b2a2f" stroke-width="3"/><path d="M86 66l6 12 6-12z" fill="#ffe1c4" stroke="#3b2a2f" stroke-width="3" stroke-linejoin="round"/></g>' },
  { id: 'merge', name: '친구 합치기', desc: '같은 친구를 모아 크게', c: '#fff0dc', isNew: true,
    svg: [[32, 62, 18, '#ffd84d'], [66, 66, 14, '#ff8f9f'], [90, 54, 22, '#9be08a'], [54, 34, 15, '#c9a0ff']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#3b2a2f" stroke-width="2.5"/>` + face(x, y - 1, r / 22)).join('') + '<path d="M14 18v66h92V18" fill="none" stroke="#e7b98f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' },
  { id: 'rush', name: '번쩍 뽁뽁', desc: '30초 순발력 대결', c: '#dfe6ff', isNew: true,
    svg: [[28, 28], [60, 28], [92, 28], [28, 62], [60, 62], [92, 62]].map(([x, y], i) => dot(x, y, 14, i === 1 ? '#ffd23d' : i === 3 || i === 5 ? '#ff8fb1' : '#c3cff5') + dot(x - 4, y - 5, 4, '#fffc')).join('') + '<path d="M60 4v6M44 12l4 4M76 12l-4 4" stroke="#f0a818" stroke-width="3" stroke-linecap="round"/>' },
  { id: 'piano', name: '말랑 건반', desc: '연주하고 녹음하기', c: '#e6f7ee', isNew: true,
    svg: ['#ff9db9', '#ffb488', '#ffdc7a', '#b9e58a', '#86dfc1', '#92ccff'].map((c, i) => `<rect x="${12 + i * 16.5}" y="${16 + i * 3}" width="13" height="${62 - i * 6}" rx="6" fill="${c}"/><circle cx="${18.5 + i * 16.5}" cy="${24 + i * 3}" r="2.4" fill="#fff"/>`).join('') },
  { id: 'breathe', name: '숨쉬기 구슬', desc: '천천히 쉬어가기', c: '#ece6ff', isNew: true,
    svg: dot(60, 45, 40, '#c8b6ff44') + dot(60, 45, 32, '#c8b6ff66') + dot(60, 45, 23, '#b7a2f7') + dot(52, 36, 4, '#fffa') + face(60, 45, .85) },
];
const CATS = { all: '전체', press: '꾹꾹', soft: '말랑', game: '점수', calm: '차분' };
const CAT_OF = { press: ['bubble', 'popit', 'clicky', 'dial', 'stamp', 'piano'], soft: ['jelly', 'slime', 'mallow', 'zipper', 'balls'], game: ['merge', 'rush', 'balls'], calm: ['breathe', 'sand', 'slime', 'maker', 'piano'] };
const tileHTML = t => `<a class="tile" href="#${t.id}"><span class="pic" style="--c:${t.c}">${t.isNew ? '<span class="tag">새로 나옴</span>' : ''}<svg viewBox="0 0 120 90" aria-hidden="true">${t.svg}</svg></span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small></a>`;

// 새로 나온 놀이를 앞에
TOYS.sort((a, b) => !!b.isNew - !!a.isNew);
let cat = 'all';
$('#filt').innerHTML = Object.entries(CATS).map(([k, n]) => `<button class="pick" data-c="${k}" aria-pressed="${k === cat}">${n}</button>`).join('');
const renderTiles = () => { $('#tiles').innerHTML = TOYS.filter(t => cat === 'all' || CAT_OF[cat].includes(t.id)).map(tileHTML).join(''); };
$('#filt').addEventListener('click', e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  cat = b.dataset.c; $$('#filt .pick').forEach(x => x.setAttribute('aria-pressed', x === b)); renderTiles(); sfx.click(true);
});
renderTiles();
document.addEventListener('pointerdown', e => { if (e.target.closest?.('.tile, .back, .nav a')) { sfx.popOut(); buzz(8); } });

/* ---------- 화면 이동 ---------- */
const VIEWS = { '': ['', renderHome], missions: ['오늘의 미션', renderMissions], dex: ['친구 도감', () => renderDex()], shop: ['꾸미기', renderShop], me: ['내 기록', renderMe] };
let homeY = 0, here = null;
function renderHome() {
  const d = rollDay(), ms = missionsOf(d.d), s = store.streak, done = ms.filter(m => missionVal(m) >= m.n).length, c = canClaim();
  $('#tdStreak').textContent = s.last === d.d ? `${s.n}일째 놀러 왔어요` : '오늘의 첫 콕콕을 해볼까요?';
  $('#tdMs').textContent = c ? `받을 수 있는 별이 있어요!` : `오늘의 미션 ${done}/3`;
  $('#tdDots').innerHTML = ms.map(m => `<i class="${missionVal(m) >= m.n ? 'on' : ''}"></i>`).join('');
}
function route() {
  const id = location.hash.slice(1), t = TOYS.find(x => x.id === id), v = t ? null : Object.hasOwn(VIEWS, id) ? id : '';
  if (here === '') homeY = route.y;
  if (curToy && curToy !== id) for (const f of onLeave) f();
  curToy = t ? t.id : null; here = v;
  document.body.classList.toggle('playing', !!t); document.body.classList.toggle('home', v === '');
  $('#play').hidden = !t;
  for (const k in VIEWS) $('#v-' + (k || 'home')).hidden = k !== v;
  for (const x of TOYS) $('#t-' + x.id).hidden = x !== t;
  $$('#nav a').forEach(a => { if (a.dataset.v === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (t) {
    if (!store.seen.includes(t.id)) store.seen.push(t.id);
    const d = rollDay(); if (!d.toys.includes(t.id)) d.toys.push(t.id);
    track('toys', d.toys.length, true);
    // 아직 안 해본 놀이를 먼저, 나머지는 섞어서
    const others = TOYS.filter(x => x !== t).sort(() => Math.random() - .5);
    others.sort((a, b) => store.seen.includes(a.id) - store.seen.includes(b.id));
    $('#recs').innerHTML = others.slice(0, 3).map(tileHTML).join('');
    const ab = $('#aboutToy'); ab.innerHTML = '<h3></h3><p></p>'; ab.querySelector('h3').textContent = `${t.name} 놀이는요`; ab.querySelector('p').textContent = TOY_ABOUT[t.id] || '';
  } else VIEWS[v][1]();
  document.title = t || v ? `${t ? t.name : VIEWS[v][0]} · 말랑뽁 놀이터` : '말랑뽁 놀이터';
  paintCoins();
  scrollTo({ top: v === '' ? homeY : 0, behavior: 'instant' });
}
// 홈에서 보던 자리를 기억해요 (화면이 바뀌기 직전 위치)
route.y = 0; addEventListener('scroll', () => { if (here === '' && !location.hash.slice(1)) route.y = scrollY; }, { passive: true });

function renderDex() {
  const found = store.friends;
  document.getElementById('dexN').textContent = `${found.length}/${ZCHARS.length}`;
  const box = document.getElementById('dexBox');
  box.innerHTML = ZCHARS.map((c, i) => `<div class="dx${found.includes(i) ? ' got' : ''}" style="--bg:${c.bg}"><canvas width="160" height="160"></canvas>${c.rare ? '<span class="tag rare">레어</span>' : ''}<b>${found.includes(i) ? esc(c.name) : '???'}</b></div>`).join('');
  box.querySelectorAll('canvas').forEach((cv, i) => {
    const x = cv.getContext('2d');
    if (found.includes(i)) ZCHARS[i].draw(x, 80, 88, 46, 'happy');
    else { // 실루엣만 살짝 보여줘요
      ZCHARS[i].draw(x, 80, 88, 46, 'none'); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#b9a5b1'; x.fillRect(0, 0, 160, 160);
      x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff'; x.font = '44px Jua, sans-serif'; x.textAlign = 'center'; x.fillText('?', 80, 104);
    }
  });
  $('#dexMine').innerHTML = mine.length ? mine.map(m => `<div class="dx got"><img alt="" src="${m.data}"><b>${esc(m.name)}</b></div>`).join('') : '<p class="hint">아직 없어요. 나만의 캐릭터에서 그리면 여기에 모여요.</p>';
}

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

/* 놀이를 만지는 동안 화면이 같이 움직이지 않게 (카카오톡 같은 앱 속 브라우저는 CSS만으로는 안 막혀요) */
{
  const PLAY = '.cv, .dw, .sheet, .pi, .paper, .cl, .rush, .piano';
  const onPlay = e => e.target instanceof Element && e.target.closest(PLAY);
  document.addEventListener('touchmove', e => { if (onPlay(e) && e.cancelable) e.preventDefault(); }, { passive: false });
  // 캔버스는 누르는 순간부터 막아요: 길게 누르기 메뉴, 두 번 탭 확대, 당겨서 새로고침도 같이 막혀요
  document.addEventListener('touchstart', e => { if (e.target instanceof Element && e.target.closest('.cv') && e.cancelable) e.preventDefault(); }, { passive: false });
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
  for (const f of loopers) f(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

addEventListener('hashchange', route);
route();
// 자정이 지난 뒤 돌아오면 새 미션으로
document.addEventListener('visibilitychange', () => { if (!document.hidden && curToy === null) route(); });

// 처음 오면: 진동 켜고 즐기라는 안내
{
  const intro = $('#intro');
  if (!store.intro) intro.hidden = false;
  $('#introOk').addEventListener('click', () => {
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
$('#dexGo').addEventListener('click', () => { location.hash = 'zipper'; });
// 한 번 열어두면 인터넷 없이도 열려요 (파일로 직접 열었을 때는 건너뛰어요)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
