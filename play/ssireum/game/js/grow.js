/* ═════════════ 로봇 키우기·등급·로봇 상자 (페이블 설계 11/01, 3단계_성장설계_페이블.md) ═════════════
   핵심 목표: 내 로봇을 끝까지 키움 → 더 높은 등급 로봇을 얻어 갈아탐(물려주기) → 더 높이 키움.
   원칙: 승패는 타이밍이 더 크게 좌우한다(같은 실력이면 일반 Lv1 vs 전설 Lv12 ≈ 62%).
   재료(엽전·부품)와 로봇 상자는 경기 보상으로만 얻는다 — 돈·광고로 팔지 않는다(기획서 21장). */
const TIERS = ["common", "uncommon", "rare", "legend"];
const TIER_INFO = {
  common:   { base: 12, cap: 5,  col: "#8d99a6", light: "#ffffff", dup: [40, 5],   craft: [60, 300] },
  uncommon: { base: 15, cap: 7,  col: "#3d7be0", light: "#5aa0ff", dup: [80, 10],  craft: [120, 600] },
  rare:     { base: 18, cap: 9,  col: "#9b59ff", light: "#b98bff", dup: [200, 25], craft: [250, 1500] },
  legend:   { base: 22, cap: 12, col: "#e8a317", light: "#ffd54a", dup: [500, 60], craft: [500, 4000] },
};
const ROBOT_TIER = {
  kkang: "common", bawi: "common", beongae: "common", sot: "common", jebi: "common", hwangso: "common", toaster: "common", can: "common", pot: "common", mailbox: "common",
  nureong: "uncommon", kettle: "uncommon", lunch: "uncommon", radio: "uncommon", phone: "uncommon",
  jang: "rare", kkachi: "rare", paeng: "rare", horong: "rare", hahoe: "rare", dal: "rare",
  jige: "common", jeolgu: "common", dadeum: "common", gamasot: "uncommon", maetdol: "uncommon", jangdok: "uncommon", hoe: "uncommon",
  mulle: "rare", yeot: "rare", notdae: "rare", haetae: "legend", geobuk: "legend",
};
function tierOf(id) { return ROBOT_TIER[id] || "common"; }
/* 능력치 6개: 힘·체력·스피드·콤보·기술·기운(각 0~10). 로봇 성격에 따라 점수를 나눈다 */
const STATS = ["pow", "hp", "spd", "combo", "tech", "ki"];
const STAT_W = {   // 성격 가중치(합이 클 필요 없음, 비율만 씀)
  kkang: [2, 2, 3, 2, 2, 2], bawi: [3, 4, 1, 1, 1, 2], beongae: [2, 1, 4, 2, 2, 2], sot: [3, 3, 1, 1, 2, 2], jebi: [1, 1, 4, 3, 2, 2], hwangso: [4, 3, 1, 2, 1, 2],
  toaster: [2, 1, 2, 3, 2, 3], can: [2, 2, 2, 2, 2, 2], pot: [3, 3, 1, 2, 1, 2], mailbox: [2, 2, 2, 2, 3, 2],
  nureong: [3, 2, 2, 2, 2, 2], kettle: [2, 3, 1, 2, 2, 3], lunch: [2, 2, 2, 3, 2, 2], radio: [1, 2, 2, 2, 4, 2], phone: [1, 2, 2, 3, 3, 2],
  jige: [3, 3, 1, 2, 1, 2], jeolgu: [4, 3, 1, 1, 1, 2], dadeum: [2, 1, 3, 3, 2, 2], gamasot: [4, 4, 1, 1, 1, 2], maetdol: [3, 3, 1, 3, 1, 2],
  jangdok: [2, 4, 1, 2, 2, 3], hoe: [2, 1, 4, 2, 3, 2], mulle: [2, 2, 2, 3, 2, 3], yeot: [2, 1, 3, 2, 4, 2], notdae: [2, 3, 2, 2, 2, 3],
  haetae: [4, 4, 2, 2, 3, 3], geobuk: [3, 5, 1, 2, 3, 3],
  jang: [3, 4, 2, 2, 2, 2], kkachi: [2, 1, 3, 2, 3, 3], paeng: [2, 3, 2, 2, 2, 3], horong: [2, 2, 2, 2, 3, 3], hahoe: [2, 2, 2, 3, 3, 3], dal: [2, 2, 3, 2, 2, 3],
};
/* 로봇마다 한 판에 한 번 나오는 특별 능력(필살 종류에 맞춰) */
const SPECIAL_OF_SIG = { boost: "firstPush", pull: "firstPush", pop: "firstPush", slow: "techNull", read: "techNull", guard: "saveOnce", keep: "saveOnce" };
function specialOf(id) { return SPECIAL_OF_SIG[(SIGS[id] || {}).kind] || "saveOnce"; }
/* 키우기 비용(다음 단계로): 엽전 / 부품 */
const UP_COST = { 2: [60, 3], 3: [100, 5], 4: [150, 8], 5: [220, 12], 6: [320, 16], 7: [450, 22], 8: [600, 30], 9: [800, 40], 10: [1050, 55], 11: [1350, 70], 12: [1700, 90] };
function lvOf(id) { return (SV.lv && SV.lv[id]) || 1; }
function capOf(id) { return TIER_INFO[tierOf(id)].cap; }
function statsOf(id, lv) {
  lv = lv || lvOf(id);
  const total = TIER_INFO[tierOf(id)].base + (lv - 1) * 2, w = STAT_W[id] || [2, 2, 2, 2, 2, 2], ws = w.reduce((a, b) => a + b, 0);
  const raw = w.map(v => total * v / ws), out = raw.map(Math.floor);
  let left = total - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && out[i] < 10) { out[i]++; left--; } });
  const o = {}; STATS.forEach((k, i) => o[k] = Math.min(10, out[i])); return o;
}
/* 능력치 → 경기 수치 */
function statFx(s) {
  return { pow: 1 + s.pow * 0.033, hp: 1 - s.hp * 0.029, open: s.spd * 0.042, combo: s.combo * 1.28, perf: s.tech * 0.0085, fit: s.tech * 0.027, ki: 1 + s.ki * 0.033, s };
}
/* 강화 단계에 따른 겉모습: 팔 나무→쇠→놋쇠, 다리 용수철→바퀴→부스터, 몸통 장식·금장, 12단계 기운 */
function upLook(id, lv) {
  lv = lv || lvOf(id);
  return {
    arm: lv >= 6 ? "#c9a13b" : lv >= 2 ? "#8f9aa8" : null,          // 놋쇠 / 쇠
    armWood: lv < 2,
    foot: lv >= 8 ? "jet" : lv >= 4 ? "wheel" : null,
    trim: lv >= 10 ? "#ffd54a" : lv >= 6 ? "#e8452c" : null,
    aura: lv >= 12,
  };
}
/* 다음 단계로 올리기 */
function upCost(id) { const l = lvOf(id); return l >= capOf(id) ? null : UP_COST[l + 1]; }
function canUp(id) { const c = upCost(id); return !!c && SV.coins >= c[0] && (SV.parts || 0) >= c[1]; }
function doUp(id) {
  const c = upCost(id); if (!c || !canUp(id)) return false;
  SV.coins -= c[0]; SV.parts -= c[1]; SV.lv = SV.lv || {}; SV.lv[id] = lvOf(id) + 1;
  SV.spent = SV.spent || {}; const sp = SV.spent[id] || (SV.spent[id] = [0, 0]); sp[0] += c[0]; sp[1] += c[1];
  save(); return true;
}
/* 물려주기: 최대 단계 로봇 → 더 높은 등급 로봇. 쓴 엽전 60%·부품 50% 를 새 로봇 단계에 자동으로 쓴다(남으면 돌려줌) */
function canPass(from, to) {
  return from !== to && SV.owned.includes(to) && lvOf(from) >= capOf(from) && TIERS.indexOf(tierOf(to)) > TIERS.indexOf(tierOf(from)) && !(SV.passed || []).includes(from);
}
function doPass(from, to) {
  if (!canPass(from, to)) return null;
  const sp = (SV.spent && SV.spent[from]) || [0, 0]; let coins = Math.floor(sp[0] * 0.6), parts = Math.floor(sp[1] * 0.5);
  SV.lv = SV.lv || {}; let l = lvOf(to);
  while (l < capOf(to) && UP_COST[l + 1] && coins >= UP_COST[l + 1][0] && parts >= UP_COST[l + 1][1]) { coins -= UP_COST[l + 1][0]; parts -= UP_COST[l + 1][1]; l++; }
  const before = lvOf(to); SV.lv[to] = l; SV.coins += coins; SV.parts = (SV.parts || 0) + parts;
  SV.passed = (SV.passed || []).concat(from); save();
  return { before, after: l, coins, parts };
}
/* ── 로봇 상자 ── 이기면 확률로 받는다(연승·완벽이 많으면 조금 더). 10승 동안 못 받으면 보장 */
const BOX = { base: 0.2, streak3: 0.05, streak5: 0.1, perfect3: 0.05, max: 0.35, dry: 10, pity: 30, odds: { common: 60, uncommon: 30, rare: 9, legend: 1 } };
function boxRoll(won, perfects) {
  if (!won) return false;
  SV.boxDry = (SV.boxDry || 0) + 1; const st = SV.winStreak || 0;
  let p = BOX.base + (st >= 5 ? BOX.streak5 : st >= 3 ? BOX.streak3 : 0) + (perfects >= 3 ? BOX.perfect3 : 0);
  p = Math.min(BOX.max, p);
  if (Math.random() < p || SV.boxDry >= BOX.dry) { SV.boxDry = 0; SV.boxes = (SV.boxes || 0) + 1; return true; }
  return false;
}
/* 상자 열기: 등급 → 그 등급 로봇 중 하나. 이미 있으면 엽전·부품으로. 30개째는 희귀 이상 보장 */
function boxOpen() {
  if (!(SV.boxes > 0)) return null;
  SV.boxes--; SV.boxPity = (SV.boxPity || 0) + 1;
  let tier;
  if (SV.boxPity >= BOX.pity) tier = Math.random() < 0.1 ? "legend" : "rare";
  else { let r = Math.random() * 100; tier = "common"; for (const k of TIERS) { r -= BOX.odds[k]; if (r < 0) { tier = k; break; } } }
  let pool = PLAYABLE.filter(id => tierOf(id) === tier);
  if (!pool.length) { tier = "rare"; pool = PLAYABLE.filter(id => tierOf(id) === tier); }   // 아직 전설 로봇이 없으면 희귀로
  if (TIERS.indexOf(tier) >= 2) SV.boxPity = 0;
  const id = pool[Math.random() * pool.length | 0], dup = SV.owned.includes(id);
  if (dup) { const [c, pt] = TIER_INFO[tier].dup; SV.coins += c; SV.parts = (SV.parts || 0) + pt; save(); return { id, tier, dup: true, coins: c, parts: pt }; }
  SV.owned.push(id); save(); return { id, tier, dup: false };
}
/* 부품으로 원하는 로봇 만들기(운이 나빠도 얻는 길) */
function craftCost(id) { return TIER_INFO[tierOf(id)].craft; }
function canCraft(id) { const [pt, c] = craftCost(id); return !SV.owned.includes(id) && (SV.parts || 0) >= pt && SV.coins >= c; }
function doCraft(id) { if (!canCraft(id)) return false; const [pt, c] = craftCost(id); SV.parts -= pt; SV.coins -= c; SV.owned.push(id); save(); return true; }
/* ── 트로피 12개: 대회(장) 우승 5 + 특별 4 + 도전 3. 그림은 art/trophy/<id>.webp(없으면 이모지) ── */
const TROPHIES = [
  { id: "bull_wood",   emo: "🐂", test: S => (S.titles || []).includes(TITLES[0]) },
  { id: "bull_copper", emo: "🐂", test: S => (S.titles || []).includes(TITLES[1]) },
  { id: "bull_silver", emo: "🐂", test: S => (S.titles || []).includes(TITLES[2]) },
  { id: "bull_crystal",emo: "🐂", test: S => (S.titles || []).includes(TITLES[3]) },
  { id: "bull_gold",   emo: "🐂", test: S => (S.titles || []).includes(TITLES[4]) },
  { id: "flower_club", emo: "🌸", test: S => (S.titles || []).includes("panmak") },               // 모래판 5연승
  { id: "flower_crown",emo: "👑", test: S => (S.flawless || 0) >= 1 },                              // 한 대회를 한 번도 안 지고 우승
  { id: "gold_gama",   emo: "🏯", test: S => TITLES.every(x => (S.titles || []).includes(x)) },    // 다섯 대회 모두 우승
  { id: "coin_tower",  emo: "🪙", test: S => (S.earned || 0) >= 10000 },                          // 엽전 10,000 모음
  { id: "perfect_drum",emo: "🥁", test: S => (S.stat && S.stat.perfects || 0) >= 10 },             // 「완벽!」 10번
  { id: "robot_doc",   emo: "🤖", test: S => PLAYABLE.every(id => S.owned.includes(id)) },         // 로봇 박사: 모든 로봇
  { id: "tech_doc",    emo: "📜", test: S => (S.techSeen || []).length >= TECH_LIST.length },     // 기술 박사: 12수 모두
];
const CH_TROPHY = ["bull_wood", "bull_copper", "bull_silver", "bull_crystal", "bull_gold"];
function trophyNew() { SV.trophies = SV.trophies || []; const n = TROPHIES.filter(T => !SV.trophies.includes(T.id) && T.test(SV)).map(T => T.id); SV.trophies.push(...n); return n; }
/* 경기 보상 부품: 이기면 1~3, 지면 1 */
function partsReward(won) { return won ? 1 + (Math.random() * 3 | 0) : 1; }
