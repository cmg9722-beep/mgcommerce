// 상점: 광고 없이 즐기기 · 도깨비 스킨 · 후원 꾸러미 (Google Play 일회성 상품, @capgo/native-purchases 8.9.6)
// 천기누설 구조 그대로: 지급 → 저장 → (소모품 없음). 상품 조회 실패해도 상점은 보이고 「지금은 구매할 수 없습니다」.
// 브라우저 시험: ?fakeiap=1 이면 모의 결제(바로 지급).
window.SHOP = (() => {
  const KEY = 'dokkaebi.iap.v1';
  const ITEMS = [
    { id: 'adfree', kind: 'adfree', price: '₩4,900', img: 'img/shop/adfree.png',
      ko: '광고 없이 즐기기', en: 'Play Without Ads',
      dko: '평생 판 사이 광고가 없고, 힌트·+20초를 광고 없이 바로 받아요.', den: 'No ads between levels, forever. Hints and +20s instantly, no ads.' },
    { id: 'skin_santa', kind: 'skin', price: '₩1,200', img: 'img/skins/skin_santa.png',
      ko: '산타 도깨비', en: 'Santa Kkaebi', dko: '빨간 모자를 쓴 겨울 도깨비', den: 'A winter kkaebi in a red hat.' },
    { id: 'skin_seonbi', kind: 'skin', price: '₩1,200', img: 'img/skins/skin_seonbi.png',
      ko: '선비 도깨비', en: 'Scholar Kkaebi', dko: '갓 쓰고 부채 든 점잖은 도깨비', den: 'A gentle kkaebi with a gat hat and fan.' },
    { id: 'skin_haenyeo', kind: 'skin', price: '₩1,200', img: 'img/skins/skin_haenyeo.png',
      ko: '해녀 도깨비', en: 'Diver Kkaebi', dko: '물안경 쓰고 테왁 든 바다 도깨비', den: 'A sea kkaebi with goggles and a float.' },
    { id: 'support', kind: 'bundle', price: '₩5,900', img: 'img/skins/skin_gold.png',
      ko: '후원 꾸러미', en: 'Supporter Pack', dko: '광고 없이 즐기기 + 후원자 전용 「금빛 도깨비」 스킨', den: 'Play Without Ads + supporter-only Golden Kkaebi skin.' },
  ];
  const SKIN_IMG = { base: 'img/kkaebi.png', skin_santa: 'img/skins/skin_santa.png', skin_seonbi: 'img/skins/skin_seonbi.png',
    skin_haenyeo: 'img/skins/skin_haenyeo.png', skin_gold: 'img/skins/skin_gold.png', skin_collector: 'img/skins/skin_collector.png' };
  const fake = /fakeiap=1/.test(location.search);
  let own = {}; try { own = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { own = {}; }
  const saveOwn = () => { try { localStorage.setItem(KEY, JSON.stringify(own)); } catch (e) {} };
  let enabled = fake, busy = false, toast = m => console.log(m), onChange = () => {};
  const item = id => ITEMS.find(i => i.id === id);
  const np = () => { try { const C = window.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.NativePurchases) || null; } catch (e) { return null; } };
  const ko = () => (document.documentElement.lang || 'ko') === 'ko';

  function hasAdFree() { return !!(own.adfree || own.support); }
  function owns(skin) { return skin === 'base' || !!own[skin] || (skin === 'skin_gold' && !!own.support) || (skin === 'skin_collector' && !!own.skin_collector); }
  function grant(id, quiet) {
    const it = item(id); if (!it) return;
    own[id] = true; if (id === 'support') own.skin_gold = true;
    saveOwn(); onChange();
    if (!quiet) toast((ko() ? '구매 완료 — ' : 'Purchased — ') + (ko() ? it.ko : it.en));
  }
  async function buy(id) {
    const it = item(id); if (!it) return;
    if (own[id]) return toast(ko() ? '이미 가지고 있어요' : 'Already owned');
    if (fake) return grant(id);
    const NP = np();
    if (!NP || !enabled || !it.live) return toast(ko() ? '지금은 구매할 수 없습니다' : 'Purchases are not available right now');
    if (busy) return; busy = true;
    try {
      const t = await NP.purchaseProduct({ productIdentifier: id, productType: 'inapp', isConsumable: false });
      if (!t || String(t.purchaseState) !== '1') return toast(ko() ? '결제 대기 중 — 끝나면 다음 실행 때 지급돼요' : 'Payment pending — granted on next launch');
      grant(id);
      const tok = t.purchaseToken || t.transactionId;
      if (tok && t.isAcknowledged === false) { try { await NP.acknowledgePurchase({ purchaseToken: tok }); } catch (e) {} }
    } catch (e) {
      const m = String((e && (e.message || e.code)) || e);
      if (!/cancel/i.test(m)) { console.warn('[IAP] 구매 실패', e); toast(ko() ? '구매를 완료하지 못했습니다' : 'Purchase failed'); }
    } finally { busy = false; }
  }
  async function restore(manual) {
    if (fake) { if (manual) toast(ko() ? '복원할 구매를 확인했어요' : 'Purchases checked'); return; }
    const NP = np(); if (!NP) { if (manual) toast(ko() ? '지금은 구매할 수 없습니다' : 'Purchases are not available right now'); return; }
    try {
      const pr = await NP.getPurchases({ productType: 'inapp' });
      let n = 0;
      for (const t of (pr && pr.purchases) || []) {
        if (String(t.purchaseState) !== '1' || !item(t.productIdentifier)) continue;
        if (!own[t.productIdentifier]) { grant(t.productIdentifier, true); n++; }
        const tok = t.purchaseToken || t.transactionId;
        if (tok && t.isAcknowledged === false) { try { await NP.acknowledgePurchase({ purchaseToken: tok }); } catch (e) {} }
      }
      if (manual) toast(n ? (ko() ? '구매 ' + n + '개를 복원했어요' : 'Restored ' + n) : (ko() ? '복원할 구매가 없어요' : 'Nothing to restore'));
    } catch (e) { if (manual) toast(ko() ? '복원하지 못했습니다' : 'Restore failed'); }
  }
  async function init(opts) {
    toast = opts.toast || toast; onChange = opts.onChange || onChange;
    if (fake) { ITEMS.forEach(i => { i.live = true; }); return; }
    const NP = np(); if (!NP) return;
    try {
      const sup = await NP.isBillingSupported(); if (!sup || !sup.isBillingSupported) return;
      const r = await NP.getProducts({ productIdentifiers: ITEMS.map(i => i.id), productType: 'inapp' });
      for (const p of (r && r.products) || []) { const it = item(p.identifier); if (it) { it.live = true; if (p.priceString) it.price = p.priceString; } }
      enabled = ITEMS.some(i => i.live);
      if (enabled) await restore(false);
      onChange();
    } catch (e) { console.warn('[IAP] 초기화 실패', e); }
  }
  return { ITEMS, SKIN_IMG, init, buy, restore, hasAdFree, owns, own: () => own, item, grantFree: id => { own[id] = true; saveOwn(); onChange(); } };
})();
