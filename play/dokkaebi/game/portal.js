// 웹 포털판: 광고·결제·외부 링크·알림 없음, 처음엔 영어
window.PORTAL = true;
(function () {
  try { const k = 'sd6_save_v1', s = JSON.parse(localStorage.getItem(k) || '{}'); if (!s.lang) { s.lang = 'en'; localStorage.setItem(k, JSON.stringify(s)); } } catch (e) {}
  // 외부로 나가는 링크 전부 막기
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="http"]'); if (a) e.preventDefault(); }, true);
})();
