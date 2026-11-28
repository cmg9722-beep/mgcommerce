/* ════════════════════════════════════════
   261117 수익·잔존 공용 틀 (천기누설에서 먼저 넣고 같은 방식으로 6종 공통)
   CKB — 배너: cfg.want() 가 참인 화면(시작·결과)에서만 아래에 띄우고, 판 중엔 숨긴다.
         떠 있으면 <body> 에 ck-bnr-on, CSS 변수 --ck-bnr(배너 높이 px) — 각 게임 CSS 가 그만큼 아래를 비운다.
   CKN — 휴대폰 알림(기기 안 예약, 서버 없음): 다음 날부터 5일, 하루 한 번 + 게임별 추가 알림.
         첫 결과 화면에서 한 번만 우리 창으로 먼저 묻고 「알려주세요」를 눌러야 휴대폰 허락 창을 띄운다.
         앱을 열거나 내릴 때마다 다시 예약(5일 넘게 안 열면 알림도 끝난다)
════════════════════════════════════════ */
var CKB = (function () {
  var cfg = null, state = 'none', busy = false, retryAt = 0, lsn = false, extra = 0, lastH = 0;
  function plug() { try { var C = window.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob) || null; } catch (e) { return null; } }
  /* 안드로이드 15 이상에선 AdMob 플러그인이 배너를 내비게이션 바 높이만큼 더 올려 그 아래에 틈이 생긴다 — 그 높이(Ringer.bannerExtra)를 더해서 비운다 */
  function fetchExtra() {
    try { var C = window.Capacitor, R = C && C.Plugins && C.Plugins.Ringer; if (R && R.bannerExtra) R.bannerExtra().then(function (r) { extra = Math.max(0, +(r && r.dp) || 0); applyH(lastH); }).catch(function () {}); } catch (e) {}
  }
  function applyH(h) {
    lastH = h = Math.max(0, Math.round(+h || 0));
    var t = h > 0 ? h + Math.round(extra) : 0;
    try { document.documentElement.style.setProperty('--ck-bnr', t + 'px'); document.body.classList.toggle('ck-bnr-on', t > 0); } catch (e) {}
    /* 배너 아래 틈(내비게이션 바 위)으로 뒤 화면이 비치지 않게 검은 띠로 덮는다 */
    try {
      var f = document.getElementById('ck-bnr-fill');
      if (!f) { f = document.createElement('div'); f.id = 'ck-bnr-fill'; f.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:0;background:#000;z-index:2147482000;pointer-events:none'; document.body.appendChild(f); }
      f.style.height = (h > 0 ? Math.round(extra) : 0) + 'px';
    } catch (e) {}
  }
  async function sync() {
    if (!cfg || busy) return;
    var A = plug(); if (!A) return;
    var want = false;
    try { want = !document.hidden && !(cfg.noAds && cfg.noAds()) && !!cfg.want(); } catch (e) { want = false; }
    if (want === (state === 'shown')) return;
    if (want && state === 'none' && Date.now() < retryAt) return;
    busy = true;
    try {
      if (!lsn) {
        lsn = true;
        A.addListener('bannerAdSizeChanged', function (i) { applyH(state === 'shown' && i ? i.height : 0); });
        A.addListener('bannerAdFailedToLoad', function () { state = 'none'; retryAt = Date.now() + 60 * 1000; applyH(0); });
      }
      if (want) {
        if (state === 'none') {
          if (await cfg.ensureInit(A)) { state = 'shown'; await A.showBanner({ adId: cfg.unit, adSize: 'ADAPTIVE_BANNER', position: 'BOTTOM_CENTER', margin: 0 }); }
        } else { state = 'shown'; await A.resumeBanner(); }
      } else { state = 'hidden'; applyH(0); await A.hideBanner(); }
    } catch (e) { console.warn('[AdMob] 배너', e); if (want) { state = 'none'; retryAt = Date.now() + 60 * 1000; } }
    busy = false;
  }
  function setup(c) {
    cfg = c;
    fetchExtra(); window.addEventListener('resize', fetchExtra);
    var go = function () { setTimeout(function () { setInterval(function () { try { sync(); } catch (e) {} try { if (cfg.tick) cfg.tick(); } catch (e) {} }, 700); }, 3000); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  return { setup: setup, sync: sync, state: function () { return state; } };
})();

var CKN = (function () {
  var cfg = null, seenAt = 0;
  function plug() { try { var C = window.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.LocalNotifications) || null; } catch (e) { return null; } }
  function st() { try { return JSON.parse(localStorage.getItem(cfg.key)) || {}; } catch (e) { return {}; } }
  function sv(o) { try { localStorage.setItem(cfg.key, JSON.stringify(o)); } catch (e) {} }
  function toast(m) {
    if (cfg.toast) { try { cfg.toast(m); return; } catch (e) {} }
    var t = document.createElement('div');
    t.textContent = m;
    t.style.cssText = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:2147483000;max-width:86vw;padding:12px 18px;border-radius:12px;background:rgba(20,22,30,.94);color:#fff;font-size:14px;line-height:1.4;text-align:center;pointer-events:none;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }
  async function resched() {
    var P = plug(); if (!P || !cfg) return;
    var o = st();
    try {
      var pend = await P.getPending();
      var old = ((pend && pend.notifications) || []).map(function (n) { return { id: n.id }; });
      if (old.length) await P.cancel({ notifications: old });
      if (!o.on) return;
      var perm = await P.checkPermissions(); if (!perm || perm.display !== 'granted') return;
      var list = [], now = new Date();
      for (var k = 1; k <= 5; k++) {
        var at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, cfg.hour, cfg.min || 0, 0);
        var t = cfg.daily(at, k);
        if (t) list.push({ id: 100 + k, title: t.title, body: t.body, schedule: { at: at, allowWhileIdle: true }, isExactNotification: false });
      }
      var ex = cfg.extra ? (cfg.extra() || []) : [];
      ex.forEach(function (x, i) { if (x && x.at && x.at - Date.now() > 10 * 60 * 1000) list.push({ id: 200 + i, title: x.title, body: x.body, schedule: { at: x.at, allowWhileIdle: true }, isExactNotification: false }); });
      if (list.length) await P.schedule({ notifications: list });
    } catch (e) { console.warn('[알림] 예약 실패', e); }
  }
  function tick(onResult) {
    if (!cfg || !plug()) return;
    var o = st(); if (o.asked) return;
    if (!onResult || document.getElementById('ck-noti-ask')) { seenAt = 0; return; }
    if (!seenAt) { seenAt = Date.now(); return; }
    if (Date.now() - seenAt < 1500) return;
    o.asked = true; sv(o);
    var a = cfg.ask(), d = document.createElement('div');
    d.id = 'ck-noti-ask';
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:24px;touch-action:auto;pointer-events:auto';
    d.innerHTML = '<div style="max-width:320px;width:100%;background:' + (cfg.bg || '#1b1e27') + ';border:1.5px solid ' + (cfg.accent || '#f5c542') + ';border-radius:16px;padding:22px 18px;text-align:center;color:#f4f4f6;font-family:inherit;box-shadow:0 0 24px rgba(0,0,0,.5)">'
      + '<div style="font-size:30px;margin-bottom:6px">🔔</div>'
      + '<div style="font-size:18px;font-weight:400;color:' + (cfg.accent || '#f5c542') + ';margin-bottom:8px">' + a.title + '</div>'
      + '<div style="font-size:14px;line-height:1.55;margin-bottom:16px">' + a.body + '</div>'
      + '<button id="ck-noti-yes" style="display:block;width:100%;min-height:46px;margin-bottom:8px;border:0;border-radius:12px;background:' + (cfg.accent || '#f5c542') + ';color:#111;font-size:16px;font-weight:400;font-family:inherit">' + a.yes + '</button>'
      + '<button id="ck-noti-no" style="display:block;width:100%;min-height:42px;border:1px solid rgba(255,255,255,.25);border-radius:12px;background:transparent;color:#ddd;font-size:14px;font-family:inherit">' + a.no + '</button></div>';
    document.body.appendChild(d);
    document.getElementById('ck-noti-yes').onclick = function (e) { e.stopPropagation(); d.remove(); turnOn(false); };
    document.getElementById('ck-noti-no').onclick = function (e) { e.stopPropagation(); d.remove(); };
  }
  async function turnOn(fromMenu) {
    var P = plug(); if (!P) return;
    var o = st(); o.asked = true;
    try {
      var r = await P.checkPermissions();
      if (!r || r.display !== 'granted') r = await P.requestPermissions();
      o.on = !!(r && r.display === 'granted');
    } catch (e) { o.on = false; }
    sv(o);
    try { if (cfg.onChange) cfg.onChange(o.on); } catch (e) {}
    var m = cfg.msg();
    if (o.on) { toast(m.on); resched(); }
    else if (fromMenu) toast(m.denied);
  }
  function toggle() {
    var o = st();
    if (o.on) { o.on = false; o.asked = true; sv(o); try { if (cfg.onChange) cfg.onChange(false); } catch (e) {} resched(); toast(cfg.msg().off); }
    else turnOn(true);
  }
  function setup(c) {
    cfg = c;
    document.addEventListener('visibilitychange', function () { if (document.hidden) resched(); });
    var go = function () { setTimeout(resched, 4000); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
  return { setup: setup, resched: resched, tick: tick, toggle: toggle, isOn: function () { return !!(cfg && st().on); }, available: function () { return !!plug(); } };
})();
