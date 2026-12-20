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
  { name: '판다', bg: '#e6f5e4', dot: '#cbe8c8', ink: '#5b8a55', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) zEll(ctx, x + s * r * .72, y - r * .62, r * .3, r * .3, '#4a3d44');
    zEll(ctx, x, y + r * .1, r, r * .88, '#fff');
    for (const s of [-1, 1]) zEll(ctx, x + s * r * .4, y + r * .02, r * .22, r * .27, '#cfc4ca', s * .5, false);
    emoFace(ctx, x, y + r * .02, r, e, { ex: .38 }); } },
  { name: '펭귄', bg: '#e0f0ff', dot: '#c2dffb', ink: '#3f6fb5', draw(ctx, x, y, r, e) {
    for (const s of [-1, 1]) zEll(ctx, x + s * r * .95, y + r * .35, r * .16, r * .4, '#5d7fb8', -s * .5);
    zEll(ctx, x, y + r * .08, r * .98, r * .94, '#6f95d2'); zEll(ctx, x, y + r * .24, r * .74, r * .7, '#fff', 0, false);
    emoFace(ctx, x, y + r * .04, r, e);
    if (e !== 'none') { ctx.fillStyle = '#ffb03c'; ctx.beginPath(); ctx.moveTo(x - r * .12, y + r * .16); ctx.lineTo(x + r * .12, y + r * .16); ctx.lineTo(x, y + r * .3); ctx.closePath(); ctx.fill(); inkLine(ctx, r * .5); } } },
  { name: '문어', bg: '#ffe9e4', dot: '#ffd1c7', ink: '#d9583f', draw(ctx, x, y, r, e) {
    for (const k of [-1.5, -.5, .5, 1.5]) zEll(ctx, x + k * r * .5, y + r * .78, r * .24, r * .26, '#ff8f78');
    zEll(ctx, x, y - r * .02, r * .98, r * .88, '#ff8f78'); zEll(ctx, x - r * .42, y - r * .5, r * .17, r * .09, 'rgba(255,255,255,.7)', -.5, false);
    emoFace(ctx, x, y + r * .05, r, e); } },
  { name: '딸기', bg: '#fff0f3', dot: '#ffd5de', ink: '#d8385f', draw(ctx, x, y, r, e) {
    ctx.fillStyle = '#ff6b86'; ctx.beginPath(); ctx.moveTo(x, y + r * 1.02); ctx.bezierCurveTo(x - r * .7, y + r * .85, x - r * 1.2, y - r * .1, x - r * .85, y - r * .55); ctx.quadraticCurveTo(x, y - r * .95, x + r * .85, y - r * .55); ctx.bezierCurveTo(x + r * 1.2, y - r * .1, x + r * .7, y + r * .85, x, y + r * 1.02); ctx.fill(); inkLine(ctx, r);
    for (const [a, b] of [[-.65, -.25], [.65, -.25], [-.5, .5], [.5, .5], [0, .72]]) zEll(ctx, x + a * r, y + b * r, r * .04, r * .065, '#ffe9a6', 0, false);
    for (const k of [-1, 0, 1]) zEll(ctx, x + k * r * .34, y - r * .74, r * .27, r * .14, '#7fce6e', k * .45);
    emoFace(ctx, x, y, r, e); } },
  { name: '구름', bg: '#e8f3ff', dot: '#cfe4fb', ink: '#5a86c4', draw(ctx, x, y, r, e) {
    const p = new Path2D(); for (const [a, b, c] of [[-.62, .2, .46], [.62, .2, .46], [-.28, -.28, .5], [.32, -.24, .46], [0, .28, .56]]) { p.moveTo(x + (a + c) * r, y + b * r); p.arc(x + a * r, y + b * r, c * r, 0, Math.PI * 2); }
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(4.4, r * .12); ctx.stroke(p); ctx.fillStyle = '#fff'; ctx.fill(p); emoFace(ctx, x, y + r * .08, r, e); } },
  { name: '식빵', bg: '#fff6df', dot: '#fbe4ae', ink: '#b57a35', draw(ctx, x, y, r, e) {
    const b = (k, col, line) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - r * .8 * k, y + r * .9 * k); ctx.lineTo(x - r * .8 * k, y - r * .05 * k); ctx.bezierCurveTo(x - r * 1.35 * k, y - r * .95 * k, x + r * 1.35 * k, y - r * .95 * k, x + r * .8 * k, y - r * .05 * k); ctx.lineTo(x + r * .8 * k, y + r * .9 * k); ctx.closePath(); ctx.fill(); if (line) inkLine(ctx, r); };
    b(1, '#e0a45c', true); b(.83, '#fff0cf', false); emoFace(ctx, x, y + r * .15, r * .95, e); } },
  { name: '유니콘', rare: true, bg: '#f6ecff', dot: '#e5d0ff', ink: '#9a63d8', draw(ctx, x, y, r, e) {
    for (const [a, b, c] of [[-.72, -.45, '#ffb3d1'], [-.92, -.05, '#c3a6ff'], [-.9, .38, '#8ccaff']]) zEll(ctx, x + a * r, y + b * r, r * .32, r * .28, c);
    for (const s of [-1, 1]) zTri(ctx, [x + s * r * .8, y - r * .4, x + s * r * .85, y - r * .95, x + s * r * .68, y - r * 1.0, x + s * r * .35, y - r * .68], '#fff', r);
    zTri(ctx, [x - r * .17, y - r * .65, x - r * .06, y - r * 1.2, x, y - r * 1.35, x + r * .17, y - r * .65], '#ffd84d', r);
    zEll(ctx, x, y + r * .12, r * .95, r * .85, '#fff'); emoFace(ctx, x, y + r * .05, r, e); } },
  { name: '황금말랑', rare: true, bg: '#fff8d8', dot: '#ffe795', ink: '#c08a08', draw(ctx, x, y, r, e) {
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#fff3a8'); g.addColorStop(.5, '#ffd23d'); g.addColorStop(1, '#f0a818');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - r, y + r * .55); ctx.bezierCurveTo(x - r * 1.05, y - r * .9, x + r * 1.05, y - r * .9, x + r, y + r * .55); ctx.quadraticCurveTo(x, y + r * .95, x - r, y + r * .55); ctx.fill(); inkLine(ctx, r);
    zEll(ctx, x - r * .45, y - r * .35, r * .18, r * .08, 'rgba(255,255,255,.9)', -.5, false);
    for (const [a, b, c] of [[-.9, -.75, .16], [.9, -.6, .2], [.55, -.98, .12]]) { ctx.save(); ctx.translate(x + a * r, y + b * r); ctx.scale(c * r / 50, c * r / 50); ctx.translate(-50, -50); ctx.fillStyle = '#ffd84d'; ctx.fill(P2.star); ctx.restore(); }
    emoFace(ctx, x, y + r * .08, r, e); } },
];

/* ---------- 나만의 캐릭터 (그림판) ---------- */
const MK_SIZE = 512, MK_MAX = 6, MK_KEY = 'mallang-pro-mine';
// 그림 데이터는 PNG data URL만 받아요 (백업 파일에 이상한 게 섞여 있어도 화면에 들어가지 않게)
const cleanMine = a => (Array.isArray(a) ? a : []).filter(m => isObj(m) && typeof m.id === 'string' && /^\w{1,20}$/.test(m.id) && typeof m.data === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(m.data)).slice(0, MK_MAX).map(m => ({ id: m.id, name: String(m.name || '내 친구').slice(0, 8), data: m.data }));
let mine = cleanMine(readKey(MK_KEY) || readKey('mallang-mine'));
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
