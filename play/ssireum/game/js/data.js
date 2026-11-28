/* 게임 데이터 — 로봇·상대·장·꾸미기. 숫자 단위: 위치는 원 가운데 0, 경계 ±100. 한 걸음 = STEP. */
const STEP = 7;
const RING = 100;
const ROUND_TIME = 20;      // 한 판 제한(초)
const WIN_ROUNDS = 2;       // 3판 2선승

/* 로봇 — img: art/robots/<id>.webp (오른쪽을 보는 그림). h: 화면 높이(px, 720 기준).
   belt: 샅바 위치(그림 높이 비율 y, 왼쪽·오른쪽 끝 x0·x1). idle/win: 고유 동작 종류.
   특기(trait)는 숫자 능력치 대신 손맛 하나만 다르다 — 「누가 더 세다」가 아니라 「누가 내 손에 맞나」. */
const ROBOTS = {
  // 11/02 새 로봇 12대(한국 물건, 로봇 상자·부품으로만)
  jige:    { h: 270, idle: "heavy",  win: "stomp",  trait: { pushMul: 1.2 }, box: true },
  jeolgu:  { h: 260, idle: "heavy",  win: "stomp",  trait: { bigSteps: 4 }, box: true },
  dadeum:  { h: 240, idle: "bounce", win: "hop",    trait: { cutMul: 1.5 }, box: true },
  gamasot: { h: 270, idle: "heavy",  win: "nod",    trait: { guard: 0.3 }, box: true },
  maetdol: { h: 255, idle: "heavy",  win: "spin",   trait: { tiredLimit: 6 }, box: true },
  jangdok: { h: 265, idle: "sleepy", win: "nod",    trait: { startGauge: 20 }, box: true },
  hoe:     { h: 245, idle: "jitter", win: "spin",   trait: { openTime: 1.35 }, box: true },
  mulle:   { h: 270, idle: "bounce", win: "spin",   trait: { gaugeMul: 1.1 }, box: true },
  yeot:    { h: 250, idle: "jitter", win: "hop",    trait: { cutMul: 1.8 }, box: true },
  notdae:  { h: 240, idle: "bounce", win: "nod",    trait: { telMul: 1.08 }, box: true },
  haetae:  { h: 290, idle: "heavy",  win: "stomp",  trait: { blockWin: 0.19, guard: 0.5 }, box: true },
  geobuk:  { h: 280, idle: "heavy",  win: "stomp",  trait: { guard: 1 }, box: true },
  kkang:   { h: 250, idle: "bounce", win: "hop",    trait: { blockWin: 0.18 } },
  nureong: { h: 250, idle: "sleepy", win: "nod",    trait: { tiredLimit: 6 } },
  bawi:    { h: 285, idle: "heavy",  win: "stomp",  trait: { bigSteps: 4 } },
  beongae: { h: 290, idle: "jitter", win: "spin",   trait: { cutMul: 2 } },
  sot:     { h: 235, idle: "rock",   win: "wiggle", trait: { startGauge: 33 } },
  jebi:    { h: 300, idle: "hover",  win: "flip",   trait: { openTime: 1.5 } },
  hwangso: { h: 330, idle: "breathe",win: "stomp",  trait: { gaugeMul: 1.3 } },
  kettle:  { h: 245, idle: "bounce", win: "hop",    trait: { cutMul: 1.5 } },
  can:     { h: 245, idle: "sway",   win: "wiggle", trait: { pushMul: 1.3 } },
  mailbox: { h: 275, idle: "sway",   win: "nod",    trait: { startGauge: 20 } },
  lunch:   { h: 240, idle: "rock",   win: "hop",    trait: { guard: 0.5 } },
  pot:     { h: 240, idle: "breathe",win: "wiggle", trait: { gaugeMul: 1.15 } },
  radio:   { h: 250, idle: "jitter", win: "spin",   trait: { openTime: 1.35 } },
  toaster: { h: 245, idle: "bounce", win: "hop",    trait: { coinMul: 1.2 } },
  phone:   { h: 240, idle: "sway",   win: "nod",    trait: { tiredLimit: 5 } },
  // 숨은 로봇(희귀) — 할아버지의 옛 짝꿍들. 조건을 채우면 나타난다(뽑기 아님)
  jang:    { h: 260, idle: "bounce", win: "wiggle", trait: { blockStep: 1.0 }, rare: true },
  kkachi:  { h: 270, idle: "hover",  win: "flip",   trait: { bigSteps: 4, openTime: 1.35 }, rare: true },
  paeng:   { h: 250, idle: "jitter", win: "spin",   trait: { blockWin: 0.2 }, rare: true },
  horong:  { h: 255, idle: "sway",   win: "nod",    trait: { telMul: 1.1 }, rare: true },
  hahoe:   { h: 265, idle: "rock",   win: "bow",    trait: { guard: 0.5, gaugeMul: 1.2 }, rare: true },
  dal:     { h: 280, idle: "breathe",win: "hop",    trait: { startGauge: 50, gaugeMul: 1.2 }, rare: true },
};
/* 내 선수가 될 수 있는 로봇 21대 — 얻는 법: 처음부터 / 장사(이야기) / 친구 도장(같은 로봇 3번 이기기) / 숨은 로봇 찾기 */
/* 씨름 기술 — 밀기 패드: 탭=밀어치기, 위로 쓸기=들배지기, 아래=안다리걸기, 뒤로=잡치기.
   상대 자세에 맞으면 크게 먹힌다: 낮게 버팀(low)→들배지기, 높게 섬(high)→안다리걸기, 앞으로 쏠림(lean)→잡치기, 그 밖(mid)→밀어치기.
   ch: 이 장부터 쓸 수 있음(할아버지가 가르쳐 줌) */
/* 씨름 기술 12수(대한씨름협회 54수 중, 조사: 씨름기술_조사.md). 기술 버튼이 아는 기술 중 무작위로 건다.
   cat 손·다리·허리·혼합, fall 넘어지는 모양(lift 들어서 옆으로 / back 뒤로 / front 앞으로 / side 옆으로 구름),
   pose 이긴 쪽 동작, order 해금 순서(0~2 처음부터, 이야기 경기 첫 승 3번마다 하나씩), good 이 자세면 「딱!」 */
const TECHS = {
  push:     { good: "mid" },
  lift:     { cat: "waist", good: "low",  fall: "lift",  pose: "lift",    order: 0,  lean: -1.5,  land: 0.25 },   // 들어서 옆으로 눕힘
  trip:     { cat: "leg",   good: "high", fall: "back",  pose: "kickIn",  order: 1,  lean: -1.42, land: 0.45, stun: 0.5 },   // 다리 안쪽 걸어 뒤로
  pull:     { cat: "mix",   good: "lean", fall: "front", pose: "twist",   order: 2,  lean: 1.42,  land: -0.45 },  // 틀어 당겨 앞으로 엎어짐
  bat:      { cat: "leg",   good: "high", fall: "back",  pose: "kickOut", order: 3,  lean: -1.42, land: 0.85 },   // 바깥 다리 걸어 멀리 뒤로
  apknee:   { cat: "hand",  good: "lean", fall: "front", pose: "kneeF",   order: 4,  lean: 0.95,  land: -0.1 },   // 무릎 짚여 앞으로 무릎 꿇듯
  hip:      { cat: "waist", good: "low",  fall: "front", pose: "hip",     order: 5,  lean: 1.75,  land: -0.95 },  // 엉덩이 너머로 크게 엎어짐
  homi:     { cat: "leg",   good: "mid",  fall: "back",  pose: "heel",    order: 6,  lean: -1.95, land: 0.1 },    // 발목 걸려 발이 하늘로
  yeopknee: { cat: "hand",  good: "mid",  fall: "side",  pose: "kneeS",   order: 7,  lean: -0.95, land: 0.25 },   // 옆무릎 짚여 옆으로 구름
  satdeul:  { cat: "mix",   good: "high", fall: "lift",  pose: "dive",    order: 8,  lean: -1.65, land: 0.62 },   // 파고들어 들어 뒤로
  bitjang:  { cat: "mix",   good: "high", fall: "side",  pose: "clamp",   order: 9,  lean: -0.95, land: 0.7 },    // 다리 죄어 옆으로 멀리 구름
  ogeum:    { cat: "hand",  good: "lean", fall: "back",  pose: "ogeum",   order: 10, lean: -0.75, land: 0.0 },    // 오금 당겨 주저앉듯 뒤로
  deot:     { cat: "mix",   good: "low",  fall: "front", pose: "deot",    order: 11, lean: 1.42,  land: -0.15 },  // 잡아채 덮쳐 앞으로
};
const TECH_LIST = Object.keys(TECHS).filter(k => k !== "push").sort((a, b) => TECHS[a].order - TECHS[b].order);
const TECH_UNLOCK_EVERY = 3;   // 이야기 경기 첫 승(별) 3번마다 새 기술
/* 로봇 주특기: 아는 기술이면 2.5배 자주 나온다 */
const MAIN_TECH = { kkang: "lift", bawi: "hip", beongae: "bat", sot: "deot", jebi: "homi", hwangso: "satdeul", nureong: "pull", kettle: "ogeum",
  can: "apknee", mailbox: "yeopknee", lunch: "trip", pot: "hip", radio: "bitjang", toaster: "lift", phone: "apknee", jang: "satdeul",
  kkachi: "homi", paeng: "pull", horong: "bitjang", hahoe: "ogeum", dal: "yeopknee",
  jige: "lift", jeolgu: "hip", dadeum: "apknee", gamasot: "deot", maetdol: "pull", jangdok: "satdeul", hoe: "homi", mulle: "bitjang", yeot: "trip", notdae: "yeopknee", haetae: "satdeul", geobuk: "bat" };
const STANCES = ["mid", "low", "high", "lean"];
/* 장비 — 보기 + 작은 특기. 정해진 값으로만 산다 */
const GEAR = {
  glove: [
    { id: "none", price: 0 },
    { id: "fire", price: 220, fx: "fire", c: "#ff7a2a", trait: { bigStepsAdd: 0.5 } },
    { id: "thunder", price: 260, fx: "thunder", c: "#ffe34a", trait: { cutMul: 1.3 } },
    { id: "gold", price: 400, fx: "gold", c: "#ffcf3d", trait: { coinMul: 1.1 } },
  ],
  shoe: [
    { id: "none", price: 0 },
    { id: "cloud", price: 200, fx: "cloud", c: "#ffffff", trait: { guard: 0.3 } },
    { id: "wind", price: 240, fx: "wind", c: "#7fe0ff", trait: { telMul: 1.06 } },
    { id: "spark", price: 300, fx: "thunder", c: "#ffe34a", trait: { gaugeMul: 1.1 } },
  ],
  /* 기운 효과(효과 상점): 기술·완벽·필살 때 몸에서 솟는 입자 모양. 보기만 바뀐다(강해지지 않음) */
  power: [
    { id: "dancheong", price: 0, fx: "pdan", c: "#e8452c" },
    { id: "flame", price: 300, fx: "pflame", c: "#ff8a2a" },
    { id: "bolt", price: 350, fx: "pbolt", c: "#7fd8ff" },
    { id: "petal", price: 300, fx: "ppetal", c: "#ff9cc0" },
    { id: "dragon", price: 600, fx: "pdragon", c: "#ffd54a" },
  ],
  aura: [
    { id: "none", price: 0 },
    { id: "star", price: 180, fx: "star", c: "#fff2a0" },
    { id: "blossom", price: 220, fx: "blossom", c: "#ffb0cc" },
    { id: "snow", price: 220, fx: "snow", c: "#d8f0ff" },
    { id: "rainbow", price: 480, fx: "rainbow", c: "#ff8080" },
  ],
};
/* 유료 상점 — 1차 출시는 꺼 둔다(팀장님 결정 10/31: 광고만, 기존 3종과 같게).
   2차에 켤 때: IAP_ON=true + Google Play Billing 플러그인 연결(ui.js iapBuy) + 플레이 콘솔 상품 등록 + 방침·Data safety·「인앱 구매 포함」 갱신.
   원칙: 돈으로 강해지는 상품은 팔지 않는다(강해지는 건 플레이로만). 첫 상품은 「광고 제거」 */
/* 웹 게임 포털판(11/27, CrazyGames·itch.io): 외부 광고·인앱 결제·다른 스토어 링크 금지 → 이 표시가 있으면 끈다.
   표시는 포털 빌드(scripts/build-portal.mjs)가 index.html 에 넣는 window.__PORTAL__, 또는 주소 ?portal=1 (시험용) */
const PORTAL = (typeof window !== "undefined" && (window.__PORTAL__ || /[?&]portal=/.test(location.search))) || "";
const IAP_ON = !PORTAL;   // 11/15 팀장님 「당연히 넣어야지」 — 1.0.1 에서 켬(앱). 포털판은 끔
/* sku = Play 콘솔 일회성 상품 ID. price 는 상품 조회 전 표시용(조회되면 Play 가격으로 바뀜) */
const IAP_ITEMS = [
  { id: "noads", sku: "robotssireum_noads", price: "₩3,300", ic: "🚫", grant: { noAds: true } },
  // 엽전은 팔지 않는다(엽전으로 능력치 강화를 살 수 있으므로). 외형만 판다 — 팀장님 확정 11/01
  { id: "set_gold", sku: "robotssireum_set_gold", price: "₩3,300", ic: "👑", grant: { items: { belt: ["gold"], hat: ["crown"], aura: ["rainbow"] } } },
  { id: "pw_dragon", sku: "robotssireum_power_dragon", price: "₩2,200", ic: "🐉", grant: { items: { power: ["dragon"] } } },
  { id: "support", sku: "robotssireum_support", price: "₩5,900", ic: "💎", best: true, grant: { noAds: true, items: { belt: ["gold"], hat: ["crown"], aura: ["rainbow"], power: ["dragon"] } } },
];
/* 로봇 고유 필살: 기운 100% 가 되면 기술 버튼이 금색 → 눌러서 발동(11/01 팀장님 지시로 수동화), 3초, 한 판 1회.
   kind: boost 추진(+2걸음) · guard 버팀(다음 밀림 무효+반동) · slow 증기(다음 예고 느리게) · pull 끌어당김(2걸음+쏠림 자세)
         read 자세 읽기(화살표+빈틈 1.5배) · keep 되돌림(콤보 1회 유지) · pop 즉시 밀기(2걸음)
   snd: 고유 효과음. 희귀 로봇은 같은 효과에 작은 덤(rare). 연출은 흰 연기·바람·빛만(불·폭발 없음) */
const SIGS = {
  jige: { kind: "boost", snd: "rocket" }, jeolgu: { kind: "pop", snd: "drum" }, dadeum: { kind: "pop", snd: "drum" }, gamasot: { kind: "slow", snd: "steam" },
  maetdol: { kind: "pull", snd: "magnet" }, jangdok: { kind: "keep", snd: "chime" }, hoe: { kind: "read", snd: "chime" }, mulle: { kind: "pull", snd: "spring" },
  yeot: { kind: "read", snd: "chime" }, notdae: { kind: "keep", snd: "drum" }, haetae: { kind: "guard", snd: "drum" }, geobuk: { kind: "guard", snd: "drum" },   // 거북등: 등껍질 방패로 버팀(쏘기 없음)
  kkang: { kind: "boost", snd: "rocket" },   beongae: { kind: "boost", snd: "propeller" }, jebi: { kind: "boost", snd: "propeller" },
  kkachi: { kind: "boost", snd: "propeller", rare: { openMul: 1.3 } },
  bawi: { kind: "guard", snd: "drum" },      hwangso: { kind: "guard", snd: "drum" },     lunch: { kind: "guard", snd: "wheel" },
  jang: { kind: "guard", snd: "drum", rare: { recoil: 2 } },
  sot: { kind: "slow", snd: "steam" },       kettle: { kind: "slow", snd: "steam" },      pot: { kind: "slow", snd: "steam" },
  horong: { kind: "slow", snd: "steam", rare: { slowMul: 1.5, count: 2 } },
  mailbox: { kind: "pull", snd: "magnet" },  can: { kind: "pull", snd: "steam" },
  paeng: { kind: "pull", snd: "spring", rare: { peek: true } },
  radio: { kind: "read", snd: "chime" },     nureong: { kind: "read", snd: "chime" },
  phone: { kind: "keep", snd: "chime" },     hahoe: { kind: "keep", snd: "chime", rare: { gauge: 20 } },
  toaster: { kind: "pop", snd: "spring" },   dal: { kind: "pop", snd: "chime", rare: { steps: 3, drain: 20 } },
};
const SIG_TIME = 3, MAX_STEPS = 6, TEL_CAP = 1.6;
/* 로봇마다 고유 효과: 기운 색(c)과 몸에서 나오는 표시(sig), 마무리 기술(fin: 들배지기 lift / 날려 보내기 launch) */
const FX = {
  jige: { c: "#d9a35b", sig: "rock", fin: "lift" }, jeolgu: { c: "#c9925a", sig: "rock", fin: "lift" }, dadeum: { c: "#e8c07a", sig: "note", fin: "lift" },
  gamasot: { c: "#ff8a3a", sig: "steam", fin: "lift" }, maetdol: { c: "#b8c2cc", sig: "swirl", fin: "lift" }, jangdok: { c: "#b0703a", sig: "drops", fin: "lift" },
  hoe: { c: "#9be37a", sig: "wind", fin: "lift" }, mulle: { c: "#6fc9ff", sig: "drops", fin: "lift" }, yeot: { c: "#ffd27a", sig: "note", fin: "lift" },
  notdae: { c: "#ffd54a", sig: "spark", fin: "lift" }, haetae: { c: "#ffe27a", sig: "rock", fin: "lift" }, geobuk: { c: "#4fc3a1", sig: "drops", fin: "lift" },
  kkang: { c: "#6ff2cf", sig: "spark", fin: "lift" },   nureong: { c: "#ffd34a", sig: "spark", fin: "lift" },
  bawi: { c: "#8fb4ff", sig: "rock", fin: "lift" },     beongae: { c: "#ff5a4a", sig: "wind", fin: "launch" },
  sot: { c: "#ff8a3a", sig: "steam", fin: "lift" },     jebi: { c: "#5fd2ff", sig: "wind", fin: "launch" },
  hwangso: { c: "#ffb02a", sig: "steam", fin: "lift" }, kettle: { c: "#8fe0ff", sig: "steam", fin: "lift" },
  can: { c: "#ffa040", sig: "drops", fin: "launch" },   mailbox: { c: "#ff6464", sig: "heart", fin: "lift" },
  lunch: { c: "#ffe050", sig: "spark", fin: "lift" },   pot: { c: "#ff9cc0", sig: "steam", fin: "lift" },
  radio: { c: "#3fe0d0", sig: "note", fin: "launch" },  toaster: { c: "#c3a4ff", sig: "spark", fin: "lift" },
  phone: { c: "#c8d84a", sig: "note", fin: "launch" },  jang: { c: "#ff6450", sig: "note", fin: "launch" },
  kkachi: { c: "#86a6ff", sig: "feather", fin: "launch" }, paeng: { c: "#ffd040", sig: "swirl", fin: "launch" },
  horong: { c: "#ffaa30", sig: "flame", fin: "lift" },  hahoe: { c: "#ff7464", sig: "heart", fin: "lift" },
  dal: { c: "#fff3b0", sig: "moon", fin: "lift" },
};
const NEW_BOTS = ["jige", "jeolgu", "dadeum", "gamasot", "maetdol", "jangdok", "hoe", "mulle", "yeot", "notdae", "haetae", "geobuk"];
const PLAYABLE = ["kkang", "bawi", "beongae", "sot", "jebi", "hwangso", "nureong", "kettle", "can", "mailbox", "lunch", "pot", "radio", "toaster", "phone", "jang", "kkachi", "paeng", "horong", "hahoe", "dal", ...NEW_BOTS];
const FRIEND_OF_CHAPTER = { 1: "bawi", 2: "beongae", 3: "sot", 4: "jebi", 5: "hwangso" };
const STAMP_ROBOTS = ["nureong", "kettle", "can", "mailbox", "lunch", "pot", "radio", "toaster", "phone"];
const STAMP_NEED = 3;
/* 숨은 로봇이 나타나는 조건 — SV.stat 를 보고 판단. bg: 특별 겨루기 무대 */
const RARE = [
  { id: "jang",   bg: "dano",   test: S => (S.stat.best3 || 0) >= 3 },
  { id: "kkachi", bg: "sea",    test: S => (S.stat.liftWins || 0) >= 5 },
  { id: "paeng",  bg: "market", test: S => (S.stat.blocks || 0) >= 100 },
  { id: "horong", bg: "snow",   test: S => !!S.stars["3-5"] && isNight() },
  { id: "hahoe",  bg: "final",  test: S => Math.min(10, 1 + Math.floor((S.arena.pts || 0) / 3)) >= 5 },
  { id: "dal",    bg: "junk",   test: S => S.owned.filter(r => r !== "dal").length >= 15 },
];
function isNight() { const h = new Date().getHours(); return h >= 19 || h < 6; }
/* 효과 부스터 — 경기 전에 최대 2개. 정가 구매·하루 1번 광고 선물(고른 것). 확률 없음 */
const BOOSTERS = [
  { id: "tteok",  price: 40, trait: { startGauge: 50 } },
  { id: "satba",  price: 50, trait: { guard: 1 } },
  { id: "glass",  price: 40, trait: { telMul: 1.2 } },
  { id: "shoes",  price: 50, trait: { bigStepsAdd: 1 } },
];
const BOOST_MAX = 2;

/* 상대 버릇 — 전부 같은 버튼 2개로 대응한다.
   tel: 예고 길이(초, 최소 0.55 — 터치 지연 50~100ms + 사람 반응 0.25초를 빼고도 여유가 남게)
   gap: 예고 사이 쉬는 시간, pow: 미는 걸음 수, brace: 연속으로 밀리면 버틸 확률,
   fake: 가짜 예고(「?」) 확률, dbl: 두 번 밀기 확률, lift: 기운이 차면 들배지기를 씀 */
const HABITS = {
  steady: { tel: [0.95, 1.0], gap: [1.7, 2.3], pow: 2, brace: 0.15, fake: 0,    dbl: 0 },
  quick:  { tel: [0.55, 0.62], gap: [1.3, 1.9], pow: 2, brace: 0.2,  fake: 0,    dbl: 0 },
  heavy:  { tel: [0.9, 1.0],  gap: [1.8, 2.4], pow: 3, brace: 0.25, fake: 0,    dbl: 0 },
  trick:  { tel: [0.7, 0.85], gap: [1.4, 2.0], pow: 2, brace: 0.2,  fake: 0.35, dbl: 0 },
  double: { tel: [0.75, 0.9], gap: [1.6, 2.2], pow: 2, brace: 0.2,  fake: 0,    dbl: 0.45 },
  rhythm: { tel: [0.95, 1.0], gap: [1.5, 2.0], pow: 2, brace: 0.15, fake: 0,    dbl: 0, alt: 0.62 },   // 느림·빠름 번갈아(1장용 박자 변화)
  sleepy: { tel: [1.0, 1.1], gap: [2.2, 3.0], pow: 2, brace: 0.4,  fake: 0,    dbl: 0 },              // 자주 버틴다 → 끊기·빈틈 노리기 연습
};

/* 장 — 상대 6명(마지막이 장사). tint: 같은 몸에 색만 바꾼 상대(색상 회전 각도). lv: 같은 장 안에서 조금씩 빨라짐 */
const CHAPTERS = [
  { key: "ch1", bg: "dano", env: null, opp: [
    { r: "kettle", habit: "steady" }, { r: "can", habit: "rhythm" }, { r: "pot", habit: "sleepy", lv: 1 },
    { r: "lunch", habit: "heavy" }, { r: "mailbox", habit: "rhythm", lv: 2 },
    { r: "bawi", habit: "heavy", boss: true, mix: ["steady"], lv: 1 } ] },
  { key: "ch2", bg: "market", env: null, opp: [
    { r: "radio", habit: "quick" }, { r: "toaster", habit: "heavy", lv: 1 }, { r: "phone", habit: "quick", lv: 1 },
    { r: "kettle", habit: "heavy", tint: 140, lv: 2 }, { r: "can", habit: "quick", tint: 200, lv: 2 },
    { r: "beongae", habit: "quick", boss: true, mix: ["steady"], lv: 2 } ] },
  { key: "ch3", bg: "sea", env: "wind", opp: [
    { r: "mailbox", habit: "trick", tint: 210 }, { r: "lunch", habit: "trick", tint: 160, lv: 1 }, { r: "pot", habit: "quick", tint: 100, lv: 1 },
    { r: "radio", habit: "trick", tint: 280, lv: 2 }, { r: "toaster", habit: "heavy", tint: 60, lv: 2 },
    { r: "sot", habit: "heavy", boss: true, mix: ["trick"], lv: 2 } ] },
  { key: "ch4", bg: "snow", env: "snow", opp: [
    { r: "phone", habit: "double", tint: 220 }, { r: "kettle", habit: "trick", tint: 300, lv: 1 }, { r: "can", habit: "double", tint: 40, lv: 1 },
    { r: "mailbox", habit: "quick", tint: 120, lv: 2 }, { r: "lunch", habit: "double", tint: 250, lv: 3 },
    { r: "jebi", habit: "quick", boss: true, mix: ["double", "trick"], lv: 3 } ] },
  { key: "ch5", bg: "final", env: null, opp: [
    { r: "radio", habit: "double", tint: 150, lv: 3 }, { r: "toaster", habit: "trick", tint: 320, lv: 3 }, { r: "pot", habit: "heavy", tint: 200, lv: 3 },
    { r: "phone", habit: "quick", tint: 30, lv: 4 }, { r: "mirror", habit: "mirror", lv: 4 },
    { r: "hwangso", habit: "heavy", boss: true, mix: ["quick", "double", "trick"], lv: 4 } ] },
];
/* 실제 씨름 체급 장사(가벼운 순): 장 끝 장사를 이기면 그 칭호를 얻는다. 5장 = 천하장사 결정전 */
const TITLES = ["taebaek", "geumgang", "halla", "baekdu", "cheonha"];
const PRACTICE = { r: "nureong", habit: "practice", bg: "junk" };

/* 꾸미기 — 정해진 가격으로만 산다. 확률·상자 없음. 보기만 바뀌고 능력은 안 바뀐다 */
const BELTS = [
  { id: "blue", c: ["#3d7be0", "#2a5bb0"], price: 0 },
  { id: "red", c: ["#e65058", "#b8323b"], price: 0 },
  { id: "yellow", c: ["#ffcc3d", "#d9a514"], price: 60 },
  { id: "green", c: ["#47c46f", "#2d9450"], price: 60 },
  { id: "purple", c: ["#9b6be8", "#7247bf"], price: 90 },
  { id: "dots", c: ["#ff8fb8", "#d9608b"], pattern: "dots", price: 140 },
  { id: "stripe", c: ["#3d7be0", "#ffffff"], pattern: "stripe", price: 160 },
  { id: "rainbow", c: ["#ff6161", "#ffbe3d", "#5fd17a", "#4fa0ff", "#a07bff"], pattern: "rainbow", price: 260 },
  { id: "gold", c: ["#ffe27a", "#d6a531"], pattern: "shine", price: 400 },
];
const PAINTS = [
  { id: "base", hue: 0, price: 0 }, { id: "p1", hue: 40, price: 80 }, { id: "p2", hue: 100, price: 80 },
  { id: "p3", hue: 160, price: 100 }, { id: "p4", hue: 220, price: 100 }, { id: "p5", hue: 290, price: 120 },
];
const HATS = [
  { id: "none", price: 0 }, { id: "ribbon", price: 70 }, { id: "flower", price: 90 },
  { id: "pouch", price: 150 }, { id: "crown", price: 450 },
];
const DANCES = [
  { id: "auto", price: 0 }, { id: "hop", price: 60 }, { id: "wiggle", price: 80 }, { id: "bow", price: 100 }, { id: "flip", price: 200 },
];
const SHOP_NAMES = {
  ko: { blue: "청샅바", red: "홍샅바", yellow: "노랑", green: "초록", purple: "보라", dots: "물방울", stripe: "줄무늬", rainbow: "무지개", gold: "금빛",
        base: "원래 색", p1: "귤빛", p2: "풀빛", p3: "바다빛", p4: "하늘빛", p5: "꽃빛",
        none: "없음", ribbon: "댕기", flower: "꽃핀", band: "머리띠", gat: "갓", pouch: "복주머니", crown: "왕관",
        auto: "로봇마다", hop: "깡충깡충", wiggle: "엉덩이 춤", bow: "큰절", flip: "공중제비" },
  en: { blue: "Blue belt", red: "Red belt", yellow: "Yellow", green: "Green", purple: "Purple", dots: "Polka dots", stripe: "Stripes", rainbow: "Rainbow", gold: "Golden",
        base: "Original", p1: "Tangerine", p2: "Leaf", p3: "Ocean", p4: "Sky", p5: "Blossom",
        none: "None", ribbon: "Ribbon", flower: "Flower pin", band: "Headband", gat: "Gat hat", pouch: "Lucky pouch", crown: "Crown",
        auto: "Robot's own", hop: "Hop hop", wiggle: "Wiggle", bow: "Big bow", flip: "Backflip" },
};
function shopName(id) { return (SHOP_NAMES[LANG] || SHOP_NAMES.en)[id] || id; }

/* 비동기 대전용 내장 기록 60개 — 사람이 적은 초기에도, 인터넷이 없어도 겨루기가 된다.
   글자·이미지 없이 숫자만. 이름은 정해진 낱말 조합(i18n.js ghostName) */
function builtinGhost(i) {
  let s = (i * 2654435761) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const bodies = ["kettle", "can", "mailbox", "lunch", "pot", "radio", "toaster", "phone", "kkang", "bawi", "beongae", "sot", "jebi"];
  const habits = ["steady", "quick", "heavy", "trick", "double"];
  return {
    seed: s, r: bodies[Math.floor(rnd() * bodies.length)], habit: habits[Math.floor(rnd() * habits.length)],
    tint: Math.floor(rnd() * 12) * 30, belt: ["blue", "red", "yellow", "green", "purple", "dots", "stripe"][Math.floor(rnd() * 7)],
    hat: ["none", "none", "ribbon", "flower", "pouch", "crown", "ribbon"][Math.floor(rnd() * 7)],
    lv: Math.floor(rnd() * 5), dan: 1 + Math.floor(rnd() * 9),
  };
}
const GHOST_COUNT = 60;
