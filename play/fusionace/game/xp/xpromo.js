/* 261205 앰지커머스 교차 홍보(공용) — 천기누설 19.6 과 같은 모양.
   사용법: <script src="xp/xpromo.js" data-self="dokkaebi"></script>  (아이콘은 같은 폴더 xp_*.png)
   - XP.button()  : 결과 화면에 넣을 작은 단추 요소를 돌려준다(아이콘 5개 + 「앰지커머스의 다른 게임 ▸」)
   - XP.mount(el) : el 안에 단추를 붙인다
   - XP.open()/XP.close() : 아래에서 올라오는 창(✕·바깥 탭으로 닫힘)
   언어: <html lang> 또는 localStorage 값이 ko 로 시작하면 한국어, 아니면 영어. 링크는 Play 스토어(referrer utm_source=<self>_xpromo),
   앱(Capacitor) 안에서는 market:// 로 열고 1.5초 안에 앱이 가려지지 않으면 https 로 연다. 광고·결제와 무관. */
(function () {
  if (window.XP) return;
  var cur = document.currentScript;
  var SELF = (cur && cur.getAttribute('data-self')) || '';
  var BASE = cur && cur.src ? cur.src.replace(/[^\/]*$/, '') : 'xp/';
  var GAMES = [
    ['cheonki', '천기누설', 'Cheonki', '사주·오행 매치3 퍼즐 RPG · 한국 요괴 봉인', 'Korean myth match-3 RPG · seal Gumiho & yokai'],
    ['jeongsi', '정시 퇴근', 'On-Time Departure', '부장님·인턴 사이를 뚫고 정시에 퇴근하기', 'Dash past managers and interns to leave work on time'],
    ['fusionace', 'FUSION ACE', 'FUSION ACE', '보스를 잡을 때마다 전투기가 합체 · 비행기 슈팅', "Your fighter fuses with every boss you beat · shoot 'em up"],
    ['dokkaebi', '도깨비 여행', 'Dokkaebi Journey', '도깨비가 숨긴 차이점 5곳 찾기 · 틀린그림찾기', 'Find 5 differences the Dokkaebi hid · spot the difference'],
    ['robotssireum', '로봇씨름', 'Robot Ssireum', '로봇끼리 맞붙는 한판 씨름 대결', 'Robots clash in Korean ssireum wrestling bouts'],
    ['donggeul', '동글분식', 'Donggeul Snack Shop', '같은 음식을 합치면 더 큰 요리로 · 한식 합치기 퍼즐', 'Merge matching foods into bigger dishes · Korean food puzzle']
  ].filter(function (g) { return g[0] !== SELF; });
  function ko() {
    var l = (document.documentElement.getAttribute('lang') || '').toLowerCase();
    if (l) return l.indexOf('ko') === 0;
    return (navigator.language || '').toLowerCase().indexOf('ko') === 0;
  }
  var css = '.xp-btn{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);color:inherit;font-size:12px;border-radius:999px;padding:7px 14px 7px 8px;display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-family:inherit;line-height:1.2}' +
    '.xp-mini{display:inline-flex}.xp-mini img{width:20px;height:20px;border-radius:5px;margin-left:-5px;box-shadow:0 0 0 1.5px rgba(0,0,0,.45)}.xp-mini img:first-child{margin-left:0}' +
    '#xp-sheet{position:fixed;inset:0;z-index:2147483000;background:rgba(6,4,16,.62);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
    '#xp-sheet .xp-card{width:min(420px,100%);background:#1b1633;border:1px solid rgba(167,139,250,.35);border-bottom:none;border-radius:18px 18px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom));max-height:80vh;overflow:auto;box-sizing:border-box}' +
    '#xp-sheet .xp-head{display:flex;align-items:center;justify-content:space-between;color:#e9e4ff;font-weight:800;font-size:15px;margin:0 2px 8px}' +
    '#xp-sheet .xp-x{background:none;border:none;color:#a5a0c8;font-size:22px;line-height:1;padding:6px 10px;cursor:pointer}' +
    '#xp-sheet a{display:flex;align-items:center;gap:12px;padding:10px 6px;border-top:1px solid rgba(255,255,255,.07);text-decoration:none;color:#e9e4ff}' +
    '#xp-sheet a img{width:48px;height:48px;border-radius:12px;flex:none}' +
    '#xp-sheet .xp-t{display:flex;flex-direction:column;min-width:0;text-align:left}#xp-sheet .xp-t b{font-size:14px}#xp-sheet .xp-t span{font-size:12px;color:#a5a0c8;margin-top:2px}' +
    '#xp-sheet .xp-go{margin-left:auto;flex:none;font-size:11px;color:#fcd34d;border:1px solid rgba(252,211,77,.45);border-radius:999px;padding:4px 9px;white-space:nowrap}';
  var st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st);
  function url(id) { return 'https://play.google.com/store/apps/details?id=com.mgcommerce.' + id + '&referrer=utm_source%3D' + (SELF || 'mg') + '_xpromo%26utm_medium%3Dcross_promo'; }
  function native() { var C = window.Capacitor; return !!(C && C.isNativePlatform && C.isNativePlatform()); }
  function go(href) {
    if (!native()) { window.open(href, '_blank', 'noopener'); return; }
    var q = href.split('?')[1] || '', gone = false;
    var on = function () { if (document.hidden) gone = true; };
    document.addEventListener('visibilitychange', on);
    try { location.href = 'market://details?' + q; } catch (e) {}
    setTimeout(function () { document.removeEventListener('visibilitychange', on); if (!gone && !document.hidden) location.href = href; }, 1500);
  }
  function close() { var e = document.getElementById('xp-sheet'); if (e) e.remove(); }
  function open() {
    close(); var K = ko();
    var card = document.createElement('div'); card.className = 'xp-card'; card.setAttribute('translate', 'no');
    card.addEventListener('click', function (e) { e.stopPropagation(); });
    var h = '<div class="xp-head"><span>' + (K ? '앰지커머스의 다른 게임' : 'More games from MG Commerce') + '</span><button type="button" class="xp-x" aria-label="' + (K ? '닫기' : 'Close') + '">✕</button></div>';
    GAMES.forEach(function (g) {
      h += '<a href="' + url(g[0]) + '" data-xp="' + g[0] + '"><img src="' + BASE + 'xp_' + g[0] + '.png" alt=""><span class="xp-t"><b>' + (K ? g[1] : g[2]) + '</b><span>' + (K ? g[3] : g[4]) + '</span></span><span class="xp-go">' + (K ? 'Play 스토어에서 보기' : 'View on Google Play') + '</span></a>';
    });
    card.innerHTML = h;
    card.querySelector('.xp-x').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    card.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); go(a.href); }); });
    var d = document.createElement('div'); d.id = 'xp-sheet'; d.appendChild(card);
    d.addEventListener('click', close);
    ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup'].forEach(function (t) { d.addEventListener(t, function (e) { e.stopPropagation(); }); });
    document.body.appendChild(d);
  }
  function button() {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'xp-btn'; b.setAttribute('translate', 'no');
    var m = '<span class="xp-mini">'; GAMES.slice(0, 5).forEach(function (g) { m += '<img src="' + BASE + 'xp_' + g[0] + '.png" alt="">'; }); m += '</span>';
    b.innerHTML = m + '<span class="xp-lbl"></span> ▸';
    var paint = function () { b.querySelector('.xp-lbl').textContent = ko() ? '앰지커머스의 다른 게임' : 'More games from MG Commerce'; };
    paint(); b.addEventListener('pointerenter', paint);
    b.addEventListener('click', function (e) { e.stopPropagation(); paint(); open(); });
    return b;
  }
  function mount(el) { if (!el || el.querySelector('.xp-btn')) return; var w = document.createElement('div'); w.className = 'xp-wrap'; w.style.cssText = 'margin-top:10px;text-align:center'; w.appendChild(button()); el.appendChild(w); }
  window.XP = { open: open, close: close, button: button, mount: mount, games: GAMES };
})();
