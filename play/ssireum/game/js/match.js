/* 겨루기 — 판정과 연출.
   핵심 한 박자: 상대 「!」 예고 → 버티기(막기, 턱!) → 빈틈 → 밀기(쭉!). 버튼 2개 모두 탭 한 가지.
   위치 c: 맞닿은 지점. +면 내가 이기는 쪽. |c| ≥ RING 이면 원 밖.
   시간은 전부 초(게임 시간 = 멈춤·느린 화면이 반영된 시간). */

const BLOCK_WIN = 0.15;      // 막기 판정 ±초 (깡순이는 0.18)
const BRACE_HOLD = 0.35;     // 버티기 자세 길이
const BRACE_LOCK = 0.75;     // 버티기 뒤 다시 버티기까지 (마구 누르기 방지)
const CLASH_WIN = 0.1;       // 미는 순간 맞밀기 판정
const PUSH_MIN = 0.2;        // 작은 밀기 최소 간격
const OPEN_TIME = 1.2;       // 빈틈 길이

let M = null;                // 지금 경기
const FIGHT_SCALE = 1.22;    // 경기 화면 로봇 크기 배율(모래판이 넉넉해 보이게)

function rr(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

function mkFighter(side, spec) {
  const R = ROBOTS[spec.r] || ROBOTS.kkang;
  return {
    side, rid: spec.r, hue: spec.hue || 0, belt: spec.belt || (side > 0 ? "blue" : "red"), hat: spec.hat || "none",
    name: spec.name, h: R.h * FIGHT_SCALE, idle: R.idle, winMove: spec.dance && spec.dance !== "auto" ? spec.dance : R.win,
    trait: spec.trait || {}, gauge: 0,
    // 몸 탄력(찌그러짐) 스프링, 기울기 스프링, 화면 위치 보정
    sq: 0, sqv: 0, rot: 0, rotv: 0, rotT: 0, ox: 0, oy: 0, flash: 0,
    st: "idle", stT: 0, stDur: 0, label: null,
    fall: null, lift: null, win: null,
  };
}

/* spec: { opp:{r,habit,hue,lv,boss,mix,name,belt,hat}, bg, env, kind:"story"|"arena"|"practice", ch, idx } */
function startMatch(spec) {
  const me = SV.robot || "kkang", look = (SV.look && SV.look[me]) || {};
  const trial = SV.trial && SV.trial.left > 0 ? SV.trial : null;
  const myLook = { belt: look.belt || "blue", hat: look.hat || "none", paint: look.paint || "base", dance: look.dance || "auto" };
  if (trial) myLook[trial.cat] = trial.id;
  const paint = PAINTS.find(p => p.id === myLook.paint) || PAINTS[0];
  const trait = { ...(ROBOTS[me].trait || {}) };
  // 단(경기 수로 오름)과 장비의 작은 특기
  // 단(경기 수)의 힘은 능력치 「기운」으로 옮겼다(grow.js). 단은 몸빛(기운 오라)만 남는다
  const gear = gearOf(me);
  for (const cat of ["glove", "shoe"]) { const g = GEAR[cat].find(x => x.id === gear[cat]); if (!g || !g.trait) continue;
    for (const k in g.trait) { const v = g.trait[k]; if (k === "bigStepsAdd") trait.bigStepsAdd = (trait.bigStepsAdd || 0) + v; else if (k === "guard") trait.guard = Math.max(trait.guard || 0, v); else trait[k] = (trait[k] || 1) * v; } }
  for (const b of (spec.boosts || [])) {                 // 부스터: 그 경기만 특기에 더한다
    const B = BOOSTERS.find(x => x.id === b); if (!B) continue;
    for (const k in B.trait) {
      if (k === "bigStepsAdd") trait.bigSteps = (trait.bigSteps || 3) + B.trait[k];
      else if (k === "startGauge") trait.startGauge = Math.min(100, (trait.startGauge || 0) + B.trait[k]);
      else if (k === "telMul") trait.telMul = (trait.telMul || 1) * B.trait[k];
      else if (k === "guard") trait.guard = Math.max(trait.guard || 0, B.trait[k]);
    }
  }
  const P = mkFighter(1, { r: me, hue: paint.hue, belt: myLook.belt === "red" ? "blue" : myLook.belt, hat: myLook.hat, dance: myLook.dance, trait, name: tn(me) });
  P.boosts = spec.boosts || []; P.gear = gear; P.dan = danOf(me);
  P.sfx = statFx(statsOf(me)); P.special = specialOf(me); P.lv = lvOf(me); P.up = upLook(me);
  if (P.belt === "red") P.belt = "blue";
  const os = spec.opp;
  let oppR = os.r, oppHue = os.tint || 0, oppName = os.name || tn(os.r);
  if (os.r === "mirror") { oppR = me; oppHue = (paint.hue + 180) % 360; oppName = tn("mirror"); }
  const O = mkFighter(-1, { r: oppR, hue: oppHue, belt: "red", hat: os.hat || "none", name: oppName, trait: os.boss ? (ROBOTS[os.r].trait || {}) : {} });
  O.sfx = statFx(statsOf(oppR, Math.min(5, 1 + (spec.kind === "story" ? spec.ch : 2)))); O.sfx.pow = 1 + (O.sfx.pow - 1) * 0.5; O.sfx.hp = 1 - (1 - O.sfx.hp) * 0.5;   // 상대는 절반만(실력 우선)
  if (os.belt && os.belt !== "blue") O.belt = os.belt;
  if (os.boss) O.dan = 6;   // 장사는 기운이 빛난다
  const habit = os.habit === "mirror" ? mirrorHabit() : os.habit === "practice" ? HABITS.steady : (os.habitObj || HABITS[os.habit] || HABITS.steady);
  M = {
    spec, P, O, habit, lv: os.lv || 0, boss: !!os.boss, mix: (os.mix || []).map(k => HABITS[k]), practice: os.habit === "practice",
    phase: "intro", phT: 0, round: 1, wins: [0, 0], timer: ROUND_TIME, c: 0, cv: 0, cvv: 0,
    env: spec.env, windDir: 1, windT: 4, snowMul: spec.env === "snow" ? 1.3 : 1,
    hitstop: 0, slow: 0, shake: 0, zoom: 1, zoomT: 0, parts: [], texts: [], pfx: pfxPool(),
    pushTimes: [], lastPush: -9, braceAt: -9, braceLock: -9, stunUntil: -9, pend: null, now: 0,
    finishKind: null, roundLog: [], adMoreUsed: false, ended: false,
    stats: { strikes: 0, blocks: 0, pushes: 0, spams: 0, lifts: 0, offsets: [], time: 0 },
    tut: os.habit === "practice" ? { step: 0, pushes: 0 } : null,
  };
  M.need = M.tut ? 1 : WIN_ROUNDS;   // 연습은 1판 승부
  P.gauge = P.trait.startGauge || 0;
  P.bal = 0; O.bal = M.tut ? BAL.tutStart : 0; M.c = O.bal;   // 연습: 상대 중심이 많이 흔들린 채 시작 → 첫 승리 25초 안
  nextGap(true);
  bgmPlay("fight");
  SFX.gong();
}
function mirrorHabit() {
  const p = SV.prof || {};
  const blockRate = p.strikes ? p.blocks / p.strikes : 0.5, pushRate = p.time ? p.pushes / p.time : 1;
  return {
    tel: [clamp(0.95 - blockRate * 0.35, 0.58, 1.0), clamp(1.0 - blockRate * 0.3, 0.62, 1.0)],
    gap: [clamp(2.0 - pushRate * 0.3, 1.2, 2.2), clamp(2.5 - pushRate * 0.3, 1.6, 2.6)],
    pow: 2, brace: clamp(0.15 + (p.spams || 0) / Math.max(1, p.pushes || 1), 0.15, 0.4),
    fake: blockRate > 0.6 ? 0.2 : 0.05, dbl: pushRate > 1.5 ? 0.25 : 0.1,
  };
}
function curHabit() {
  if (!M.mix.length || Math.random() < 0.5) return M.habit;
  return M.mix[Math.floor(Math.random() * M.mix.length)];
}
/* 상대 자세: 배운 기술에 맞는 자세가 골고루 나오게 */
function pickStance() {
  const can = techsKnown().map(k => TECHS[k].good);
  return can[Math.floor(Math.random() * can.length)] || "mid";
}
function techsKnown() {
  if (M.tut) return ["lift"];
  const known = (SV.techs && SV.techs.length ? SV.techs : TECH_LIST.slice(0, 3)).filter(k => TECHS[k]);
  return known;
}
/* 상대가 쓰는 기술: 장이 오를수록 더 많이 */
function oppTechs() { const n = 3 + (M.spec.kind === "story" ? M.spec.ch * 2 : 9); return TECH_LIST.slice(0, Math.min(TECH_LIST.length, n)); }
function nextGap(first) {
  const O = M.O, H = M.habit;
  O.st = "idle"; O.stT = 0; O.stance = first ? "mid" : pickStance();
  const speed = 1 + M.lv * 0.1;
  O.stDur = first ? 1.4 : rr(H.gap[0], H.gap[1]) / speed;
  if (M.tut) O.stDur = M.tut.step < 1 ? 999 : 1.6;
}
function setOpp(st, dur) { const O = M.O; O.st = st; O.stT = 0; O.stDur = dur; }

/* ── 입력 ── */
function inPlay() { return M && M.phase === "fight" && !M.ended; }
function stunned() { return M.now < M.stunUntil; }
function onPush() {
  if (!inPlay()) return;
  const P = M.P, O = M.O, now = M.now;
  if (stunned()) return;
  // 연타 견제: 1초에 (4 또는 특기값)번 넘게 누르면 숨이 찬다
  M.pushTimes = M.pushTimes.filter(t => now - t < 1); M.pushTimes.push(now);
  if (M.pushTimes.length > (P.trait.tiredLimit || 4)) {
    M.stunUntil = now + 0.8; M.pushTimes = []; M.stats.spams++; comboBreak();
    pop(t("tired"), 0, -1, "#9fb3c8"); SFX.tired(); P.label = "tired"; P.labelT = 0.8; return;
  }
  if (now - M.lastPush < PUSH_MIN) return;
  M.lastPush = now; M.stats.pushes++;
  if (O.brokenUntil && now < O.brokenUntil) { takedown(P, "push"); return; }
  if (M.tut && M.tut.step === 0) { M.tut.pushes++; if (M.tut.pushes >= 3) { M.tut.step = 1; setOpp("idle", 0.9); } }

  // 맞밀기: 상대가 미는 순간에 같이 밀면 「깡!」 둘 다 제자리
  if (M.pend && Math.abs(now - M.pend.t) <= CLASH_WIN) { M.pend = null; clash(); return; }
  switch (O.st) {
    case "open": {                                   // 빈틈 → 크게 밀기 (기운이 가득이면 들배지기)
      const steps = ((P.trait.bigSteps || 3) + Math.min(2, Math.floor((M.combo || 0) / 3))) * TECHBTN.pushOpen;   // 빈틈 밀기는 보험 — 큰 깎기는 기술 버튼
      comboUp("big");
      move(STEP * sigSteps(steps + (P.trait.bigStepsAdd || 0))); gain(P, 15); windUp(P, 2.6); stagger(O, 0.6); lunge(O, -2.5); camKick(1.6);
      AU.tension = 0; SFX.sting("push");
      if (M.lastTech && M.lastTech.k !== "push" && now - M.lastTech.t < 2.5) { move(STEP * 1.5); gain(P, 15); pop(t("chain"), 1, -0.9, "#ff9a3a", 1.2); burst(P, 18, 1.2); }
      M.lastTech = { k: "push", t: now };
      impulse(O, 0.22, -0.25); impulse(P, -0.12, 0.12); O.flash = 0.6;
      M.hitstop = 0.07; M.shake = 12; sandBurst(contactX() - 70, 18, -1); sandBurst(contactX() + 70, 22, 1);
      groundRing(contactX(), false); screenFlash("#fff6c8", 0.18);
      pop(t("bigPush"), 1, 0, "#ffd54a", 1.25); SFX.bigPush(); haptic(2);
      M.lastBig = true;
      setOpp("recover", 0.45); return;
    }
    case "tel": {                                    // 예고 중 → 끊기
      move(STEP * 0.5 * (P.trait.cutMul || 1)); gain(P, 5); comboUp("cut");
      impulse(O, 0.12, -0.15); SFX.cut(); pop(t("cut"), 1, 0, "#8fe3ff");
      sandBurst(contactX(), 8, 1);
      setOpp("recover", 0.5); return;
    }
    case "fake":
    case "brace": {                                  // 버티는 상대·가짜 예고 → 튕김
      move(-STEP * 0.8); M.stunUntil = now + 0.35; comboBreak();
      impulse(P, 0.18, -0.2); impulse(O, -0.1, 0); SFX.bounce(); pop(t("bounced"), -1, 0, "#ffb3b3"); haptic(1);
      if (O.st === "fake") { setOpp("tel", rr(0.55, 0.65)); O.telId = (O.telId || 0) + 1; }   // 가짜 뒤에는 짧게 진짜가 온다
      return;
    }
    default: {                                       // 그냥 서 있는 상대 → 한 걸음
      const sp1 = P.special === "firstPush" && !M.spFirst; if (sp1) { M.spFirst = true; pop(t("spFirst"), 1, -0.6, "#ffd54a", 1.05); }
      move(STEP * 0.6 * (P.trait.pushMul || 1) * (sp1 ? 2 : 1)); gain(P, 5); windUp(P, 1.3); lunge(O, -0.8);
      impulse(O, 0.08, -0.08); impulse(P, -0.05, 0.08);
      sandBurst(contactX(), 5, 1); SFX.push(); haptic(1);
      // 연속으로 밀리면 버틴다
      O.pushed = (O.pushed || 0) + 1; O.pushedT = now;
      const bp = (M.habit.brace ?? 0.15) + M.lv * 0.04;
      if (!M.tut && O.st === "idle" && O.pushed >= 2 && Math.random() < bp) { setOpp("brace", 0.75); O.pushed = 0; SFX.brace(); }
      else if (O.st === "idle") O.stDur = Math.max(O.stT + 0.35, O.stDur - 0.25);   // 밀리면 곧 반격
    }
  }
}
function onBrace() {
  if (!inPlay()) return;
  const now = M.now;
  if (stunned() || now < M.braceLock) return;
  M.braceAt = now; M.braceLock = now + BRACE_LOCK;
  impulse(M.P, -0.1, -0.05); SFX.brace();
  const O = M.O;
  if (O.st === "tel" && O.stDur - O.stT > blockWin() + calibOff()) {
    pop(t("early"), 1, 0.3, "#cfe0f5", 0.85);
    const ahead = O.stDur - O.stT; if (ahead < 0.4) M.stats.offsets.push(-ahead);   // 보정 표본: 얼마나 일찍 눌렀나
    if (O.retry !== O.telId) { O.retry = O.telId; M.braceLock = now + 0.25; }   // 예고마다 한 번은 바로 다시 누를 수 있다(마구 누르기는 막음)
    if (M.tut) M.tut.miss = (M.tut.miss || 0) + 1;
  }
  else if (O.st === "recover" && M.lastHitT && now - M.lastHitT < 0.5) { pop(t("late"), 1, 0.3, "#cfe0f5", 0.85); if (M.tut) M.tut.late = (M.tut.late || 0) + 1;
    if (M.lastStrikeT && now - M.lastStrikeT < 0.4) M.stats.offsets.push(now - M.lastStrikeT); }   // 보정 표본: 얼마나 늦게 눌렀나
  if (M.pend) {                                      // 상대가 이미 밀었고, 늦은 판정 창 안
    const diff = now - M.pend.t - calibOff();
    if (diff <= blockWin()) { M.stats.offsets.push(now - M.pend.t); const p = M.pend; M.pend = null; doBlock(p); }
  }
}
function blockWin() { return M.tut ? (M.tut.miss >= 3 ? 0.4 : 0.25) : (M.P.trait.blockWin || BLOCK_WIN); }   // 연습은 넉넉하게, 세 번 놓치면 더 넉넉하게
function calibOff() { return clamp((SV.calib || 0) / 1000, -0.06, 0.06); }   // 보정은 최대 ±0.04초(판정창이 한쪽으로 너무 좁아지지 않게)

/* 「기술」 버튼(페이블 11/01). 켜짐 = 상대 빈틈(open)·중심 무너짐 동안. 원이 줄어들며 남은 창을 보여 주고,
   가운데(0.45~0.75초)에 누르면 「완벽!」. 기술은 아는 것 중 무작위(같은 기술 최대 2연속), 자세가 맞으면 「딱!」 */
const TECHBTN = { perfect: [0.45, 0.75], normal: 44, perfectBal: 56, stanceMul: 1.25, gain: 18, gainPerfect: 25, pushOpen: 0.75 };
function techOn() { const O = M.O; return inPlay() && O.st === "open"; }
function goldOn() { return M.P.gauge >= 100; }
function pickTech() {
  const pool = techsKnown().filter(k => k !== "push"); if (!pool.length) return "lift";
  const h = M.techHist || (M.techHist = []);
  const banned = h.length >= 2 && h[h.length - 1] === h[h.length - 2] ? h[h.length - 1] : null;
  let c = pool.filter(k => k !== banned);
  if (M.P.sfx && Math.random() < M.P.sfx.fit) { const f = c.filter(k => TECHS[k].good === M.O.stance); if (f.length) c = f; }
  const from = c.length ? c : pool, main = MAIN_TECH[M.P.rid];
  const w = from.map(k => k === main ? 2.5 : 1), sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum, k = from[0];
  for (let i = 0; i < from.length; i++) { r -= w[i]; if (r <= 0) { k = from[i]; break; } }
  h.push(k); if (h.length > 4) h.shift();
  if (SV.techSeen && !SV.techSeen.includes(k)) { SV.techSeen.push(k); M.newTechs = (M.newTechs || []).concat(k); }   // 기술 수첩에 등록
  return k;
}
function onTechBtn() {
  if (!inPlay() || stunned()) return;
  const P = M.P, O = M.O, now = M.now;
  if (goldOn()) {                                             // 금색: 로봇 필살을 직접 터뜨린다(판에 한 번), 필살 뒤 빈틈이면 결정타
    if (!M.sigUsed) { BTN.tech.fx = 1; sigStart(); return; }
    if (techOn()) { BTN.tech.fx = 1; finisherBreak(); return; }
  }
  if (!techOn()) { BTN.tech.nope = 0.3; return; }
  if (now - M.lastPush < PUSH_MIN) return;
  M.lastPush = now; M.stats.pushes++; M.stats.techs = (M.stats.techs || 0) + 1;
  const key = pickTech();
  if (O.brokenUntil && now < O.brokenUntil) { takedown(P, key); return; }   // 중심이 무너진 상대 = 넘어뜨림
  const pw = P.sfx ? P.sfx.perf : 0, perf = sigOn() || (O.stT >= TECHBTN.perfect[0] - pw && O.stT <= TECHBTN.perfect[1] + pw), fit = O.stance === TECHS[key].good;
  if (perf) M.stats.perfects = (M.stats.perfects || 0) + 1;
  if (perf && pw && !sigOn() && (O.stT < TECHBTN.perfect[0] || O.stT > TECHBTN.perfect[1])) statTag("tech");   // 넓어진 「완벽」 창 덕분
  BTN.tech.fx = perf ? 1.6 : 1; BTN.tech.label = perf ? (fit ? t("perfectFit") : t("perfect")) : fit ? t("fit") : null; BTN.tech.labelT = 0.9;
  const T = TECHS[key];
  move((perf ? TECHBTN.perfectBal : TECHBTN.normal) * (fit ? TECHBTN.stanceMul : 1) / BAL.k + (sigOn() && M.sig.kind === "boost" ? STEP * 2 : 0));
  gain(P, perf ? TECHBTN.gainPerfect : TECHBTN.gain); comboUp(key); SFX.sting(key); AU.tension = 0;
  powerBurst(P, perf ? 2 : 1); camKick(perf ? 2.2 : 1.2); M.zoom = perf ? 1.12 : 1.07; M.zoomT = perf ? 0.5 : 0.35;
  if (perf) { SFX.star(3); M.hitstop = 0.12; M.shake = 16; screenFlash("#fff6c8", 0.1); }
  // 연결기: 2.5초 안에 서로 다른 기술이 이어지면 보너스
  if (M.lastTech && M.lastTech.k !== key && now - M.lastTech.t < 2.5) { move(STEP * 1.5); gain(P, 15); pop(t("chain"), 1, -0.9, "#ff9a3a", 1.2); burst(P, 18, 1.2); SFX.star(3); M.stats.chains = (M.stats.chains || 0) + 1; }
  M.lastTech = { k: key, t: now };
  P.techPose = { k: key, t: 0 }; O.techHit = { k: key, t: 0 };
  if (key === "lift") { P.bendV = (P.bendV || 0) - 420; P.rotv -= 3.5; }
  if (key === "trip") { P.rotv += 3; lunge(P, 1.5); }
  if (key === "pull") { P.rotv -= 4; lunge(P, -1.8); P.bendV = (P.bendV || 0) - 260; }
  windUp(P, 2.8); impulse(O, 0.25, key === "pull" ? 0.35 : -0.3); O.flash = 0.6; stagger(O, 0.7); lunge(O, key === "pull" ? 1.5 : -3); camKick(key === "pull" ? -1.8 : 1.9);
  M.hitstop = 0.08; M.shake = 12; sandBurst(contactX(), 22, 1);
  sandBurst(contactX() + 70, 20, 1); sandBurst(contactX() - 70, 10, -1);
  pop(t("t_" + key), 1, 0, "#ffd54a", 1.25); SFX.bigPush(); haptic(2); groundRing(contactX(), false); screenFlash("#fff6c8", 0.2);
  if (T.stun) M.stunOpp = now + T.stun;
  setOpp("recover", 0.5 + (T.stun || 0));
  M.lastBig = true; M.finishKind = null;
}
function onTech() { onTechBtn(); }   // 예전 쓸기 입구(검사·키보드) — 이제 기술 버튼과 같다
/* ── 상대 움직임 ── */
function oppThink(dt) {
  const O = M.O, P = M.P;
  O.stT += dt;
  if (O.pushed && M.now - O.pushedT > 1.2) O.pushed = 0;
  switch (O.st) {
    case "idle":
      if (M.stunOpp && M.now < M.stunOpp) break;
      if (O.stT >= O.stDur) {
        const H = curHabit();
        if (M.tut) { O.curPow = 1; O.curDbl = 0; O.liftTry = false; setOpp("tel", 1.5); O.telId = (O.telId || 0) + 1; SFX.tel(); return; }
        if (H.fake && Math.random() < H.fake) { setOpp("fake", rr(H.tel[0], H.tel[1])); SFX.fake(); return; }
        O.curPow = H.pow + (M.boss && M.lv >= 2 ? 1 : 0); O.curDbl = H.dbl;
        O.liftTry = M.boss && O.gauge >= 100;
        const tp = [0, 0.12, 0.18, 0.25, 0.3][Math.min(4, M.lv)] || 0;
        O.techTry = !O.liftTry && M.spec.kind !== "practice" && Math.random() < tp;
        let tel = rr(H.tel[0], H.tel[1]);
        if (H.alt) { O.altF = !O.altF; if (O.altF) tel = H.alt; }       // 박자 바꾸기
        let tm = (M.P.trait.telMul || 1);
        if (M.sig && M.sig.slow > 0) { tm *= (sigOf().rare || {}).slowMul || 1.4; M.sig.slow--; O.steamed = 1.2; }
        tm = Math.min(TEL_CAP, tm);                                  // 예고 느림은 합쳐서 최대 1.6배
        if (O.techTry) tel = [1.1, 1.1, 0.95, 0.85, 0.75][Math.min(4, M.lv)];   // 기술 예고: 「!」보다 조금 길게, 금빛으로
        setOpp("tel", tel * (O.liftTry ? 1.15 : 1) * tm); O.telId = (O.telId || 0) + 1; SFX.tel();
      }
      break;
    case "tel":
      if (O.stT >= O.stDur) strike();
      break;
    case "fake":
      if (O.stT >= O.stDur) { nextGap(); O.stDur = 0.5; }
      break;
    case "strike":
      break;
    case "open":
    case "recover":
    case "brace":
    case "hit":
      if (O.stT >= O.stDur) {
        if (O.st === "recover" && O.dblLeft) { O.dblLeft = 0; setOpp("tel", 0.58); O.telId = (O.telId || 0) + 1; SFX.tel(); return; }
        nextGap();
      }
      break;
  }
  if (M.pend && M.now > M.pend.until) { const p = M.pend; M.pend = null; takeHit(p); }
}
function strike() {
  const O = M.O, now = M.now;
  M.stats.strikes++;
  setOpp("strike", 9);
  impulse(O, -0.1, 0.25); lunge(O, 3.2);
  M.lastStrikeT = now;
  const p = { t: now, until: now + Math.max(0.1, blockWin() + calibOff()), pow: O.curPow || 2, lift: O.liftTry, dbl: O.curDbl, take: O.takeTry, tech: O.techTry };
  O.takeTry = false; O.techTry = false;
  const diff = M.braceAt - now - calibOff();           // 미리 버틴 경우(diff ≤ 0)
  if (diff >= -blockWin() && M.braceAt > now - 1) { M.stats.offsets.push(M.braceAt - now); doBlock(p); return; }
  M.pend = p;
}
function doBlock(p) {
  const P = M.P, O = M.O;
  M.stats.blocks++; comboUp("block");
  if (p.take) { P.brokenUntil = 0; P.bal = BAL.held; pop(t("held"), 1, -0.9, "#9fe3ff", 1.2); SFX.cheer(0.6); }
  if (p.tech) gain(P, 5);                                         // 상대 기술을 막으면 기운 +30(평소 +25)
  O.gauge = p.lift ? 0 : O.gauge;
  setOpp("open", (P.trait.openTime || OPEN_TIME) * (sigOn() && M.sig.openMul ? M.sig.openMul : 1) + (P.sfx ? P.sfx.open : 0)); O.stance = pickStance(); statTag("spd");
  move(STEP * (P.trait.blockStep || 0.5));
  gain(P, 25);
  impulse(O, 0.28, -0.35); impulse(P, -0.2, 0.05); P.flash = 0.3; O.flash = 0.45;
  lunge(O, -3.6); stagger(O, 0.55); lunge(P, -0.8); camKick(-1.1);
  M.hitstop = 0.09; M.shake = 9;
  sandBurst(contactX() - 80, 16, -1); sandBurst(contactX() + 60, 8, 1);
  burst(P, 12, 0.8);
  pop(t("block"), 0, 0, "#ffffff", 1.35); SFX.block(); haptic(2); screenFlash("#bfe6ff", 0.15);
  if (M.tut && M.tut.step === 1) M.tut.step = 2;
}
function takeHit(p) {
  const P = M.P, O = M.O;
  if (p.lift) { O.gauge = 0; move(-BAL.liftHit / BAL.k); stagger(P, 1); M.shake = 12; pop(t("lifted"), -1, -0.6, "#ffb3b3", 1.2); SFX.lift(); haptic(3); return; }
  if (p.take) { const L = oppTechs(); takedown(O, L[Math.random() * L.length | 0]); return; }
  if (p.tech && P.special === "techNull" && !M.spNull) { M.spNull = true; pop(t("spNull"), 1, -0.6, "#9fe3ff", 1.1); SFX.block(); setOpp("recover", 0.5); return; }
  if (p.tech) {                                                   // 상대 기술에 걸림: 내 중심이 크게 흔들림(넘어지진 않음)
    const L = oppTechs(), k = L[Math.random() * L.length | 0];
    M.lastHitT = M.now; comboBreak(); move(-[0, 24, 27, 30, 34][Math.min(4, Math.max(1, M.lv))] / BAL.k); gain(O, 12);
    O.techPose = { k, t: 0, dur: 0.6 }; P.techHit = { k, t: 0 }; stagger(P, 0.8); camKick(-1.8); M.shake = 12; M.hitstop = 0.08;
    sandBurst(contactX() - 70, 18, -1); pop(t("t_" + k), -1, 0, "#ff9a8a", 1.2); SFX.sting(k); haptic(2); setOpp("recover", 0.5); return;
  }
  if (M.sig && M.sig.guard) {                                   // 철벽 버팀: 이번 밀림은 무효, 상대가 튕겨 남
    M.sig.guard = false; const rc = (sigOf().rare || {}).recoil || 1; move(STEP * rc); lunge(O, -3); stagger(O, 0.5);
    pop(t("guardFull"), 1, 0.3, "#ffd54a", 1); SFX.block(); groundRing(contactX(), false); setOpp("recover", 0.5); return;
  }
  M.lastHitT = M.now; comboBreak();
  if (M.tut) M.tut.miss = (M.tut.miss || 0) + 1;
  let pow = p.pow;
  if (P.trait.guard && !M.guardUsed) { M.guardUsed = true; pow *= 1 - P.trait.guard; pop(t(P.trait.guard >= 1 ? "guardFull" : "guardHalf"), 1, 0.3, "#9fe3ff", 0.9); }
  move(-STEP * pow);
  gain(O, 12);
  impulse(P, 0.25, -0.3); P.flash = 0.4; lunge(P, -3); stagger(P, 0.4); lunge(O, 1.2); camKick(-1.4);
  M.shake = 6 + p.pow * 2; sandBurst(contactX(), 10, -1);
  SFX.push(); haptic(1);
  setOpp("recover", 0.45); O.dblLeft = p.dbl && Math.random() < p.dbl ? 1 : 0;
}
function clash() {
  const P = M.P, O = M.O;
  impulse(P, 0.15, -0.1); impulse(O, 0.15, -0.1); P.flash = O.flash = 0.6; lunge(P, -2.2); lunge(O, -2.2);
  M.hitstop = 0.06; M.shake = 7; sandBurst(contactX() - 70, 12, -1); sandBurst(contactX() + 70, 12, 1);
  pop(t("clash"), 0, 0, "#ffe9a8", 1.3); SFX.clash(); haptic(2);
  setOpp("recover", 0.55);
}
/* 콤보: 막기·끊기·크게 밀기를 맞지 않고 이어가면 쌓인다. 3·6·9… 마다 기운 보너스, 크게 밀기 거리도 늘어남 */
function comboUp(kind) {
  M.combo = (M.combo || 0) + 1; M.maxCombo = Math.max(M.maxCombo || 0, M.combo);
  const n = M.combo;
  if (false) M.texts.push({ text: t("combo", { n }), side: 1, dy: -1.15, col: n >= 6 ? "#ff7b3a" : n >= 3 ? "#ffd54a" : "#ffffff", size: Math.min(1.5, 0.8 + n * 0.08), t: 0, combo: true });
  if (n % 3 === 0) { gain(M.P, 20); burst(M.P, 10 + n, 1); SFX.star(Math.min(4, n / 3)); haptic(2); if (M.P.sfx && M.P.sfx.combo) { move(M.P.sfx.combo / BAL.k, true); statTag("combo"); } }
}
function comboBreak() { if (M.sig && M.sig.keep) { M.sig.keep = false; pop(t("sig_keep"), 1, -0.6, "#ff9ac0", 0.9); return; } M.combo = 0; }
/* ═════ 로봇 고유 필살 ═════ */
function sigOf() { return SIGS[M.P.rid] || SIGS.kkang; }
function sigOn() { return M.sig && M.now < M.sig.until; }
function sigStart() {
  const S = sigOf(), R2 = S.rare || {};
  M.sigUsed = true; M.sig = { kind: S.kind, until: M.now + SIG_TIME, guard: S.kind === "guard", slow: S.kind === "slow" ? (R2.count || 1) : 0, keep: S.kind === "keep" };
  pop(t("sig_" + S.kind), 1, -0.9, (FX[M.P.rid] || FX.kkang).c, 1.35); SFX.sig(S.snd); SFX.star(3); haptic(3);
  powerBurst(M.P, 3); M.hitstop = 0.14; M.shake = 18; screenFlash((FX[M.P.rid] || FX.kkang).c, 0.12); camKick(2.4);
  if (S.kind === "pull") { move(STEP * 2); M.O.stance = techsKnown().includes("pull") ? "lean" : "mid"; setOpp("open", (M.P.trait.openTime || OPEN_TIME)); lunge(M.O, 2); stagger(M.O, 0.5); if (R2.peek) M.sig.peek = true; }
  if (S.kind === "pop") { move(STEP * (R2.steps || 2)); lunge(M.P, 3); stagger(M.O, 0.6); lunge(M.O, -3); if (R2.drain) M.O.gauge = Math.max(0, M.O.gauge - R2.drain); }
  if (S.kind === "read") M.sig.openMul = 1.5;
  if (S.kind === "boost" && R2.openMul) M.sig.openMul = R2.openMul;
  if (S.kind === "keep" && R2.gauge) gain(M.P, R2.gauge);
}
/* 필살 중 밀기·기술 걸음: +2(추진). 한 번에 최대 6걸음 */
function sigSteps(n) { return Math.min(MAX_STEPS, n + (sigOn() && M.sig.kind === "boost" ? 2 : 0)); }
function gain(F, v) {
  const was = F.gauge; F.gauge = Math.min(100, F.gauge + v * (F.trait.gaugeMul || 1) * (F.sfx ? F.sfx.ki : 1));
  if (was < 100 && F.gauge >= 100 && M && F === M.P) statTag("ki");
  if (was < 100 && F.gauge >= 100 && M) { burst(F, 22, 1.2); if (F === M.P) { if (!M.sigUsed) { pop(t("goldReady"), 1, 0.2, "#ffd54a", 1.1); SFX.star(2); haptic(2); } else { pop(t("powerFull"), 1, 0.2, (FX[F.rid] || FX.kkang).c, 0.9); SFX.star(2); haptic(2); } } }
}
/* 씨름 규칙: 원 밖이 아니라 「넘어뜨리기」. 밀기·막기·기술은 상대 중심(bal 0~100)을 무너뜨리고,
   중심이 다 무너진 순간 밀기·기술을 넣으면 넘어뜨려 판을 이긴다. M.c = 상대 무너짐 − 내 무너짐(+면 내가 우세) */
const BAL = { k: 1.6, relief: 0.4, decay: 1.6, pause: 1.5, window: 1.2, comboWin: 0.4, finWin: 1.6, reset: 70, takeTel: 0.9, takeTelBoss: 0.75, held: 60, liftHit: 40, creepCap: 85, tutStart: 55, drawGap: 5 };
function statTag(k) {
  if (!k) return;
  const P = M.P; if (!P.sfx || !P.sfx.s || P.sfx.s[k] < 4 || M.now - (M.tagAt || -9) < 1.2) return;
  M.tagAt = M.now; (M.tags || (M.tags = [])).push({ k, t: 0 });
}
function move(d, quiet) {
  if (M.env === "snow") d *= M.snowMul;
  const P = M.P, O = M.O;
  if (P.sfx && O.sfx) { d *= d > 0 ? P.sfx.pow * O.sfx.hp : O.sfx.pow * P.sfx.hp; if (!quiet) statTag(d > 0 ? (Math.abs(d) > 15 ? "pow" : null) : (Math.abs(d) > 10 ? "hp" : null)); }   // 힘·체력 능력치
  if (d > 0) { if (!O.brokenUntil) { O.bal = clamp((O.bal || 0) + d * BAL.k, 0, 100); if (!quiet) O.balAt = M.now; } P.bal = Math.max(0, (P.bal || 0) - d * BAL.relief); }
  else if (d < 0) { if (!P.brokenUntil) { P.bal = clamp((P.bal || 0) - d * BAL.k, 0, 100); if (!quiet) P.balAt = M.now; } O.bal = Math.max(0, (O.bal || 0) + d * BAL.relief); }
  M.c = (O.bal || 0) - (P.bal || 0);
}
/* 상대 중심이 무너짐: 잠깐 빈틈(정답 자세 보임). 그 안에 밀기·기술 = 넘어뜨리기 */
function breakOpp(win) {
  const O = M.O; win = win || BAL.window + ((M.combo || 0) >= 6 ? BAL.comboWin : 0);
  O.bal = 100; O.brokenUntil = M.now + win; setOpp("open", win); O.stance = pickStance(); stagger(O, 0.8);
  pop(t("broken"), 0, -0.9, "#ffd54a", 1.25); SFX.sting("lift"); haptic(2); camKick(1); screenFlash("#fff6c8", 0.2);
}
function finisherBreak() {
  const P = M.P; P.gauge = 0; M.stats.lifts++; comboUp("big"); windUp(P, 2.6); lunge(M.O, -1.5);
  breakOpp(BAL.finWin); pop(t("finReady"), 1, -0.5, "#ffd54a", 1.3); powerBurst(P, 3); M.hitstop = 0.14; M.shake = 18;
}
/* 내 중심이 무너짐: 상대가 넘기려 든다(금빛 「!!」). 막아 내면 버팀 */
function breakMe() {
  const P = M.P, O = M.O; P.brokenUntil = M.now + 9; O.takeTry = true;
  if (O.st !== "tel" && O.st !== "strike") { setOpp("tel", M.boss ? BAL.takeTelBoss : BAL.takeTel); O.telId = (O.telId || 0) + 1; SFX.tel(); }
  pop(t("danger"), 0, -0.9, "#ff9a8a", 1.15); stagger(P, 0.5); haptic(2);
}
/* 넘어뜨리기: A 가 B 를 기술(k)로 넘긴다 */
function takedown(A, k) {
  const B = A === M.P ? M.O : M.P;
  if (k === "push") k = A === M.P ? pickTech() : "trip";
  B.brokenUntil = 0; if (A === M.P) powerBurst(A, 2);
  if (TECHS[k] && TECHS[k].fall === "lift") { if (A === M.P) { comboUp(k); } M.liftTech = k; startLift(A, B); return; }
  A.techPose = { k, t: 0, dur: 1.6 }; windUp(A, 1.8); M.hitstop = 0.12; M.shake = 14;
  if (A === M.P) { comboUp(k); pop(t("t_" + k), 1, 0, "#ffd54a", 1.3); }
  SFX.sting(k); SFX.bigPush(); haptic(3); sandBurst(contactX(), 24, 0);
  M.finishKind = "down"; M.downKind = k; roundOver(A, "down");
}

/* ── 들배지기: 번쩍 들어 한 바퀴 → 원 밖에 살짝 내려놓기(던지지 않는다) ── */
function startLift(A, B) {
  A.gauge = 0;
  if (A === M.P) M.stats.lifts++;
  const kind = "lift";
  M.phase = "lift"; M.phT = 0;
  B.lift = { t: 0, by: A, dir: B.side, c0: M.c, c1: B === M.O ? RING + 12 : -RING - 12, kind };
  M.zoom = 1.12; M.zoomT = 1.2;
  if (kind === "launch") {                                   // 날려 보내기: 기운을 모아 크게 밀어 하늘로(만화처럼 통통 튐)
    B.lift.c1 = B === M.O ? RING + 40 : -RING - 40; lunge(A, 3.2); M.hitstop = 0.12; M.shake = 16;
    burst(A, 26, 1.4); speedLines(B === M.O ? 1 : -1);
    pop(t("launch"), A === M.P ? 1 : -1, -0.6, "#ffd54a", 1.5); SFX.bigPush(); setTimeout(() => SFX.lift(), 120); haptic(3);
  } else { pop(t("t_" + (M.liftTech || "lift")), A === M.P ? 1 : -1, -0.6, "#ffd54a", 1.5); SFX.lift(); haptic(3); sandBurst(contactX(), 18, 0); }
  M.finishKind = kind; camKick(A === M.P ? 2 : -2);
}

/* ── 한 판 끝 ── */
function roundOver(winner, how) {
  if (M.phase === "roundEnd") return;
  M.phase = "roundEnd"; M.phT = 0; M.pend = null;
  const loser = winner === M.P ? M.O : M.P;
  if (how !== "time" && how !== "draw") {
    loser.fall = { t: 0 };   // 바깥쪽으로 데굴데굴
    const decisive = M.wins[winner === M.P ? 0 : 1] + 1 >= M.need;
    M.slow = decisive ? 1.0 : 0.45; M.zoom = decisive ? 1.04 : 1.0; M.zoomT = decisive ? 1.0 : 0.5;   // 넘어진 몸이 화면에 다 들어오게 크게 당기지 않음
    if (decisive) { M.cine = 0; camKick(winner === M.P ? 2.2 : -2.2); }
    setTimeout(() => { if (M && M.phase === "roundEnd") { groundRing(loser === M.O ? contactX() + 70 : contactX() - 70, true); M.shake = Math.max(M.shake, 10); } }, decisive ? 520 : 260);
    SFX.fall(); setTimeout(() => SFX.roll(), 250); SFX.cheer(winner === M.P ? 1 : 0.6); haptic(3);
    setTimeout(() => { if (M && M.phase === "roundEnd") { const lx = contactX() + (loser === M.O ? 60 : -60); sandBurst(lx, 30, 0); starBurst(lx, groundY() - 40); dustPuff(lx); } }, 380);
    // 기술 이름이 떠 있으면 0.55초 뒤에 「넘어뜨렸다!」(차례로, 겹치지 않게)
    M.koPend = { at: M.texts.some(T => T.t < 0.8 && T.pri === 3) ? 0.55 : 0, side: winner === M.P ? 1 : -1, col: winner === M.P ? "#ffd54a" : "#ffb3b3" };
  } else if (how === "time") {
    pop(t("timeUp"), 0, -0.4, "#ffffff", 1.3); SFX.gong();
  } else { pop(t("draw"), 0, -0.4, "#ffffff", 1.3); }
  if (how !== "draw") {
    M.wins[winner === M.P ? 0 : 1]++;
    winner.win = { t: 0 };
    M.roundLog.push({ w: winner === M.P ? 1 : 0, how: how === "time" ? "time" : (M.finishKind || (M.lastBig ? "big" : "push")) });
  }
}
function nextRound() {
  if (M.wins[0] >= M.need || M.wins[1] >= M.need) { endMatch(); return; }
  M.round++;
  resetRound();
}
function resetRound() {
  const P = M.P, O = M.O; M.cine = undefined; M.cineFlashed = false; M.flashA = 0; M.sig = null; M.sigUsed = false; AU.tension = 0;
  M.phase = "intro"; M.phT = 0; M.c = 0; M.cv = 0; M.timer = ROUND_TIME; M.pend = null; M.finishKind = null; M.lastBig = false; M.koPend = null; M.fallMid = 0; M.fitZ = 0; M.tags = [];
  for (const F of [P, O]) { F.fall = F.lift = F.win = null; F.sq = F.sqv = F.rot = F.rotv = 0; F.ox = F.oy = 0; F.label = null; F.bal = 0; F.brokenUntil = 0; F.balAt = -9; F.techPose = null; F.techHit = null; }
  O.takeTry = false; if (M.tut) O.bal = BAL.tutStart; M.spFirst = false;
  M.stunUntil = -9; M.braceLock = -9; M.braceAt = -9; M.guardUsed = false;
  nextGap(true);
  SFX.gong();
}
function endMatch() {
  M.ended = true; M.phase = "over";
  const won = M.wins[0] >= M.need;
  // 손버릇 기록(비동기 대전·거울 로봇용) — 숫자만
  const s = M.stats, p = SV.prof || (SV.prof = { strikes: 0, blocks: 0, pushes: 0, spams: 0, lifts: 0, time: 0 });
  p.strikes += s.strikes; p.blocks += s.blocks; p.pushes += s.pushes; p.spams += s.spams; p.lifts += s.lifts; p.time += s.time;
  if (M.tut && s.offsets.length >= 2) {   // 성공·이른·늦은 누름 모두 표본(2개 이상)
    const avg = s.offsets.reduce((a, b) => a + b, 0) / s.offsets.length;
    SV.calib = Math.round(clamp(avg * 0.6, -0.06, 0.06) * 1000);   // 60%만 반영, 최대 ±0.06초(한 번의 연습으로 크게 치우치지 않게)
  }
  let stars = 0;
  if (won) {
    stars = 1;
    if (M.wins[1] === 0) { stars = 2; const last = M.roundLog[M.roundLog.length - 1]; if (last && (last.how === "big" || last.how === "lift" || last.how === "launch" || last.how === "down")) stars = 3; }
  }
  setTimeout(() => onMatchEnd(won, stars), 900);
}
/* 광고 보고 한 판 더: 마지막 판만 다시(1:2 → 1:1) */
function rematchLastRound() {
  M.ended = false; M.adMoreUsed = true; M.wins[1]--; M.roundLog.pop(); M.round--;
  M.round++; resetRound();
}

/* ── 매 프레임 ── */
const RING_PX = 2.5;          // 위치 1 = 2.5px. 원 끝(±100) = 가운데에서 250px
function contactX() {
  const tug = M.phase === "fight" && M.O.st === "idle" ? Math.sin(M.now * 2.6) * 9 + Math.sin(M.now * 6.1) * 3 : 0;   // 힘겨루기: 밀고 당기며 출렁
  return 360 + clamp(clamp(M.cv, -100, 100) * 0.9 + (M.wanX || 0), -95, 95) + tug;   // 우세한 쪽으로 몇 걸음씩 밀고 들어감 + 둘이 함께 판 위를 오감
}
/* 둘이 붙은 채로 판 위를 천천히 오가는 움직임(무게가 있어 가속·감속). 목표는 몇 초마다 바뀐다 */
function wanderUpdate(dt) {
  if (M.phase !== "fight") { M.wanT = 0; return; }
  M.wanT = (M.wanT || 0) - dt;
  if (M.wanT <= 0) { M.wanTo = clamp((Math.random() - 0.5) * 140 - clamp(M.cv, -100, 100) * 0.4, -80, 80); M.wanT = 1.8 + Math.random() * 1.6; }
  M.wanV = (M.wanV || 0) + (((M.wanTo || 0) - (M.wanX || 0)) * 3.2 - (M.wanV || 0) * 2.6) * dt;
  M.wanX = clamp((M.wanX || 0) + M.wanV * dt, -110, 110);
}
function groundY() { return LAYOUT.ground; }
function matchUpdate(rdt) {
  if (!M) return;
  let dt = rdt;
  if (M.hitstop > 0) { M.hitstop -= rdt; dt = 0; }
  if (M.slow > 0) { M.slow -= rdt; dt *= 0.35; }
  else if (M.tut && M.phase === "fight" && M.O.st === "tel" && M.O.stDur - M.O.stT < 0.45) dt *= 0.55;
  M.now += dt; M._dt = rdt;
  M.phT += dt;
  const P = M.P, O = M.O;
  if (M.zoomT > 0) { M.zoomT -= rdt; if (M.zoomT <= 0) M.zoom = 1; }
  M.shake *= Math.pow(0.0015, rdt);

  if (M.phase === "intro") {
    if (!M.gripSnd && M.phT > 0.9) { M.gripSnd = true; SFX.grip(); haptic(1); }
    if (M.phT > 1.6) { M.phase = "fight"; M.phT = 0; M.gripSnd = false; pop(t("go"), 0, -0.5, "#ffffff", 1.2); SFX.whistle(); }
  } else if (M.phase === "fight") {
    M.stats.time += dt;
    if (M.O.st === "idle" || M.O.st === "tel" || M.O.st === "brace") { AU.tension = Math.min(1, (AU.tension || 0) + dt / 9); if (Math.random() < dt * 0.6) SFX.creak(); }
    if (!M.tut) M.timer -= dt;
    oppThink(dt); wanderUpdate(dt);
    // 뒤쪽 장 상대는 가만히 있으면 슬금슬금 민다 — 버티기만 해서는 시간 판정에서 진다
    if (!M.tut && M.lv >= 2 && (M.O.st === "idle" || M.O.st === "brace")) { if ((P.bal || 0) < BAL.creepCap) move(-(M.lv - 1) * 1.1 * dt, true); }
    if (M.env === "wind") {
      M.windT -= dt; if (M.windT <= 0) { M.windDir *= -1; M.windT = rr(3.5, 6); }
      move(M.windDir * 1.4 * dt);
    }
    M.c = (O.bal || 0) - (P.bal || 0);
    if (!O.brokenUntil && (O.bal || 0) >= 100) breakOpp();
    else if (O.brokenUntil && M.now > O.brokenUntil) { O.brokenUntil = 0; O.bal = BAL.reset; }   // 놓치면 다시 버틴다
    if (!M.tut && !P.brokenUntil && (P.bal || 0) >= 100) { if (P.special === "saveOnce" && !M.spSave) { M.spSave = true; P.bal = 70; pop(t("spSave"), 1, -0.6, "#9fe3ff", 1.15); SFX.block(); } else breakMe(); }
    for (const F of [P, O]) if (!F.brokenUntil && !(M.tut && F === O) && M.now - (F.balAt || -9) > BAL.pause) F.bal = Math.max(0, (F.bal || 0) - BAL.decay * dt);   // 숨 돌리면 중심이 조금씩 돌아온다
    M.c = (O.bal || 0) - (P.bal || 0);
    if (M.phase === "fight" && M.timer <= 0) { if (Math.abs(M.c) < BAL.drawGap) { roundOver(null, "draw"); } else roundOver(M.c > 0 ? P : O, "time"); }
  } else if (M.phase === "lift") {
    const L = (P.lift || O.lift); L.t += dt;
    const k = Math.min(1, Math.max(0, (L.t - 0.3) / 0.5)), e = k * k * (3 - 2 * k);
    // 제자리에서 들어 올렸다가 옆으로 눕힌다(원 밖으로 옮기지 않음)
    if (L.t > 1.0) {                                   // 내려놓기 → 엉덩방아
      const loser = P.lift ? P : O;
      loser.lift = null; M.phase = "fight";
      M.downKind = M.liftTech || "lift"; M.liftTech = null; roundOver(loser === O ? P : O, "lift");
    }
  } else if (M.phase === "roundEnd") {
    if (M.koPend && M.phT >= M.koPend.at) { const K = M.koPend; M.koPend = null; for (const T of M.texts) T.t = Math.max(T.t, 0.97); pop(t("ko"), K.side, -0.4, K.col, 1.4); }
    if (M.phT > 2.0) nextRound();
  }
  // 위치 스프링(밀릴 때 튕기는 느낌)
  const k = 90, d = 14;
  M.cvv += ((M.c - M.cv) * k - M.cvv * d) * dt; M.cv += M.cvv * dt;
  for (const F of [P, O]) fighterUpdate(F, dt);
  partsUpdate(dt, rdt);
}
function introK() { return M.phase === "intro" ? Math.min(1, Math.max(0, (M.phT - 0.15) / 0.75)) : 1; }   // 0=떨어져 섬, 1=붙음
function impulse(F, sq, rot) { F.sqv += sq * 7; F.rotv += rot * 8; F.bendV = (F.bendV || 0) - rot * 260 * (F === M.O ? 1 : 1); }
function lunge(F, px) { F.oxv = (F.oxv || 0) + px * F.side * 110; }   // 붙은 채라 몸이 크게 떨어지지 않게   // +: 상대 쪽으로 돌진, -: 뒤로 튕김
function camKick(a) { if (M) M.camRv = (M.camRv || 0) + a; }
function stagger(F, sec) { F.stag = Math.max(F.stag || 0, sec); }      // 휘청: 팔 버둥 + 뒤로 젖힘   // 미는 쪽이 한 발 내딛는 움직임
/* 예비 동작: 0.07초 움츠렸다가 내딛는다(판정은 바로, 그림만 짧게 모았다 나감) */
function windUp(F, px) { F.anticT = 0.07; F.pendLunge = (F.pendLunge || 0) + px; }
function fighterUpdate(F, dt) {
  if (F.trailT > 0) F.trailT -= dt;
  // 관성: 둘이 갑자기 움직이면 윗몸이 한 박자 늦게 따라온다(머리·팔이 뒤처졌다 출렁)
  const vNow = (M.cvv || 0) * 1.1 + (M.wanV || 0), acc = (vNow - (F.pv ?? vNow)) / Math.max(0.001, dt); F.pv = vNow;
  if (M.phase === "fight") F.bendV = (F.bendV || 0) + clamp(-acc * F.side * 0.004, -40, 40);
  // 찌그러짐 스프링: 0 으로 돌아가며 한두 번 출렁(squash & stretch)
  F.sqv += (-F.sq * 260 - F.sqv * 11) * dt; F.sq += F.sqv * dt;
  // 기울기 목표: 밀 때 앞으로, 예고 때 뒤로 젖힘, 버티기 때 낮게
  let target = 0;
  if (F === M.O) {
    if (F.st === "tel") target = -0.22 * Math.min(1, F.stT / Math.max(0.1, F.stDur)) - 0.05;
    else if (F.st === "fake") target = -0.15;
    else if (F.st === "strike") target = 0.25;
    else if (F.st === "open") target = (F.stance === "lean" ? 0.2 : F.stance === "high" ? -0.25 : -0.12) + Math.sin(F.stT * 22) * 0.05;   // 뒤뚱(자세에 따라)
    else if (F.st === "idle" && F.stance === "lean") target = 0.16;
    else if (F.st === "idle" && F.stance === "high") target = -0.1;
    else if (F.st === "brace") target = 0.08;
  } else {
    if (M.now - M.braceAt < BRACE_HOLD) target = 0.05;
    else if (M.now - M.lastPush < 0.15) target = 0.16;
    else if (M.now < M.stunUntil) target = -0.12 + Math.sin(M.now * 18) * 0.05;
  }
  F.rotv += ((target - F.rot) * 120 - F.rotv * 13) * dt; F.rot += F.rotv * dt;
  F.flash = Math.max(0, F.flash - dt * 4);
  if (F.anticT > 0) {                                   // 움츠림: 뒤로 젖히며 몸을 낮춤
    F.anticT -= dt; F.sq += (0.07 - F.sq) * Math.min(1, dt * 40); F.rot += (-0.12 - F.rot) * Math.min(1, dt * 30);
    if (F.anticT <= 0 && F.pendLunge) { lunge(F, F.pendLunge); F.pendLunge = 0; F.sqv -= 2.2; F.rotv += 2.4; F.bendV = (F.bendV || 0) - 160; }   // 내딛을 때 윗몸은 한 박자 늦게 따라온다
  }
  F.oxv = ((F.oxv || 0) + (-F.ox * 90 - (F.oxv || 0) * 17) * dt); F.ox += F.oxv * dt;   // 되튐 없이 묵직하게   // 조금 덜 감쇠: 돌진 뒤 살짝 되돌아오는 탄력
  F.ox = clamp(F.ox, -36, 36);
  if (F.stag > 0) F.stag -= dt;
  // 허리 휨: 기우는 속도보다 위쪽이 늦게 따라온다(통그림이 아니라 몸이 휘는 느낌) + 숨쉬기
  const bt = clamp(-F.rotv * 26, -34, 34) + Math.sin(M.now * 2.2 + F.side) * 2.5;
  F.bendV = (F.bendV || 0) + ((bt - (F.bend || 0)) * 150 - (F.bendV || 0) * 10) * dt; F.bend = (F.bend || 0) + F.bendV * dt;
  if (F.labelT > 0) F.labelT -= dt;
  if (F.fall) F.fall.t += dt;
  if (F.win) F.win.t += dt;
}

/* ── 그리기 ── */
function idleMotion(type, t, seed) {
  const s = t + seed;
  switch (type) {
    case "bounce": return { dy: -Math.abs(Math.sin(s * 5)) * 6, sq: Math.sin(s * 10) * 0.015, r: 0 };
    case "sleepy": return { dy: Math.sin(s * 1.6) * 2, sq: Math.sin(s * 1.6) * 0.02, r: Math.sin(s * 0.8) * 0.04 };
    case "heavy":  return { dy: 0, sq: Math.sin(s * 2) * 0.025, r: Math.sin(s * 1) * 0.02 };
    case "jitter": return { dy: -Math.abs(Math.sin(s * 9)) * 3, sq: 0, r: Math.sin(s * 13) * 0.025 };
    case "rock":   return { dy: 0, sq: 0, r: Math.sin(s * 3) * 0.06 };
    case "hover":  return { dy: -6 - Math.sin(s * 3) * 4, sq: 0, r: Math.sin(s * 1.5) * 0.02 };
    case "breathe":return { dy: 0, sq: Math.sin(s * 2.4) * 0.03, r: 0 };
    case "sway":   return { dy: 0, sq: 0, r: Math.sin(s * 2.2) * 0.045 };
  }
  return { dy: 0, sq: 0, r: 0 };
}
function winMotion(type, t) {
  const s = t;
  switch (type) {
    case "hop":    return { dy: -Math.abs(Math.sin(s * 7)) * 40, sq: Math.sin(s * 14) * 0.06, r: 0 };
    case "nod":    return { dy: 0, sq: 0, r: Math.sin(s * 6) * 0.12 };
    case "stomp":  return { dy: -Math.abs(Math.sin(s * 4)) * 18, sq: -Math.abs(Math.cos(s * 4)) * 0.08, r: 0 };
    case "spin":   return { dy: -Math.abs(Math.sin(s * 6)) * 30, sq: Math.sin(s * 12) * 0.04, r: Math.sin(s * 9) * 0.25 };
    case "wiggle": return { dy: 0, sq: 0, r: Math.sin(s * 16) * 0.15 };
    case "flip":   return { dy: -Math.sin(Math.min(s, 0.8) / 0.8 * Math.PI) * 110, sq: 0, r: Math.min(1, s / 0.8) * Math.PI * 2 * -1 };
    case "bow":    return { dy: 0, sq: 0, r: Math.min(1, s * 2) * 0.7 * (s < 1.6 ? 1 : 0) };
  }
  return { dy: 0, sq: 0, r: 0 };
}
const BODY_K = 0.86;   // 옆모습: 몸통 높이 = 로봇 키 × 0.86 (다리는 따로 붙는다)
/* 몸통 크기: 아주 크거나 넓은 로봇은 화면을 벗어나지 않게 줄인다 */
function bodyH(F) {
  const im = IMG["s_" + F.rid]; if (!im) return F.h * BODY_K;
  const S2 = SIDE[F.rid] || SIDE_DEF, bh = F.h * BODY_K, bw = bh * im.width / (im.height * (1 - (S2.cut || 0)));
  return bh * Math.min(1, 250 / bw, 330 / bh) * (tierOf(F.rid) === "legend" ? 1.08 : 1);   // 전설은 조금 더 크게
}
function fallKind(k) { return (TECHS[k] && TECHS[k].fall) || (k === "push" ? "back" : "back"); }
function sideGeo(F) {
  const im = IMG["s_" + F.rid]; if (!im) return null;
  const S2 = SIDE[F.rid] || SIDE_DEF, bh = bodyH(F), bw = bh * im.width / (im.height * (1 - (S2.cut || 0)));
  return { bh, bw, legL: bh * S2.leg, waist: S2.waist };
}
function drawFighter(x, F, baseX, gy, pose) {
  let fx = baseX + F.ox, fy = gy + F.oy, rot = F.rot, sq = F.sq, sxm = 1, alpha = 1;
  const st = (F.side > 0 ? 0 : 1.7);
  if (!F.fall && !F.lift && !F.win && M.phase !== "over") {
    // 경기 중엔 뛰지 않는다: 숨쉬기와 힘주는 떨림만(붙어서 버티는 느낌)
    const br = Math.sin(M.now * 2.4 + st) * 0.012; sq += br;
    if (M.phase === "fight" || M.phase === "intro") rot += F.side * 0.2;           // 서로 상대 어깨 쪽으로 기댐(고개가 상대 어깨 위로)
    if (M.phase === "fight") rot += Math.sin(M.now * 0.9 + 0.7) * 0.07 + clamp(M.wanV || 0, -80, 80) * -0.0012 * F.side;   // 둘이 함께 크게 기울었다 버티며 돌아옴
    if (M.phase === "fight" && M.O.st === "idle") fx += (Math.random() - 0.5) * 2.2;   // 힘주는 떨림
    if (M.phase === "intro") { const k = introK(); fx += -F.side * (1 - k) * 120; }
  }
  if (F.win) { const wm = winMotion(F.winMove, F.win.t); fy += wm.dy; sq += wm.sq; rot += wm.r; if (wm.flipX !== undefined) sxm = wm.flipX; }
  let fallPose = null;
  if (F.fall) {                                      // 넘어짐: 무릎 위 몸이 모래에 닿는다(기술마다 쓰러지는 쪽이 다름)
    const t = F.fall.t, fk = fallKind(M.downKind);
    // 뒤로(back·lift) / 앞으로(front) / 옆으로 구름(side: 몸이 납작해지며 굴러 눕는다). lean + = 앞, − = 뒤
    const TK = TECHS[M.downKind] || {}, endLean = TK.lean ?? (fk === "front" ? 1.42 : -1.42), land = TK.land ?? (fk === "front" ? -0.35 : 0.3);
    const dir = endLean > 0 ? 1 : -1, e = Math.min(1, t / (fk === "lift" ? 0.28 : fk === "side" ? 0.42 : 0.5)), g = e * e;   // 중력처럼 점점 빨리
    const bounce = t > 0.5 && t < 0.8 ? Math.sin((t - 0.5) / 0.3 * Math.PI) * 0.06 : 0;
    const startLean = fk === "lift" ? -0.9 : 0;
    fallPose = { lean: startLean + (endLean - startLean) * g - dir * bounce, drop: g };
    if (fk === "side") sq -= 0.3 * Math.sin(Math.min(1, t / 0.5) * Math.PI);   // 옆으로 구르며 몸이 돌아가 보임(납작해졌다 펴짐)
    const G0 = sideGeo(F) || { bh: 100 };
    fx += -F.side * G0.bh * land * g;   // 기술마다 떨어지는 자리가 다르다(+ 이긴 쪽에서 멀리, − 이긴 쪽 너머)
    // 넘어진 몸 전체(몸통+다리)가 화면 폭 10~90% 안에 들어오게 엉덩이 자리를 제한(카메라 위치·확대 반영)
    const z = (M.zoom || 1) * (M.camZ || 1) * (M.camFit || 1), Xmin = 360 + (M.camX || 0) + (72 - 360) / z, Xmax = 360 + (M.camX || 0) + (648 - 360) / z;
    const dirT = fallPose.lean < 0 ? -F.side : F.side, eT = G0.bh * Math.abs(Math.sin(fallPose.lean)) * 1.05 + G0.bw * 0.25, eL = G0.legL * 0.9 + 16;
    fx = clamp(fx, -200, 920); rot = 0;   // 자리는 기술대로 두고, 카메라가 두 로봇을 다 담는다(아래 fitZ)
    const L0 = fx + Math.min(dirT * eT, -dirT * eL), R0 = fx + Math.max(dirT * eT, -dirT * eL);
    const W = F === M.P ? M.O : M.P, wx = W._B ? W._B.x : 360, ww = W._B ? W._B.w * 0.7 : 80;
    const a0 = Math.min(L0, wx - ww), a1 = Math.max(R0, wx + ww);
    M.fallMid = (a0 + a1) / 2; M.fitZ = clamp(560 / Math.max(1, a1 - a0) / (M.zoom || 1), 0.62, 1);   // 카메라: 두 로봇 가운데, 화면 78% 안에 다 들어오게 물러남
    F._end = { lean: fallPose.lean, dx: (fx - baseX) * -F.side / G0.bh, sx0: 360 + (L0 - 360 - (M.camX || 0)) * z, sx1: 360 + (R0 - 360 - (M.camX || 0)) * z };   // 검사용: 넘어진 몸 각도·자리·화면 안 범위
    if (t > 1.3) fallPose.lean += Math.sin((t - 1.3) * 7) * 0.03 * Math.max(0, 1 - (t - 1.3));
  }
  if (F.lift && F.lift.kind === "launch") {           // 날려 보내기: 포물선으로 날아가며 빙글
    const t = Math.min(1, F.lift.t / 0.95);
    fy -= Math.sin(t * Math.PI) * 230; rot = -t * Math.PI * 2.2; sq += Math.sin(t * Math.PI * 6) * 0.04;
    if (M && Math.random() < 0.7) M.parts.push({ k: "glow", x: fx, y: fy - F.h * 0.4, vx: 0, vy: 0, life: 0.45, t: 0, s: F.h * 0.22, c: (FX[(F.lift.by || {}).rid] || FX.kkang).c });
  } else if (F.lift) {                                      // 번쩍 들려 버둥 → 원 밖에 살짝 내려놓임
    const t = F.lift.t, up = t < 0.3 ? t / 0.3 : t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.2);
    fy -= Math.sin(up * Math.PI / 2) * 95;
    fx += F.side * (pose && pose.pull ? pose.pull : 18) * up;   // 들어 올린 로봇 품으로 당겨짐
    fx = clamp(fx, 90, 630);
    const tw = Math.max(0, Math.min(1, (t - 0.55) / 0.45));     // 공중에서 옆으로 돌려 눕힐 준비
    rot = -0.22 * up + Math.sin(t * 26) * 0.06 * up - tw * tw * 0.9;
    sq += -0.06 * up;
  }
  const other = F === M.P ? M.O : M.P;
  if (other.lift && other.lift.by === F) {           // 들어 올리는 쪽: 뒤로 젖혀 버팀
    const t = other.lift.t, up = t < 0.3 ? t / 0.3 : t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.2);
    rot -= 0.2 * up; sq += 0.07 * up;
  }
  if (F.techHit) {                                                // 기술을 당하는 쪽 반응(0.7초)
    const H2 = F.techHit; H2.t += M._dt || 0.016; const k = Math.min(1, H2.t / 0.7), e = Math.sin(k * Math.PI);
    if (H2.k === "lift") { fy -= e * 70; rot += -0.25 * e * F.side * -1; sq -= 0.08 * e; }          // 들배지기: 번쩍 들렸다 뒤로 내려앉음
    if (H2.k === "trip") { rot += -F.side * -0.6 * e; fx += -F.side * 18 * e; fy -= e * 12; }       // 안다리: 다리가 걸려 뒤로 크게 기우뚱
    if (H2.k === "pull") { rot += F.side * -0.55 * e; fx += F.side * 26 * e; fy += e * 6; }         // 잡채기: 앞으로 끌려 고꾸라질 듯
    if (k >= 1) F.techHit = null;
  }
  if (F === M.O && F.st === "tel" && M.phase === "fight") {      // 힘 모으기: 뒤로 물러남(예고가 무르익을수록)
    const p = Math.min(1, F.stT / Math.max(0.1, F.stDur)); fx += -F.side * 38 * p * p;
  }
  if (pose && pose.twist) { rot -= 0.28 * pose.twist; fx -= F.side * 22 * pose.twist; }
  if (pose && pose.rotAdd) rot += pose.rotAdd;
  if (fallPose && F.fall.t > 0.18 && F.fall.t < 1.4 && pose) {   // 넘어지며 손으로 땅을 짚으려 함
    const back = fallKind(M.downKind) !== "front"; pose.raise = { x: fx + (back ? -F.side : F.side) * (sideGeo(F) || { bh: 100 }).bh * 0.55, y: gy - 4 };
  }
  if (IMG["s_" + F.rid] && pose) {
    const lifted = Math.max(0, gy - fy);
    const gF = sideGeo(F), lean = fallPose ? fallPose.lean : rot * 0.7, liftV = fallPose ? -gF.legL * 0.4 * fallPose.drop : lifted;
    const letGo = other => other.fall && other.fall.t > 0.4;
    x.save(); x.fillStyle = "rgba(60,40,20,.28)"; x.beginPath(); x.ellipse(fx, gy + 4, F.h * 0.36 * (1 - Math.min(0.5, lifted / 300)), 13, 0, 0, 7); x.fill(); x.restore();
    // 표정: 버틸 때·밀 때 찡그림, 맞거나 들리면 질끈, 넘어지면 눈 감음
    const strain = pose.crouch > 0.7 ? 0.35 : (F === M.P && M.now - M.lastPush < 0.2) ? 0.3 : 0;
    const shut = F.fall ? (F.fall.t > 0.15 ? 0.85 : 0) : F.lift ? 0.6 : F.flash > 0.3 ? 0.55 : 0;
    // 잔상: 크게 밀려 날아갈 때 뒤에 두 겹
    const vel = F === M.P ? -M.cvv : M.cvv;                // + 면 이 로봇이 뒤로 밀리는 중
    if ((vel > 140 || F.trailT > 0) && !F.fall) for (let k = 2; k >= 1; k--) drawSideRobot(x, F.rid, { F, face: F.side, ghost: (F.trailT > 0 ? 0.3 : 0.16) * (3 - k) / 2, x: fx - F.side * k * Math.max(F.trailT > 0 ? 16 : 0, Math.min(26, vel * 0.06)), gy, lean: rot * 0.7, bend: F.bend || 0, hue: F.hue, h: bodyH(F) });
    // 발 고랑: 밀려 끌릴 때 모래에 패는 자국
    if (pose.drag && F.rig && F.rig.fF && Math.random() < 0.6) { M.marks = M.marks || []; for (const f of [F.rig.fF, F.rig.fB]) M.marks.push({ x: f.x, t: 0 }); }
    drawSideRobot(x, F.rid, { F, face: F.side, gear: F.gear && { ...F.gear, calmHands: true }, dan: F.dan || 1, lidMin: shut, squint: strain, x: fx, gy, lift: liftV, lean, bend: (F.bend || 0) + (fallPose ? 0 : rot * 40), bulge: Math.sin(M.now * 2.6 + F.side * 2) * 0.02, sq, crouch: pose.crouch, grip: F.fall || F.lift || F.stag > 0.25 || letGo(F === M.P ? M.O : M.P) ? null : pose.grip, raise: pose.raise, drag: pose.drag, drive: pose.drive, step: pose.step, up: F.up, legend: tierOf(F.rid) === "legend",
      grip2: F.fall || F.lift || F.stag > 0 || letGo(F === M.P ? M.O : M.P) ? null : pose.grip2, kick: pose.kick, armFlail: F.stag > 0 ? 1.3 - F.stag : 0,
      flail: F.fall ? Math.min(F.fall.t, 1.0) * (F.fall.t < 1.0 ? 1 : 0.3) + 0.01 : 0, hue: F.hue, belt: F.belt, hat: F.hat, flash: F.flash, h: bodyH(F), dt: pose.dt, alpha });
    return { x: fx, y: fy };
  }
  // 그림자
  x.save(); x.fillStyle = "rgba(60,40,20,.28)"; x.beginPath();
  const lifted = Math.max(0, gy - fy);
  x.ellipse(fx, gy + 4, F.h * 0.32 * (1 - Math.min(0.5, lifted / 300)), 13, 0, 0, 7); x.fill(); x.restore();
  drawRobot(x, F.rid, fx, fy, { face: F.side > 0 ? 1 : -1, sx: (1 + sq) * sxm, sy: 1 - sq, rot: rot, hue: F.hue, belt: F.belt, hat: F.hat, flash: F.flash, h: F.h, alpha });
  return { x: fx, y: fy };
}
function drawMatch(x) {
  const P = M.P, O = M.O, gy = groundY();
  const sh = M.shake, sx = (Math.random() - 0.5) * sh, sy = (Math.random() - 0.5) * sh;
  x.save();
  // 카메라: 맞닿은 곳을 조금 따라가고, 예고가 무르익으면 살짝 다가간다(긴장감)
  const tense = M.phase === "fight" && M.O.st === "tel" ? Math.min(1, M.O.stT / M.O.stDur) : 0;
  M.camZ = (M.camZ || 1) + ((1 + tense * 0.05) - (M.camZ || 1)) * Math.min(1, (M._dt || 0.016) * 6);
  const camTo = M.phase === "roundEnd" && M.fallMid ? M.fallMid - 360 : (contactX() - 360) * 0.55;
  M.camX = (M.camX || 0) + (camTo - (M.camX || 0)) * Math.min(1, (M._dt || 0.016) * (M.phase === "roundEnd" ? 5 : 3));
  // 카메라 기울기: 큰 충격 때 탁 기울었다가 탄력 있게 돌아온다
  const cdt = M._dt || 0.016; M.camRv = (M.camRv || 0) + (-(M.camR || 0) * 140 - (M.camRv || 0) * 9) * cdt; M.camR = clamp((M.camR || 0) + M.camRv * cdt, -0.09, 0.09);
  // 배경 그림은 화면에 붙여 그린다(카메라가 물러나도 끝이 안 보임). 살짝 시차만
  const zb = M.zoom * M.camZ; drawCover(x, IMG["bg_" + M.spec.bg], 720, LAYOUT.H, -(M.camX || 0) * 0.12 - sx * 0.3, -LAYOUT.bgShift - sy * 0.3, 1.08 + (zb - 1) * 0.3) || (x.fillStyle = "#9fd8f2", x.fillRect(0, 0, 720, LAYOUT.H));
  M.camFit = (M.camFit || 1) + (((M.phase === "roundEnd" && M.fitZ) ? M.fitZ : 1) - (M.camFit || 1)) * Math.min(1, (M._dt || 0.016) * 5);
  const z = M.zoom * M.camZ * M.camFit; x.translate(360 + sx, gy - 160 + sy); x.scale(z, z); x.rotate(M.camR); x.translate(-360 - M.camX, -(gy - 160));
  drawStage(x, M.spec.bg, -sx * 0.4, -sy * 0.4);
  const cx = contactX();
  const sw = F => { const im = IMG["r_" + F.rid]; return im ? F.h * im.width / im.height : F.h * 0.75; };
  const pw = Math.min(sw(P), P.h * 0.9) * 0.8, ow = Math.min(sw(O), O.h * 0.9) * 0.8;   // 손이 맞닿게(긴 주둥이 로봇은 너비를 줄여 셈)
  // 모래 고랑 자국(천천히 사라짐)
  if (M.marks && M.marks.length) {
    x.save();
    for (let i = M.marks.length - 1; i >= 0; i--) {
      const m = M.marks[i]; m.t += M._dt || 0.016; if (m.t > 2.2) { M.marks.splice(i, 1); continue; }
      x.globalAlpha = 0.35 * (1 - m.t / 2.2); x.fillStyle = "#a27b45";
      x.beginPath(); x.ellipse(m.x, gy + 3, 9, 3, 0, 0, 7); x.fill();
    }
    x.restore();
    if (M.marks.length > 400) M.marks.splice(0, M.marks.length - 400);
  }
  // 상대가 들리는 중이면 뒤에서 그리기 순서를 바꾼다
  let pPos = cx - pw * 0.5, oPos = cx + ow * 0.5;
  const gP = sideGeo(P), gO = sideGeo(O);
  let poseP = null, poseO = null;
  if (gP && gO) {
    // 옆모습: 두 몸이 손 하나 거리를 두고 마주 본다. 손은 상대 샅바 앞쪽을 잡는다
    // 씨름 붙은 자세: 몸통 앞쪽이 맞닿고(살짝 겹침) 서로 어깨에 기댄다
    pPos = cx - gP.bw * 0.4; oPos = cx + gO.bw * 0.4;
    const introCr = M.phase === "intro" ? (M.phT < 1.0 ? 1 : 1 - (M.phT - 1.0) / 0.6 * 0.45) : null;   // 무릎 굽혀 샅바 잡고 함께 일어선다
    const crouchOf0 = F => F === P ? (M.now - M.braceAt < BRACE_HOLD + 0.15 ? 0.95 : M.now < M.stunUntil ? 0.3 : 0.55)
      : (O.st === "brace" ? 0.95 : O.st === "tel" ? 0.7 : (O.st === "open" || O.st === "idle") ? ({ low: 0.95, high: 0.2, lean: 0.55, mid: 0.55 }[O.stance] ?? 0.55) : 0.55);
    const bob = F => M.phase === "fight" ? Math.sin(M.now * 1.7 + (F === P ? 0 : 2.1)) * 0.12 + (F === P && M.now - M.lastPush < 0.22 ? 0.18 : 0) : 0;
    const crouchOf = F => introCr !== null ? introCr : clamp(crouchOf0(F) + bob(F), 0, 1);
    const gpO = { x: oPos + gO.bw * 0.12, y: gy - gO.legL * (1 - crouchOf(O) * 0.28) - gO.bh * (1 - gO.waist) + 4 };
    const gpP = { x: pPos - gP.bw * 0.12, y: gy - gP.legL * (1 - crouchOf(P) * 0.28) - gP.bh * (1 - gP.waist) + 4 };
    const v = M.cvv;
    // 힘겨루기: 서로 샅바를 당겼다 밀었다 — 손이 번갈아 움직여 팔이 굽혔다 펴진다
    const tg = M.phase === "fight" && O.st === "idle" ? Math.sin(M.now * 3.1) : 0;
    gpO.x += tg * 5; gpO.y += Math.cos(M.now * 2.3) * 3; gpP.x += tg * 5; gpP.y += Math.sin(M.now * 2.7) * 3;
    const th = F => F.rig && F.rig.thigh ? { x: F.rig.thigh[0], y: F.rig.thigh[1] } : null;
    const gripOn = M.phase !== "intro" || M.phT > 0.85;            // 다가간 뒤에 샅바를 잡는다
    for (const F of [P, O]) if (F.techPose) { F.techPose.t += M._dt || 0.016; if (F.techPose.t > (F.techPose.dur || 0.45)) F.techPose = null; }
    // 미는 쪽은 앞으로(drive +), 밀리는 쪽은 뒤로(drive −) — 발 디딤 순서와 뒷무릎에 쓰인다
    const dv = clamp(v / 120, -1, 1);
    poseP = { crouch: crouchOf(P), grip: gripOn ? gpO : null, grip2: gripOn ? th(O) : null, drag: v < -60, drive: dv, step: M.phase === "fight", dt: M._dt };
    poseO = { crouch: crouchOf(O), grip: gripOn ? gpP : null, grip2: gripOn ? th(P) : null, drag: v > 60, drive: -dv, step: M.phase === "fight", dt: M._dt };
    // 샅바 고쳐 잡기: 3~5초마다 한 손을 잠깐 떼었다 다시 꽉 잡는다(힘겨루기 중)
    for (const [F, pz] of [[P, poseP], [O, poseO]]) {
      if (M.phase !== "fight" || !pz.grip2) continue;
      F.regrip = (F.regrip ?? 2 + Math.random() * 2) - (M._dt || 0.016);
      if (F.regrip < 0.3 && F.regrip > 0) pz.grip2 = { x: pz.grip2.x - F.side * 14, y: pz.grip2.y - 26 * Math.sin(F.regrip / 0.3 * Math.PI) };
      else if (F.regrip <= 0) F.regrip = 3 + Math.random() * 2;
    }
    for (const [A, pa, gpB, bPos, gB] of [[P, poseP, gpO, oPos, gO], [O, poseO, gpP, pPos, gP]]) {
      if (!A.techPose) continue;
      const k = (TECHS[A.techPose.k] && TECHS[A.techPose.k].pose) || A.techPose.k, d = A.techPose.dur || 0.45, tt = A.techPose.t;
      A._poseKey = k;   // 검사용
      const e = d > 0.6 ? Math.min(1, tt / 0.18) * (tt > d - 0.2 ? Math.max(0, (d - tt) / 0.2) : 1) : Math.sin(Math.min(1, tt / d) * Math.PI);
      if (k === "lift") { pa.grip = { x: gpB.x, y: gpB.y - 50 * e }; pa.crouch = 0.6 * (1 - e); }
      if (k === "twist") { pa.grip = { x: gpB.x - A.side * 40 * e, y: gpB.y + 20 * e }; pa.twist = e; }      // 잡채기·덫걸이: 샅바를 비틀어 당긴다
      if (k === "kickIn") { pa.kick = { x: bPos - A.side * gB.bw * 0.1, y: gy - 6, e }; pa.crouch = 0.75; pa.rotAdd = A.side * 0.15 * e; }   // 안다리: 앞발을 상대 다리 안쪽에 걸고 몸으로 민다
      if (k === "clamp") { pa.kick = { x: bPos - A.side * gB.bw * 0.05, y: gy - gB.legL * 0.45, e }; pa.crouch = 0.6; pa.twist = e * 0.5; }   // 빗장걸이: 다리를 높이 죄어 걸고 튼다
      if (k === "kickOut") { pa.kick = { x: bPos + A.side * gB.bw * 0.45, y: gy - gB.legL * 0.3, e }; pa.crouch = 0.65; pa.rotAdd = A.side * 0.3 * e; }   // 밭다리: 바깥에서 다리를 감아 크게 민다
      if (k === "heel") { pa.kick = { x: bPos + A.side * gB.bw * 0.6, y: gy - 2, e }; pa.crouch = 0.9; pa.rotAdd = -A.side * 0.25 * e; }   // 호미걸이: 발뒤꿈치를 낚아채며 뒤로 젖혀 당긴다
      if (k === "kneeF") { pa.raise = { x: bPos - A.side * gB.bw * 0.25, y: gy - gB.legL * 0.45 }; pa.crouch = 1; pa.rotAdd = A.side * 0.45 * e; }   // 앞무릎치기: 깊이 숙여 손으로 앞무릎을 친다
      if (k === "kneeS") { pa.raise = { x: bPos + A.side * gB.bw * 0.1, y: gy - gB.legL * 0.55 }; pa.crouch = 0.9; pa.twist = e * 0.6; }   // 옆무릎치기: 몸을 틀며 바깥 무릎을 친다
      if (k === "ogeum") { pa.raise = { x: bPos + A.side * gB.bw * 0.35, y: gy - gB.legL * 0.4 }; pa.crouch = 0.85; pa.rotAdd = -A.side * 0.35 * e; }   // 오금당기기: 무릎 뒤를 잡아 뒤로 젖히며 당긴다
      if (k === "hip") { pa.twist = e; pa.crouch = 0.85 * e; pa.grip = { x: gpB.x, y: gpB.y - 30 * e }; pa.rotAdd = A.side * 0.4 * e; }   // 엉덩배지기: 돌며 엉덩이를 대고 허리를 튼다
      if (k === "deot") { pa.kick = { x: bPos - A.side * gB.bw * 0.15, y: gy - 8, e }; pa.twist = e * 0.7; pa.rotAdd = A.side * 0.5 * e; }   // 덫걸이: 다리를 걸고 덮치며 앞으로
      if (k === "dive") { pa.crouch = 1; pa.grip = { x: gpB.x, y: gy - gB.legL * 0.6 }; pa.rotAdd = A.side * 0.55; }   // 샅들어치기: 낮게 파고들어
    }
    // 들배지기: 들린 쪽은 들어 올린 쪽 품으로 당겨지고, 들어 올린 손은 그 샅바 밑을 받친다
    if (P.lift && P.lift.kind === "launch") { poseO.grip = null; }
    else if (P.lift) { const up = liftH(P) / 95; poseP.pull = gP.bw * 0.2; poseO.raise = { x: pPos + gP.bw * 0.2 * up + gP.bw * 0.3, y: gy - gP.legL - gP.bh * (1 - gP.waist) - liftH(P) + 10 }; }
    if (O.lift && O.lift.kind === "launch") { poseP.grip = null; }
    else if (O.lift) { const up = liftH(O) / 95; poseO.pull = gO.bw * 0.2; poseP.raise = { x: oPos - gO.bw * 0.2 * up - gO.bw * 0.3, y: gy - gO.legL - gO.bh * (1 - gO.waist) - liftH(O) + 10 }; }
  }
  if (gP && gO) { fxBack(x, P, pPos, gy, gP); fxBack(x, O, oPos, gy, gO); }
  pfxDraw(M.pfx, x, true);
  // 들린 로봇은 들어 올린 로봇 뒤에(들어 올린 팔이 앞에 보이게)
  if (O.lift) { drawFighter(x, O, oPos, gy, poseO); drawFighter(x, P, pPos, gy, poseP); }
  else { drawFighter(x, P, pPos, gy, poseP); drawFighter(x, O, oPos, gy, poseO); }
  if (gP && gO) { fxFront(x, P, pPos, gy, gP); fxFront(x, O, oPos, gy, gO); }
  pfxDraw(M.pfx, x, false);
  // 상대 머리 위 표시: 「!」(빨강), 「?」(노랑), 들배지기 예고(금색 「!」), 버티기 「꾹」
  const headY = gy - O.h - 34, bx = clamp(oPos + 10, 150, 570);
  if (M.phase === "fight") {
    const gold = O.liftTry || O.takeTry || O.techTry;
    if (O.st === "tel") markBubble(x, bx, headY, gold ? "!!" : "!", gold ? "#ffcc33" : "#ff4757", O.stT, false, O.stT / O.stDur);
    if (O.st === "fake") markBubble(x, bx, headY, "?", "#ffcf3f", O.stT);
    if (O.st === "brace") markBubble(x, bx, headY, "✊", "#7aa7ff", O.stT, true);
    if (O.st === "open" || O.st === "idle") {
      const key = Object.keys(TECHS).find(k => TECHS[k].good === O.stance);
      const hintOn = (M.spec.kind === "story" && M.spec.ch <= 3) || (sigOn() && (M.sig.kind === "read" || M.sig.peek));   // 자세 읽기 재미: 5장·모래판에서는 화살표 없이 스스로 읽는다
      if (false) techHint(x, bx, headY - (O.st === "open" ? 0 : 10), TECHS[key].dir, O.st === "open" ? 1 : 0.45);
    }
    if (O.st === "open") { for (let i = 0; i < 2; i++) { const a = M.now * 6 + i * 3; drawSweat(x, oPos + Math.cos(a) * 30 + 30, headY + 40 + Math.sin(a * 1.3) * 6); } }
  }
  if (P.labelT > 0) { x.save(); x.globalAlpha = Math.min(1, P.labelT * 3); x.font = "38px 'Black Han Sans'"; x.textAlign = "center"; x.fillStyle = "#cfe0f5"; x.strokeStyle = "#2a3550"; x.lineWidth = 6; x.strokeText(t("tired"), pPos, gy - P.h - 20); x.fillText(t("tired"), pPos, gy - P.h - 20); x.restore(); }
  partsDraw(x);
  x.restore();
  drawHud(x);
  textsDraw(x);
  drawCinema(x);
  if (M.tut) drawTutorial(x);
  else drawTechTutorial(x);
}
/* prog(0~1)가 있으면 바깥 동그라미가 줄어들어 말풍선 테두리에 닿는 순간이 「미는 순간」 = 버티기 타이밍 */
/* ═════ 캐릭터 효과 ═════ */
function bodyCenter(F, X, gy, G) { return [X + (F.ox || 0), gy - G.legL - G.bh * 0.5]; }
/* 몸에서 사방으로 튀는 기운 입자 */
function burst(F, n, pw) {
  const G = sideGeo(F); if (!G) return; const X = F === M.P ? contactX() - G.bw * 0.6 : contactX() + G.bw * 0.6;
  const c = (FX[F.rid] || FX.kkang).c, cy = groundY() - G.legL - G.bh * 0.5;
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (160 + Math.random() * 260) * pw; M.parts.push({ k: "glow", x: X, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.5 + Math.random() * 0.3, t: 0, s: 10 + Math.random() * 12, c, drag: 0.9 }); }
  M.parts.push({ k: "ringc", x: X, y: cy, life: 0.35, t: 0, s: G.bh * 0.4, c });
}
function speedLines(dir) {
  for (let i = 0; i < 9; i++) M.parts.push({ k: "line", x: 360 - dir * (100 + Math.random() * 260), y: groundY() - 40 - Math.random() * 300, vx: dir * 1400, vy: 0, life: 0.22, t: 0, s: 60 + Math.random() * 90 });
}
/* 고유 표시 하나 내보내기(김·음표·불꽃·바람·물방울·깃털·하트·별·소용돌이·달빛) */
function sigPart(F, X, Y, G) {
  const f = FX[F.rid] || FX.kkang, sx = X + (Math.random() - 0.3) * G.bw * 0.6 * F.side, sy = Y - G.bh * (0.2 + Math.random() * 0.4);
  M.parts.push({ k: "sig", sig: f.sig, c: f.c, x: sx, y: sy, vx: (Math.random() - 0.5) * 40 - F.side * 20, vy: -60 - Math.random() * 60, life: 0.9 + Math.random() * 0.5, t: 0, s: 14 + Math.random() * 10, r: Math.random() * 6 });
}
/* 몸 뒤: 기운(오라)·불꽃·힘주기 모으기 */
function powerOf(F) { return (F === M.P && F.gear && F.gear.power) || "dancheong"; }
function powerBurst(F, lv) { if (F._B) { pfxBurst(M.pfx, F._B, powerOf(F), lv); if (lv >= 2) F.trailT = 0.35; } }
function fxBack(x, F, X, gy, G) {
  if (F.fall) return;
  const [cx, cy] = bodyCenter(F, X, gy, G), f = FX[F.rid] || FX.kkang, now = M.now, dt = M._dt || 0.016;
  F._B = { x: cx, y: cy, w: G.bw, h: G.bh, gy: groundY(), side: F.side };
  const legend = tierOf(F.rid) === "legend";
  if (F === M.P && (F.gauge >= 100 || sigOn() || (F.up && F.up.aura))) pfxAura(M.pfx, F._B, powerOf(F), sigOn() ? 1 : F.gauge >= 100 ? 0.55 : 0.25, dt);
  else if (legend) pfxAura(M.pfx, F._B, "dragon", 0.45, dt);   // 전설: 늘 황금 기운
  if (legend) {                                                  // 전설: 몸 뒤에서 은은하게 일렁이는 금빛 후광(몸 앞은 가리지 않음)
    const R = G.bh * (0.78 + 0.05 * Math.sin(now * 2.3)), gl = x.createRadialGradient(cx, cy, R * 0.35, cx, cy, R);
    gl.addColorStop(0, "rgba(255,214,80,0)"); gl.addColorStop(0.65, `rgba(255,206,60,${0.22 + 0.08 * Math.sin(now * 3.1)})`); gl.addColorStop(1, "rgba(255,190,40,0)");
    x.save(); x.globalCompositeOperation = "lighter"; x.fillStyle = gl; x.beginPath(); x.ellipse(cx, cy, R * 0.82, R, 0, 0, 7); x.fill(); x.restore();
  }   // 기운 가득·필살 중: 온몸에서 기운이 탄다
  const g = F.gauge || 0;
  x.save(); x.globalCompositeOperation = "lighter";
  // 기운 오라: 50% 부터 은은하게, 100% 면 크게 출렁
  if (g >= 50) {
    const k = g >= 100 ? 1 : (g - 50) / 50 * 0.5, R = G.bh * (0.75 + 0.06 * Math.sin(now * 9));
    const gr = x.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, hexA(f.c, 0.22 * k)); gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, R * 0.85, R, 0, 0, 7); x.fill();
    if (Math.random() < dt * 30 * k) M.parts.push({ k: "glow", x: cx + (Math.random() - 0.5) * G.bw, y: cy + G.bh * 0.4, vx: 0, vy: -180 - Math.random() * 120, life: 0.6, t: 0, s: 8 + Math.random() * 8, c: f.c });
  }
  // 기운 가득: 몸을 감싸고 타오르는 불꽃(만화풍, 기운 색)

  // 힘주기(상대 예고): 기운이 몸으로 빨려 들어옴 + 몸이 떨림
  if (F === M.O && F.st === "tel" && M.phase === "fight") {
    const p = Math.min(1, F.stT / F.stDur); F.ox = (Math.random() - 0.5) * 4 * p;
    if (Math.random() < dt * 40) { const a = Math.random() * 6.28, r = G.bh * 0.9; M.parts.push({ k: "suck", x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, tx: cx, ty: cy, life: 0.35, t: 0, s: 7, c: F.liftTry ? "#ffd040" : "#ff6a5a" }); }
  }
  x.restore();
  // 고유 표시: 평소엔 가끔, 힘쓸 때 더 자주
  const busy = (F === M.P && M.now - M.braceAt < 0.4) || (F === M.O && (F.st === "tel" || F.st === "brace")) || g >= 100;
  if (Math.random() < dt * (busy ? 7 : 1.2)) sigPart(F, cx, cy + G.bh * 0.5, G);
  sigFx(x, F, cx, cy, G);
}
function sigFx(x, F, cx, cy, G) {
  if (F !== M.P || !sigOn()) return;
  const k = M.sig.kind, now = M.now, dt = M._dt || 0.016, back = cx - F.side * G.bw * 0.55;
  if (k === "boost" && Math.random() < dt * 40) M.parts.push({ k: "dust", x: back, y: cy + (Math.random() - 0.5) * G.bh * 0.4, vx: -F.side * (260 + Math.random() * 160), vy: (Math.random() - 0.5) * 40, life: 0.45, t: 0, s: 18 + Math.random() * 14 });
  if (k === "slow" && Math.random() < dt * 18) M.parts.push({ k: "sig", sig: "steam", c: "#ffffff", x: cx + F.side * G.bw * 0.3, y: cy - G.bh * 0.35, vx: F.side * 160, vy: -30, life: 1.0, t: 0, s: 18, r: 0 });
  if ((k === "read" || k === "keep" || k === "pop") && Math.random() < dt * 10) sigPart(F, cx, cy + G.bh * 0.5, G);
  x.save(); x.globalCompositeOperation = "lighter";
  if (k === "guard") { x.strokeStyle = `rgba(255,213,74,${0.5 + 0.3 * Math.sin(now * 10)})`; x.lineWidth = 8; x.beginPath(); x.ellipse(cx, groundY() + 2, G.bw * 0.9, 16, 0, 0, 7); x.stroke(); }
  if (k === "pull") { x.strokeStyle = "rgba(160,200,255,.7)"; x.lineWidth = 4; for (let i = 0; i < 3; i++) { const r = 30 + ((now * 120 + i * 40) % 120); x.beginPath(); x.arc(cx + F.side * G.bw * 0.7, cy, r, F.side > 0 ? -0.8 : Math.PI - 0.8, F.side > 0 ? 0.8 : Math.PI + 0.8); x.stroke(); } }
  if (k === "read") { x.strokeStyle = "rgba(120,255,230,.6)"; x.lineWidth = 3; for (let i = 0; i < 3; i++) { const r = 20 + ((now * 90 + i * 30) % 90); x.beginPath(); x.arc(cx, cy - G.bh * 0.55, r, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); } }
  x.restore();
}
/* 몸 앞: 버티기 방패·발 구름 */
function fxFront(x, F, X, gy, G) {
  if (F.fall) return;
  const [cx, cy] = bodyCenter(F, X, gy, G), now = M.now;
  const bracing = F === M.P ? now - M.braceAt < BRACE_HOLD + 0.1 : F.st === "brace";
  if (!bracing) return;
  const age = F === M.P ? now - M.braceAt : F.stT, a0 = Math.min(1, age * 10);
  if (F === M.P) F.ox = (Math.random() - 0.5) * 3;       // 버틸 때 몸이 바르르
  const fx2 = cx + F.side * G.bw * 0.62, R = G.bh * 0.62;
  x.save(); x.globalCompositeOperation = "lighter";
  const gr = x.createLinearGradient(fx2 - F.side * 20, 0, fx2 + F.side * 30, 0);
  gr.addColorStop(0, "rgba(120,200,255,0)"); gr.addColorStop(1, `rgba(140,215,255,${0.5 * a0})`);
  x.strokeStyle = gr; x.lineWidth = 14; x.beginPath();
  x.ellipse(fx2, cy, R * 0.35, R, 0, F.side > 0 ? -Math.PI / 2 : Math.PI / 2, F.side > 0 ? Math.PI / 2 : Math.PI * 1.5); x.stroke();
  x.strokeStyle = `rgba(255,255,255,${0.7 * a0})`; x.lineWidth = 3; x.stroke();
  // 육각 무늬 반짝
  for (let i = 0; i < 4; i++) { const yy = cy - R * 0.7 + i * R * 0.47, k = 0.5 + 0.5 * Math.sin(now * 20 + i); x.fillStyle = `rgba(200,240,255,${0.35 * k * a0})`; x.beginPath(); x.arc(fx2 + F.side * 4, yy, 6, 0, 7); x.fill(); }
  x.restore();
  // 발밑 버팀 먼지
  if (Math.random() < 0.3) M.parts.push({ k: "dust", x: cx - F.side * G.bw * 0.2 + (Math.random() - 0.5) * 30, y: gy - 4, vx: -F.side * 50, vy: -20, life: 0.5, t: 0, s: 14 });
}
function hexA(hex, a) { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return `rgba(${r},${g},${b},${a})`; }
/* 만화 불꽃 한 줄기(아래 넓고 위로 뾰족, 흔들림) */
function flame(x, bx, by, h, col, a) {
  const w = h * 0.45, sw = Math.sin(M.now * 18 + bx) * w * 0.4;
  for (const [k, c, al] of [[1, col, a], [0.6, "#fff6c8", a * 0.9]]) {
    x.fillStyle = c.startsWith("#") ? hexA(c, al) : c; x.globalAlpha = c.startsWith("#") ? 1 : al;
    x.beginPath(); x.moveTo(bx - w * k, by);
    x.quadraticCurveTo(bx - w * k, by - h * k * 0.6, bx + sw, by - h * k);
    x.quadraticCurveTo(bx + w * k, by - h * k * 0.6, bx + w * k, by);
    x.quadraticCurveTo(bx, by + w * k * 0.6, bx - w * k, by); x.fill(); x.globalAlpha = 1;
  }
}
function liftH(F) { const t = F.lift.t, up = t < 0.3 ? t / 0.3 : t < 0.8 ? 1 : Math.max(0, 1 - (t - 0.8) / 0.2); return Math.sin(up * Math.PI / 2) * 95; }
/* 기술 힌트: 쓸 방향 화살표 말풍선 */
function techHint(x, cx, cy, dir, a) {
  const t2 = performance.now() / 1000, bob = Math.sin(t2 * 8) * 5;
  x.save(); x.globalAlpha = a; x.translate(cx - 70, cy + bob);
  x.fillStyle = "#fff"; x.strokeStyle = "#ff9a3a"; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill(); x.stroke();
  x.rotate(dir === "up" ? -Math.PI / 2 : dir === "down" ? Math.PI / 2 : Math.PI);
  x.fillStyle = "#ff7a2a"; x.beginPath(); x.moveTo(18, 0); x.lineTo(-2, -15); x.lineTo(-2, -6); x.lineTo(-16, -6); x.lineTo(-16, 6); x.lineTo(-2, 6); x.lineTo(-2, 15); x.closePath(); x.fill();
  x.restore();
}
/* ═════ 화면 연출 ═════ */
function screenFlash(c, a) { M.flashC = c; M.flashA = Math.max(M.flashA || 0, a); }
/* 넘어진 자리 모래 먼지 구름(구운 시트 16칸) — 그림이 없으면 건너뜀 */
function dustPuff(px) { if (IMG.fx_dust) M.parts.push({ k: "sheet", img: "fx_dust", x: px, y: groundY() - 60, life: 1.0, t: 0, s: 640, n: 16, cols: 4 }); }
function groundRing(px, big) { M.parts.push({ k: "gring", x: px, y: groundY() + 4, life: big ? 0.6 : 0.4, t: 0, s: big ? 260 : 150 }); }
function drawCinema(x) {
  const H = LAYOUT.H, pn = performance.now(), dt = Math.min(0.05, (pn - (M._cinePn || pn)) / 1000), now = M.now; M._cinePn = pn;   // 화면 시간 기준
  // 판 시작: 「N판」 띠가 가로질러 들어왔다 나감
  if (M.phase === "intro") {
    const k = M.phT / 1.6, inX = k < 0.25 ? (1 - k / 0.25) * 720 : k > 0.8 ? -(k - 0.8) / 0.2 * 720 : 0;
    const y = H * 0.36;
    x.save(); x.translate(inX, 0);
    const g = x.createLinearGradient(0, y - 60, 0, y + 60); g.addColorStop(0, "rgba(20,30,60,0)"); g.addColorStop(0.25, "rgba(20,30,60,.82)"); g.addColorStop(0.75, "rgba(20,30,60,.82)"); g.addColorStop(1, "rgba(20,30,60,0)");
    x.fillStyle = g; x.fillRect(-40, y - 60, 800, 120);
    x.strokeStyle = "#ffd54a"; x.lineWidth = 4; x.beginPath(); x.moveTo(0, y - 44); x.lineTo(720, y - 44); x.moveTo(0, y + 44); x.lineTo(720, y + 44); x.stroke();
    const final = M.wins[0] === WIN_ROUNDS - 1 && M.wins[1] === WIN_ROUNDS - 1;
    x.font = "84px 'Black Han Sans'"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 12; x.strokeStyle = "#1d2c4a";
    const label = final ? t("finalRound") : t("round", { n: M.round });
    x.strokeText(label, 360, y + 4); const tg = x.createLinearGradient(0, y - 40, 0, y + 40); tg.addColorStop(0, "#fff6c8"); tg.addColorStop(1, final ? "#ff7b3a" : "#ffd54a"); x.fillStyle = tg; x.fillText(label, 360, y + 4);
    x.restore();
  }
  // 결정타: 이 판으로 경기가 끝나면 위아래 검은 띠 + 느린 화면(roundOver 에서 M.cine 시작)
  if (M.cine !== undefined) {
    M.cine += dt;
    if (!M.cineFlashed) { M.cineFlashed = true; screenFlash("#ffffff", 0.45); }
  }
  // 기운 가득: 화면 가장자리가 로봇 색으로 숨 쉬듯 빛남
  if (M.P.gauge >= 100 && M.phase === "fight") {
    const c = (FX[M.P.rid] || FX.kkang).c, a = 0.22 + 0.12 * Math.sin(now * 6);
    const g = x.createRadialGradient(360, H * 0.45, H * 0.35, 360, H * 0.45, H * 0.75);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, hexA(c, a));
    x.fillStyle = g; x.fillRect(0, 0, 720, H);
  }
  // 콤보 숫자(오른쪽): 3 이상이면 크게, 5 이상이면 불꽃
  const cb = M.combo || 0;
  if (cb >= 2 && M.phase === "fight") {
    M.comboShow = cb !== M.comboLast ? 0 : (M.comboShow || 0) + dt; M.comboLast = cb;
    const pop2 = M.comboShow < 0.15 ? 1 + (0.15 - M.comboShow) * 4 : 1, X = 636, Y = groundY() - 500 >= LAYOUT.top + 240 ? LAYOUT.top + 168 : groundY() - 130;   // 261112 폰: 위 막대 바로 아래(가운데 큰 글씨는 바닥-500 아래라 안 겹침), 낮은 화면(태블릿 가로): 오른쪽 아래
    x.save(); x.translate(X, Y); x.scale(pop2, pop2); x.rotate(-0.08);
    if (cb >= 5) { x.globalCompositeOperation = "lighter"; for (let i = 0; i < 5; i++) flame(x, -36 + i * 18, 24, 40 + Math.sin(now * 12 + i) * 10, "#ff7a2a", 0.6); x.globalCompositeOperation = "source-over"; }
    x.font = "88px 'Black Han Sans'"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 12; x.strokeStyle = "#1d2c4a";
    x.strokeText(cb, 0, 0); x.fillStyle = cb >= 5 ? "#ff9a3a" : cb >= 3 ? "#ffd54a" : "#fff"; x.fillText(cb, 0, 0);
    x.font = "26px 'Black Han Sans'"; x.lineWidth = 7; x.strokeText(t("comboWord"), 0, 54); x.fillText(t("comboWord"), 0, 54);
    x.restore();
  }
  // 번쩍임
  if (M.flashA > 0.01) { x.fillStyle = hexA(M.flashC || "#ffffff", M.flashA); x.fillRect(0, 0, 720, H); M.flashA *= Math.pow(0.002, dt); }
}
function markBubble(x, cx, cy, ch, col, t, small, prog) {
  const s = Math.min(1, t * 8), pulse = 1 + Math.sin(t * 20) * 0.06;
  if (prog !== undefined) {
    const R = 40 + (1 - Math.min(1, prog)) * 95, near = prog > 0.8;
    x.save(); x.translate(cx, cy);
    x.lineWidth = near ? 9 : 6; x.strokeStyle = near ? "#ffffff" : col; x.globalAlpha = 0.35 + prog * 0.65;
    x.beginPath(); x.arc(0, 0, R, 0, 7); x.stroke();
    x.restore();
  }
  x.save(); x.translate(cx, cy); x.scale(s * pulse, s * pulse);
  x.fillStyle = "#fff"; x.strokeStyle = col; x.lineWidth = 7;
  x.beginPath(); x.arc(0, 0, small ? 30 : 38, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-10, 30); x.lineTo(0, 50); x.lineTo(10, 30); x.fill();
  x.fillStyle = col; x.font = (small ? 30 : 52) + "px 'Black Han Sans'"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(ch, 0, 3);
  x.restore();
}
function drawSweat(x, px, py) {
  x.save(); x.fillStyle = "#7fd0ff"; x.strokeStyle = "#2b6c9c"; x.lineWidth = 2.5;
  x.beginPath(); x.moveTo(px, py - 12); x.quadraticCurveTo(px + 9, py + 2, px, py + 7); x.quadraticCurveTo(px - 9, py + 2, px, py - 12); x.fill(); x.stroke(); x.restore();
}

/* 무대: 배경 그림 + 모래판. 한 번 그려 둔 그림을 쓴다(느린 폰에서 프레임 확보) */
let STAGE = null;
function drawStage(x, bg, dx, dy) {
  const key = bg + "_" + LAYOUT.H + "_" + LAYOUT.ground;
  if (!STAGE || STAGE.key !== key) {
    const c = document.createElement("canvas"), sc = Math.min(2, LAYOUT.DPR || 1), PAD = 90;   // 카메라가 옆으로 움직여도 끝이 안 보이게 넓게
    c.width = (720 + PAD * 2) * sc; c.height = Math.ceil(LAYOUT.H * sc);
    const g = c.getContext("2d"); g.scale(sc, sc);
    g.translate(PAD, 0); drawStageRaw(g, null, 0, 0);   // 모래판만(배경은 drawMatch 가 화면에 붙여 그림)
    STAGE = { key, c, PAD };
  }
  x.drawImage(STAGE.c, dx - STAGE.PAD, dy, 720 + STAGE.PAD * 2, LAYOUT.H);
}
function drawStageRaw(x, bg, dx, dy) {
  if (bg && !drawCover(x, IMG["bg_" + bg], 720, LAYOUT.H, dx, dy - LAYOUT.bgShift)) { x.fillStyle = "#9fd8f2"; x.fillRect(0, 0, 720, LAYOUT.H); }
  const gy = groundY(), cy = gy + 6;
  // 모래판: 바깥 그림자 → 테두리(짚 섬) → 모래
  x.save();
  x.fillStyle = "rgba(70,50,30,.25)"; x.beginPath(); x.ellipse(360, cy + 16, 430, 112, 0, 0, 7); x.fill();
  let g = x.createLinearGradient(0, cy - 110, 0, cy + 110); g.addColorStop(0, "#d9b77c"); g.addColorStop(1, "#a9814d");
  x.fillStyle = g; x.beginPath(); x.ellipse(360, cy, 420, 104, 0, 0, 7); x.fill();
  g = x.createRadialGradient(360, cy - 20, 30, 360, cy, 400); g.addColorStop(0, "#f3dfb2"); g.addColorStop(0.75, "#e2c48d"); g.addColorStop(1, "#cfa96b");
  x.fillStyle = g; x.beginPath(); x.ellipse(360, cy, 394, 90, 0, 0, 7); x.fill();
  // 모래 결
  x.globalAlpha = 0.18; x.strokeStyle = "#a07a45"; x.lineWidth = 2;
  for (let i = 0; i < 7; i++) { x.beginPath(); x.ellipse(360, cy + 4, 60 + i * 50, 12 + i * 11, 0, 0.2, 2.9); x.stroke(); }
  x.globalAlpha = 1;
  // 짚 테두리 무늬
  x.strokeStyle = "rgba(255,240,200,.55)"; x.lineWidth = 3; x.setLineDash([14, 10]);
  x.beginPath(); x.ellipse(360, cy, 408, 97, 0, 0, 7); x.stroke(); x.setLineDash([]);
  x.restore();
}

/* 위쪽 정보: 이름·얼굴, 기운 게이지, 판 점수, 모래시계 줄 */
/* 능력치 작동 표시: 내 로봇 머리 위에 작은 꼬리표(가운데 글씨와 겹치지 않게) */
function drawStatTags(x) {
  if (!M.tags || !M.tags.length || !M.P._B) return;
  const z = M.zoom * M.camZ * (M.camFit || 1), hx = 360 + (M.P._B.x - 360 - (M.camX || 0)) * z, hy = groundY() - 160 + (M.P._B.y - M.P._B.h * 0.75 - (groundY() - 160)) * z;
  for (let i = M.tags.length - 1; i >= 0; i--) {
    const T = M.tags[i]; T.t += M._dt || 0.016; if (T.t > 1.1) { M.tags.splice(i, 1); continue; }
    x.save(); x.globalAlpha = T.t > 0.8 ? (1.1 - T.t) / 0.3 : 1; x.font = "40px 'Black Han Sans'"; x.textAlign = "center";
    const y = hy - T.t * 46, s = t("st_" + T.k) + "+";
    x.lineWidth = 8; x.strokeStyle = "rgba(20,30,55,.9)"; x.strokeText(s, hx, y); x.fillStyle = { pow: "#ffb36a", hp: "#8fe3ff", spd: "#a6ff9a", combo: "#ffd54a", tech: "#e0b0ff", ki: "#ffe27a" }[T.k] || "#fff"; x.fillText(s, hx, y);
    x.restore();
  }
}
function drawHud(x) {
  const P = M.P, O = M.O, top = LAYOUT.top;
  x.save();
  for (const [F, side] of [[P, 0], [O, 1]]) {
    const bx = side ? 720 - 24 - 300 : 24;
    // 얼굴 동그라미
    const fxc = side ? 720 - 70 : 70;
    x.fillStyle = side ? "#ffe3e5" : "#e3efff"; x.strokeStyle = side ? "#e65058" : "#3d7be0"; x.lineWidth = 6;
    x.beginPath(); x.arc(fxc, top + 52, 44, 0, 7); x.fill(); x.stroke();
    x.save(); x.beginPath(); x.arc(fxc, top + 52, 40, 0, 7); x.clip();
    const spr = sideSprite(F.rid, F.hue) || robotSprite(F.rid, F.hue);   // 얼굴: 옆모습 몸통 위쪽
    if (spr) { const s = 100 / Math.max(spr.width, spr.height * 0.6); x.save(); x.translate(fxc, 0); if (side) x.scale(-1, 1); x.drawImage(spr, -spr.width * s / 2, top + 10, spr.width * s, spr.height * s); x.restore(); }
    x.restore();
    // 이름
    x.font = "28px 'Black Han Sans'"; x.textAlign = side ? "right" : "left"; x.fillStyle = "#fff"; x.strokeStyle = "rgba(20,30,50,.7)"; x.lineWidth = 6;
    const nx = side ? 720 - 126 : 126;
    let fs = 28; x.font = fs + "px 'Black Han Sans'";
    while (fs > 16 && x.measureText(F.name).width > 196) { fs -= 2; x.font = fs + "px 'Black Han Sans'"; }   // 긴 이름은 줄여서 가운데 글자와 안 겹치게
    x.strokeText(F.name, nx, top + 38); x.fillText(F.name, nx, top + 38);
    // 기운 게이지
    const gx = side ? 720 - 126 - 210 : 126, gw = 210, gyy = top + 54, gh = 22, full = F.gauge >= 100;
    x.fillStyle = "rgba(20,30,50,.55)"; roundRect(x, gx - 3, gyy - 3, gw + 6, gh + 6, 13); x.fill();
    const fw = gw * F.gauge / 100;
    const gg = x.createLinearGradient(gx, 0, gx + gw, 0);
    if (full) { gg.addColorStop(0, "#ffe27a"); gg.addColorStop(0.5, "#fff3c2"); gg.addColorStop(1, "#ffc93d"); }
    else { gg.addColorStop(0, side ? "#ff8a8f" : "#7fb2ff"); gg.addColorStop(1, side ? "#e65058" : "#3d7be0"); }
    x.fillStyle = gg; roundRect(x, side ? gx + gw - fw : gx, gyy, Math.max(0, fw), gh, 10); x.fill();
    if (full) { x.globalAlpha = 0.5 + Math.sin(performance.now() / 120) * 0.3; x.strokeStyle = "#fff6c8"; x.lineWidth = 4; roundRect(x, gx - 3, gyy - 3, gw + 6, gh + 6, 13); x.stroke(); x.globalAlpha = 1; }
    // 중심 흔들림: 가득 차면 넘어갈 차례(무너진 동안 깜빡임)
    const by = gyy + gh + 5, bwid = gw * clamp(F.bal || 0, 0, 100) / 100, brk = F.brokenUntil && M.now < F.brokenUntil;
    x.fillStyle = "rgba(20,30,50,.5)"; roundRect(x, gx - 2, by - 2, gw + 4, 11, 5); x.fill();
    x.fillStyle = brk ? (Math.sin(performance.now() / 60) > 0 ? "#fff3c2" : "#ff5a3a") : (F.bal || 0) > 70 ? "#ff7a3a" : "#ffc36a";
    roundRect(x, side ? gx + gw - bwid : gx, by, Math.max(0, bwid), 7, 4); x.fill();
    // 판 점수 동그라미 2개
    for (let i = 0; i < M.need; i++) {
      const px = side ? 720 - 126 - i * 34 - 12 : 126 + i * 34 + 12, py = top + 100;
      x.fillStyle = M.wins[side] > i ? "#ffd54a" : "rgba(255,255,255,.35)"; x.strokeStyle = "rgba(20,30,50,.6)"; x.lineWidth = 3;
      x.beginPath(); x.arc(px, py, 11, 0, 7); x.fill(); x.stroke();
    }
  }
  // 이번 경기에 쓴 부스터(내 쪽 판 점수 옆)
  (P.boosts || []).forEach((id, i) => { const im = IMG["b_" + id]; if (im) x.drawImage(im, 210 + i * 34, top + 86, 30, 30); });
  // 가운데: 판 번호 + 모래시계 줄
  x.textAlign = "center"; x.font = "30px 'Black Han Sans'"; x.fillStyle = "#fff"; x.strokeStyle = "rgba(20,30,50,.7)"; x.lineWidth = 6;
  const rt = t("round", { n: M.round }); x.font = "26px 'Black Han Sans'"; x.strokeText(rt, 360, top + 106); x.fillText(rt, 360, top + 106);
  if (!M.tut) {
    const tw = 120, tx = 300, ty = top + 120, f = clamp(M.timer / ROUND_TIME, 0, 1);
    x.fillStyle = "rgba(20,30,50,.55)"; roundRect(x, tx, ty, tw, 14, 7); x.fill();
    x.fillStyle = f < 0.25 ? "#ff6b6b" : "#f3d9a0"; roundRect(x, tx + tw * (1 - f) / 2, ty, tw * f, 14, 7); x.fill();
  }
  // 바람 깃발
  if (M.env === "wind") {
    const wx = 446, wy = top + 128;
    x.strokeStyle = "#5a4a3a"; x.lineWidth = 4; x.beginPath(); x.moveTo(wx, wy - 16); x.lineTo(wx, wy + 22); x.stroke();
    x.fillStyle = "#4fa0ff"; x.beginPath(); const d = M.windDir, wv = Math.sin(performance.now() / 90) * 4;
    x.moveTo(wx, wy - 16); x.quadraticCurveTo(wx + d * 26, wy - 12 + wv, wx + d * 50, wy - 6); x.lineTo(wx, wy + 4); x.fill();
  }
  x.restore();
  drawStatTags(x);
  drawButtons(x);
}
function roundRect(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); }

/* 버튼 2개 — 화면 아래 40%. 누르면 쑥 들어가고, 기운이 가득이면 밀기가 금색 */
const BTN = { push: { down: 0, pulse: 0 }, brace: { down: 0, pulse: 0 }, tech: { down: 0, pulse: 0, fx: 0, nope: 0, label: null, labelT: 0 } };
const BTN_X = { brace: 128, tech: 360, push: 592 }, BTN_R = 104;
function drawButtons(x) {
  const L = LAYOUT, y = L.btnY, r = BTN_R;
  x.save();
  const g = x.createLinearGradient(0, L.btnTop - 40, 0, L.H); g.addColorStop(0, "rgba(14,24,44,0)"); g.addColorStop(0.35, "rgba(14,24,44,.35)"); g.addColorStop(1, "rgba(14,24,44,.6)");
  x.fillStyle = g; x.fillRect(0, L.btnTop - 40, 720, L.H - L.btnTop + 40);
  const now = performance.now() / 1000;
  const gold = goldOn() && (!M.sigUsed || techOn()), on = techOn() || gold;
  const items = [
    ["brace", BTN_X.brace, "#4a8df0", "#2d5fb3", t("brace"), braceReady()],
    ["tech", BTN_X.tech, gold ? "#ffd54a" : on ? "#2fc4a8" : "#7d8c99", gold ? "#c98a12" : on ? "#17806e" : "#4a5662", gold ? t("sigBtn") : t("techBtn"), on && !stunned()],
    ["push", BTN_X.push, "#f0555d", "#b3323a", t("push"), !stunned()],
  ];
  for (const [id, bx, c1, c2, label, ready] of items) {
    const B = BTN[id]; B.down = Math.max(0, B.down - 0.08);
    const tutHi = M.tut && ((id === "push" && M.tut.step === 0) || (id === "tech" && M.tut.step >= 2 && M.O.st === "open") || (id === "brace" && M.tut.step === 1 && M.O.st === "tel"));
    const press = B.down * 10;
    x.save(); x.translate(bx, y + press);
    const s = tutHi ? 1 + Math.sin(now * 10) * 0.05 : 1; x.scale(s, s);
    x.globalAlpha = ready ? 1 : id === "tech" ? 0.38 : 0.55;
    if (id === "tech") { B.fx = Math.max(0, B.fx - 0.04); B.nope = Math.max(0, B.nope - 0.03); if (B.nope) x.translate(Math.sin(now * 60) * 8 * B.nope, 0); }
    x.fillStyle = "rgba(0,0,0,.3)"; x.beginPath(); x.ellipse(0, 18 - press, r, r * 0.95, 0, 0, 7); x.fill();
    const bg = x.createRadialGradient(-30, -40, 10, 0, 0, r); bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.18, c1); bg.addColorStop(1, c2);
    x.fillStyle = bg; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    x.lineWidth = 8; x.strokeStyle = "rgba(255,255,255,.85)"; x.stroke();
    if (tutHi) { x.lineWidth = 10; x.strokeStyle = "rgba(255,255,255," + (0.5 + Math.sin(now * 10) * 0.4) + ")"; x.beginPath(); x.arc(0, 0, r + 14, 0, 7); x.stroke(); }
    x.font = (label.length > 3 ? 40 : 48) + "px 'Black Han Sans'"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fff";
    x.strokeStyle = "rgba(0,0,0,.25)"; x.lineWidth = 6; x.strokeText(label, 0, 4); x.fillText(label, 0, 4);
    if (id === "tech") drawTechRing(x, r, gold, on);
    x.restore();
  }
  x.restore();
}
/* 기술 버튼 위 타이밍 원: 빈틈이 열리면 큰 원이 줄어들고, 「완벽」 구간에서 버튼 테두리와 겹친다 */
function drawTechRing(x, r, gold, on) {
  const O = M.O, B = BTN.tech, now = performance.now() / 1000;
  if (on && O.st === "open") {
    const pw = M.P.sfx ? M.P.sfx.perf : 0, k = clamp(O.stT / Math.max(0.3, O.stDur), 0, 1), p0 = TECHBTN.perfect[0] - pw, p1 = TECHBTN.perfect[1] + pw;
    const rr2 = r * (2.1 - 1.25 * (O.stT / ((p0 + p1) / 2)) * 0.8), inP = O.stT >= p0 && O.stT <= p1;
    x.save(); x.globalAlpha = 1 - k * 0.5; x.lineWidth = inP ? 12 : 7; x.strokeStyle = inP ? "#fff3a0" : "rgba(255,255,255,.85)";
    x.beginPath(); x.arc(0, 0, Math.max(r * 0.9, rr2), 0, 7); x.stroke();
    x.lineWidth = 4; x.strokeStyle = "rgba(255,243,160,.7)"; x.setLineDash([10, 8]); x.beginPath(); x.arc(0, 0, r + 10, 0, 7); x.stroke(); x.restore();
  }
  if (gold) { x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.45 + Math.sin(now * 8) * 0.25; x.lineWidth = 14; x.strokeStyle = "#ffe27a"; x.beginPath(); x.arc(0, 0, r + 12, 0, 7); x.stroke(); x.restore(); }
  if (B.fx > 0) { x.save(); x.globalCompositeOperation = "lighter"; x.globalAlpha = Math.min(1, B.fx); x.lineWidth = 10; x.strokeStyle = "#fff6c8"; x.beginPath(); x.arc(0, 0, r + 20 + (1.6 - B.fx) * 60, 0, 7); x.stroke(); x.restore(); }
  if (B.label && B.labelT > 0) {
    B.labelT -= 0.016; x.save(); x.globalAlpha = Math.min(1, B.labelT * 2); x.font = "40px 'Black Han Sans'"; x.textAlign = "center";
    x.lineWidth = 9; x.strokeStyle = "rgba(25,30,55,.85)"; x.fillStyle = "#fff3a0"; const yy = -r - 40 - (0.9 - B.labelT) * 30;
    x.strokeText(B.label, 0, yy); x.fillText(B.label, 0, yy); x.restore();
  }
}
function braceReady() { return !stunned() && M.now >= M.braceLock; }

/* 새 기술을 배운 장의 처음 두 경기: 맞는 자세가 보이면 패드 위에 쓸기 손가락과 글 */
function drawTechTutorial(x) {
  return;
  const sp = M.spec; if (sp.kind !== "story" || sp.idx > 1 || M.phase !== "fight") return;
  const key = Object.keys(TECHS).find(k => TECHS[k].ch === sp.ch && k !== "push"); if (!key) return;
  const O = M.O; if (!(O.st === "open" || O.st === "idle") || O.stance !== TECHS[key].good) return;
  const dir = TECHS[key].dir, now = performance.now() / 1000, ph = (now * 1.4) % 1;
  x.save();
  x.font = "40px 'Black Han Sans'"; x.textAlign = "center"; x.fillStyle = "#fff"; x.strokeStyle = "rgba(20,30,50,.85)"; x.lineWidth = 8;
  const msg = t("how_" + dir); x.strokeText(msg, 360, LAYOUT.btnTop - 8); x.fillText(msg, 360, LAYOUT.btnTop - 8);
  const vx = dir === "up" ? 0 : dir === "down" ? 0 : -1, vy = dir === "up" ? -1 : dir === "down" ? 1 : 0;
  const fx0 = 534 + vx * 70 * ph, fy0 = LAYOUT.btnY + vy * 70 * ph;
  x.globalAlpha = 1 - ph * 0.6;
  x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 10; x.lineCap = "round"; x.beginPath(); x.moveTo(534, LAYOUT.btnY); x.lineTo(fx0, fy0); x.stroke();
  x.translate(fx0 + 30, fy0 + 30); x.rotate(-0.4);
  x.fillStyle = "#ffe0c2"; x.strokeStyle = "#7a4a2a"; x.lineWidth = 5;
  x.beginPath(); x.roundRect ? x.roundRect(-16, -70, 32, 90, 16) : x.rect(-16, -70, 32, 90); x.fill(); x.stroke();
  x.beginPath(); x.roundRect ? x.roundRect(-34, 0, 68, 70, 24) : x.rect(-34, 0, 68, 70); x.fill(); x.stroke();
  x.restore();
}
/* 연습(첫 판) 손가락·글 안내 */
function drawTutorial(x) {
  const T = M.tut, now = performance.now() / 1000;
  let msg = null, bx = 0;
  if (M.phase !== "fight") return;
  if (T.step === 0) { msg = t("tutPush"); bx = BTN_X.push; }
  else if (T.step >= 1 && M.O.st === "tel" && (T.late || 0) >= 2) { msg = t("tutEarlier"); bx = BTN_X.brace; }
  else if (T.step === 1 && M.O.st === "tel") { msg = t("tutBrace"); bx = BTN_X.brace; }
  else if (T.step >= 2 && M.O.st === "open") { msg = t("tutTech"); bx = BTN_X.tech; }
  else if (T.step >= 2 && M.O.st === "tel") { msg = t("tutBrace"); bx = BTN_X.brace; }
  if (!msg) return;
  x.save();
  x.font = "44px 'Black Han Sans'"; x.textAlign = "center"; x.fillStyle = "#fff"; x.strokeStyle = "rgba(20,30,50,.8)"; x.lineWidth = 8;
  const my = LAYOUT.btnTop - 8;
  x.strokeText(msg, 360, my); x.fillText(msg, 360, my);
  // 손가락
  const fy = LAYOUT.btnY + 40 + Math.sin(now * 8) * 14;
  x.translate(bx + 40, fy); x.rotate(-0.4);
  x.fillStyle = "#ffe0c2"; x.strokeStyle = "#7a4a2a"; x.lineWidth = 5;
  x.beginPath(); x.roundRect ? x.roundRect(-16, -70, 32, 90, 16) : x.rect(-16, -70, 32, 90); x.fill(); x.stroke();
  x.beginPath(); x.roundRect ? x.roundRect(-34, 0, 68, 70, 24) : x.rect(-34, 0, 68, 70); x.fill(); x.stroke();
  x.restore();
}

/* ── 입자: 모래·반짝임·별 ── */
function sandBurst(px, n, dir) {
  const gy = groundY();
  for (let i = 0; i < n; i++) M.parts.push({ k: "sand", x: px + rr(-40, 40), y: gy - rr(0, 10), vx: rr(-220, 220) + dir * 120, vy: rr(-420, -120), life: rr(0.5, 0.9), t: 0, s: rr(3, 7), c: Math.random() < 0.5 ? "#e8cc93" : "#c9a467" });
  for (let i = 0; i < Math.ceil(n / 5); i++) M.parts.push({ k: "dust", x: px + rr(-50, 50), y: gy - 10, vx: rr(-60, 60), vy: rr(-40, -10), life: 0.8, t: 0, s: rr(22, 40) });
}
function sparkle(px, py, n) {
  for (let i = 0; i < n; i++) { const a = rr(0, Math.PI * 2), v = rr(200, 520); M.parts.push({ k: "spark", x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(0.3, 0.55), t: 0, s: rr(10, 20), r: rr(0, 3) }); }
  M.parts.push({ k: "ring", x: px, y: py, life: 0.3, t: 0, s: 30 });
}
function starBurst(px, gy) {
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + rr(-1.1, 1.1), v = rr(380, 640); M.parts.push({ k: "star", x: px + rr(-30, 30), y: gy - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(0.9, 1.3), t: 0, s: rr(16, 28), r: rr(0, 6), vr: rr(-8, 8) }); }
  sandBurst(px, 22, 0);
}
function partsUpdate(dt, rdt) {
  pfxUpdate(M.pfx, rdt * (dt > 0 ? dt / rdt : 0.15));
  const P = M.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t += rdt * (dt > 0 ? 1 : 0.15);
    const d = rdt * (dt > 0 ? (dt / rdt) : 0.15);
    if (p.k === "sand" || p.k === "star") { p.vy += 1300 * d; p.x += p.vx * d; p.y += p.vy * d; if (p.y > groundY() + 10 && p.k === "sand") { p.y = groundY() + 10; p.vy *= -0.2; p.vx *= 0.5; } }
    else if (p.k === "spark") { p.vx *= 0.9; p.vy *= 0.9; p.x += p.vx * d; p.y += p.vy * d; }
    else if (p.k === "dust") { p.x += p.vx * d; p.y += p.vy * d; }
    else if (p.k === "glow" || p.k === "line" || p.k === "sig") { if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; } p.x += p.vx * d; p.y += p.vy * d; }
    else if (p.k === "suck") { const q = Math.min(1, p.t / p.life); p.x += (p.tx - p.x) * q * 0.3; p.y += (p.ty - p.y) * q * 0.3; }
    if (p.r !== undefined && p.vr) p.r += p.vr * d;
    if (p.t >= p.life) P.splice(i, 1);
  }
  const T = M.texts;
  for (let i = T.length - 1; i >= 0; i--) { T[i].t += rdt; if (T[i].t > 1.0) T.splice(i, 1); }
}
function drawSig(x, p, f) {
  const s = p.s * (0.7 + (1 - f) * 0.5);
  x.translate(p.x, p.y);
  switch (p.sig) {
    case "steam": x.fillStyle = "rgba(255,255,255,.75)"; for (const [a, b, r] of [[0, 0, 1], [s * 0.6, -s * 0.3, 0.7], [-s * 0.5, -s * 0.2, 0.6]]) { x.beginPath(); x.arc(a, b, s * r, 0, 7); x.fill(); } break;
    case "note": x.fillStyle = p.c; x.strokeStyle = "rgba(40,30,50,.8)"; x.lineWidth = 3; x.font = (s * 2.2 | 0) + "px sans-serif"; x.textAlign = "center"; x.strokeText(p.r > 3 ? "♪" : "♫", 0, 0); x.fillText(p.r > 3 ? "♪" : "♫", 0, 0); break;
    case "flame": flame(x, 0, s * 0.6, s * 2, p.c, 0.85); break;
    case "wind": x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, s, 3.6, 5.6); x.stroke(); x.beginPath(); x.arc(s * 0.6, s * 0.5, s * 0.6, 3.6, 5.8); x.stroke(); break;
    case "drops": x.fillStyle = "#6fc9ff"; x.strokeStyle = "#2b6c9c"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -s); x.quadraticCurveTo(s * 0.7, 0, 0, s * 0.5); x.quadraticCurveTo(-s * 0.7, 0, 0, -s); x.fill(); x.stroke(); break;
    case "feather": x.rotate(p.r + f * 2); x.fillStyle = "#1f2128"; x.beginPath(); x.ellipse(0, 0, s * 0.35, s, 0, 0, 7); x.fill(); x.strokeStyle = "rgba(140,170,255,.8)"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -s); x.lineTo(0, s); x.stroke(); break;
    case "heart": x.fillStyle = p.c; x.beginPath(); x.moveTo(0, s * 0.8); x.bezierCurveTo(-s * 1.2, -s * 0.1, -s * 0.5, -s, 0, -s * 0.3); x.bezierCurveTo(s * 0.5, -s, s * 1.2, -s * 0.1, 0, s * 0.8); x.fill(); break;
    case "swirl": x.strokeStyle = p.c; x.lineWidth = 3; x.beginPath(); for (let a = 0; a < 9; a += 0.3) x.lineTo(Math.cos(a + p.t * 8) * a * s * 0.12, Math.sin(a + p.t * 8) * a * s * 0.12); x.stroke(); break;
    case "rock": x.fillStyle = "#8a97a8"; x.strokeStyle = "#4a5260"; x.lineWidth = 2; x.beginPath(); x.moveTo(-s * 0.5, s * 0.3); x.lineTo(-s * 0.2, -s * 0.5); x.lineTo(s * 0.5, -s * 0.2); x.lineTo(s * 0.4, s * 0.4); x.closePath(); x.fill(); x.stroke(); break;
    case "moon": x.globalCompositeOperation = "lighter"; x.fillStyle = hexA(p.c, 0.8); x.beginPath(); x.arc(0, 0, s * 0.6, 0, 7); x.fill(); x.fillStyle = "rgba(255,255,255,.9)"; star5(x, s * 0.35); x.fill(); break;
    default: x.fillStyle = p.c; star5(x, s * 0.7); x.fill(); x.fillStyle = "rgba(255,255,255,.8)"; star5(x, s * 0.3); x.fill();
  }
}
function star5(x, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; x.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } x.closePath(); }
/* 빛 알갱이 그림을 색마다 한 번만 만들어 둔다(매번 그라디언트를 만들면 느린 폰에서 프레임이 떨어짐) */
const GLOW_SPR = {};
function glowSprite(c) {
  if (GLOW_SPR[c]) return GLOW_SPR[c];
  const cv2 = document.createElement("canvas"); cv2.width = cv2.height = 64; const g = cv2.getContext("2d");
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.4, hexA(c, 0.8)); gr.addColorStop(1, hexA(c, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (GLOW_SPR[c] = cv2);
}
function partsDraw(x) {
  if (M.parts.length > 260) M.parts.splice(0, M.parts.length - 260);   // 입자 상한
  for (const p of M.parts) {
    const f = 1 - p.t / p.life;
    x.save(); x.globalAlpha = Math.max(0, f);
    if (p.k === "sand") { x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 7); x.fill(); }
    else if (p.k === "dust") { x.globalAlpha = f * 0.45; x.fillStyle = "#f1dfb8"; x.beginPath(); x.arc(p.x, p.y, p.s * (1.5 - f * 0.5), 0, 7); x.fill(); }
    else if (p.k === "spark") { x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = "#fffbe0"; x.beginPath(); const s = p.s * f; x.moveTo(0, -s); x.lineTo(s * 0.25, -s * 0.25); x.lineTo(s, 0); x.lineTo(s * 0.25, s * 0.25); x.lineTo(0, s); x.lineTo(-s * 0.25, s * 0.25); x.lineTo(-s, 0); x.lineTo(-s * 0.25, -s * 0.25); x.fill(); }
    else if (p.k === "ring") { x.strokeStyle = "#fff"; x.lineWidth = 8 * f; x.beginPath(); x.arc(p.x, p.y, p.s + (1 - f) * 120, 0, 7); x.stroke(); }
    else if (p.k === "glow") { x.globalCompositeOperation = "lighter"; x.drawImage(glowSprite(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }
    else if (p.k === "suck") { x.globalCompositeOperation = "lighter"; x.fillStyle = hexA(p.c, 0.9); x.beginPath(); x.arc(p.x, p.y, p.s * (0.5 + f), 0, 7); x.fill(); }
    else if (p.k === "ringc") { x.globalCompositeOperation = "lighter"; x.strokeStyle = hexA(p.c, 0.9); x.lineWidth = 10 * f; x.beginPath(); x.arc(p.x, p.y, p.s * (0.4 + (1 - f) * 1.4), 0, 7); x.stroke(); }
    else if (p.k === "shield") { x.globalCompositeOperation = "lighter"; x.strokeStyle = hexA(p.c, 0.9); x.lineWidth = 16 * f; x.beginPath(); x.ellipse(p.x + (1 - f) * 40, p.y, p.s * 0.3 + (1 - f) * 30, p.s * (1 + (1 - f) * 0.5), 0, -1.4, 1.4); x.stroke(); }
    else if (p.k === "impact") { x.globalCompositeOperation = "lighter"; const R = p.s * (0.5 + (1 - f)); const gg = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); gg.addColorStop(0, "rgba(255,255,255,.95)"); gg.addColorStop(0.3, hexA(p.c, 0.8)); gg.addColorStop(1, hexA(p.c, 0)); x.fillStyle = gg; x.beginPath(); x.arc(p.x, p.y, R, 0, 7); x.fill();
      x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i * 0.628 + p.x; x.beginPath(); x.moveTo(p.x + Math.cos(a) * R * 0.5, p.y + Math.sin(a) * R * 0.5); x.lineTo(p.x + Math.cos(a) * R * 1.1, p.y + Math.sin(a) * R * 1.1); x.stroke(); } }
    else if (p.k === "sheet") { const im = IMG[p.img], fr = Math.min(p.n - 1, Math.floor(p.t / p.life * p.n)), cw = im.width / p.cols, ch = im.height / Math.ceil(p.n / p.cols); x.globalAlpha = 0.95; x.drawImage(im, (fr % p.cols) * cw, Math.floor(fr / p.cols) * ch, cw, ch, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
    else if (p.k === "gring") { x.strokeStyle = `rgba(255,245,220,${0.8 * f})`; x.lineWidth = 8 * f; x.beginPath(); x.ellipse(p.x, p.y, p.s * (1 - f) + 20, (p.s * (1 - f) + 20) * 0.22, 0, 0, 7); x.stroke(); }
    else if (p.k === "line") { x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 4; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - Math.sign(p.vx) * p.s, p.y); x.stroke(); }
    else if (p.k === "sig") { drawSig(x, p, f); }
    else if (p.k === "star") { x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = "#ffd94a"; x.strokeStyle = "#c98a12"; x.lineWidth = 3; star5(x, p.s); x.fill(); x.stroke(); }
    x.restore();
  }
}
/* 떠오르는 글자: side 1=내 쪽, -1=상대 쪽, 0=가운데 */
/* 가운데 글씨는 한 번에 하나만: 넘어뜨렸다 > 기술 이름 > 중심 무너짐·필살 > 나머지. 더 중요한 글씨가 떠 있으면 덜 중요한 건 띄우지 않는다 */
const POP_PRI = { ko: 4, timeUp: 4, draw: 4, lift: 3, launch: 3, broken: 2, finReady: 2, danger: 2, held: 2, lifted: 2, chain: 2, bigPush: 2 };
for (const k of ["boost", "guard", "slow", "pull", "read", "pop"]) POP_PRI["sig_" + k] = 2;
for (const k of Object.keys(TECHS)) POP_PRI["t_" + k] = 3;
function popPri(text) { for (const k in POP_PRI) if (t(k) === text) return POP_PRI[k]; return 1; }
function pop(text, side, dy, col, size = 1) {
  const pri = popPri(text);
  if (M.texts.some(T => T.t < 0.8 && (T.pri || 1) > pri)) return;
  for (const T of M.texts) T.t = Math.max(T.t, 0.97);                 // 앞 글자는 바로 지운다(겹침 방지)
  M.texts.push({ text, side, dy: dy || 0, col, size, t: 0, pri });
}
function textsDraw(x) {
  for (const T of M.texts) {
    const t = T.t, s = (t < 0.12 ? t / 0.12 * 1.3 : t < 0.22 ? 1.3 - (t - 0.12) / 0.1 * 0.3 : 1) * T.size;
    const py = Math.max(groundY() - 330 + T.dy * 100 - t * 40, LAYOUT.top + 200 + 42 * s);   // 261112 낮은 화면(태블릿 가로)에서 위 막대·일시정지 단추와 안 겹치게
    x.save(); x.globalAlpha = t > 0.75 ? Math.max(0, 1 - (t - 0.75) / 0.25) : 1;
    x.translate(T.side === 0 ? 360 : clamp(contactX(), 200, 520), py); x.scale(s, s); x.rotate(T.side * -0.05);
    x.font = "64px 'Black Han Sans'"; x.textAlign = "center"; x.textBaseline = "middle";
    x.lineWidth = 16; x.strokeStyle = "rgba(20,24,45,.95)"; x.strokeText(T.text, 0, 0);   // 효과 위에서도 읽히게 진한 테두리
    x.fillStyle = T.col; x.fillText(T.text, 0, 0);
    x.restore();
  }
}
