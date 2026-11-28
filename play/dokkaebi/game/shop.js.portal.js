window.SHOP = { ITEMS: [], SKIN_IMG: { base: 'img/kkaebi.png', skin_collector: 'img/skins/skin_collector.png' },
  init() {}, buy() {}, restore() {}, hasAdFree: () => true,
  owns: s => s === 'base' || (s === 'skin_collector' && !!(window.__col)), own: () => ({}), item: () => null,
  grantFree: id => { if (id === 'skin_collector') window.__col = 1; } };
