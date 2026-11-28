// 광고: 앱(Capacitor)에서는 AdMob(@capacitor-community/admob 8), 브라우저에서는 ?fakeads=1 일 때 모의 광고.
// 동글분식 adBoot/prepR/showRewarded 구조 이식. UMP 동의(필요 지역만), canRequestAds 일 때만 요청.
// 실제 AdMob ID(11/08 발급). 웹 미리보기는 ?fakeads=1 모의 광고.
window.ADS = (() => {
  const ID = { rewarded: '', interstitial: '' };
  const fake = /fakeads=1/.test(location.search);
  const S = { init: false, can: false, rReady: false, iReady: false, busy: false, earned: false, done: null, idone: null, privacyReq: false };
  const plugin = () => { try { const C = window.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob) || null; } catch (e) { return null; } };
  const hold = on => { try { on ? SND.pauseAll() : SND.resumeAll(); } catch (e) {} };   // 광고 중 게임 소리 정지 → 닫히면 재개(천기누설 BGM 겹침 사고 방지)
  function mock(label, cb) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;background:#000c;color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;z-index:99';
    d.textContent = '[테스트 광고] ' + label; document.body.appendChild(d);
    hold(true); setTimeout(() => { d.remove(); hold(false); cb && cb(); }, 1200);
  }
  async function boot() {
    const A = plugin(); if (!A) return;
    try { await A.initialize({ tagForChildDirectedTreatment: false }); S.init = true; } catch (e) { return; }
    try {
      let info = await A.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === 'REQUIRED') info = await A.showConsentForm();
      S.can = info.canRequestAds !== false; S.privacyReq = info.privacyOptionsRequirementStatus === 'REQUIRED';
    } catch (e) { S.can = true; }
    if (!S.can) return;
    try {
      await A.addListener('onRewardedVideoAdLoaded', () => { S.rReady = true; });
      await A.addListener('onRewardedVideoAdFailedToLoad', () => { S.rReady = false; setTimeout(prepR, 30000); });
      await A.addListener('onRewardedVideoAdReward', () => { S.earned = true; });
      await A.addListener('onRewardedVideoAdDismissed', () => rDone());
      await A.addListener('onRewardedVideoAdFailedToShow', () => { S.earned = false; rDone(); });
      await A.addListener('interstitialAdLoaded', () => { S.iReady = true; });
      await A.addListener('interstitialAdFailedToLoad', () => { S.iReady = false; setTimeout(prepI, 30000); });
      await A.addListener('interstitialAdDismissed', () => { iDone(); prepI(); });
      await A.addListener('interstitialAdFailedToShow', () => { iDone(); prepI(); });
    } catch (e) {}
    prepR(); prepI();
  }
  async function prepR() { const A = plugin(); if (!A || !S.can || S.rReady) return; try { await A.prepareRewardVideoAd({ adId: ID.rewarded }); } catch (e) { S.rReady = false; } }
  async function prepI() { const A = plugin(); if (!A || !S.can || S.iReady) return; try { await A.prepareInterstitial({ adId: ID.interstitial }); } catch (e) { S.iReady = false; } }
  function rDone() { const f = S.done; S.done = null; S.busy = false; S.rReady = false; hold(false); prepR(); if (f) f(S.earned); }
  function iDone() { S.busy = false; hold(false); const f = S.idone; S.idone = null; if (f) f(); }
  setTimeout(() => { boot(); }, 1500);
  return {
    // 보상형: 보상을 받았을 때만 cb. 광고 준비가 안 됐으면(오프라인 등) 막지 않고 그냥 준다.
    rewarded(cb) {
      if (window.SHOP && SHOP.hasAdFree()) return cb();   // 광고 없이 즐기기: 보상 바로
      if (fake) return mock('rewarded', cb);
      const A = plugin(); if (!A || !S.can || !S.rReady || S.busy) return cb();
      S.busy = true; S.earned = false; S.done = ok => { if (ok) cb(); }; hold(true);
      A.showRewardVideoAd().catch(() => { S.earned = false; rDone(); });
    },
    // 전면: 준비 안 됐으면 바로 진행
    interstitial(cb) {
      if (window.SHOP && SHOP.hasAdFree()) return cb();   // 판 사이 광고 없음
      if (fake) return mock('interstitial', cb);
      const A = plugin(); if (!A || !S.can || !S.iReady || S.busy) return cb();
      S.busy = true; S.iReady = false; S.idone = cb; hold(true);
      A.showInterstitial().catch(() => { iDone(); prepI(); });
    },
    // 보상형 광고를 실제로 보여 줄 수 있는지(광고 제거 구매자는 광고 없이 바로 보상이므로 true)
    canReward() { if (window.SHOP && SHOP.hasAdFree()) return true; if (fake) return true; const A = plugin(); return !!(A && S.can && S.rReady && !S.busy); },
    privacy() { const A = plugin(); if (A) A.showPrivacyOptionsForm().catch(() => {}); },
    get state() { return Object.assign({}, S); },
  };
})();
