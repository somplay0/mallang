/* ---------- 광고 설정 (Google 애드센스) ----------
   애드센스 승인을 받으면 아래 두 곳만 채우세요. 비어 있으면 광고는 하나도 안 나와요.
   - client: 애드센스 게시자 ID (예: 'ca-pub-1234567890123456')
   - slots: 애드센스 > 광고 > 광고 단위에서 만든 '디스플레이 광고'의 광고 단위 ID (숫자)
   광고는 놀이 화면과 전체화면에는 넣지 않아요 (손가락으로 만지다가 실수로 누르지 않게). */
window.MALLANG_ADS = {
  client: '',
  slots: {
    menuMid: '',    // 메인 메뉴: 놀이 목록 아래
    menuBottom: '', // 메인 메뉴: 친구 도감 아래
    recs: '',       // 놀이 화면: 맨 아래 '이것도 만져볼래요?' 아래
  },
};

(() => {
  const cfg = window.MALLANG_ADS;
  if (!/^ca-pub-\d{10,20}$/.test(cfg.client)) return; // 아직 설정 전
  const boxes = [...document.querySelectorAll('.ad[data-slot]')].filter(b => /^\d+$/.test(cfg.slots[b.dataset.slot] || ''));
  if (!boxes.length) return;
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + cfg.client;
  document.head.appendChild(s);
  const filled = new Set();
  // 보이는 광고 자리만 채워요 (숨은 화면의 자리는 그 화면이 열릴 때)
  const fill = () => {
    for (const b of boxes) {
      if (filled.has(b) || !b.offsetParent) continue;
      filled.add(b); b.classList.add('on');
      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle'; ins.style.display = 'block';
      ins.dataset.adClient = cfg.client; ins.dataset.adSlot = cfg.slots[b.dataset.slot];
      ins.dataset.adFormat = 'auto'; ins.dataset.fullWidthResponsive = 'true';
      b.appendChild(ins);
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
    }
  };
  // 자리를 잠깐 보이게 해서 위치를 확인한 다음 채워요
  for (const b of boxes) b.hidden = false;
  addEventListener('hashchange', () => setTimeout(fill, 50));
  if (document.readyState === 'complete') fill(); else addEventListener('load', fill);
})();
