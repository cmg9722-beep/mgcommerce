/* 화면·저장·광고·시작 */
const $ = s => document.querySelector(s);
const cv = $("#cv"), cx = cv.getContext("2d");

/* ═════════════ 저장 (localStorage — 서버 없음) ═════════════ */
const SAVE_KEY = "robotssireum_v1";
let SV = {};
function load() {
  try { SV = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}") || {}; } catch (e) { SV = {}; }
  SV.coins ??= 0; SV.stars ??= {}; SV.robot ??= "kkang"; SV.owned ??= ["kkang"]; SV.look ??= {};
  SV.items ??= { belt: ["blue", "red"], paint: ["base"], hat: ["none"], dance: ["auto"] };
  for (const k of ["glove", "shoe", "aura"]) SV.items[k] ??= ["none"];
  SV.items.power ??= ["dancheong"];
  SV.techs ??= TECH_LIST.slice(0, 3); SV.techSeen ??= []; SV.techProg ??= 0;
  SV.trophies ??= []; SV.earned ??= SV.coins || 0; SV.chLoss ??= {}; SV.flawless ??= 0;
  SV.lv ??= {}; SV.parts ??= 0; SV.boxes ??= 0; SV.boxPity ??= 0; SV.boxDry ??= 0; SV.winStreak ??= 0; SV.spent ??= {}; SV.passed ??= [];
  SV.met ??= []; SV.played ??= 0; SV.arena ??= { pts: 0, win: 0, todayDone: "" }; SV.dan ??= {};
  SV.stat ??= {}; SV.beat ??= {}; SV.boost ??= {}; SV.boostAdDay ??= "";
  SND = { sfx: SV.sfx ?? 1, bgm: SV.bgm ?? 1, vibe: SV.vibe ?? 1 };
  LANG = detectLang(SV.lang);
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); } catch (e) {} }

/* ═════════════ 화면 크기: 가로 720 기준, 세로는 기기 비율대로 ═════════════ */
const LAYOUT = { W: 720, H: 1280, SC: 1, top: 40, ground: 760, btnTop: 860, btnY: 1060, bgShift: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1); LAYOUT.DPR = dpr;
  const w = innerWidth, h = innerHeight;
  if (!w || !h) return;   // 포털 iframe 이 숨겨진 채(0x0) 시작하면 배율이 무한대가 되어 그리기가 멈췄다 → 크기가 생길 때까지 이전 값 유지
  // 261108 실기: 가로로 넓고 낮은 화면(펼친 폴더블 가로·태블릿 가로 884x600)에서 폭 기준으로만 키워
  // 아래 버튼(버티기·기술·밀기)이 화면 밖으로 잘렸다 → 높이도 맞추고(최소 1100) 남는 폭은 가운데 정렬
  LAYOUT.SC = Math.min(w / 720, h / 1100);
  LAYOUT.H = Math.max(1100, h / LAYOUT.SC);
  LAYOUT.OX = Math.max(0, (w / LAYOUT.SC - 720) / 2);
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cx.setTransform(dpr * LAYOUT.SC, 0, 0, dpr * LAYOUT.SC, dpr * LAYOUT.SC * LAYOUT.OX, 0);
  const H = LAYOUT.H;
  LAYOUT.btnTop = H - 400; LAYOUT.btnY = H - 210;
  LAYOUT.ground = LAYOUT.btnTop - 120;
  LAYOUT.top = 34 + (parseInt(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0);
  LAYOUT.bgShift = Math.max(0, (H - 1280) * 0.1);
  const pb = $("#pauseBtn").style; pb.top = ((LAYOUT.top + 150) * LAYOUT.SC) + "px";
  // 낮은 화면(PC 가로 등)에선 가운데 「Go!」·「!」 고리와 겹친다 → 기둥 왼쪽 끝으로
  if (H < 1250) { pb.left = ((LAYOUT.OX + 30) * LAYOUT.SC) + "px"; pb.transform = "none"; } else { pb.left = "50%"; pb.transform = "translateX(-50%)"; }
}
addEventListener("resize", resize);

/* ═════════════ 화면 전환 ═════════════ */
let SCREEN = "loading";
function show(id) {
  document.querySelectorAll(".scr").forEach(e => e.classList.toggle("on", e.id === id));
  SCREEN = id;
  $("#pauseBtn").style.display = id === "play" ? "flex" : "none";
  requestAnimationFrame(fitTops);
}
/* 261112 좁은 폰·영어: 제목이 엽전 칸과 부딪히면 글자를 줄여 한 줄에 맞춘다 */
function fitTops() { document.querySelectorAll(".scr.on .top h2").forEach(h => { h.style.fontSize = ""; let f = parseFloat(getComputedStyle(h).fontSize); while (h.scrollWidth > h.clientWidth + 1 && f > 15) { f -= 1; h.style.fontSize = f + "px"; } }); }
addEventListener("resize", () => requestAnimationFrame(fitTops));
/* 휴대폰이 진동·무음이면 소리 없이 시작(261112, 천기·정시·FUSION과 같은 방식). 설정에서 직접 켜면 이번 실행 동안 유지 */
function pqApply(q) {
  try {
    if (q) { if (window.__pqOverride || window.__pq || !(SND.sfx || SND.bgm)) return; window.__pq = true; auSet(); toast(t("pqOff")); }
    else { window.__pqOverride = false; if (!window.__pq) return; window.__pq = false; auSet(); }
  } catch (e) {}
}
async function checkRinger() {
  try {
    const C = window.Capacitor; if (!C || (C.isNativePlatform && !C.isNativePlatform())) return;
    const R = (C.Plugins && C.Plugins.Ringer) || (C.registerPlugin && C.registerPlugin("Ringer")); if (!R || !R.getMode) return;
    const r = await R.getMode(); pqApply(!!r && (r.mode === "vibrate" || r.mode === "silent"));
  } catch (e) {} finally { pqReady(); }
}
/* 261115 팀장님 「진동모드인데 켜자마자 소리가 나서 깜짝 놀랐다」: 예전엔 켜고 1.2초 뒤에 확인해서 그 사이 소리가 났다.
   앱에서는 확인이 끝날 때까지 무음으로 두고, 켜자마자 바로 확인한다(못 읽으면 2.5초 뒤 원래대로) */
function pqReady() { if (!window.__pqPending) return; window.__pqPending = false; try { auSet(); } catch (e) {} }
try { const C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) { window.__pqPending = true; setTimeout(pqReady, 2500); } } catch (e) {}
checkRinger();
window.addEventListener("load", () => setTimeout(checkRinger, 300));
document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(checkRinger, 300); });
window.__pqApply = pqApply;   // 검사용
function toast(msg) { const e = $("#toast"); e.textContent = msg; e.classList.add("on"); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("on"), 1800); }
function modal(html) { $("#mBody").innerHTML = html; $("#modal").classList.add("on"); }
function closeModal() { $("#modal").classList.remove("on"); }
function coinsUpd() {
  $("#hCoins").textContent = SV.coins; document.querySelectorAll(".cN").forEach(e => e.textContent = SV.coins);
  // 살 수 있는 장비·꾸미기가 생기면 꾸미기 버튼에 NEW
  const b = $("#shopBtn"); let bd = b.querySelector(".badge");
  const can = !!nextGoal(true);
  if (can && !bd) { bd = document.createElement("span"); bd.className = "badge"; bd.textContent = "NEW"; b.appendChild(bd); }
  if (!can && bd) bd.remove();
  // 유료 상품이 여기 있다는 표시(후원 꾸러미를 사면 사라짐)
  let gm = b.querySelector(".gem"); const showGem = IAP_ON && !(SV.iap && SV.iap.support);
  if (showGem && !gm) { gm = document.createElement("span"); gm.className = "gem"; gm.textContent = "💎"; b.appendChild(gm); }
  if (!showGem && gm) gm.remove();
}
/* 다음 목표 물건: 아직 안 가진 장비 중 가장 싼 것(affordable=true 면 지금 살 수 있는 것만) */
function nextGoal(affordable) {
  const cand = [];
  for (const cat of ["glove", "shoe", "aura", "power"]) for (const g of GEAR[cat]) if (g.id !== "none" && !SV.items[cat].includes(g.id)) cand.push({ cat, id: g.id, price: g.price, fx: g.fx });
  cand.sort((a, b) => a.price - b.price);
  return affordable ? cand.find(c => c.price <= SV.coins) : cand[0];
}
document.querySelectorAll(".back").forEach(b => b.onclick = () => { SFX.click(); goHome(); });

/* ═════════════ 처음 화면 ═════════════ */
let homeT = 0; const HOME_F = {}, PV_F = {};
function goHome() {
  M = null; show("home"); renderHome(); bgmPlay("menu"); reviewMaybe();
  setTimeout(dailyMaybe, 500);
}
/* 하루 보상·연속 접속(11/27): 하루 한 번 처음 화면에서. 7일 한 바퀴(엽전·부품, 7일째 로봇 상자).
   어제도 왔으면 이어서, 하루 빠지면 1일째부터. 첫 실행(연습 전)과 경기 중에는 띄우지 않는다 */
const DAILY = [{ c: 30 }, { p: 3 }, { c: 50 }, { p: 5 }, { c: 80 }, { p: 8 }, { box: 1 }];
function dayKeyOf(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function dailyMaybe() {
  if (SCREEN !== "home" || !SV.firstDone || $("#modal").classList.contains("on")) return;
  const today = todayKey(); if (SV.dayLast === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  SV.dayStreak = SV.dayLast === dayKeyOf(y) ? (SV.dayStreak || 0) + 1 : 1; SV.dayLast = today;
  const n = (SV.dayStreak - 1) % 7, R = DAILY[n];
  if (R.c) { SV.coins += R.c; SV.earned = (SV.earned || 0) + R.c; } if (R.p) SV.parts = (SV.parts || 0) + R.p; if (R.box) SV.boxes = (SV.boxes || 0) + 1;
  save(); coinsUpd(); SFX.coin(); haptic(1);
  const lab = r => r.c ? `🪙${r.c}` : r.p ? `🔩${r.p}` : "🎁";
  modal(`<h3 class="lvT">${t("dailyT", { n: SV.dayStreak })}</h3>
    <div class="dayRow">${DAILY.map((r, i) => `<div class="${i < n ? "done" : i === n ? "now" : ""}"><small>${t("dayN", { n: i + 1 })}</small><b>${lab(r)}</b></div>`).join("")}</div>
    <div class="rsub" style="opacity:1;font-size:17px">${R.box ? t("dailyBox") : R.c ? t("dailyCoin", { n: R.c }) : t("dailyParts", { n: R.p })}</div>
    <div class="rsub">${t("dailyTip")}</div>
    <button class="btn gold" id="mOk">${t("close")}</button>`);
  $("#mOk").onclick = () => { SFX.click(); closeModal(); renderHome(); };
}
/* 별점 요청(Google Play 앱 내 리뷰): 이야기 경기 5판·15판을 이긴 뒤 처음 화면으로 돌아올 때 한 번씩만 부른다.
   실제로 창을 띄울지는 Google 이 정한다(횟수 제한). 경기 중·결과 직후에는 부르지 않는다 */
function reviewMaybe() {
  try {
    const C = window.Capacitor, R = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.InAppReview; if (!R) return;
    const won = Object.keys(SV.stars || {}).length, step = SV.reviewAsked || 0, need = [5, 15][step];
    if (need === undefined || won < need) return;
    SV.reviewAsked = step + 1; save();
    setTimeout(() => { if (SCREEN === "home") R.requestReview().catch(() => {}); }, 1200);
  } catch (e) {}
}
function renderHome() {
  $("#logoT1").textContent = t("title"); $("#logoT2").textContent = t("subtitle");
  const best = bestTitle(), TB = $("#titleBadge"); TB.style.display = best ? "block" : "none"; if (best) TB.innerHTML = `<span>🏆 ${t("ttl_" + best)}</span>`;
  const [c, i] = nextMatch();
  $("#playBtn").innerHTML = `${t("play")}<small>${c < CHAPTERS.length ? t("chapter", { n: c + 1 }) + " · " + oppName(CHAPTERS[c].opp[i]) : t("arena")}</small>`;
  $("#lChap").textContent = t("chapters"); $("#lRob").textContent = t("robots"); $("#lShop").textContent = t("shop");
  $("#lDex").textContent = t("dex"); $("#lArena").textContent = t("arena"); $("#lSet").textContent = t("settings");
  $("#arenaBtn").classList.toggle("lock", !arenaOpen());
  const r = rareReady(), RB = $("#rareBtn");
  RB.style.display = r ? "flex" : "none";
  if (r) { RB.innerHTML = `<img src="${robotThumb(r.id, 0, 128, true)}"><div><b>${t("rareTitle")}</b><span>${t("rareGo")} ›</span></div>`; RB.onclick = () => { SFX.click(); playRare(r); }; }
  const TS = $("#trophyShelf"); if (TS) { TS.innerHTML = TROPHIES.slice(0, 5).map(T => `<span class="${(SV.trophies || []).includes(T.id) ? "" : "off"}">${trophyImg(T.id, 44)}</span>`).join("") + `<b>${(SV.trophies || []).length}/${TROPHIES.length}</b>`; TS.onclick = () => { SFX.click(); openTrophies(); }; }
  coinsUpd();
}
function trophyImg(id, s) { const T = TROPHIES.find(x => x.id === id) || {}; return `<img src="art/trophy/${id}.webp" style="width:${s}px;height:${s}px;object-fit:contain" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${T.emo || "🏆"}',style:'font-size:${Math.round(s * 0.8)}px'}))">`; }
function openTrophies() {
  const own = SV.trophies || [];
  modal(`<h3>${t("trophyRoom", { a: own.length, b: TROPHIES.length })}</h3><div class="troGrid">${TROPHIES.map(T => `<div class="${own.includes(T.id) ? "" : "off"}">${trophyImg(T.id, 64)}<b>${own.includes(T.id) ? tn("tro_" + T.id) : "???"}</b><small>${tn("trd_" + T.id)}</small></div>`).join("")}</div>
    <button class="btn ghost" id="mX">${t("close")}</button>`);
  $("#mX").onclick = () => { SFX.click(); closeModal(); };
}
function nextMatch() {
  for (let c = 0; c < CHAPTERS.length; c++) for (let i = 0; i < 6; i++) if (!SV.stars[c + "-" + i]) return [c, i];
  return [CHAPTERS.length, 0];
}
function rareReady() { return RARE.find(r => !SV.owned.includes(r.id) && r.test(SV)) || null; }
function playRare(r) {
  CUR = { kind: "rare" };
  const o = { r: r.id, habit: "trick", boss: true, mix: ["quick", "double"], lv: 3, name: tn(r.id) };
  playCuts(rareStory(r.id), () => vsIntro(o, boosts => startPlay({ kind: "rare", rare: r.id, bg: r.bg, env: null, boosts, opp: o })));
}
function bestTitle() { const T = SV.titles || []; for (let i = TITLES.length - 1; i >= 0; i--) if (T.includes(TITLES[i])) return TITLES[i]; return T.includes("panmak") ? "panmak" : null; }
function chapterOpen(c) { return c === 0 || !!SV.stars[(c - 1) + "-5"]; }
function arenaOpen() { return !!SV.stars["1-5"]; }
function oppName(o) { if (o.r === "mirror") return tn("mirror"); return o.tint ? tn(o.r) + " " + (o.tint / 10 % 9 + 2) + (LANG === "ko" ? "호" : "") : tn(o.r); }
function habitHint(h) {
  const ko = { rhythm: "느리게·빠르게 번갈아 밀어요", sleepy: "자주 버텨요 — 「!」 때 끊어 보세요", steady: "박자가 일정해요", quick: "예고가 짧아요", heavy: "한 번에 세 걸음 밀어요", trick: "가짜 「?」를 띄워요", double: "두 번 연달아 밀어요", mirror: "나와 똑같이 움직여요", practice: "" };
  const en = { rhythm: "Alternates slow and fast", sleepy: "Braces a lot — cut it on \"!\"", steady: "Keeps a steady beat", quick: "Short warnings", heavy: "Pushes three steps at once", trick: "Shows a fake \"?\"", double: "Pushes twice in a row", mirror: "Moves just like you", practice: "" };
  return (LANG === "ko" ? ko : en)[h] || "";
}

$("#playBtn").onclick = () => { SFX.click(); const [c, i] = nextMatch(); if (c >= CHAPTERS.length) return openArena(); playStory(c, i); };
$("#chapBtn").onclick = () => { SFX.click(); openChapters(); };
$("#robBtn").onclick = () => { SFX.click(); openRobots(); };
$("#shopBtn").onclick = () => { SFX.click(); openShop(); };
$("#dexBtn").onclick = () => { SFX.click(); openDex(); };
$("#arenaBtn").onclick = () => { SFX.click(); if (!arenaOpen()) return toast(t("arenaLock")); openArena(); };
$("#set2Btn").onclick = () => { SFX.click(); openSettings(); };

/* ═════════════ 대회(장) ═════════════ */
function openChapters() {
  show("chap"); $("#chapT").textContent = t("chapters"); coinsUpd();
  const [nc, ni] = nextMatch();
  let h = "";
  CHAPTERS.forEach((C, c) => {
    const open = chapterOpen(c);
    let got = 0; for (let i = 0; i < 6; i++) got += SV.stars[c + "-" + i] || 0;
    h += `<div class="chap ${open ? "" : "lock"}"><div class="hd" style="background-image:url(art/bg/${C.bg}.jpg)"><b>${t("chapter", { n: c + 1 })} · ${tn("ch" + (c + 1))} <small style="font-size:14px">(${t("cls_" + TITLES[c])})</small></b><i>★ ${got}/18</i></div><div class="opps">`;
    C.opp.forEach((o, i) => {
      const s = SV.stars[c + "-" + i] || 0, can = open && (i === 0 || SV.stars[c + "-" + (i - 1)]);
      const met = SV.met.includes(oppKey(o)) || can;
      const img = robotThumb(o.r === "mirror" ? SV.robot : o.r, o.r === "mirror" ? 180 : o.tint, 128, !met);
      h += `<button class="opp ${o.boss ? "boss" : ""} ${c === nc && i === ni ? "next" : ""}" data-c="${c}" data-i="${i}" ${can ? "" : "disabled"}><img src="${img}"><span class="st">${"★".repeat(s)}${"☆".repeat(3 - s)}</span></button>`;
    });
    h += `</div></div>`;
  });
  $("#chapList").innerHTML = h;
  document.querySelectorAll("#chapList .opp").forEach(b => b.onclick = () => { SFX.click(); playStory(+b.dataset.c, +b.dataset.i); });
  const nx = $("#chapList .next"); if (nx) nx.scrollIntoView({ block: "center" });
}
function oppKey(o) { return o.r + "_" + (o.tint || 0); }

/* 경기 시작 전: 장 처음이면 이야기 → 대진 소개 → 경기 */
let CUR = null;
function playStory(c, i) {
  const C = CHAPTERS[c], o = C.opp[i];
  CUR = { kind: "story", c, i };
  const go = () => vsIntro({ r: o.r, tint: o.tint, name: oppName(o), habit: o.habit, boss: o.boss }, boosts =>
    startPlay({ kind: "story", ch: c, idx: i, bg: C.bg, env: C.env, boosts, opp: { ...o, name: oppName(o) } }));
  if (i === 0 && !SV["seen_" + C.key]) { SV["seen_" + C.key] = 1; save(); playCuts(story(C.key), go); }
  else go();
}
function vsIntro(o, then) {
  show("vs");
  const me = SV.robot, look = SV.look[me] || {}, paint = PAINTS.find(p => p.id === look.paint) || PAINTS[0];
  $("#vsP").src = robotThumb(me, paint.hue, 256); $("#vsPn").textContent = tn(me);
  $("#vsO").src = robotThumb(o.r === "mirror" ? me : o.r, o.r === "mirror" ? (paint.hue + 180) % 360 : o.tint, 256); $("#vsO").style.transform = "scaleX(-1)";
  $("#vsOn").textContent = o.name; $("#vsOs").textContent = o.boss ? "👑 " + t("final_") : "";
  $("#vsH").textContent = habitHint(o.habit); $("#vsH").style.display = habitHint(o.habit) ? "block" : "none";
  // 애니메이션 다시 걸기
  document.querySelectorAll("#vs .side, #vs .vsT").forEach(e => { e.style.animation = "none"; e.offsetWidth; e.style.animation = ""; });
  SFX.gong(); haptic(1);
  const owned = BOOSTERS.filter(b => (SV.boost[b.id] || 0) > 0);
  const P = $("#vsBoost");
  if (!SV.boostOn || !owned.length) { P.style.display = "none"; setTimeout(() => then([]), 1500); return; }
  // 부스터 고르기(최대 2개) — 고르지 않아도 된다
  const sel = [];
  const draw = () => {
    P.innerHTML = `<div class="bt">${t("boostPick")}</div><div class="bl">${BOOSTERS.map(b => {
      const n = SV.boost[b.id] || 0, on = sel.includes(b.id);
      return `<button class="bo ${on ? "on" : ""}" data-id="${b.id}" ${n ? "" : "disabled"}><img src="art/boost/${b.id}.webp" alt=""><span>${tn("b_" + b.id)}</span><i>${t("have", { n })}</i></button>`; }).join("")}</div>
      <button class="btn" id="vsGo">${sel.length ? t("start") : t("boostNone")}</button>`;
    P.querySelectorAll(".bo").forEach(e => e.onclick = () => {
      const id = e.dataset.id, k = sel.indexOf(id);
      if (k >= 0) sel.splice(k, 1); else if (sel.length < BOOST_MAX) sel.push(id); else { SFX.bounce(); return; }
      SFX.click(); haptic(1); draw();
    });
    $("#vsGo").onclick = () => { SFX.click(); P.style.display = "none"; sel.forEach(id => SV.boost[id]--); save(); then(sel.slice()); };
  };
  P.style.display = "block"; draw();
}
function startPlay(spec) {
  const o = spec.opp;
  if (o.r !== "mirror" && !SV.met.includes(oppKey(o))) { SV.met.push(oppKey(o)); save(); }
  startMatch(spec);
  show("play");
}

/* ═════════════ 경기 끝 → 결과 ═════════════ */
function onMatchEnd(won, stars) {
  const spec = M.spec;
  // 1:2 로 졌을 때 광고 보고 마지막 판 다시(경기당 1번)
  if (!won && M.wins[0] === 1 && !M.adMoreUsed && adCanReward() && spec.kind !== "practice") {
    modal(`<h3>${t("lose")}</h3><div class="rsub">${t("rewardMoreSub")}</div>
      <button class="btn gold" id="mMore">▶ ${t("rewardMore")}</button><button class="btn ghost" id="mNo">${t("close")}</button>`);
    $("#mMore").onclick = () => { SFX.click(); closeModal(); showRewarded(r => { if (r === "ok" && M) { rematchLastRound(); show("play"); } else { toast(t(r === "skipped" ? "adSkip" : "adFail")); finishMatch(won, stars); } }); };
    $("#mNo").onclick = () => { SFX.click(); closeModal(); finishMatch(won, stars); };
    return;
  }
  finishMatch(won, stars);
}
function finishMatch(won, stars) {
  const spec = M.spec;
  SV.played++;
  if (SV.trial && SV.trial.left > 0) { SV.trial.left--; if (SV.trial.left <= 0) SV.trial = null; }
  let coins = 0, sub = "", friend = null;
  if (spec.kind === "story") {
    const key = spec.ch + "-" + spec.idx, before = SV.stars[key] || 0;
    if (won) { coins = 10 + stars * 5; SV.stars[key] = Math.max(before, stars); }
    if (won && !before) { SV.techProg = (SV.techProg || 0) + 1; const nx = TECH_LIST.find(k => !SV.techs.includes(k)); if (nx && SV.techProg % TECH_UNLOCK_EVERY === 0) { SV.techs.push(nx); TECH_GIFT = nx; } }
    sub = won ? (stars === 3 ? t("stars3") : stars === 2 ? t("stars2") : t("stars1")) : "";
    if (won && spec.idx === 5) { const f = FRIEND_OF_CHAPTER[spec.ch + 1]; if (f && !SV.owned.includes(f)) { SV.owned.push(f); friend = f; } }   // 아직 없으면 언제든 친구가 된다
  } else if (spec.kind === "arena") {
    if (won) { coins = spec.today ? 45 : 15; SV.arena.pts++; SV.arena.win++; if (spec.today) SV.arena.todayDone = todayKey(); }
    sub = t("arenaRank", { n: arenaRank() });
  } else if (spec.kind === "practice") { coins = CUR && CUR.recal ? 0 : 10; }   // 다시 재기로 엽전을 벌 수 없게
  else if (spec.kind === "rare") { if (won) { coins = 30; if (!SV.owned.includes(spec.rare)) { SV.owned.push(spec.rare); friend = spec.rare; } } }
  // 숨은 로봇 조건에 쓰는 기록
  const st = SV.stat;
  st.blocks = (st.blocks || 0) + M.stats.blocks; st.perfects = (st.perfects || 0) + (M.stats.perfects || 0);
  if (spec.kind === "story") { if (!won) SV.chLoss[spec.ch] = (SV.chLoss[spec.ch] || 0) + 1; else if (spec.idx === 5 && !(SV.chLoss[spec.ch] > 0)) SV.flawless = (SV.flawless || 0) + 1; }
  st.liftWins = (st.liftWins || 0) + M.roundLog.filter(r => r.w && r.how === "lift").length;
  if (spec.kind === "story") { st.cur3 = won && stars === 3 ? (st.cur3 || 0) + 1 : 0; st.best3 = Math.max(st.best3 || 0, st.cur3); }
  // 친구 도장: 같은 로봇을 3번 이기면 친구
  const gifts = [];
  if (won && spec.opp && STAMP_ROBOTS.includes(spec.opp.r) && !SV.owned.includes(spec.opp.r)) {
    SV.beat[spec.opp.r] = (SV.beat[spec.opp.r] || 0) + 1;
    if (SV.beat[spec.opp.r] >= STAMP_NEED) { SV.owned.push(spec.opp.r); gifts.push(["stamp", spec.opp.r]); }
  }
  // 부스터: 1장 장사를 처음 이기면 열리고 하나씩 선물
  if (spec.kind === "story" && won && spec.ch === 0 && spec.idx === 5 && !SV.boostOn) {
    SV.boostOn = 1; BOOSTERS.forEach(b => SV.boost[b.id] = (SV.boost[b.id] || 0) + 1); gifts.push(["boost"]);
  }
  coins = Math.round(coins * ((ROBOTS[SV.robot].trait || {}).coinMul || 1));
  let parts = 0;
  if (spec.kind !== "practice" && spec.kind !== "rare") {
    SV.winStreak = won ? (SV.winStreak || 0) + 1 : 0;
    parts = partsReward(won); SV.parts = (SV.parts || 0) + parts;
    if (boxRoll(won, M.stats.perfects || 0)) gifts.push(["box"]);
  }
  LAST_PARTS = parts;
  if (TECH_GIFT) { gifts.unshift(["tech", TECH_GIFT]); TECH_GIFT = null; }
  if (M.newTechs && M.newTechs.length) gifts.push(["seen", M.newTechs]);
  TROPHY_PEND = true;   // 트로피 검사는 칭호·친구가 정해진 뒤(결과 화면 선물 차례에서)
  RESULT_GIFTS = gifts;
  // 로봇 단: 경기 수에 따라 오름(게이지가 아주 조금 빨리 참, 최대 +15%)
  const danBefore = danOf(SV.robot);
  SV.dan[SV.robot] = (SV.dan[SV.robot] || 0) + (won ? 1 : 0.5);
  if (danOf(SV.robot) > danBefore) gifts.push(["dan", SV.robot, danOf(SV.robot)]);
  SV.coins += coins; SV.earned = (SV.earned || 0) + coins; save();
  const after = () => showResult(won, stars, coins, sub, spec, friend);
  if (spec.kind === "story" && won && spec.idx === 5) {
    const ttl = TITLES[spec.ch]; SV.titles = SV.titles || []; if (!SV.titles.includes(ttl)) SV.titles.push(ttl); save();
    playCeremony(SV.robot, t("ttl_" + ttl), CHAPTERS[spec.ch].bg, after, CH_TROPHY[spec.ch]); return;
  }
  if (spec.kind === "arena") {                                      // 판막음: 모래판 겨루기 5연승
    SV.arena.streak = won ? (SV.arena.streak || 0) + 1 : 0;
    if (SV.arena.streak === 5) { SV.titles = SV.titles || []; if (!SV.titles.includes("panmak")) { SV.titles.push("panmak"); save(); playCeremony(SV.robot, t("ttl_panmak"), "final", after); return; } }
    save();
  }
  after();
}
function showResult(won, stars, coins, sub, spec, friend) {
  show("result"); bgmPlay(won ? "win" : "lose");
  $("#rSeen").textContent = ""; $("#rSeen").classList.remove("on");
  const T = $("#rTitle"); T.textContent = won ? t("matchWin") : t("matchLose"); T.className = won ? "" : "lose";
  const me = SV.robot, lk = SV.look[me] || {}, pt = PAINTS.find(p => p.id === lk.paint) || PAINTS[0];
  $("#rBot").src = robotThumb(me, pt.hue, 256); $("#rBot").className = won ? "happy" : "sad";
  T.style.animation = "none"; T.offsetWidth; T.style.animation = "";
  const st = document.querySelectorAll("#rStars i"); st.forEach(e => e.classList.remove("on"));
  $("#rStars").style.display = spec.kind === "story" ? "flex" : "none";
  $("#rSub").textContent = sub;
  if (won) { SFX.win(); SFX.cheer(0.8); } else SFX.lose();
  for (let i = 0; i < stars; i++) setTimeout(() => { st[i].classList.add("on"); SFX.star(i); haptic(1); }, 450 + i * 300);
  // 엽전 세기
  let n = 0; const el = $("#rCoin"); el.textContent = "0";
  const tick = setInterval(() => { n = Math.min(coins, n + Math.max(1, Math.ceil(coins / 12))); el.textContent = "+" + n; if (n % 3 === 0) SFX.coin(); if (n >= coins) clearInterval(tick); }, 45);
  const goal = nextGoal(false), G = $("#rGoal");
  if (goal) {
    const pct = Math.min(100, Math.round(SV.coins / goal.price * 100)), left = Math.max(0, goal.price - SV.coins);
    G.style.display = "flex";
    G.innerHTML = `<span class="ic">${GEAR_ICON[goal.fx] || "🎁"}</span><span>${left ? t("goalLeft", { name: tn("g_" + goal.id), n: left }) : t("goalReady", { name: tn("g_" + goal.id) })}</span><span class="bar"><i style="width:0"></i></span>`;
    setTimeout(() => { const i = G.querySelector(".bar i"); if (i) i.style.width = pct + "%"; }, 400);
  } else G.style.display = "none";
  let b = "";
  if (won && coins > 0 && adCanReward()) b += `<button class="btn gold ck-adoffer" id="rDbl">▶ ${t("rewardDouble")}</button>`;
  if (spec.kind === "story") {
    b += won ? `<button class="btn" id="rNext">${t("next")}</button><button class="btn ghost" id="rRetry">${t("retry")}</button>`
             : `<button class="btn" id="rRetry">${t("retry")}</button>`;
  } else if (spec.kind === "arena") b += `<button class="btn" id="rArena">${t("next")}</button>`;
  else b += `<button class="btn" id="rHome">${t("next")}</button>`;
  b = b.replace(`<button class="btn ghost" id="rRetry">${t("retry")}</button>`, "");   // 다시·처음으로는 한 줄에 둘
  b += `<div class="row2">${spec.kind === "story" && won ? `<button class="btn ghost" id="rRetry">${t("retry")}</button>` : ""}<button class="btn ghost" id="rHome2">${t("home")}</button></div>`;
  $("#rBtns").innerHTML = b;
  // 교차 홍보(11/27): 세 판에 한 번, 우리 다른 게임 하나를 한 줄로(돌아가며). 광고가 아니라 우리 앱 스토어 링크
  const XP = [["dokkaebi", "g_dk"], ["donggeul", "g_dg"], ["cheonki", "g_ck"], ["jeongsi", "g_js"], ["fusionace", "g_fa"]], xi = SV.played || 0, xa = $("#rXp");
  if (xa) { const on = !PORTAL && xi % 3 === 2, g = XP[Math.floor(xi / 3) % XP.length]; xa.classList.toggle("on", on); if (on) { xa.href = "https://play.google.com/store/apps/details?id=com.mgcommerce." + g[0]; xa.textContent = "🎮 " + t("xpOne", { name: t(g[1]) }); } }
  const lock = () => document.querySelectorAll("#rBtns .btn").forEach(e => e.disabled = true);
  const R = $("#rDbl");
  if (R) R.onclick = () => { SFX.click(); R.disabled = true; showRewarded(r => { if (r === "ok") { SV.coins += coins; save(); $("#rCoin").textContent = "+" + coins * 2; SFX.coin(); R.remove(); } else { R.disabled = false; toast(t(r === "skipped" ? "adSkip" : "adFail")); } }); };
  const nx = $("#rNext"); if (nx) nx.onclick = () => { SFX.click(); lock(); afterStoryMatch(spec, won, () => { const [c, i] = nextMatch(); if (c >= CHAPTERS.length) goHome(); else playStory(c, i); }); };
  const rt = $("#rRetry"); if (rt) rt.onclick = () => { SFX.click(); lock(); playStory(spec.ch, spec.idx); };
  const ra = $("#rArena"); if (ra) ra.onclick = () => { SFX.click(); openArena(); };
  const rh = $("#rHome"); if (rh) rh.onclick = () => { SFX.click(); if (spec.kind === "practice") afterPractice(); else goHome(); };
  $("#rHome2").onclick = () => { SFX.click(); if (spec.kind === "practice") afterPractice(); else afterStoryMatch(spec, won, goHome); };
  // 전면 광고: 결과 집계가 끝난 뒤(버튼을 누른 직후가 아니라). 처음 3경기 없음 · 3경기마다 · 120초 간격 · 보상형 직후 없음 · 이야기 앞뒤 없음
  const storyNext = spec.kind === "story" && won && spec.idx === 5;
  if (!storyNext && interstitialDue()) {      // 전면 광고 차례면 광고가 닫힐 때까지 결과 버튼을 숨긴다(「다음」 대신 광고가 눌리지 않게)
    const B = $("#rBtns"); B.style.visibility = "hidden";
    const back = () => { B.style.visibility = ""; };
    setTimeout(() => { if (SCREEN !== "result" || !maybeInterstitial(back)) back(); }, 1300);
  }
  const q = []; if (friend) q.push(["friend", friend]); q.push(...RESULT_GIFTS); RESULT_GIFTS = [];
  if (TROPHY_PEND) { TROPHY_PEND = false; for (const id of trophyNew()) q.push(["trophy", id]); save(); }
  if (q.length) { lock(); runGifts(q, () => document.querySelectorAll("#rBtns .btn").forEach(e => e.disabled = false)); }
}
function afterStoryMatch(spec, won, then) {
  if (spec.kind === "story" && won && spec.idx === 5 && !SV["seen_" + CHAPTERS[spec.ch].key + "end"]) {
    SV["seen_" + CHAPTERS[spec.ch].key + "end"] = 1; save();
    playCuts(story(CHAPTERS[spec.ch].key + "end"), then); return;
  }
  then();
}
let RESULT_GIFTS = [], TECH_GIFT = null, LAST_PARTS = 0, TROPHY_PEND = false;
function runGifts(q, done) {
  const g = q.shift(); if (!g) { done(); return; }
  const next = () => runGifts(q, done);
  if (g[0] === "friend") newFriendPopup(g[1], next);
  else if (g[0] === "stamp") newFriendPopup(g[1], next, t("stampNew", { name: tn(g[1]) }));
  else if (g[0] === "dan") {
    const id = g[1], d = g[2], tr = danTrait(d);
    SFX.win(); SFX.cheer(1); haptic(3);
    modal(`<div class="lvup"><div class="lvglow"></div><img src="${robotThumb(id, 0, 256)}"></div>
      <h3 class="lvT">${tn(id)} ${t("rank", { n: d })}!</h3>
      <div class="rsub" style="opacity:1;font-size:17px;line-height:1.7">⚡ ${t("lvGauge", { n: Math.round((tr.gaugeMul - 1) * 100) })}${tr.bigStepsAdd ? "<br>💪 " + t("lvBig") : ""}${tr.blockAdd ? "<br>🛡 " + t("lvBlock") : ""}${d >= 3 ? "<br>✨ " + t("lvAura") : ""}</div>
      <button class="btn gold" id="mOk">${t("close")}</button>`);
    $("#mOk").onclick = () => { SFX.click(); closeModal(); next(); };
  }
  else if (g[0] === "tech") {                                   // 기술 해금!
    const k = g[1]; SFX.win(); SFX.cheer(1); haptic(3);
    modal(`<div class="lvup"><div class="lvglow"></div><div style="font-size:64px;line-height:1.4">🤼</div></div>
      <h3 class="lvT">${t("techUnlock")}</h3><div class="rsub" style="opacity:1;font-size:20px;font-weight:400">${t("t_" + k).replace(/!$/, "")}</div>
      <div class="rsub" style="opacity:1">${tn("td_" + k)}</div><div class="rsub">${t("techUnlockSub", { n: SV.techs.length })}</div>
      <button class="btn gold" id="mOk">${t("close")}</button>`);
    $("#mOk").onclick = () => { SFX.click(); closeModal(); next(); };
  }
  else if (g[0] === "trophy") {                                // 트로피: 빛나며 내려와 진열장에
    SFX.win(); SFX.cheer(1); haptic(3);
    modal(`<div class="lvup trophyDrop"><div class="lvglow" style="background:radial-gradient(circle,#ffe27aee,transparent 70%)"></div>${trophyImg(g[1], 200)}</div>
      <h3 class="lvT">${t("trophyNew")}</h3><div class="rsub" style="opacity:1;font-size:19px;font-weight:400">${tn("tro_" + g[1])}</div><div class="rsub">${tn("trd_" + g[1])}</div>
      <button class="btn gold" id="mOk">${t("close")}</button>`);
    $("#mOk").onclick = () => { SFX.click(); closeModal(); next(); };
  }
  else if (g[0] === "box") {                                    // 로봇 상자를 받음
    SFX.win(); haptic(2);
    modal(`<div class="lvup"><div class="lvglow"></div><div style="font-size:72px;line-height:1.3" class="upfly">🎁</div></div><h3 class="lvT">${t("boxGot")}</h3>
      <div class="rsub" style="opacity:1">${t("boxHave", { n: SV.boxes })}</div><button class="btn gold" id="mOk">${t("boxOpenNow")}</button><button class="btn ghost" id="mX">${t("later")}</button>`);
    $("#mOk").onclick = () => { SFX.click(); closeModal(); openBox(next); };
    $("#mX").onclick = () => { SFX.click(); closeModal(); next(); };
  }
  else if (g[0] === "seen") {   // 결과 화면 위쪽 알림이 「승리」 글자를 가려서(11/28) → 결과 카드 안 한 줄로
    const msg = "📖 " + t("techSeen", { name: g[1].map(k => t("t_" + k).replace(/!$/, "")).join(", ") }), L = $("#rSeen");
    if (SCREEN === "result" && L) { L.textContent = msg; L.classList.remove("on"); L.offsetWidth; L.classList.add("on"); } else toast(msg);
    next(); }
  else if (g[0] === "boost") {
    SFX.win(); haptic(2);
    modal(`<h3>${t("boostGift")}</h3><div class="items" style="grid-template-columns:repeat(4,1fr)">${BOOSTERS.map(b => `<div class="item"><div class="sw"><img src="art/boost/${b.id}.webp"></div><span style="font-size:13px">${tn("b_" + b.id)}</span></div>`).join("")}</div>
      <div class="rsub" style="opacity:1;margin-top:10px">${t("boostPick")}</div><button class="btn blue" id="mOk">${t("close")}</button>`);
    $("#mOk").onclick = () => { SFX.click(); closeModal(); next(); };
  } else next();
}
function newFriendPopup(id, done, msg) {
  SFX.win(); haptic(2);
  modal(`<h3>${t("newFriend")}</h3><img src="${robotThumb(id, 0, 256)}" style="width:60%;animation:vsP .5s"><div class="rsub" style="opacity:1;font-size:19px">${msg || t("newFriendSub", { name: tn(id) })}</div><div class="rsub" style="opacity:1;color:#3d7be0">⭐ ${tn("t_" + id)}</div>
    <button class="btn ghost" id="mClose">${t("close")}</button><button class="btn blue" id="mUse">${t("useNow")}</button>`);
  $("#mUse").onclick = () => { SV.robot = id; save(); SFX.click(); closeModal(); done && done(); };
  $("#mClose").onclick = () => { SFX.click(); closeModal(); done && done(); };
}

/* ═════════════ 이야기 컷 ═════════════ */
let ST = null;
function playCuts(cuts, then) {
  if (!cuts || !cuts.length) { then(); return; }
  ST = { cuts, i: 0, then };
  show("story"); $("#stSkip").textContent = t("skip"); $("#stTap").textContent = t("tapToGo");
  bgmPlay(cuts[0][1] || "menu");
  storyShow();
}
function storyShow() {
  const [who, bg, text, pic] = ST.cuts[ST.i];
  const P = $("#stPic"); P.style.display = pic ? "block" : "none"; if (pic) { P.src = pic; P.style.animation = "none"; P.offsetWidth; P.style.animation = ""; }
  $("#stBg").style.backgroundImage = `url(art/bg/${bg}.jpg)`;
  const isPerson = PEOPLE_IDS.includes(who);
  const W = $("#stWho");
  W.src = isPerson ? `art/people/${who}.webp` : robotThumbFull(who);
  W.className = "who " + (["saebom", "kkang"].includes(who) ? "l" : "r") + " pop";
  W.style.transform = !isPerson && !["kkang"].includes(who) ? "scaleX(-1)" : "";   // 상대 로봇은 왼쪽을 보게
  $("#stName").textContent = tn(who);
  $("#stName").style.background = ["saebom", "kkang", "grandpa"].includes(who) ? "var(--blue)" : "var(--red)";
  $("#stText").textContent = text;
  SFX.click();
}
function robotThumbFull(id) { return robotThumb(id, 0, 512); }
function storyNext() { if (!ST) return; ST.i++; if (ST.i >= ST.cuts.length) storyEnd(); else storyShow(); }
function storyEnd() { if (!ST) return; const f = ST.then; ST = null; f(); }
$("#story").addEventListener("pointerup", e => { if (e.target.id === "stSkip") return; storyNext(); });
$("#stSkip").onclick = () => { SFX.click(); storyEnd(); };

/* ═════════════ 내 로봇 ═════════════ */
function lockHint(id) {
  const ch = Object.keys(FRIEND_OF_CHAPTER).find(k => FRIEND_OF_CHAPTER[k] === id);
  if (ch) return t("unlockBy", { ch });
  if (STAMP_ROBOTS.includes(id)) return "🤝 " + t("stampLeft", { n: STAMP_NEED - (SV.beat[id] || 0) });
  if (ROBOTS[id].rare) return "🔍 " + tn("h_" + id);
  if (ROBOTS[id].box) return "🎁 " + t("boxOnly");
  return "";
}
function openRobots() {
  show("robots");
  const rares = PLAYABLE.filter(id => ROBOTS[id].rare), found = rares.filter(id => SV.owned.includes(id)).length;
  $("#robT").textContent = t("robots") + " " + SV.owned.length + "/" + PLAYABLE.length;
  let h = `<div class="boxBar"><span><b>🎁 ${SV.boxes || 0} · 🔩 ${SV.parts || 0}</b> · ${t("boxPity", { n: Math.max(1, BOX.pity - (SV.boxPity || 0)) })}<br><small>${t("boxOdds")}</small></span>${SV.boxes > 0 ? `<button class="btn gold" id="boxBtn" style="width:auto;padding:6px 12px;margin:0;font-size:15px;flex:none">${t("boxOpenShort")}</button>` : ""}</div>
    <div class="rareBar">✨ ${t("rareFound", { a: found, b: rares.length })}</div>`;
  [...PLAYABLE].sort((a, b) => TIERS.indexOf(tierOf(a)) - TIERS.indexOf(tierOf(b))).forEach(id => {
    const own = SV.owned.includes(id), sel = SV.robot === id, rare = ROBOTS[id].rare, tr = tierOf(id), ti = TIER_INFO[tr];
    h += `<button class="card t-${tr} ${sel ? "sel" : ""} ${own ? "" : "lock"} ${rare ? "rare" : ""}" data-id="${id}"><img src="${robotThumb(id, 0, 256, !own, own ? lvOf(id) : 0)}">
      <div class="nm">${own ? tn(id) : "???"}</div><span class="tierB" style="background:${ti.col}">${t("tier_" + tr)}</span>
      <div class="tr">${own ? "⭐ " + tn("t_" + id) : lockHint(id)}</div>
      <div style="font-size:13px;color:#3d7be0">${own ? (sel ? t("selected") + " · " : "") + t("lvl", { n: lvOf(id), m: capOf(id) }) : ""}</div></button>`;
  });
  $("#robList").innerHTML = h;
  const bb = $("#boxBtn"); if (bb) bb.onclick = () => { SFX.click(); openBox(() => openRobots()); };
  document.querySelectorAll("#robList .card").forEach(b => b.onclick = () => {
    const id = b.dataset.id; SFX.click();
    if (!SV.owned.includes(id)) { const [cp, cc] = craftCost(id); modal(`<h3>${t("unknown")}</h3><img src="${robotThumb(id, 0, 256, true)}" style="width:50%"><span class="tierB" style="background:${TIER_INFO[tierOf(id)].col}">${t("tier_" + tierOf(id))}</span><div class="rsub" style="opacity:1;font-size:18px">${lockHint(id)}</div>
      <button class="btn blue" id="mCraft" ${canCraft(id) ? "" : "disabled"}>${t("craftBtn", { p: cp, c: cc })}</button><div class="rsub">${t("partsN", { n: SV.parts || 0 })} · ${t("coinsN", { n: SV.coins })}</div><button class="btn ghost" id="mX">${t("close")}</button>`); $("#mX").onclick = () => { SFX.click(); closeModal(); }; const cb = $("#mCraft"); if (cb) cb.onclick = () => { if (doCraft(id)) { SFX.win(); haptic(3); closeModal(); newFriendPopup(id, () => openRobots()); } }; return; }
    const [home, like, quote] = profile(id);
    modal(`<h3>${tn(id)}</h3><img src="${robotThumb(id, 0, 256, false, lvOf(id))}" style="width:52%;animation:vsP .4s">
      <div class="quote">“${quote}”</div>
      <div class="opt"><span>${t("profHome")}</span><span>${home}</span></div><div class="opt"><span>${t("profLike")}</span><span>${like}</span></div>
      <div class="opt"><span>${t("trait")}</span><span>${tn("t_" + id)}</span></div>
      ${statPanel(id)}
      ${SV.robot === id ? `<button class="btn ghost" id="mX">${t("close")}</button>` : `<button class="btn ghost" id="mX">${t("close")}</button><button class="btn blue" id="mSel">${t("select")}</button>`}`);
    $("#mX").onclick = () => { SFX.click(); closeModal(); };
    const s = $("#mSel"); if (s) s.onclick = () => { SV.robot = id; save(); SFX.click(); haptic(1); closeModal(); openRobots(); };
    bindStatPanel(id);
  });
}
/* 능력치 막대 + 특별 능력 + 키우기 + 물려주기 */
function statPanel(id, gained) {
  const S = statsOf(id), c = upCost(id), tr = tierOf(id), lv = lvOf(id), cap = capOf(id);
  const bars = STATS.map(k => `<div class="stb"><span>${t("st_" + k)}</span><i><b class="${gained && gained[k] ? "up" : ""}" style="width:${S[k] * 10}%"></b></i><span>${S[k]}${gained && gained[k] ? `<small style="color:#e8a317"> +${gained[k]}</small>` : ""}</span></div>`).join("");
  const passTo = SV.owned.filter(o => canPass(id, o));
  return `<div style="margin:8px 0"><span class="tierB" style="background:${TIER_INFO[tr].col}">${t("tier_" + tr)}</span> <b>${t("lvl", { n: lv, m: cap })}</b></div>${bars}
    <div class="opt"><span>${t("special")}</span><span>${t("sp_" + specialOf(id))}</span></div>
    ${c ? `<button class="btn gold" id="mUp" ${canUp(id) ? "" : "disabled"}>${t("upBtn", { c: c[0], p: c[1] })}</button><div class="rsub">${t("partsN", { n: SV.parts || 0 })} · ${t("coinsN", { n: SV.coins })}</div>` : `<div class="rsub" style="opacity:1">${t("upMax")}</div>`}
    ${passTo.length ? passTo.map(o => `<button class="btn blue" data-pass="${o}">${t("passBtn", { name: tn(o) })}</button>`).join("") : ""}`;
}
function upPartText(id, lv) { const a = upLook(id, lv - 1), b = upLook(id, lv), out = [];
  if (a.arm !== b.arm) out.push(t(b.arm === "#c9a13b" ? "upArmBrass" : "upArmIron")); if (a.foot !== b.foot) out.push(t(b.foot === "jet" ? "upFootJet" : "upFootWheel")); if (!a.aura && b.aura) out.push(t("upAura"));
  return out.length ? "🔧 " + out.join(" · ") : ""; }
function bindStatPanel(id) {
  const u = $("#mUp"); if (u) u.onclick = () => {
    const before = statsOf(id); if (!doUp(id)) return;
    const after = statsOf(id), gained = {}; STATS.forEach(k => { if (after[k] > before[k]) gained[k] = after[k] - before[k]; });
    SFX.win(); SFX.star(3); haptic(3); closeModal();
    const L1 = lvOf(id);
    modal(`<div class="upBA"><div><img src="${robotThumb(id, 0, 200, false, L1 - 1)}"><small>Lv.${L1 - 1}</small></div><b>➜</b><div class="lvup" style="margin:0"><div class="lvglow"></div><img class="upfly" src="${robotThumb(id, 0, 256, false, L1)}"><small>Lv.${L1}</small></div></div>
      <div class="rsub" style="opacity:1">${upPartText(id, L1)}</div><h3 class="lvT">${t("upDone", { n: L1 })}</h3>${statPanel(id, gained)}<button class="btn ghost" id="mX">${t("close")}</button>`);
    $("#mX").onclick = () => { SFX.click(); closeModal(); openRobots(); }; bindStatPanel(id);
  };
  document.querySelectorAll("[data-pass]").forEach(b => b.onclick = () => {
    const to = b.dataset.pass, r = doPass(id, to); if (!r) return; SFX.win(); haptic(3); closeModal();
    modal(`<h3>${t("passDone", { name: tn(to), a: r.before, b: r.after })}</h3><img class="upfly" src="${robotThumb(to, 0, 256)}" style="width:50%"><div class="rsub" style="opacity:1">${t("passLeft", { c: r.coins, p: r.parts })}</div><button class="btn gold" id="mX">${t("close")}</button>`);
    $("#mX").onclick = () => { SFX.click(); closeModal(); openRobots(); };
  });
}
/* 로봇 상자 열기: 흔들 → 펑 → 등급 빛 → 로봇(새 로봇이면 친구, 이미 있으면 엽전·부품) */
function openBox(done) {
  const r = boxOpen(); if (!r) { done && done(); return; }
  const ti = TIER_INFO[r.tier], big = r.tier === "legend" || r.tier === "rare";
  SFX.click(); haptic(2);
  const shake = r.tier === "legend" ? 2.6 : big ? 2.0 : 1.1;   // 희귀 이상은 더 오래 흔들린다
  modal(`<div class="boxOpen"><div class="boxShake" style="animation-duration:${big ? 0.12 : 0.18}s">🎁</div><div class="boxHint" style="color:${ti.light}">${big ? "✨✨✨" : "✨"}</div></div><h3>${t("boxOpening")}</h3>`);
  let tk = 0; const tiv = setInterval(() => { SFX.creak(); haptic(1); if (++tk > shake * 4) clearInterval(tiv); }, 250);
  setTimeout(() => {
    clearInterval(tiv);
    if (r.tier === "legend") { document.body.classList.add("goldFlash"); setTimeout(() => document.body.classList.remove("goldFlash"), 1600); bgmPlay("cer"); }   // 전설: 화면 전체 금빛 + 풍물
    if (big) { SFX.sig("chime"); SFX.cheer(1); haptic(3); } else SFX.win();
    modal(`<div class="lvup boxBurst"><div class="lvglow" style="background:radial-gradient(circle,${ti.light}${big ? "ff" : "bb"},transparent 70%)"></div><div class="rays" style="--tl:${ti.light}"></div><img class="upfly" src="${robotThumb(r.id, 0, 256)}"></div>
      <span class="tierB" style="background:${ti.col};font-size:15px">${t("tier_" + r.tier)}</span><h3 class="lvT">${r.dup ? tn(r.id) : t("boxNew", { name: tn(r.id) })}</h3>
      <div class="rsub" style="opacity:1">${r.dup ? t("boxDup", { c: r.coins, p: r.parts }) : t("sp_" + specialOf(r.id))}</div>
      ${SV.boxes > 0 ? `<button class="btn gold" id="mMore">${t("boxOpenNow")} (${SV.boxes})</button>` : ""}<button class="btn ghost" id="mX">${t("close")}</button>`);
    $("#mX").onclick = () => { SFX.click(); closeModal(); done && done(); };
    const mm = $("#mMore"); if (mm) mm.onclick = () => openBox(done);
  }, shake * 1000);
}
function danOf(id) { return Math.min(9, 1 + Math.floor((SV.dan[id] || 0) / 4)); }
/* 단이 주는 힘(눈에 보이게 숫자로도 보여 준다): 기운이 2%씩 빨리, 5단부터 크게 밀기 반 걸음, 9단 막기 판정 +0.02초 */
function danTrait(d) { return { gaugeMul: 1 + (d - 1) * 0.02, bigStepsAdd: d >= 5 ? 0.5 : 0, blockAdd: d >= 9 ? 0.02 : 0 }; }

/* ═════════════ 꾸미기 ═════════════ */
let SHOP_CAT = IAP_ON ? "special" : "power", PV = null;
const SHOP_LIST = { belt: BELTS, paint: PAINTS, hat: HATS, dance: DANCES, glove: GEAR.glove, shoe: GEAR.shoe, aura: GEAR.aura, power: GEAR.power };
const GEAR_ICON = { none: "—", pdan: "☯️", pflame: "🔥", pbolt: "⚡", ppetal: "🌸", pdragon: "🐉", fire: "🔥", thunder: "⚡", gold: "✨", cloud: "☁️", wind: "💨", spark: "⚡", star: "⭐", blossom: "🌸", snow: "❄️", rainbow: "🌈" };
function gearOf(id) { const L = SV.look[id] || {}; return { glove: L.glove || "none", shoe: L.shoe || "none", aura: L.aura || "none", power: L.power || "dancheong" }; }
function openShop() {
  show("shop"); $("#shopT").textContent = t("shop"); coinsUpd();
  $("#shopTabs").innerHTML = (IAP_ON ? ["special"] : []).concat(["power", "glove", "shoe", "aura", "belt", "paint", "hat", "dance"]).concat(SV.boostOn ? ["boost"] : []).map(k => `<button class="tab ${k === SHOP_CAT ? "on" : ""} ${k === "special" ? "sp" : ""}" data-k="${k}">${t("cat" + k[0].toUpperCase() + k.slice(1))}</button>`).join("");
  document.querySelectorAll("#shopTabs .tab").forEach(b => b.onclick = () => { SHOP_CAT = b.dataset.k; SFX.click(); openShop(); });
  { const tb = $("#shopTabs"), on = tb.querySelector(".tab.on"); if (on && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = Math.max(0, (on.getBoundingClientRect().left - tb.getBoundingClientRect().left + tb.scrollLeft) - (tb.clientWidth - on.offsetWidth) / 2); }   // 고른 탭이 보이게
  if (SHOP_CAT === "boost") { renderBoostShop(); pvStart(); return; }
  if (SHOP_CAT === "special") { renderIapShop(); pvStart(); return; }
  const me = SV.robot, look = SV.look[me] || (SV.look[me] = {});
  const trialHere = SV.trial && SV.trial.left > 0 && SV.trial.cat === SHOP_CAT;
  const cur = trialHere ? null : (look[SHOP_CAT] || (SHOP_CAT === "belt" ? "blue" : SHOP_CAT === "paint" ? "base" : SHOP_CAT === "hat" ? "none" : SHOP_CAT === "power" ? "dancheong" : "auto"));
  let h = "";
  for (const it of SHOP_LIST[SHOP_CAT]) {
    if (SHOP_CAT === "belt" && it.id === "red") continue;          // 내 쪽은 청샅바 자리 — 홍은 상대 색
    const own = SV.items[SHOP_CAT].includes(it.id);
    let sw = "";
    if (SHOP_CAT === "belt") sw = `<div class="sw" style="background:${it.pattern === "rainbow" ? "linear-gradient(90deg," + it.c.join(",") + ")" : it.pattern === "stripe" ? "repeating-linear-gradient(90deg,#3d7be0 0 10px,#fff 10px 16px)" : it.pattern === "dots" ? "radial-gradient(#fff 22%,transparent 24%) 0 0/14px 14px," + it.c[0] : "linear-gradient(" + it.c[0] + "," + it.c[1] + ")"}"></div>`;
    else if (SHOP_CAT === "paint") sw = `<div class="sw"><img src="${robotThumb(me, it.hue, 112)}"></div>`;
    else if (SHOP_CAT === "hat") sw = `<div class="sw" style="background:var(--soft)">${it.id === "none" ? "—" : `<img src="art/hats/${it.id}.webp">`}</div>`;
    else if (SHOP_CAT === "dance") sw = `<div class="sw" style="background:var(--soft);font-size:30px">${{ auto: "🤖", hop: "🐇", wiggle: "🍑", bow: "🙇", flip: "🤸" }[it.id]}</div>`;
    else sw = `<div class="sw" style="background:${it.c ? `radial-gradient(circle,#fff 10%,${it.c})` : "var(--soft)"};font-size:30px">${GEAR_ICON[it.fx || it.id] || "—"}</div>`;
    h += `<button class="item ${cur === it.id ? "sel" : ""}" data-id="${it.id}">${sw}<span>${["glove", "shoe", "aura", "power"].includes(SHOP_CAT) ? tn("g_" + it.id) : shopName(it.id)}</span>${["glove", "shoe", "aura", "power"].includes(SHOP_CAT) && it.id !== "none" ? `<span style="font-size:11px;opacity:.7">${tn("gd_" + it.id)}</span>` : ""}
      <span class="pr">${SV.trial && SV.trial.cat === SHOP_CAT && SV.trial.id === it.id ? t("trying", { n: SV.trial.left }) : own ? (cur === it.id ? t("equipped") : t("owned")) : `<span class="coin" style="width:16px;height:16px"></span>${it.price}`}</span></button>`;
  }
  // 아직 못 산 것 입어 보기(보상형) — 조건을 광고 전에 글로 보여 준다
  $("#shopList").innerHTML = h;
  document.querySelectorAll("#shopList .item").forEach(b => b.onclick = () => shopTap(b.dataset.id));
  pvStart();
}
function renderBoostShop() {
  const today = todayKey(), adOk = SV.boostAdDay !== today && adCanReward();
  $("#shopList").innerHTML = BOOSTERS.map(b => `<button class="item" data-id="${b.id}"><div class="sw"><img src="art/boost/${b.id}.webp"></div><span>${tn("b_" + b.id)}</span>
    <span style="font-size:12px;opacity:.75;min-height:30px">${tn("bd_" + b.id)}</span><span class="pr"><b style="color:#3d7be0">${t("have", { n: SV.boost[b.id] || 0 })}</b> · <span class="coin" style="width:16px;height:16px"></span>${b.price}</span></button>`).join("");
  document.querySelectorAll("#shopList .item").forEach(e => e.onclick = () => {
    const b = BOOSTERS.find(x => x.id === e.dataset.id);
    modal(`<h3>${tn("b_" + b.id)}</h3><img src="art/boost/${b.id}.webp" style="width:36%"><div class="rsub" style="opacity:1">${tn("bd_" + b.id)}</div>
      <button class="btn blue" id="mBuy" ${SV.coins < b.price ? "disabled" : ""}>${t("buy")} · ${b.price}</button>
      ${SV.boostAdDay === today ? `<div class="rsub">${t("boostAdDone")}</div>` : adOk ? `<button class="btn gold" id="mAd">▶ ${t("boostAd")}</button>` : ""}
      <button class="btn ghost" id="mX">${t("close")}</button>`);
    $("#mBuy").onclick = () => { if (SV.coins < b.price) return toast(t("notEnough")); SV.coins -= b.price; SV.boost[b.id] = (SV.boost[b.id] || 0) + 1; save(); SFX.coin(); haptic(1); closeModal(); openShop(); };
    const a = $("#mAd"); if (a) a.onclick = () => { SFX.click(); closeModal(); showRewarded(r => { if (r === "ok") { SV.boost[b.id] = (SV.boost[b.id] || 0) + 1; SV.boostAdDay = today; save(); toast("✔ " + tn("b_" + b.id)); openShop(); } else toast(t(r === "skipped" ? "adSkip" : "adFail")); }); };
    $("#mX").onclick = () => { SFX.click(); closeModal(); };
  });
}
function shopTap(id) {
  const me = SV.robot, look = SV.look[me] || (SV.look[me] = {}), it = SHOP_LIST[SHOP_CAT].find(x => x.id === id);
  if (SV.items[SHOP_CAT].includes(id)) { look[SHOP_CAT] = id; if (SV.trial && SV.trial.cat === SHOP_CAT) SV.trial = null; save(); SFX.click(); PV && (PV.win = SHOP_CAT === "dance" ? 0 : PV.win); openShop(); return; }
  modal(`<h3>${["glove", "shoe", "aura", "power"].includes(SHOP_CAT) ? tn("g_" + id) : shopName(id)}</h3><div class="rcoin"><span class="coin" style="width:28px;height:28px"></span>${it.price}</div>
    <button class="btn blue" id="mBuy" ${SV.coins < it.price ? "disabled" : ""}>${t("buy")}</button>
    ${adCanReward() ? `<button class="btn gold" id="mTry">▶ ${t("rewardTry")}<small>${t("rewardTrySub")}</small></button>` : ""}
    <button class="btn ghost" id="mX">${t("close")}</button>`);
  $("#mBuy").onclick = () => {
    if (SV.coins < it.price) return toast(t("notEnough"));
    SV.coins -= it.price; SV.items[SHOP_CAT].push(id); look[SHOP_CAT] = id;
    if (SV.trial && SV.trial.cat === SHOP_CAT) SV.trial = null;      // 산 것을 바로 보이게
    save(); SFX.coin(); haptic(2); closeModal(); openShop();
  };
  const tr = $("#mTry"); if (tr) tr.onclick = () => { SFX.click(); closeModal(); showRewarded(r => { if (r === "ok") { SV.trial = { cat: SHOP_CAT, id, left: 3 }; save(); toast("✔ " + shopName(id)); openShop(); } else toast(t(r === "skipped" ? "adSkip" : "adFail")); }); };
  $("#mX").onclick = () => { SFX.click(); closeModal(); };
}
/* 꾸미기 미리보기 — 무대 위에서 승리 동작까지 보여 준다 */
function pvStart() {
  const c = $("#pvCv"), r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  c.width = r.width * dpr; c.height = r.height * dpr;
  PV = { c, x: c.getContext("2d"), t: 0, w: r.width, h: r.height, dpr, pfx: pfxPool(), fxT: 0.3, fxLv: 0 };
}
function pvDraw(dt) {
  if (SCREEN !== "shop" || !PV) return;
  PV.t += dt;
  const { x, w, h, dpr } = PV, me = SV.robot, look = { ...(SV.look[me] || {}) };
  if (SV.trial && SV.trial.left > 0) look[SV.trial.cat] = SV.trial.id;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
  const g = x.createRadialGradient(w / 2, h * 0.85, 10, w / 2, h * 0.85, w * 0.6); g.addColorStop(0, "#f3dfb2"); g.addColorStop(1, "rgba(226,196,141,0)");
  x.fillStyle = g; x.beginPath(); x.ellipse(w / 2, h * 0.9, w * 0.42, h * 0.1, 0, 0, 7); x.fill();
  const paint = PAINTS.find(p => p.id === look.paint) || PAINTS[0];
  const dance = look.dance && look.dance !== "auto" ? look.dance : ROBOTS[me].win;
  const cyc = PV.t % 3.2, wm = cyc < 2 ? winMotion(dance, cyc) : idleMotion(ROBOTS[me].idle, PV.t, 0);
  const s = h * 0.78 / ROBOTS[me].h;
  // 기운 효과 탭: 고른 효과가 실제로 터지는 모습(기술 → 완벽 → 필살 차례로)
  const pw = SHOP_CAT === "power" ? (look.power || "dancheong") : null;
  if (pw) {
    const B = { x: w / 2, y: h * 0.9 - h * 0.38, w: h * 0.36, h: h * 0.44, gy: h * 0.9, side: 1 };
    PV.fxT -= dt; if (PV.fxT <= 0) { PV.fxLv = PV.fxLv % 3 + 1; pfxBurst(PV.pfx, B, pw, PV.fxLv); PV.fxT = 1.3; }
    pfxAura(PV.pfx, B, pw, PV.fxLv === 3 ? 1 : 0.45, dt);
  }
  pfxUpdate(PV.pfx, dt); pfxDraw(PV.pfx, x, true);
  x.save(); x.translate(w / 2, h * 0.9); x.scale(s, s);
  drawStanding(x, me, 0, 0, ROBOTS[me].h, { m: wm, hue: paint.hue, belt: look.belt || "blue", hat: look.hat, cheer: cyc < 2, F: PV_F, gear: { glove: look.glove, shoe: look.shoe, aura: look.aura }, dan: danOf(me) });
  x.restore();
  pfxDraw(PV.pfx, x, false);
}

/* ═════════════ 씨름 수첩(도감) ═════════════ */
function openDex() {
  show("dexS"); $("#dexT").textContent = t("dex"); const old = document.getElementById("techDex"); if (old) old.remove();
  const all = []; CHAPTERS.forEach(C => C.opp.forEach(o => { if (o.r !== "mirror") all.push(o); }));
  const met = all.filter(o => SV.met.includes(oppKey(o))).length;
  $("#dexC").textContent = t("dexCount", { a: met, b: all.length });
  $("#dexList").innerHTML = all.map(o => { const m = SV.met.includes(oppKey(o)); return `<div><img src="${robotThumb(o.r, o.tint, 128, !m)}">${m ? oppName(o) : "???"}</div>`; }).join("");
  // 기술 수첩: 처음 쓴 기술은 이름·한 줄 설명(분류), 아직이면 ???
  const seen = SV.techSeen || [];
  $("#dexList").insertAdjacentHTML("afterend", `<div id="techDex"><h3 style="color:#fff;margin:18px 0 8px">${t("techDex", { a: seen.length, b: TECH_LIST.length })}</h3>${TECH_LIST.map(k => seen.includes(k)
    ? `<div class="tdx"><b>${t("t_" + k).replace(/!$/, "")}</b><span class="tcat">${t("tc_" + TECHS[k].cat)}</span><span>${tn("td_" + k)}</span></div>`
    : `<div class="tdx off"><b>???</b><span class="tcat">${SV.techs.includes(k) ? t("techNotYet") : "🔒"}</span></div>`).join("")}</div>`);
}

/* ═════════════ 모래판 겨루기(비동기) ═════════════
   1차: 앱 안 기록 60개 + 「오늘의 장사」. 서버 연결 자리(ARENA_SERVER)는 비워 둔다 — 붙이는 날 Data safety·방침을 함께 고친다 */
const ARENA_SERVER = null;
function todayKey() { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function arenaRank() { return Math.min(10, 1 + Math.floor(SV.arena.pts / 3)); }
function ghostSpec(i, today) {
  const g = builtinGhost(i), rank = arenaRank();
  const H = HABITS[g.habit];
  return { r: g.r, tint: g.tint, belt: g.belt, hat: g.hat, habit: g.habit, habitObj: H, lv: today ? Math.min(5, rank * 0.5 + 1.5) : Math.min(4.5, (rank - 1) * 0.5 + g.lv * 0.2), boss: !!today, mix: today ? ["quick", "trick", "double"] : [], name: ghostName(g.seed), seed: g.seed };
}
function openArena() {
  show("arena"); $("#arenaT").textContent = t("arenaTitle"); coinsUpd(); bgmPlay("menu");
  const day = Math.floor(Date.now() / 86400000);
  const todayI = (day * 31 + 3) % GHOST_COUNT, picks = [];
  for (let k = 0; picks.length < 3 && k < 50; k++) {              // 같은 상대·오늘의 장사와 겹치지 않게 3명
    const i = (day * 7 + SV.arena.pts * 13 + k * 17 + 5) % GHOST_COUNT;
    const nm = ghostName(builtinGhost(i).seed);
    if (i !== todayI && !picks.some(j => ghostName(builtinGhost(j).seed) === nm) && nm !== ghostName(builtinGhost(todayI).seed)) picks.push(i);
  }
  let h = `<div class="rsub" style="color:#fff;opacity:1;font-size:20px;margin-bottom:10px">${t("arenaSub")} · <b>${t("arenaRank", { n: arenaRank() })}</b></div>`;
  const done = SV.arena.todayDone === todayKey();
  const tg = ghostSpec(todayI, true);
  h += `<button class="arenaCard today" data-i="${todayI}" data-today="1" ${done ? "disabled style='opacity:.5'" : ""}><img src="${robotThumb(tg.r, tg.tint, 160)}" style="transform:scaleX(-1)"><div><b>👑 ${t("arenaToday")}</b>${tg.name}<br><span style="font-size:14px;opacity:.7">${done ? t("arenaTodayDone") : habitHint(tg.habit)}</span></div></button>`;   // 261108 실기: 흐린 카드만 보여 이유를 몰라 계속 누름 → 「오늘 이김 ✓ · 내일 새 장사」
  for (const i of picks) {
    const g = ghostSpec(i, false);
    h += `<button class="arenaCard" data-i="${i}"><img src="${robotThumb(g.r, g.tint, 160)}" style="transform:scaleX(-1)"><div><b>${g.name}</b>${habitHint(g.habit)}</div></button>`;
  }
  $("#arenaList").innerHTML = h;
  document.querySelectorAll("#arenaList .arenaCard").forEach(b => b.onclick = () => {
    SFX.click(); const today = !!b.dataset.today, g = ghostSpec(+b.dataset.i, today);
    const bgs = ["dano", "market", "sea", "snow", "final"];
    vsIntro(g, boosts => startPlay({ kind: "arena", today, bg: bgs[g.seed % bgs.length], env: null, boosts, opp: g }));
  });
}

/* ═════════════ 설정 ═════════════ */
function openSettings() {
  const tog = (id, on) => `<button class="tog ${on ? "on" : ""}" id="${id}">${on ? t("on") : t("off")}</button>`;
  modal(`<h3>${t("settings")}</h3>
    <div class="opt"><span>${t("sound")}</span>${tog("oSfx", SND.sfx && !window.__pq)}</div>
    <div class="opt"><span>${t("music")}</span>${tog("oBgm", SND.bgm && !window.__pq)}</div>
    <div class="opt"><span>${t("vibe")}</span>${tog("oVib", SND.vibe)}</div>
    ${(window.CKN && CKN.available()) ? `<div class="opt"><span>${t("noti")}</span>${tog("oNoti", CKN.isOn())}</div>` : ""}
    <div class="opt"><span>${t("lang")}</span><button class="tog on" id="oLang">${LANG === "ko" ? "한국어" : "English"}</button></div>
    <button class="btn blue" id="oCal" style="font-size:20px">${t("calib")}</button>
    ${AD.privacyReq ? `<button class="btn ghost" id="oPriv">${t("privacyOpt")}</button>` : ""}
    <button class="btn" id="oClose">${t("close")}</button>
    <button class="link" id="oPP">${t("privacy")}</button>
    ${PORTAL ? "" : `<div class="xpromo"><b>${t("moreGames")}</b><a href="https://play.google.com/store/apps/details?id=com.mgcommerce.dokkaebi">${t("g_dk")}</a><a href="https://play.google.com/store/apps/details?id=com.mgcommerce.donggeul">${t("g_dg")}</a><a href="https://play.google.com/store/apps/details?id=com.mgcommerce.cheonki">${t("g_ck")}</a><a href="https://play.google.com/store/apps/details?id=com.mgcommerce.jeongsi">${t("g_js")}</a><a href="https://play.google.com/store/apps/details?id=com.mgcommerce.fusionace">${t("g_fa")}</a></div>`}
    <div style="font-size:13px;opacity:.5;margin-top:6px">${t("credits")} · v1.0.5</div>`);
  const pqOff = () => { if (!window.__pq) return false; window.__pq = false; window.__pqOverride = true; auSet(); openSettings(); SFX.click(); return true; };   // 진동 모드로 꺼진 소리를 직접 켬
  $("#oSfx").onclick = () => { if (pqOff()) return; SND.sfx = SV.sfx = SND.sfx ? 0 : 1; save(); auSet(); openSettings(); SFX.click(); };
  $("#oBgm").onclick = () => { if (pqOff()) return; SND.bgm = SV.bgm = SND.bgm ? 0 : 1; save(); auSet(); openSettings(); SFX.click(); };
  $("#oVib").onclick = () => { SND.vibe = SV.vibe = SND.vibe ? 0 : 1; save(); openSettings(); haptic(2); };
  $("#oLang").onclick = () => { LANG = SV.lang = LANG === "ko" ? "en" : "ko"; save(); document.documentElement.lang = LANG; openSettings(); renderHome(); SFX.click(); };
  $("#oCal").onclick = () => { SFX.click(); closeModal(); startPractice(true); };
  $("#oClose").onclick = () => { SFX.click(); closeModal(); };
  const oN = $("#oNoti"); if (oN) oN.onclick = () => { SFX.click(); CKN.toggle(); };
  $("#oPP").onclick = () => { SFX.click(); closeModal(); $("#ppFrame").src = "privacy.html#" + LANG; $("#ppBack").textContent = t("back"); $("#pp").classList.add("on"); };
  const p = $("#oPriv"); if (p) p.onclick = () => { SFX.click(); adPrivacyForm(); };
}
$("#ppBack").onclick = () => $("#pp").classList.remove("on");

/* ═════════════ 연습(첫 실행·타이밍 다시 재기) ═════════════ */
function startPractice(recal) {
  CUR = { kind: "practice", recal };
  startPlay({ kind: "practice", bg: "junk", env: null, opp: { r: "nureong", habit: "practice", name: tn("nureong") } });
  M.recal = recal;
}
function afterPractice() {
  const recal = CUR && CUR.recal;
  if (recal) { toast(t("calibDone", { ms: SV.calib || 0 })); goHome(); return; }
  SV.firstDone = 1; save();
  playCuts(story("prologue").slice(2), () => { adBoot(); goHome(); });
}

/* ═════════════ 광고 (AdMob — 앱에서만. 개발 중엔 구글 공식 테스트 ID) ═════════════
   UMP 동의: 시작할 때가 아니라 연습 경기 뒤에(첫 판까지 5초 목표). 처음 3경기는 광고가 없으니 늦어도 된다.
   광고 요청은 canRequestAds 일 때만. 출시 직전에 아래 두 ID 를 실제 ID 로 바꾼다. */
const AD = {
  reward: "ca-app-pub-6236741252322658/2627619528",     // 실제 보상형 ssireum_rewarded (261112)
  inter: "ca-app-pub-6236741252322658/3553029249",      // 실제 전면 ssireum_interstitial (261112)
  init: false, can: false, rReady: false, iReady: false, busy: false, earned: false, done: null, lastAd: 0, lastReward: 0, privacyReq: false, booted: false,
  fake: /[?&]fakeads=1/.test(location.search),
};
function adPlugin() { try { const C = window.Capacitor; if (!(C && C.isNativePlatform && C.isNativePlatform())) return null; return (C.Plugins && C.Plugins.AdMob) || null; } catch (e) { return null; } }
async function adBoot() {
  if (AD.booted) return; AD.booted = true;
  const A = adPlugin(); if (!A) { if (AD.fake) { AD.can = AD.rReady = AD.iReady = true; } return; }
  try { await A.initialize({ tagForChildDirectedTreatment: false }); AD.init = true; } catch (e) { return; }
  try {
    let info = await A.requestConsentInfo();
    if (info.isConsentFormAvailable && info.status === "REQUIRED") info = await A.showConsentForm();
    AD.can = info.canRequestAds !== false; AD.privacyReq = info.privacyOptionsRequirementStatus === "REQUIRED";
  } catch (e) { AD.can = true; }
  if (!AD.can) return;
  try {
    await A.addListener("onRewardedVideoAdLoaded", () => { AD.rReady = true; });
    await A.addListener("onRewardedVideoAdFailedToLoad", () => { AD.rReady = false; setTimeout(prepR, 30000); });
    await A.addListener("onRewardedVideoAdReward", () => { AD.earned = true; });
    await A.addListener("onRewardedVideoAdDismissed", () => { adDone(AD.earned ? "ok" : "skipped"); });
    await A.addListener("onRewardedVideoAdFailedToShow", () => { adDone("fail"); });
    await A.addListener("interstitialAdLoaded", () => { AD.iReady = true; });
    await A.addListener("interstitialAdFailedToLoad", () => { AD.iReady = false; setTimeout(prepI, 30000); });
    const iDone = () => { AD.busy = false; holdSound(false); const f = AD.interDone; AD.interDone = null; if (f) f(); prepI(); };
    await A.addListener("interstitialAdDismissed", iDone);
    await A.addListener("interstitialAdFailedToShow", iDone);
  } catch (e) {}
  prepR(); prepI();
}
async function prepR() { const A = adPlugin(); if (!A || !AD.can || AD.rReady) return; try { await A.prepareRewardVideoAd({ adId: AD.reward }); } catch (e) { AD.rReady = false; } }
async function prepI() { const A = adPlugin(); if (!A || !AD.can || AD.iReady) return; try { await A.prepareInterstitial({ adId: AD.inter }); } catch (e) { AD.iReady = false; } }
function adCanReward() { if (SV.noAds) return !AD.busy; return AD.can && AD.rReady && !AD.busy && navigator.onLine !== false; }
function adDone(r) { const f = AD.done; AD.done = null; AD.busy = false; AD.rReady = false; holdSound(false); AD.lastReward = Date.now(); prepR(); if (f) f(r); }
async function showRewarded(cb) {
  if (SV.noAds) { setTimeout(() => cb("ok"), 0); return; }          // 광고 제거 구매자: 광고 없이 바로 보상
  AD.busy = true; AD.earned = false; AD.done = cb; holdSound(true); AD.lastAd = Date.now();
  window.__adShown = (window.__adShown || 0) + 1;
  if (AD.fake) { setTimeout(() => { AD.earned = true; adDone("ok"); AD.rReady = true; }, 500); return; }
  const A = adPlugin(); try { await A.showRewardVideoAd(); } catch (e) { adDone("fail"); }
}
/* 261117 — 처음 3경기를 넘기기 전에 떠나는 사람이 많다. 두 번째 접속부터는 그 접속의 첫 결과에도 띄운다 */
const RS_ITL_KEY = "ssireum.itl.v1";
function rsItl() { try { return JSON.parse(localStorage.getItem(RS_ITL_KEY)) || {}; } catch (e) { return {}; } }
function rsItlSave(o) { try { localStorage.setItem(RS_ITL_KEY, JSON.stringify(o)); } catch (e) {} }
try { const o = rsItl(); o.launch = (o.launch | 0) + 1; rsItlSave(o); } catch (e) {}
function interstitialDue() {
  if (SV.noAds) return false;                                     // (2차) 광고 제거를 산 사람
  const n = SV.played || 0, it = rsItl();
  const firstOfLaunch = (it.launch | 0) >= 2 && (it.shownLaunch | 0) !== (it.launch | 0);
  if (!firstOfLaunch && (n <= 3 || n % 3 !== 0)) return false;   // 처음 3경기 없음, 그 뒤 3경기마다(두 번째 접속부터는 그 접속의 첫 결과도)
  if (Date.now() - AD.lastAd < 120000) return false;              // 직전 광고와 120초
  if (Date.now() - AD.lastReward < 120000) return false;          // 보상형 본 직후 없음
  return AD.can && AD.iReady && !AD.busy;
}
/* 띄웠으면 true. 닫히면 done() — 결과 버튼은 그때 다시 보인다 */
function maybeInterstitial(done) {
  if (!interstitialDue()) return false;
  AD.busy = true; AD.iReady = false; AD.lastAd = Date.now(); holdSound(true); AD.interDone = done || null;
  try { const it = rsItl(); it.shownLaunch = it.launch | 0; rsItlSave(it); } catch (e) {}
  window.__interShown = (window.__interShown || 0) + 1;
  const fin = () => { AD.busy = false; holdSound(false); const f = AD.interDone; AD.interDone = null; if (f) f(); };
  if (AD.fake) { setTimeout(() => { fin(); AD.iReady = true; }, 400); return true; }
  const A = adPlugin(); A.showInterstitial().catch(() => { fin(); prepI(); });
  return true;
}
async function adPrivacyForm() { const A = adPlugin(); if (!A) return; try { await A.showPrivacyOptionsForm(); } catch (e) {} }

/* ═════════════ 유료 상점 자리(IAP_ON=false 면 화면에 안 나온다) ═════════════ */
function iapGrant(it) {
  const g = it.grant;
  if (g.noAds) SV.noAds = true;
  if (g.coins) SV.coins += g.coins;
  if (g.items) for (const k in g.items) for (const id of g.items[k]) if (!SV.items[k].includes(id)) SV.items[k].push(id);
  save(); coinsUpd();
}
/* Google Play 일회성 상품(@capgo/native-purchases, 도깨비·천기와 같은 구조): 결제 확인(purchaseState 1) 뒤에만 지급 → 저장 → 승인(acknowledge).
   산 기록은 SV.iap[id]=1 — 다시 설치해도 시작할 때 getPurchases 로 복원. 브라우저 시험: ?fakeiap=1 */
const IAP = { fake: /[?&]fakeiap=1/.test(location.search), ok: false, busy: false, live: {} };
function npPlugin() { try { const C = window.Capacitor; return (C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.NativePurchases) || null; } catch (e) { return null; } }
const iapItem = sku => IAP_ITEMS.find(i => i.sku === sku);
function iapOwned(it) { SV.iap ??= {}; return !!SV.iap[it.id] || (it.id !== "support" && !!SV.iap.support); }
function iapGive(it, quiet) {
  SV.iap ??= {}; SV.iap[it.id] = 1; iapGrant(it);
  if (!quiet) { SFX.coin(); haptic(2); toast(t("iapDone", { name: t("iap_" + it.id) })); }
  if (SCREEN === "shop") openShop();
}
async function iapBoot() {
  if (!IAP_ON) return;
  if (IAP.fake) { IAP.ok = true; IAP_ITEMS.forEach(i => IAP.live[i.id] = 1); return; }
  const NP = npPlugin(); if (!NP) return;
  try {
    const sup = await NP.isBillingSupported(); if (!sup || !sup.isBillingSupported) return;
    const r = await NP.getProducts({ productIdentifiers: IAP_ITEMS.map(i => i.sku), productType: "inapp" });
    for (const p of (r && r.products) || []) { const it = iapItem(p.identifier); if (it) { IAP.live[it.id] = 1; if (p.priceString) it.price = p.priceString; } }
    IAP.ok = IAP_ITEMS.some(i => IAP.live[i.id]);
    await iapRestore(false);
    if (SCREEN === "shop") openShop();
  } catch (e) { console.warn("[IAP] 초기화 실패", e); }
}
async function iapRestore(manual) {
  if (IAP.fake) { if (manual) toast(t("iapNone")); return; }
  const NP = npPlugin(); if (!NP) { if (manual) toast(t("iapNA")); return; }
  try {
    const pr = await NP.getPurchases({ productType: "inapp" }); let n = 0;
    for (const p of (pr && pr.purchases) || []) {
      const it = iapItem(p.productIdentifier); if (!it || String(p.purchaseState) !== "1") continue;
      SV.iap ??= {}; if (!SV.iap[it.id]) { iapGive(it, true); n++; }
      const tok = p.purchaseToken || p.transactionId;
      if (tok && p.isAcknowledged === false) { try { await NP.acknowledgePurchase({ purchaseToken: tok }); } catch (e) {} }
    }
    if (manual) toast(n ? t("iapRestored", { n }) : t("iapNone"));
  } catch (e) { if (manual) toast(t("iapNA")); }
}
async function iapBuy(it) {
  if (!IAP_ON || IAP.busy) return false;
  if (iapOwned(it)) { toast(t("owned")); return false; }
  if (IAP.fake) { iapGive(it); return true; }
  const NP = npPlugin();
  if (!NP || !IAP.live[it.id]) { toast(t("iapNA")); return false; }
  IAP.busy = true;
  try {
    const p = await NP.purchaseProduct({ productIdentifier: it.sku, productType: "inapp", isConsumable: false });
    if (!p || String(p.purchaseState) !== "1") { toast(t("iapPending")); return false; }
    iapGive(it);
    const tok = p.purchaseToken || p.transactionId;
    if (tok && p.isAcknowledged === false) { try { await NP.acknowledgePurchase({ purchaseToken: tok }); } catch (e) {} }
    return true;
  } catch (e) {
    const m = String((e && (e.message || e.code)) || e);
    if (!/cancel/i.test(m)) { console.warn("[IAP] 구매 실패", e); toast(t("iapFail")); }
    return false;
  } finally { IAP.busy = false; }
}
function renderIapShop() {
  $("#shopList").innerHTML = [...IAP_ITEMS].sort((a, b) => (b.best ? 1 : 0) - (a.best ? 1 : 0)).map(it => {   // 가장 이득(후원 꾸러미)을 맨 앞에
    const own = iapOwned(it);
    return `<button class="item iap ${it.best ? "best" : ""}" data-id="${it.id}">${it.best ? `<b class="ribbon">${t("iapBest")}</b>` : ""}<div class="sw" style="background:var(--soft);font-size:32px">${it.ic}</div><span>${t("iap_" + it.id)}</span>
      <span class="iapd">${t("iapd_" + it.id)}</span><span class="pr">${own ? t("owned") : `<b>${it.price}</b>`}</span></button>`;
  }).join("") + `<button class="item iapRestore" id="iapRs"><span>${t("iapRestore")}</span></button>`;
  document.querySelectorAll("#shopList .item.iap").forEach(b => b.onclick = () => { SFX.click(); const it = IAP_ITEMS.find(x => x.id === b.dataset.id); if (it) iapBuy(it); });
  $("#iapRs").onclick = () => { SFX.click(); iapRestore(true); };
}

/* ═════════════ 입력 ═════════════
   화면 아래 40%: 왼쪽 반 = 버티기, 오른쪽 반 = 밀기. 누르는 순간(pointerdown) 바로 처리한다 */
cv.addEventListener("pointerdown", e => {
  auInit();
  if (SCREEN !== "play" || !M) return;
  const y = e.clientY / LAYOUT.SC, xx = e.clientX / LAYOUT.SC - (LAYOUT.OX || 0);
  if (y < LAYOUT.btnTop - 60) return;
  if (xx < 245) { BTN.brace.down = 1; onBrace(); return; }
  if (xx < 475) { BTN.tech.down = 1; onTechBtn(); return; }
  BTN.push.down = 1; onPush();
}, { passive: true });
let PAD = null;

let SWIPE = null;
document.addEventListener("pointerdown", () => auInit(), { passive: true });
addEventListener("keydown", e => { if (SCREEN !== "play") return; if (e.key === "a") { BTN.brace.down = 1; onBrace(); } if (e.key === "d") { BTN.push.down = 1; onPush(); }
  if (e.key === "s" || e.key === "ArrowUp") { BTN.tech.down = 1; onTechBtn(); } if (e.key === "ArrowRight") onPush(); });

$("#pauseBtn").onclick = () => { SFX.click(); pause(); };
let PAUSED = false;
function pause() {
  if (SCREEN !== "play" || !M || M.ended || PAUSED) return;
  PAUSED = true; holdSound(true);
  modal(`<h3>${t("paused")}</h3><button class="btn blue" id="pRes">${t("resume")}</button><button class="btn ghost" id="pQuit">${t("quit")}</button>`);
  $("#pRes").onclick = () => { closeModal(); PAUSED = false; holdSound(false); SFX.click(); };
  $("#pQuit").onclick = () => { closeModal(); PAUSED = false; holdSound(false); SFX.click(); if (CUR && CUR.kind === "practice") { M = null; return afterPractice(); } goHome(); };
}
document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); holdSound(true); } else if (!AD.busy && !PAUSED) holdSound(false); });
(function () {
  const C = window.Capacitor, App = C && C.Plugins && C.Plugins.App; if (!App) return;
  App.addListener("backButton", () => {
    if ($("#pp").classList.contains("on")) return $("#pp").classList.remove("on");
    if ($("#modal").classList.contains("on")) { if (PAUSED) { closeModal(); PAUSED = false; holdSound(false); } else closeModal(); return; }
    if (SCREEN === "story") return storyEnd();
    if (SCREEN === "play") return pause();
    if (SCREEN === "vs") return;
    if (SCREEN !== "home") return goHome();
    modal(`<h3>${t("exitAsk")}</h3><button class="btn ghost" id="mNo2">${t("no")}</button><button class="btn" id="mYes2">${t("yes")}</button>`);
    $("#mNo2").onclick = () => closeModal(); $("#mYes2").onclick = () => App.exitApp();
  });
})();

/* ═════════════ 매 프레임 ═════════════ */
const TESTMODE = /[?&]test=1/.test(location.search);
/* QA 용 자동 플레이(검사 창구에서만 켠다): skill 0~1 — 1 이면 늘 정확, 낮을수록 늦거나 놓친다 */
let AUTO = 0;
function autoBot(skill) {
  if (!M || M.phase !== "fight") return;
  const O = M.O, A = M._auto || (M._auto = { plan: null });
  if (O.st === "tel" && A.plan !== O) { A.plan = O; A.at = O.stDur - 0.07 + (Math.random() - 0.5) * 0.5 * (1 - skill); A.miss = Math.random() > 0.35 + skill * 0.6; }
  if (O.st === "tel" && !A.miss && O.stT >= A.at && M.now >= M.braceLock) { BTN.brace.down = 1; onBrace(); A.miss = true; }
  if (O.st !== "tel") A.plan = null;
  if (M.P.gauge >= 100 && !M.sigUsed && Math.random() < 0.05) { BTN.tech.down = 1; onTechBtn(); }
  if (O.st === "open") {                                   // 빈틈: 기술 버튼(잘하면 원이 겹칠 때), 가끔 놓쳐서 그냥 민다
    const oid = O.telId + ":" + O.stDur + ":" + (O.brokenUntil || 0); if (A.openAt !== oid) { A.openAt = oid; A.tAt = Math.random() < skill * 0.7 ? rr(0.47, 0.73) : rr(0.12, 1.0); A.useTech = Math.random() < 0.45 + skill * 0.55; }
    if (O.stT >= A.tAt) { A.tAt = 99; if (A.useTech) { BTN.tech.down = 1; onTechBtn(); } else { BTN.push.down = 1; onPush(); } }
  }
  else if (O.st === "idle" && Math.random() < 0.015) { BTN.push.down = 1; onPush(); }
}   // 자동 검사: 시간을 검사가 직접 돌린다
let last = performance.now(), FRAME_AVG = 0.016;
function frame(now) {
  requestAnimationFrame(frame);   // 한 프레임에서 오류가 나도 다음 프레임은 계속(예전엔 맨 끝에 있어 오류 한 번에 화면이 멈춤)
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  // 느린 폰: 평균 프레임이 33ms(30fps)보다 길면 기운 입자를 절반으로(한 번 켜지면 유지)
  FRAME_AVG = FRAME_AVG * 0.97 + rdt * 0.03; if (!PFX_LOW && !TESTMODE && SCREEN === "play" && FRAME_AVG > 0.033) PFX_LOW = true;
  if (!PAUSED && !AD.busy) {
    if (SCREEN === "play" && M && !TESTMODE) { if (AUTO) autoBot(AUTO); matchUpdate(rdt); }
    homeT += rdt;
  }
  try { render(rdt); pvDraw(rdt); } catch (e) { if (!frame.errN) { frame.errN = 1; console.error(e); } }
}
function render(rdt) {
  const H = LAYOUT.H;
  if (LAYOUT.OX) { cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = "#1d2a3a"; cx.fillRect(0, 0, cv.width, cv.height); cx.restore(); }   // 가로 화면 양옆 띠
  cx.clearRect(0, 0, 720, H);
  if (SCREEN === "play" && M) { drawMatch(cx); return; }
  if (SCREEN === "cer") { drawCeremony(cx, rdt); return; }
  // 메뉴 뒤 배경: 내 로봇이 모래판 위에서 숨쉬기
  const bg = SCREEN === "home" ? "sea" : SCREEN === "arena" ? "final" : "dano";
  drawCover(cx, IMG["bg_" + bg], 720, H, 0, -LAYOUT.bgShift);
  if (SCREEN === "home") {
    // 로고와 버튼 사이 빈자리에 세운다(버튼을 가리지 않게)
    const lg = $("#logo").getBoundingClientRect(), hb = $("#homeBot").getBoundingClientRect();
    const gy = hb.top / LAYOUT.SC - 40, room = gy - lg.bottom / LAYOUT.SC - 20;
    cx.save(); cx.fillStyle = "rgba(70,50,30,.25)"; cx.beginPath(); cx.ellipse(360, gy + 10, 260, 60, 0, 0, 7); cx.fill();
    const g = cx.createRadialGradient(360, gy - 10, 20, 360, gy, 250); g.addColorStop(0, "#f3dfb2"); g.addColorStop(1, "#d8b77c");
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(360, gy, 250, 54, 0, 0, 7); cx.fill(); cx.restore();
    const me = SV.robot, look = SV.look[me] || {}, paint = PAINTS.find(p => p.id === look.paint) || PAINTS[0];
    const im = idleMotion(ROBOTS[me].idle, homeT, 0);
    cx.fillStyle = "rgba(60,40,20,.25)"; cx.beginPath(); cx.ellipse(360, gy + 4, 90, 14, 0, 0, 7); cx.fill();
    drawStanding(cx, me, 360, gy, Math.max(170, Math.min(ROBOTS[me].h * 1.55, room * 0.95)), { m: im, hue: paint.hue, belt: look.belt || "blue", hat: look.hat, F: HOME_F, gear: gearOf(me), dan: danOf(me) });
  } else { cx.fillStyle = "rgba(124,200,238,.35)"; cx.fillRect(0, 0, 720, H); }
}

/* ═════════════ 시작 ═════════════
   첫 실행: 이야기 컷 1장(건너뛰기 가능) → 바로 연습 경기. 그 뒤 나머지 이야기 → 광고 동의 → 처음 화면 */
async function boot() {
  load(); resize(); document.documentElement.lang = LANG; { const L0 = document.querySelector("#loading div"); if (L0) L0.textContent = t("title"); document.title = t("title"); }
  await loadArt(p => { $("#ldBar").style.width = (p * 100) + "%"; });
  try { await document.fonts.load("40px 'Black Han Sans'"); await document.fonts.load("20px 'Jua'"); } catch (e) {}
  $("#loading").style.display = "none";
  requestAnimationFrame(frame);
  iapBoot();   // 상품 조회·이전 구매 복원(실패해도 게임은 그대로)
  if (!SV.firstDone) { playCuts(story("prologue").slice(0, 2), () => startPractice(false)); }
  else { goHome(); adBoot(); }
  window.__ready = true;   // 자동 검사가 기다리는 신호
}
boot();

/* 검사용 창구(자동 검사·QA 에서만 쓴다) */
window.__T = { rareReady, playRare, RARE, BOOSTERS, tech: d => onTech(d), auto(v) { AUTO = v; }, step(n, dt = 1 / 60, bot) { for (let i = 0; i < n; i++) { if (bot) bot(); if (M && SCREEN === "play") matchUpdate(dt); } }, get M() { return M; }, get SV() { return SV; }, set SV(v) { SV = v; }, push: onPush, brace: onBrace, startPlay, playStory, goHome, nextMatch, AD, save, load, get SCREEN() { return SCREEN; }, LAYOUT, CHAPTERS, ghostName, NAME_WORDS, maybeInterstitial, show, openArena, openShop, openRobots, openDex, openChapters };

/* 261117 수익·잔존 — 배너는 처음·장 고르기·결과 화면에서만(경기·의식·이야기엔 숨김), 알림은 첫 결과 화면에서 한 번 묻는다 */
(function () {
  const onResult = () => SCREEN === "result" && !$("#modal").classList.contains("on");
  CKB.setup({
    unit: "ca-app-pub-6236741252322658/6273384323",   // robotssireum_banner
    ensureInit: async A => { if (AD.init) return true; try { await A.initialize({ tagForChildDirectedTreatment: false }); AD.init = true; return true; } catch (e) { return false; } },
    noAds: () => !!SV.noAds,
    want: () => SCREEN === "home" || SCREEN === "chap" || SCREEN === "result",
    tick: () => CKN.tick(onResult()),
  });
  const NK = [["모래판이 기다립니다", "오늘의 상대가 정해졌어요. 한 판 넘겨 볼까요?"], ["엽전이 쌓였어요", "로봇을 손보고 다시 모래판에 올라 봐요."], ["새 기술을 시험할 시간", "들배지기, 안다리 — 오늘은 누구를 넘길까요?"], ["천하장사에 도전하세요", "이야기 다음 경기가 기다리고 있어요."], ["30초 씨름 한 판", "짧게 한 판, 시원하게 넘어뜨려요!"]];
  const NE = [["The sand ring awaits", "Today's opponent is set. Ready for a bout?"], ["Coins are piling up", "Tune up your robot and step back into the ring."], ["Time to test a new move", "Who will you throw today?"], ["Go for the grand champion", "Your next story match is waiting."], ["A 30-second bout", "One quick match — down to the sand!"]];
  CKN.setup({
    key: "ssireum.noti.v1", hour: 20, min: 0, accent: "#f2b33d", bg: "#1d2433", toast: m => toast(m),
    daily: (d, k) => { const a = (LANG === "ko" ? NK : NE)[(k - 1) % 5]; return { title: a[0], body: a[1] }; },
    ask: () => LANG === "ko"
      ? { title: "오늘의 경기를 알려드릴까요?", body: "매일 저녁 8시, 모래판 소식을 한 줄로 알려드려요.", yes: "알려주세요", no: "괜찮아요" }
      : { title: "Get today's match?", body: "Every evening at 8 PM, one line when the ring is ready.", yes: "Yes, notify me", no: "No thanks" },
    msg: () => LANG === "ko"
      ? { on: "알림을 켰어요 — 저녁 8시에 만나요", off: "알림을 껐어요", denied: "휴대폰 설정에서 로봇씨름 알림을 허용해 주세요" }
      : { on: "Notifications on — see you at 8 PM", off: "Notifications off", denied: "Please allow notifications for this game in your phone settings" },
    onChange: () => { if ($("#oNoti")) openSettings(); },
  });
})();
