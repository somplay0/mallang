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
    track('draw'); celebrate(`${name} 완성! 지퍼를 열면 만날 수 있어요`);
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
