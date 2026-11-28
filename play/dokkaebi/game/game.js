// 신작6 틀린그림 — 판 엔진
// 모드: normal(차이 5) / boss(차이 6 + 숨은 깨비) / transform(그림 한 장이 천천히 바뀜) / vs(2인 대결) / coop(2인 협동)
// night: 밤 모드(색 보정 + 다른 차이 조합)
const G = (() => {
  const $ = id => document.getElementById(id);
  const HITSTOP_MS = 80, BOLT_MS = 3000;
  const COMBO_WIN = 6000, SINMYEONG_MS = 8000, HIT_PAD_DP = 12, LOCK_MS = 2000;
  const TF_EACH = 4200, TF_GAP = 3200;   // 변신 판: 한 곳이 바뀌는 시간, 다음 곳까지 간격
  let L, base, patches, kkaebiImg, found, st, opt, kk, tfTimer;

  const loadImg = src => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

  async function play(spec, o) {
    opt = Object.assign({ mode: 'normal', night: false, onDone: () => {}, region: 'seoul', alive: 'lanterns' }, o);
    const dir = 'levels/' + spec.scene + '/';
    // 새 판은 지역 변수에 다 불러온 뒤 한 번에 바꿈(이전 판 타이머가 반쯤 불러온 판을 그리는 오류 방지)
    const NL = await (await fetch(dir + 'level.json')).json();
    if (NL.region) opt.region = NL.region;   // 판마다 지역 소리(시장·겨울·성탄 등)
    let nb = await loadImg(dir + NL.base);
    // 차이 고르기(11/27 「할 때마다 다른 판」): 후보 묶음에서 무작위로, 서로 떨어진 것만(그림 폭 12%, 모자라면 8%)
    const want = opt.mode === 'boss' ? 6 : opt.mode === 'transform' ? 4 : 5;
    // 직전 판과 같은 조합이면 한 번 더 뽑음(장면별 마지막 조합 기억)
    const lastKey = 'lastPick_' + spec.scene; let last = ''; try { last = sessionStorage.getItem(lastKey) || ''; } catch (e) {}
    for (let t = 0; t < 8; t++) { NL.use = pickDiffs(NL.diffs, want, NL.w || 1280); if (NL.use.map(d => d.id).sort().join() !== last || NL.diffs.length <= want) break; }
    try { sessionStorage.setItem(lastKey, NL.use.map(d => d.id).sort().join()); } catch (e) {}
    // 차이마다 위·아래 어느 그림에 나올지 무작위(변신 판은 아래 그림만 보이므로 아래 고정)
    for (const d of NL.use) d.side = opt.mode === 'transform' ? 'B' : (Math.random() < 0.5 ? 'A' : 'B');
    if (opt.mirror === undefined) opt.mirror = !spec.tut && Math.random() < 0.5;   // 판마다 좌우 반전도 무작위
    const np = {};
    for (const d of NL.use) np[d.id] = await loadImg(dir + d.patch);
    NL.scene = spec.scene;
    if (opt.mirror) {   // 11/08 보스·밤: 좌우 반전(그림·조각·정답 좌표 모두)
      const W = NL.w || nb.width;
      nb = flip(nb);
      for (const d of NL.use) { const pi = np[d.id]; np[d.id] = flip(pi);
        d.at = [W - d.at[0] - pi.width, d.at[1]]; d.hit = [W - d.hit[0] - d.hit[2], d.hit[1], d.hit[2], d.hit[3]]; }
      if (NL.kkHide) NL.kkHide = [W - NL.kkHide[0] - NL.kkHide[2], NL.kkHide[1], NL.kkHide[2]];
    }
    if (opt.mode === 'boss' || NL.kkHide || opt.twist === 'end') kkaebiImg = await loadImg(NL.kkImg || 'img/kkaebi_small.png').catch(() => kkaebiImg);   // 지역마다 다른 꼬마 도깨비(도감)
    if (st) st.done = true; clearInterval(tfTimer); clearInterval(clockT); clearTimeout(twistT);
    L = NL; base = nb; patches = np;
    begin();
  }

  function pickDiffs(all, want, W) {
    const ctr = d => [d.hit[0] + d.hit[2] / 2, d.hit[1] + d.hit[3] / 2];
    const over = (a, b) => a.at && b.at && !(a.hit[0] + a.hit[2] < b.hit[0] || b.hit[0] + b.hit[2] < a.hit[0] || a.hit[1] + a.hit[3] < b.hit[1] || b.hit[1] + b.hit[3] < a.hit[1]);
    for (const gap of [0.12, 0.08, 0]) {
      for (let t = 0; t < 30; t++) {
        const sh = all.slice().sort(() => Math.random() - 0.5), out = [];
        for (const d of sh) {
          if (out.length >= want) break;
          const c = ctr(d);
          if (out.every(o => { const q = ctr(o); return Math.hypot(c[0] - q[0], c[1] - q[1]) >= gap * W && !over(o, d); })) out.push(d);
        }
        if (out.length >= Math.min(want, all.length)) return out.map(d => Object.assign({}, d, { at: d.at.slice(), hit: d.hit.slice() }));
      }
    }
    return all.slice(0, want).map(d => Object.assign({}, d, { at: d.at.slice(), hit: d.hit.slice() }));
  }
  function flip(im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    const g = c.getContext('2d'); g.translate(im.width, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); return c; }

  // ---------- 반전 이벤트(11/08) ----------
  // flip: 판 도중 깨비가 그림을 좌우로 뒤집음(찾은 표시도 따라감, +5초)
  // end : 다 찾은 순간 「끝난 줄 알았지?」 — 깨비가 숨음, 8초 안에 찾으면 보너스(꼬마 도감·엽서). 못 찾아도 벌칙 없음
  let twistT = 0;
  function flipEvent() {
    if (!st || st.done || st.flipped) return;
    if (st.paused) { const my = st; twistT = setTimeout(() => { if (my === st) flipEvent(); }, 700); return; }
    st.flipped = true; st.twist = true;
    const bs = [$('bA'), $('bB')]; bs.forEach(b => { b.classList.remove('flipping'); void b.offsetWidth; b.classList.add('flipping'); });
    SND.prank && SND.prank('item'); haptic(2); bubble(T('flipEv'));
    const my = st;
    setTimeout(() => {
      if (my !== st || st.done) return;
      const W = L.w; base = flip(base);
      for (const d of L.use) { const pi = patches[d.id]; patches[d.id] = flip(pi);
        d.at = [W - d.at[0] - pi.width, d.at[1]]; d.hit = [W - d.hit[0] - d.hit[2], d.hit[1], d.hit[2], d.hit[3]]; }
      if (kk) kk.x = W - kk.x - kk.s;
      draw(); redrawFx && redrawFx();
      flashText(T('flipEv'), '#7a4fd0');
    }, 300);
    setTimeout(() => { bs.forEach(b => b.classList.remove('flipping')); if (my === st) { st.twist = false; addTime(5); } }, 650);
  }
  function endTwist() {
    const still = kk && !st.kkFound;   // 아직 안 찾은 꼬마 도깨비면 그대로, 아니면 새 자리
    st.twist = true; st.twistEnd = true; st.kkOpt = false; st.kkFound = false;
    if (!still) placeKkaebi();
    SND.prank && SND.prank('item'); haptic(2);
    flashText(T('twistEnd'), '#e0412f'); bubble(T('twistEnd'), 3500);
    draw();
    const my = st;
    twistT = setTimeout(() => { if (my !== st || st.done) return; st.kkFound = true; flashText(T('twistMiss'), '#3b2f22'); draw(); setTimeout(() => { if (my === st) finish(); }, 900); }, 8000);
  }
  function bubble(txt, ms) {   // 구석 깨비 말풍선으로 반전 대사를 충분히 길게
    const b = $('kkSay'); if (!b) return; b.textContent = txt; b.classList.remove('hide');
    clearTimeout(kkSay._t); kkSay._t = setTimeout(() => b.classList.add('hide'), ms || 2500);
  }
  function maybeEndTwist() {
    if (opt.twist !== 'end' || st.twistEnd || opt.mode === 'vs' || opt.mode === 'coop') return false;
    endTwist(); return true;
  }

  let foundAt = {}, parts = [];
  function begin() {
    found = new Set(); foundAt = {}; parts = [];
    st = { t0: performance.now(), score: 0, wrong: 0, wrongRow: 0, combo: 0, lastFind: 0, wrongSinceFind: false,
           sinUntil: 0, hints: 1, locked: false, done: false, p: [0, 0], kkFound: opt.mode !== 'boss',
           limit: opt.limit || 0, left: opt.limit || 0, paused: false, cont: 0, sudden: false,
           // 2인 장난: 플레이어별 연속 찜·아이템·상태
           pc: [0, 0], item: [0, 0], lastPrank: [null, null], frozen: [0, 0], shaky: [0, 0], immune: [0, 0], fake: [null, null], iceTaps: [0, 0] };
    // 11/10: 변신 판은 「다 바뀌고 1.5초」가 숨은 시계 → 그 시계를 시간 막대로 보여 준다(startTransform)
    $('timer').classList.toggle('hide', !st.limit && opt.mode !== 'transform');
    // 11/10: 시간 없는 판(연습 판만)은 고장으로 보이지 않게 막대 자리에 안내
    const nt = $('noTime'); if (nt) {   // 11/27 QA M1: 처음 하는 판엔 시간과 상관없이 방법 안내
      const gd = !!opt.guide; nt.textContent = gd ? T('guide') : T('noTime');
      nt.classList.toggle('hide', !(gd || (!st.limit && opt.mode !== 'transform')));
      if (gd) { const my = st; clearTimeout(nt._t); nt._t = setTimeout(() => { if (my === st) nt.classList.add('hide'); }, 7000); }
    }
    $('play').classList.remove('hurry', 'boom');
    $('sinmyeong').classList.add('hide'); $('sinmyeong').classList.remove('fire');   // 11/08 앞 판 피버 표시가 다음 판으로 넘어오지 않게
    updTimer();
    startClock();
    updItems();
    const play = $('play');
    play.classList.toggle('night', !!opt.night);
    play.classList.toggle('tf', opt.mode === 'transform');
    play.classList.remove('reveal'); const rov = $('revealOv'); if (rov) rov.remove();
    play.classList.toggle('duo', opt.mode === 'vs' || opt.mode === 'coop');
    const total = L.use.length + (opt.mode === 'boss' ? 1 : 0);
    $('dots').innerHTML = Array.from({ length: total }, (_, i) => '<i' + (opt.mode === 'boss' && i === total - 1 ? ' class="kk"' : '') + '></i>').join('');
    $('score').textContent = opt.mode === 'vs' ? '0 : 0' : '0';
    $('hintBadge').textContent = '1'; $('hintBadge').classList.remove('ad');
    $('btnHint').classList.toggle('hide', opt.mode === 'vs');
    for (const c of ['cA', 'cB', 'fA', 'fB']) { const cv = $(c); cv.width = L.w; cv.height = L.h; }
    kk = null; st.kkOpt = false; st.kkBonus = false;
    if (opt.mode === 'boss') placeKkaebi();
    else if (L.kkHide && (opt.mode === 'normal' || opt.mode === 'transform')) {   // 숨은 꼬마 도깨비(선택, 찾으면 보너스 엽서)
      kk = { x: L.kkHide[0], y: L.kkHide[1], s: L.kkHide[2] }; st.kkFound = false; st.kkOpt = true;
    }
    kkSay(''); heat(0);
    tf = null; clearInterval(tfTimer);   // 이전 변신 판 타이머가 남아 있으면 멈춤
    requestAnimationFrame(fitBoards); setTimeout(fitBoards, 60);
    st.feverUsed = false; st.teaseUsed = false; st.liveA = 1; st.liveId = null; st.liveAt = 0;
    clearTimeout(liveT); clearTimeout(readyT); clearTimeout(twistT);
    st.flipped = false; st.twist = false; st.twistEnd = false;
    $('bA').classList.remove('flipping'); $('bB').classList.remove('flipping');
    // 지금 바뀐다!: 장 마지막·보스 판에서 차이 하나가 판 도중 생김
    if (opt.live && opt.mode !== 'vs' && opt.mode !== 'transform' && L.use.length >= 3) {
      st.liveId = L.use[L.use.length - 1].id; st.liveA = 0;
      const my = st; liveT = setTimeout(() => { if (my === st) liveChange(); }, 9000 + Math.random() * 9000);
    }
    // 준비~ 시작!: 시간 제한 판은 1.2초 숨 고르기 뒤 시계 시작
    if (st.limit && opt.mode !== 'vs') {
      st.paused = true; flashText(T('ready'), '#3b2f22');
      const my = st; readyT = setTimeout(() => { if (my !== st) return; st.paused = false; lastTick = performance.now(); flashText(T('go'), '#c8553d'); }, 1200);
    }
    if (opt.mode === 'transform') startTransform();
    draw();
    SND.startBgm(opt.region);
  }

  // ---------- 시계 ----------
  let clockT = 0, lastTick = 0;
  function startClock() {
    clearInterval(clockT); lastTick = performance.now();
    if (!st.limit) return;
    clockT = setInterval(() => {
      const now = performance.now(), dt = (now - lastTick) / 1000; lastTick = now;
      if (!st || st.done || st.paused || st.twist) return;
      st.left = Math.max(0, st.left - dt);
      updTimer();
      if (st.left <= 0) timeUp();
    }, 100);
  }
  function updTimer() {
    if (!st.limit) return;
    const r = st.left / st.limit;
    $('timerFill').style.width = (r * 100) + '%';
    const n = Math.ceil(st.left), tn = $('timeNum');
    if (tn && tn.textContent !== String(n)) { tn.textContent = n; if (st.left <= 10) { tn.classList.remove('shk'); void tn.offsetWidth; tn.classList.add('shk'); } }
    const hurry = st.left <= 10 && st.left > 0, panic = st.left <= 5 && st.left > 0, P = $('play');
    if (!st.paused && performance.now() >= st.sinUntil) SND.intensity && SND.intensity(st.left <= 20 && st.left > 0 ? 1 : 0);
    if (hurry && !P.classList.contains('hurry')) { P.classList.add('hurry'); SND.tension(); }
    if (!hurry && P.classList.contains('hurry')) { P.classList.remove('hurry'); SND.stopTension(); }
    if (panic !== P.classList.contains('panic')) { P.classList.toggle('panic', panic); SND.tensionFast(panic); if (panic) haptic(1); }
  }
  function addTime(s) { if (!st.limit) return; st.left = Math.max(0, Math.min(st.limit + 30, st.left + s)); updTimer(); }
  function timeUp() {
    st.paused = true; SND.stopTension(); $('play').classList.remove('hurry', 'panic'); SND.timeUp();
    if (opt.mode === 'vs') return vsTimeUp();
    if (opt.mode === 'coop') return finish(-2);   // 11/10 협동에 시간 생김: 시간 끝 = 둘이 같이 아쉽다(결과 화면으로)
    if (opt.onTimeout) opt.onTimeout({
      canContinue: st.cont < 1,
      cont: () => { st.cont++; st.left = 20; st.paused = false; lastTick = performance.now(); updTimer(); SND.startBgm(opt.region); },
      giveUp: () => { st.done = true; clearInterval(clockT); SND.stopBgm(); },
    });
    else { st.done = true; SND.stopBgm(); }
  }
  function vsTimeUp() {
    if (st.p[0] !== st.p[1] || st.sudden || found.size >= L.use.length) {
      return finish(st.p[0] === st.p[1] ? -1 : st.p[0] > st.p[1] ? 0 : 1);
    }
    st.sudden = true; st.left = 15; st.limit = Math.max(st.limit, 15); st.paused = false; lastTick = performance.now();
    window.T && toastFn && toastFn(T('sudden'));
  }
  let toastFn = null;

  // ---------- 2인 장난 ----------
  const PRANKS = ['ice', 'shake', 'fake'];
  function updItems() {
    for (const w of [0, 1]) {
      const b = $(w ? 'itemR' : 'itemL'); if (!b) continue;
      const pranked = st.frozen[w] > performance.now() || st.shaky[w] > performance.now();
      b.classList.toggle('hide', opt.mode !== 'vs' || opt.noPrank || (!st.item[w] && !pranked));
      b.classList.toggle('clear', pranked);
      b.textContent = pranked ? '🔨' : '✨';
    }
    $('fA').parentElement.classList.toggle('iced', st.frozen[0] > performance.now());
    $('fB').parentElement.classList.toggle('iced', st.frozen[1] > performance.now());
  }
  function onItem(w) {
    if (!st || st.done || opt.mode !== 'vs') return;
    const now = performance.now();
    if (st.frozen[w] > now) { if (++st.iceTaps[w] >= 3) { st.frozen[w] = 0; st.iceTaps[w] = 0; SND.prank('clear'); } return updItems(); }
    if (st.shaky[w] > now) { st.shaky[w] = 0; SND.prank('clear'); return updItems(); }
    if (!st.item[w]) return;
    const o = 1 - w;
    st.item[w] = 0;
    if (st.immune[o] > now) { updItems(); return; }   // 상대 면역 중이면 그냥 소진
    let k; do { k = PRANKS[Math.floor(Math.random() * PRANKS.length)]; } while (k === st.lastPrank[w]);
    st.lastPrank[w] = k; st.immune[o] = now + 3000 + (k === 'shake' ? 3000 : 2000);
    if (k === 'ice') { st.frozen[o] = now + 2000; st.iceTaps[o] = 0; }
    if (k === 'shake') st.shaky[o] = now + 3000;
    if (k === 'fake') {
      const left = L.use.filter(d => !found.has(d.id));
      const x = L.w * (0.15 + Math.random() * 0.7), y = L.h * (0.15 + Math.random() * 0.7);
      st.fake[o] = { x, y, r: L.w * 0.06, until: now + 1500 };
      setTimeout(() => { if (st) st.fake[o] = null; redrawFx(); }, 1500);
      redrawFx();
    }
    SND.prank(k); updItems();
    setTimeout(updItems, 2100); setTimeout(updItems, 3100);
  }
  function redrawFx() {
    for (const [i, f] of [[0, 'fA'], [1, 'fB']]) {
      const g = $(f).getContext('2d'); g.clearRect(0, 0, L.w, L.h); drawStamps(g);
      const fk = st.fake[i];
      if (fk) { g.lineWidth = Math.max(5, L.w / 160); g.strokeStyle = '#e0412f'; g.beginPath(); g.ellipse(fk.x, fk.y, fk.r, fk.r * 0.92, -0.2, 0.15, Math.PI * 2 - 0.05); g.stroke(); }
    }
  }

  let liveT = 0, readyT = 0;
  function liveChange() {
    if (!st || st.done || st.liveA >= 1) return;
    if (st.paused) { const my = st; liveT = setTimeout(() => { if (my === st) liveChange(); }, 800); return; }
    const d = L.use.find(x => x.id === st.liveId); if (!d) return;
    // 도깨비가 아래 그림을 쓱 가로지름(0.9초) → 그 사이 차이가 0.6초에 걸쳐 나타남
    // 11/10: 그림 위를 지나가면 그림을 가려서, 그림 밖 아래 막대에서 달린다
    const bar = $('botbar'), im = document.createElement('img'); im.src = $('kkCorner').getAttribute('src') || 'img/kkaebi_small.png'; im.className = 'runner barRun';
    bar.appendChild(im); setTimeout(() => im.remove(), 1000);
    const t0 = performance.now() + 250, my = st;
    SND.prank && SND.prank('item');
    setTimeout(() => { if (my === st && !st.done && st.liveA < 1) { st.liveA = 1; st.liveAt = performance.now(); draw(); flashText(T('liveNow'), '#c8553d'); } }, 900);   // 프레임이 멈춰도 마저 생김
    (function f() {
      if (my !== st || st.done) return;
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / 600));
      st.liveA = k; draw();
      if (k < 1) requestAnimationFrame(f); else if (!st.liveAt) { st.liveAt = performance.now(); flashText(T('liveNow'), '#c8553d'); }
    })();
  }
  // 도깨비 약 오르기 게이지: 연속으로 찾을수록 얼굴이 빨개지고 김이 남
  function heat(n) {
    const k = $('kkCorner'); if (!k) return;
    k.classList.remove('heat1', 'heat2', 'heat3'); if (n > 0) k.classList.add('heat' + Math.min(3, n));
  }
  // ---------- 그리기 ----------
  let tf = null; // 변신 판 진행: {id: 0..1}
  function patchAlpha(d, restoring) {
    if (found.has(d.id)) return restoring && restoring.id === d.id ? 1 - restoring.p : 0;
    if (opt.mode === 'transform') return tf ? (tf[d.id] || 0) : 0;
    if (st && d.id === st.liveId) return st.liveA;
    return 1;
  }
  function draw(restoring) {
    const a = $('cA').getContext('2d'), b = $('cB').getContext('2d');
    a.drawImage(base, 0, 0); b.drawImage(base, 0, 0);
    for (const d of L.use) {
      const al = patchAlpha(d, restoring);
      if (al > 0) { const g = d.side === 'A' ? a : b; g.globalAlpha = al; g.drawImage(patches[d.id], d.at[0], d.at[1]); g.globalAlpha = 1; }
    }
    if (kk && !st.kkFound) {               // 숨은 깨비는 두 그림 모두 같은 자리(차이가 아님)
      for (const g of [a, b]) { g.globalAlpha = 0.92; g.drawImage(kkaebiImg || dummyKk(), kk.x, kk.y, kk.s, kk.s); g.globalAlpha = 1; }
    }
  }
  let _dk;
  function dummyKk() {                    // 그림 파일이 없을 때 대신 쓰는 단순 깨비
    if (_dk) return _dk;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#8fd3b6'; g.beginPath(); g.arc(32, 38, 22, 0, 7); g.fill();
    g.fillStyle = '#f2d06b'; g.beginPath(); g.moveTo(28, 18); g.lineTo(32, 4); g.lineTo(36, 18); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(25, 36, 3, 0, 7); g.arc(39, 36, 3, 0, 7); g.fill();
    return (_dk = c);
  }
  function placeKkaebi() {
    const s = L.w * 0.075;
    for (let tries = 0; tries < 60; tries++) {
      const x = L.w * (0.06 + Math.random() * 0.82), y = L.h * (0.08 + Math.random() * 0.78);
      if (!L.use.some(d => x + s > d.hit[0] - 20 && x < d.hit[0] + d.hit[2] + 20 && y + s > d.hit[1] - 20 && y < d.hit[1] + d.hit[3] + 20)) {
        kk = { x, y, s }; return;
      }
    }
    kk = { x: L.w * 0.05, y: L.h * 0.8, s };
  }

  // ---------- 변신 판 ----------
  function startTransform() {
    tf = {}; const t0 = performance.now();
    const order = L.use.map(d => d.id);
    clearInterval(tfTimer);
    tfTimer = setInterval(() => {
      if (!st || st.done || !tf) return clearInterval(tfTimer);
      const t = performance.now() - t0;
      order.forEach((id, i) => { if (!found.has(id)) tf[id] = Math.max(0, Math.min(1, (t - i * TF_GAP) / TF_EACH)); });
      draw();
      // 다 바뀐 채로 1.5초 지나면 놓친 것
      const end = (order.length - 1) * TF_GAP + TF_EACH + 1500;
      { const rem = Math.max(0, end - t) / 1000, fill = $('timerFill'), tn = $('timeNum');   // 11/10: 숨은 시계를 막대로
        if (fill) fill.style.width = (rem / (end / 1000) * 100) + '%';
        if (tn && tn.textContent !== String(Math.ceil(rem))) tn.textContent = Math.ceil(rem);
        $('play').classList.toggle('hurry', rem <= 5 && rem > 0); }
      if (t > end) { clearInterval(tfTimer); finish(); }
    }, 50);
  }

  // ---------- 입력 ----------
  function toImg(ev, cv) {
    const r = cv.getBoundingClientRect();
    // 2인 화면은 CSS로 90° 돌아가 있을 수 있음 → 캔버스 중심 기준 역회전
    const rot = cv.closest('.duo') && matchMedia('(orientation: portrait)').matches;
    let u, v;
    if (rot) { u = (ev.clientY - r.top) / r.height; v = 1 - (ev.clientX - r.left) / r.width; }
    else { u = (ev.clientX - r.left) / r.width; v = (ev.clientY - r.top) / r.height; }
    return { x: u * L.w, y: v * L.h, scale: L.w / (rot ? r.height : r.width) };
  }
  function onTap(ev, which) {
    if (!L || !st || st.done || st.locked || st.paused) return;
    const cv = $(which === 'A' ? 'cA' : 'cB');
    const p = toImg(ev, cv);
    if (opt.mode === 'vs') {
      const w = which === 'A' ? 0 : 1, now = performance.now();
      if (st.frozen[w] > now) return;                       // 얼음: 터치 무효
      const fk = st.fake[w];
      if (fk && Math.hypot(p.x - fk.x, p.y - fk.y) < fk.r * 1.2) { st.fake[w] = null; SND.prank('clear'); return redrawFx(); }
      if (st.shaky[w] > now) { const my = st; setTimeout(() => { if (my === st) judge(p, which); }, 500); return; }
    }
    judge(p, which);
  }
  function judge(p, which) {
    if (!st || st.done || st.paused) return;
    const pad = HIT_PAD_DP * p.scale;
    if (kk && !st.kkFound && p.x > kk.x - pad && p.x < kk.x + kk.s + pad && p.y > kk.y - pad && p.y < kk.y + kk.s + pad) return onKkaebi();
    const hit = L.use.find(d => !found.has(d.id) && (opt.mode !== 'transform' || (tf[d.id] || 0) > 0.05) && (d.id !== st.liveId || st.liveA > 0.5) &&
      p.x >= d.hit[0] - pad && p.x <= d.hit[0] + d.hit[2] + pad && p.y >= d.hit[1] - pad && p.y <= d.hit[1] + d.hit[3] + pad);
    const who = which === 'A' ? 0 : 1;
    if (hit) onFound(hit, who); else onWrong(p, which, who);
  }

  function onKkaebi() {
    st.kkFound = true; SND.hint(); SND.found(4); haptic(3);
    const dk = $('dots').querySelector('.kk'); if (dk) dk.classList.add('on');
    const pts = st.twistEnd ? 500 : st.kkOpt ? 200 : 300;
    if (st.twistEnd) { clearTimeout(twistT); st.kkBonus = true; flashText(T('twistGot'), '#3aa57a', true); SND.pang(); }
    else if (st.kkOpt) { st.kkBonus = true; flashText(T('bonusPost'), '#3aa57a'); }
    st.score += pts; flyScore(kk.x + kk.s / 2, kk.y + kk.s / 2, pts);
    burst(kk.x + kk.s / 2, kk.y + kk.s / 2, kk.s);
    draw(); if (allDone()) { if (!st.twistEnd && maybeEndTwist()) return; finish(); }
  }
  const allDone = () => found.size === L.use.length && (st.kkFound || st.kkOpt);
  function liveIfWaiting() { if (st.liveId && st.liveA < 1 && L.use.every(x => x.id === st.liveId || found.has(x.id))) { clearTimeout(liveT); liveChange(); } }

  function onFound(d, who) {
    const t = performance.now();
    const inCombo = st.lastFind && (t - st.lastFind < COMBO_WIN || !st.wrongSinceFind);
    st.combo = inCombo ? st.combo + 1 : 1;
    st.lastFind = t; st.wrongSinceFind = false; st.wrongRow = 0;
    const dbl = opt.mode !== 'vs' && st.lastFindPrev && t - st.lastFindPrev < 400;          // 쌍뚝딱: 0.4초 안 두 곳
    const bolt = !dbl && opt.mode !== 'vs' && st.lastFindPrev && t - st.lastFindPrev < BOLT_MS;   // 직전 찾기 3초 안 → 번개
    const caught = d.id === st.liveId && st.liveAt && t - st.liveAt < 4000;                  // 딱 걸렸다: 생기고 4초 안
    st.lastFindPrev = t;
    found.add(d.id); foundAt[d.id] = t;
    punch(d); haptic(Math.min(3, st.combo));
    const i = [...$('dots').children].findIndex(x => !x.classList.contains('on') && !x.classList.contains('kk'));
    if (i >= 0) { $('dots').children[i].classList.add('on'); if (opt.mode === 'vs') $('dots').children[i].classList.add(who ? 'p2' : 'p1'); }
    SND.found(st.combo - 1);
    if (opt.mode === 'vs') {
      st.p[who]++; $('score').textContent = st.p[0] + ' : ' + st.p[1];
      st.pc[who]++; st.pc[1 - who] = 0;
      if (st.pc[who] >= 2 && !st.item[who] && !opt.noPrank) { st.item[who] = 1; st.pc[who] = 0; SND.prank('item'); updItems(); }
      restoreAnim(d);
      if (st.p[who] >= 3 || st.sudden) finish(who);
      else if (found.size === L.use.length) finish(st.p[0] === st.p[1] ? -1 : st.p[0] > st.p[1] ? 0 : 1);
      return;
    }
    const mul = t < st.sinUntil ? 2 : 1;
    const pts = (100 + (st.combo - 1) * 20) * mul + (bolt ? 50 : 0) + (dbl ? 200 : 0) + (caught ? 150 : 0);
    if (!st.feverUsed) heat(st.combo);
    st.score += pts;
    flyScore(d.hit[0] + d.hit[2] / 2, d.hit[1] + d.hit[3] / 2, pts);
    if (dbl) { flashText(T('dbl'), '#e0412f', true); SND.pang(); haptic(3); miniPang(d); }
    else if (caught) { flashText(T('caught'), '#c8553d', true); SND.pang(); haptic(3); miniPang(d); }
    else if (bolt) flashText(T('bolt'), '#f2c230'); else if (st.combo >= 2) flashCombo(st.combo);
    if (st.combo >= 4 && opt.mode !== 'coop' && !allDone()) {   // 신명 폭발: 화면 번쩍 + 북
      flashText(T('boom'), '#ff6a2a', true); SND.pang(); haptic(3);
      const P = $('play'); P.classList.remove('boom'); void P.offsetWidth; P.classList.add('boom');
    }
    kkSay(found.size === L.use.length ? 'give' : 'caught');
    if (st.combo === 3 && t >= st.sinUntil && opt.mode !== 'coop' && !st.feverUsed && !allDone()) startSinmyeong();
    restoreAnim(d);
    if (allDone()) { if (maybeEndTwist()) return; finish(); }
    else { liveIfWaiting(); if (opt.twist === 'flip' && found.size === 2 && !(window.DATA && (DATA.noMirror || []).includes(L.scene))) { const my = st; twistT = setTimeout(() => { if (my === st) flipEvent(); }, 900); } }
  }

  function flashCombo(n) {
    const c = $('combo'); c.textContent = 'COMBO ' + n; c.classList.remove('hide');
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
  }
  function startSinmyeong() {
    st.sinUntil = performance.now() + SINMYEONG_MS; st.feverUsed = true;
    $('sinmyeong').querySelector('span').textContent = T('fever');
    heat(0); const kc = $('kkCorner'); kc.classList.remove('stomp'); void kc.offsetWidth; kc.classList.add('stomp');
    setTimeout(() => kc.classList.remove('stomp'), 1600);
    confetti(); shimmer(5000); SND.intensity && SND.intensity(2);
    const myF = st; setTimeout(() => { if (myF === st && !st.done) SND.intensity(0); }, SINMYEONG_MS);
    $('sinmyeong').classList.remove('hide'); $('sinmyeong').classList.add('fire');
    SND.sinmyeong(); haptic(3);
    const my = st;
    setTimeout(() => { $('sinmyeong').classList.add('hide'); if (my === st && !st.done) SND.sinmyeongEnd(); }, SINMYEONG_MS);
  }

  // 방망이 「톡」 + 원래대로 돌아옴 + 동그라미 도장 (두 그림 모두)
  function restoreAnim(d) {
    setTimeout(() => { draw(); redrawFx && redrawFx(); }, 700);
    burst(d.hit[0] + d.hit[2] / 2, d.hit[1] + d.hit[3] / 2, Math.max(d.hit[2], d.hit[3]));
    const t0 = performance.now(), dur = 620;
    const cx = d.hit[0] + d.hit[2] / 2, cy = d.hit[1] + d.hit[3] / 2, r = Math.max(d.hit[2], d.hit[3]) * 0.62;
    (function step() {
      const p = Math.min(1, (performance.now() - t0) / dur);
      draw({ id: d.id, p });
      for (const f of ['fA', 'fB']) {
        const g = $(f).getContext('2d');
        g.clearRect(0, 0, L.w, L.h); drawStamps(g);
        if (p < 1) club(g, cx + r * 0.6, cy - r * (1.2 - p * 0.6), -0.9 + p * 1.2, 1 - p * 0.3, r);
        drawParts(g, f === 'fA');
      }
      if (p < 1) requestAnimationFrame(step);
    })();
  }
  // 찾은 곳 표시: 빨간 가는 동그라미(11/10 출시 후 팀장님 — 검은 굵은 먹붓이 그림을 가림).
  // 차이 영역보다 넉넉히 바깥을 돌아서 찾은 그림은 그대로 보이고, 320ms 동안 「쓱」 그려진다. 흰 테로 어떤 배경에서도 잘 보이게
  function drawStamps(g) {
    // 화면에 보이는 크기 기준: 빨간 선 약 3px + 흰 테. 원은 찾은 곳을 알맞게 감싸되 너무 작거나(손가락보다 작게) 너무 크지 않게
    const shown = ($('bB') && $('bB').clientWidth) || L.w, s = L.w / shown;
    const now = performance.now(), base = 3 * s, TAU = Math.PI * 2;
    for (const d of L.use) {
      if (!found.has(d.id)) continue;
      const cx = d.hit[0] + d.hit[2] / 2, cy = d.hit[1] + d.hit[3] / 2;
      // 11/10(팀장님 「동그라미 너무 크다」): 긴 쪽 기준 큰 원 → 가로·세로 따로 꼭 맞게 감싸는 타원, 여유 줄임
      const cap = L.h * 0.17, mn = 12 * s;
      const rx = Math.min(cap, Math.max(mn, d.hit[2] * 0.5 + 2 * s)), ry = Math.min(cap, Math.max(mn, d.hit[3] * 0.5 + 2 * s));
      const p = Math.min(1, (now - (foundAt[d.id] || 0)) / 320), a0 = -2.2;
      const span = (TAU - 0.15) * (1 - Math.pow(1 - p, 3));
      g.lineCap = 'round';
      g.lineWidth = base + 3 * s; g.strokeStyle = 'rgba(255,255,255,0.8)';
      g.beginPath(); g.ellipse(cx, cy, rx, ry, -0.12, a0, a0 + span); g.stroke();
      g.lineWidth = base; g.strokeStyle = '#e8261c';
      g.beginPath(); g.ellipse(cx, cy, rx, ry, -0.12, a0, a0 + span); g.stroke();
    }
  }
  // 금가루 입자
  function burst(cx, cy, size) {
    for (let k = 0; k < 22; k++) {
      const ang = Math.random() * Math.PI * 2, sp = (1.5 + Math.random() * 4.5) * size / 120;
      parts.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1.5, life: 1, r: 2 + Math.random() * 4 });
    }
  }
  function drawParts(g, step) {
    for (const q of parts) {
      if (step) { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.life -= 0.035; }
      if (q.life <= 0) continue;
      g.fillStyle = 'rgba(255,' + (200 + Math.floor(40 * q.life)) + ',90,' + q.life + ')';
      g.beginPath(); g.arc(q.x, q.y, q.r * q.life + 0.5, 0, 7); g.fill();
    }
    if (step) parts = parts.filter(q => q.life > 0);
  }
  // 히트스톱 80ms + 찾은 곳 쪽으로 살짝 확대 펀치
  function punch(d) {
    // 히트스톱은 화면 연출만(누름은 막지 않음 — 두 손가락 쌍뚝딱이 씹히지 않게)
    const ox = (d.hit[0] + d.hit[2] / 2) / L.w * 100, oy = (d.hit[1] + d.hit[3] / 2) / L.h * 100;
    for (const b of ['bA', 'bB']) {
      const el = $(b); el.style.transformOrigin = ox + '% ' + oy + '%';
      el.classList.remove('punch'); void el.offsetWidth; el.classList.add('punch');
    }
  }
  // 진동: 앱(Capacitor Haptics) → 브라우저 vibrate. 설정에서 끌 수 있음(window.HAPTIC_ON)
  function haptic(level) {
    if (window.HAPTIC_ON === false) return;
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H) { H.impact({ style: level >= 3 ? 'HEAVY' : level >= 2 ? 'MEDIUM' : 'LIGHT' }); return; }
      if (navigator.vibrate) navigator.vibrate(level >= 3 ? 45 : level >= 2 ? 28 : 15);
    } catch (e) {}
  }
  // 「+점수」가 점수판으로 날아감
  function flyScore(x, y, pts) {
    const cv = $('cB'), r = cv.getBoundingClientRect(), sc = $('score').getBoundingClientRect();
    const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = '<i class="coin"></i>+' + pts;
    setTimeout(() => SND.coin && SND.coin(), 420);
    const sx = r.left + x / L.w * r.width, sy = r.top + y / L.h * r.height;
    el.style.left = sx + 'px'; el.style.top = sy + 'px'; document.body.appendChild(el);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      el.style.transform = 'translate(' + (sc.left + sc.width / 2 - sx) + 'px,' + (sc.top + sc.height / 2 - sy) + 'px) scale(.6)';
      el.style.opacity = '0.2';
    }));
    const my = st;
    setTimeout(() => {
      el.remove(); if (my !== st) return;
      $('score').textContent = st.score;
      $('score').classList.remove('bump'); void $('score').offsetWidth; $('score').classList.add('bump');
    }, 520);
  }
  function flashText(txt, color, big) {
    const c = $('combo'); c.textContent = txt; c.style.color = color || ''; c.classList.remove('hide'); c.classList.toggle('big', !!big);
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    setTimeout(() => { c.style.color = ''; }, 650);
  }
  // 구석 도깨비 반응: 찾을 때마다 「앗, 들켰다」, 다 찾으면 「졌다 졌어~」
  function tease() {
    const b = $('kkSay'); if (!b) return; b.textContent = T('tease'); b.classList.remove('hide');
    clearTimeout(kkSay._t); kkSay._t = setTimeout(() => b.classList.add('hide'), 1800);
  }
  // 색종이·꽃가루 「펑」(피버) / 작은 펑(쌍뚝딱·딱 걸렸다)
  function confetti() {
    const ov = document.createElement('div'); ov.id = 'pang'; ov.className = 'conf';
    const cols = ['#f2c230', '#e0412f', '#3aa57a', '#4a90d9', '#f39ac0'];
    for (let i = 0; i < 40; i++) {
      const p = document.createElement('i'), a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 160 + Math.random() * 240;
      p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px');
      p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * 0.15) + 's'; ov.appendChild(p);
    }
    $('play').appendChild(ov); setTimeout(() => ov.remove(), 1300);
  }
  function miniPang(d) { burst(d.hit[0] + d.hit[2] / 2, d.hit[1] + d.hit[3] / 2, Math.max(d.hit[2], d.hit[3]) * 1.6); }
  // 피버 동안 남은 차이 자리가 은은히 반짝
  function shimmer(ms) {
    const t0 = performance.now(), my = st;
    (function f() {
      if (my !== st || st.done) return;
      const k = (performance.now() - t0) / ms;
      for (const id of ['fA', 'fB']) {
        const g = $(id).getContext('2d'); g.clearRect(0, 0, L.w, L.h); drawStamps(g);
        if (k < 1) for (const d of L.use) {
          if (found.has(d.id) || patchAlpha(d) < 0.5) continue;
          const a = 0.18 + 0.14 * Math.sin(performance.now() / 160);
          g.fillStyle = 'rgba(255,230,120,' + a + ')'; g.beginPath();
          g.ellipse(d.hit[0] + d.hit[2] / 2, d.hit[1] + d.hit[3] / 2, d.hit[2] * 0.7, d.hit[3] * 0.7, 0, 0, 7); g.fill();
        }
      }
      if (k < 1) requestAnimationFrame(f);
    })();
  }
  function kkSay(kind) {
    const k = $('kkCorner'), b = $('kkSay'); if (!k || !b) return;
    k.classList.remove('caught', 'give'); b.classList.add('hide');
    clearTimeout(kkSay._t);
    if (!kind || (opt && opt.mode === 'vs')) return;
    void k.offsetWidth; k.classList.add(kind);
    b.textContent = T(kind === 'give' ? 'kkGive' : 'kkCaught'); b.classList.remove('hide');
    if (kind === 'caught') kkSay._t = setTimeout(() => { b.classList.add('hide'); k.classList.remove('caught'); }, 1100);
  }
  function club(g, x, y, rot, a, r) {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot);
    const s = r / 60;
    g.fillStyle = '#b5743a'; g.fillRect(-6 * s, 0, 12 * s, 70 * s);
    g.fillStyle = '#d99550'; g.beginPath(); g.ellipse(0, -10 * s, 20 * s, 30 * s, 0, 0, 7); g.fill();
    g.fillStyle = '#f2d06b';
    for (const [dx, dy] of [[-10, -22], [9, -14], [-4, 2], [10, 6]]) { g.beginPath(); g.arc(dx * s, dy * s, 4 * s, 0, 7); g.fill(); }
    g.restore();
  }

  function onWrong(p, which, who) {
    st.wrong++; st.wrongRow++; st.wrongSinceFind = true;
    SND.wrong();
    const g = $(which === 'A' ? 'fA' : 'fB').getContext('2d'), s = L.w / 40;
    const t0 = performance.now();
    (function x() {
      const k = Math.min(1, (performance.now() - t0) / 450);
      g.clearRect(0, 0, L.w, L.h); drawStamps(g);
      if (k < 1) {
        g.strokeStyle = 'rgba(60,60,60,' + (1 - k) + ')'; g.lineWidth = s / 4;
        g.beginPath(); g.moveTo(p.x - s, p.y - s); g.lineTo(p.x + s, p.y + s); g.moveTo(p.x + s, p.y - s); g.lineTo(p.x - s, p.y + s); g.stroke();
        requestAnimationFrame(x);
      }
    })();
    if (opt.mode === 'vs') st.pc[who] = 0;
    else if (st.shield) { st.shield = 0; flashText(T('charmUsed'), '#3aa57a'); }
    else if (st.limit) { addTime(-3); flashPenalty(); }
    if (opt.mode !== 'vs' && st.wrongRow >= 3 && !st.teaseUsed) {
      st.teaseUsed = true;
      const left = L.use.filter(x => !found.has(x.id) && patchAlpha(x) > 0.5).sort((a, b) => b.hit[2] * b.hit[3] - a.hit[2] * a.hit[3]);
      if (left[0]) {
        const d = left[0], ox = (Math.random() - 0.5) * d.hit[2] * 0.8, oy = (Math.random() - 0.5) * d.hit[3] * 0.8;
        const my = st; setTimeout(() => { if (my === st && !st.done) { tease(); pulse({ id: d.id, hit: [d.hit[0] + ox - d.hit[2] * 0.4, d.hit[1] + oy - d.hit[3] * 0.4, d.hit[2] * 1.8, d.hit[3] * 1.8] }); } }, 500);
      }
    }   // 오답 -3초(혼자). 기존 3연속 잠금은 없앰
  }
  function flashPenalty() {
    const bar = $('timerBar'), fill = $('timerFill');
    if (bar && fill && st.limit) {
      const chip = document.createElement('div'); chip.className = 'chip';
      const w = Math.min(100, 3 / st.limit * 100), r = st.left / st.limit * 100;
      chip.style.left = r + '%'; chip.style.width = w + '%'; bar.appendChild(chip);
      setTimeout(() => chip.remove(), 700);
      $('timer').classList.remove('hit'); void $('timer').offsetWidth; $('timer').classList.add('hit');
    }
    haptic(2);
    const c = $('combo'); c.textContent = '-3'; c.classList.remove('hide'); c.classList.add('minus');
    c.style.animation = 'none'; void c.offsetWidth; c.style.animation = '';
    setTimeout(() => c.classList.remove('minus'), 600);
  }

  function useHint() {
    if (!L || !st || st.done) return;
    const left = L.use.filter(d => !found.has(d.id) && (opt.mode !== 'transform' || (tf[d.id] || 0) > 0.05) && patchAlpha(d) > 0.5);
    const target = left.length ? left[Math.floor(Math.random() * left.length)] : (kk && !st.kkFound && !st.kkOpt ? { hit: [kk.x, kk.y, kk.s, kk.s], id: 'kk' } : null);
    if (!target) return;
    const go = () => { SND.hint(); pulse(target); };
    if (st.hints > 0) { st.hints--; $('hintBadge').textContent = ''; $('hintBadge').classList.toggle('ad', !window.PORTAL); go(); }
    else if (window.ADS && !window.PORTAL && window.ADS.canReward && window.ADS.canReward()) window.ADS.rewarded(go);   // 11/27 QA M2: 광고가 실제로 있을 때만
    else toastFn && toastFn(T('hintAd'));
  }
  function pulse(d) {
    const t0 = performance.now(), cx = d.hit[0] + d.hit[2] / 2, cy = d.hit[1] + d.hit[3] / 2;
    const gone = () => d.id === 'kk' ? st.kkFound : found.has(d.id);
    (function f() {
      const k = (performance.now() - t0) / 1600;
      for (const id of ['fA', 'fB']) {
        const g = $(id).getContext('2d'); g.clearRect(0, 0, L.w, L.h); drawStamps(g);
        if (k < 1 && !gone()) {
          g.strokeStyle = 'rgba(255,215,90,' + (1 - k) + ')'; g.lineWidth = 8;
          g.beginPath(); g.arc(cx, cy, Math.max(d.hit[2], d.hit[3]) * (0.5 + (k * 3 % 1) * 0.6), 0, 7); g.stroke();
        }
      }
      if (k < 1 && !gone()) requestAnimationFrame(f);
    })();
  }

  // ---------- 끝: 그림이 살아남 ----------
  function finish(winner) {
    if (st.done) return;
    st.done = true; clearInterval(tfTimer); clearInterval(clockT); clearTimeout(liveT); clearTimeout(readyT); heat(0);
    $('sinmyeong').classList.add('hide'); $('sinmyeong').classList.remove('fire');
    SND.stopTension(); SND.intensity && SND.intensity(0); $('play').classList.remove('hurry', 'panic');
    const sec = (performance.now() - st.t0) / 1000;
    // 11/10: 다 찾으면 완성된 그림 하나를 화면 가득 크게(작은 두 장 그대로 끝나면 「우와」가 안 나옴)
    if (winner === undefined && found.size >= L.use.length) {
      $('play').classList.add('reveal');
      // 세로 폰은 폭이 이미 꽉 차서 그림 하나로는 안 커진다 → 완성 그림이 화면 전체를 덮고 천천히 훑어 지나간다(Ken Burns)
      const ov = document.createElement('div'); ov.id = 'revealOv';
      try { ov.style.backgroundImage = 'url(' + $('cB').toDataURL('image/jpeg', 0.9) + ')'; } catch (e) {}
      const portrait = innerHeight > innerWidth; ov.className = portrait ? 'pan' : 'zoom';
      $('play').appendChild(ov);
    }
    if (winner === undefined && found.size >= L.use.length) { bigPang(); const ei = L.endInst || ({ busan: 'sea', jeju: 'sea', winter: 'winter', xmas: 'winter', market: 'market', jeonju: 'market' }[opt.region] || 'palace'); setTimeout(() => SND.endInst && SND.endInst(ei), 350); }
    st.sec = sec;
    if (opt.mode === 'transform') st.stars = found.size >= L.use.length ? 3 : found.size >= L.use.length - 1 ? 2 : 1;
    else if (st.limit) { const r = st.left / st.limit; st.stars = st.cont ? 1 : r >= 0.5 ? 3 : r >= 0.2 ? 2 : 1; st.timeLeft = Math.round(st.left); st.timeBonus = st.timeLeft * 10; st.score += st.timeBonus; }
    else st.stars = st.wrong <= 2 ? 3 : st.wrong <= 5 ? 2 : 1;
    st.winner = winner;
    SND.stopBgm();
    const long = opt.mode === 'boss' || opt.last;
    setTimeout(() => { SND.alive(opt.alive === 'gulls' ? 'busan' : opt.alive === 'fireworks' ? 'fest' : 'seoul'); alive(opt.alive, long ? 4500 : (document.getElementById('revealOv') ? 3500 : 2000)); }, 450);
  }

  // 화면 전체 「팡」: 번쩍 + 사방으로 터지는 조각(겨울 판은 눈꽃) + 북·징 + 진동
  function bigPang() {
    SND.pang(); haptic(3);
    const ov = document.createElement('div'); ov.id = 'pang'; ov.className = L.winter ? 'snow' : '';
    const cols = L.winter ? ['#fff', '#dff1ff', '#bfe3ff'] : ['#f2c230', '#e0412f', '#3aa57a', '#4a90d9', '#fff'];
    for (let i = 0; i < 46; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
      p.style.setProperty('--x', Math.cos(a) * d + 'px'); p.style.setProperty('--y', Math.sin(a) * d + 'px');
      p.style.background = cols[i % cols.length]; p.style.animationDelay = (Math.random() * 0.12) + 's';
      if (L.winter) p.textContent = '❄';
      ov.appendChild(p);
    }
    $('play').appendChild(ov); setTimeout(() => ov.remove(), 1300);
  }

  function alive(kind, dur) {
    const t0 = performance.now(), parts = [], W = L.w, H = L.h;
    const pts = L.alivePts || Array.from({ length: 10 }, (_, i) => [W * (0.08 + 0.84 * (i / 9)), H * (0.18 + 0.12 * Math.sin(i * 1.7))]);
    let skip = false, ended = false; const sk = () => { skip = true; };
    setTimeout(() => document.addEventListener('pointerdown', sk, { once: true }), 300);
    const myOpt = opt, mySt = st, myFound = found.size, myTotal = L.use.length;   // 이 판 것으로 고정(다음 판이 이미 시작됐으면 무시)
    const end = () => { if (ended) return; ended = true; document.removeEventListener('pointerdown', sk); if (mySt !== st) return; myOpt.onDone(Object.assign({ found: myFound, total: myTotal }, mySt)); };
    setTimeout(end, dur + 600);   // 앱이 백그라운드라 애니메이션 프레임이 멈춰도 판은 끝난다
    (function f() {
      if (ended) return;
      const k = (performance.now() - t0) / dur;
      for (const id of ['fA', 'fB']) {
        const g = $(id).getContext('2d'); g.clearRect(0, 0, W, H); drawStamps(g);
        g.fillStyle = 'rgba(255,200,120,' + Math.min(0.18, k * 0.3) + ')'; g.fillRect(0, 0, W, H);
        if (kind === 'lanterns' || kind === 'sparkle') {
          pts.forEach(([x, y], i) => {
            if (k * 10 <= i) return;
            const rr = W * (kind === 'sparkle' ? 0.03 + 0.02 * Math.sin(k * 20 + i) : 0.07);
            const gr = g.createRadialGradient(x, y, 0, x, y, rr);
            gr.addColorStop(0, kind === 'sparkle' ? 'rgba(255,240,170,.95)' : 'rgba(255,220,130,.95)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
          });
        } else if (kind === 'gulls') {
          for (let i = 0; i < 6; i++) {
            const x = (k * 1.4 - 0.2 + i * 0.13) * W, y = H * (0.15 + 0.06 * i) + Math.sin(k * 20 + i) * 8, s = W / 50;
            g.strokeStyle = '#fff'; g.lineWidth = s / 3;
            g.beginPath(); g.moveTo(x - s, y - s * 0.4 * Math.sin(k * 30 + i)); g.quadraticCurveTo(x - s / 2, y - s / 2, x, y);
            g.quadraticCurveTo(x + s / 2, y - s / 2, x + s, y - s * 0.4 * Math.sin(k * 30 + i)); g.stroke();
          }
        } else if (kind === 'fireworks' || kind === 'snow') {
          if (id === 'fA' && parts.length < 220) for (let i = 0; i < 5; i++) parts.push(kind === 'snow'
            ? { x: Math.random() * W, y: -10, vx: (Math.random() - .5) * .6, vy: 1.2 + Math.random() * 1.5, c: '255,255,255', r: 3 + Math.random() * 3 }
            : (() => { if (!parts.bx || Math.random() < 0.03) { parts.bx = W * (0.2 + Math.random() * 0.6); parts.by = H * (0.15 + Math.random() * 0.2); }
                const ang = Math.random() * 7, sp = 2 + Math.random() * 4;
                return { x: parts.bx, y: parts.by, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, c: ['255,90,90', '255,220,90', '120,200,255'][i % 3], r: 3 }; })());
          for (const q of parts) {
            if (id === 'fA') { q.x += q.vx; q.y += q.vy; if (kind === 'fireworks') q.vy += 0.04; }
            g.fillStyle = 'rgba(' + q.c + ',.9)'; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill();
          }
        }
      }
      if (k < 1 && !skip) requestAnimationFrame(f); else end();
    })();
  }

  function quit() { if (st) st.done = true; clearInterval(tfTimer); clearInterval(clockT); clearTimeout(twistT); clearTimeout(liveT); clearTimeout(readyT); SND.stopTension(); SND.stopBgm(); }

  // 그림 두 장을 화면에 가장 크게: 위아래와 좌우 중 큰 쪽(판 진행 중엔 바뀌지 않음 — 창 크기 바뀔 때만)
  function fitBoards() {
    const bx = $('boards'); if (!bx || $('play').classList.contains('hide')) return;
    const duo = $('play').classList.contains('duo'), one = $('play').classList.contains('tf') || $('play').classList.contains('reveal');
    const W = bx.clientWidth - 16, H = bx.clientHeight - 8, gap = 8, R = 4 / 3;
    let w, row;
    if (one) { w = Math.min(W, H * R); row = false; }
    else {
      const wCol = Math.min(W, (H - gap) / 2 * R), wRow = Math.min((W - gap) / 2, H * R);
      // 11/10: 가로 화면이면 항상 좌우(위아래가 조금 더 크게 나와도 가로로 들면 좌우가 자연스럽다)
      row = duo || innerWidth > innerHeight ? true : wRow > wCol; w = row ? wRow : wCol;
    }
    w = Math.max(120, Math.floor(w));
    bx.classList.toggle('row', row);
    for (const id of ['bA', 'bB']) { const b = $(id); b.style.width = w + 'px'; b.style.height = Math.floor(w / R) + 'px'; }
  }
  window.addEventListener('resize', () => { clearTimeout(fitBoards._t); fitBoards._t = setTimeout(fitBoards, 120); });
  // 시험용 읽기 전용: 지금 판의 정답 영역(그림 좌표)과 그림 크기
  window.__dkSpots = () => (L && L.use ? { w: L.w, h: L.h, hits: L.use.filter(d => !found.has(d.id)).map(d => d.hit) } : null);
  function bind() {
    $('cA').addEventListener('pointerdown', e => onTap(e, 'A'));
    $('cB').addEventListener('pointerdown', e => onTap(e, 'B'));
    $('btnHint').addEventListener('click', useHint);
    $('itemL').addEventListener('pointerdown', e => { e.stopPropagation(); onItem(0); });
    $('itemR').addEventListener('pointerdown', e => { e.stopPropagation(); onItem(1); });
  }
  bind();
  // 아이템: 돋보기(차이 한 곳 표시)·모래시계(+10초)·방망이 부적(다음 오답 무효)
  function useItem(kind) {
    if (!L || !st || st.done || st.paused || opt.mode === 'vs') return false;
    if (opt.mode === 'boss' && (st.itemsUsed || 0) >= 2) { toastFn && toastFn(T('itemLimit')); return false; }
    if (kind === 'lens') {
      const left = L.use.filter(d => !found.has(d.id) && patchAlpha(d) > 0.5); if (!left.length) return false;
      SND.hint(); pulse(left[Math.floor(Math.random() * left.length)]);
    } else if (kind === 'glass') { if (!st.limit) return false; addTime(10); flashText('+10s', '#3aa57a'); SND.hint(); }
    else if (kind === 'charm') { if (st.shield) return false; st.shield = 1; flashText(T('charmOn'), '#3aa57a'); SND.hint(); }
    else return false;
    st.itemsUsed = (st.itemsUsed || 0) + 1; haptic(1);
    return true;
  }
  return { play, quit, useItem, setToast: f => { toastFn = f; }, get state() { return st; }, get level() { return L; }, get found() { return found; }, get kk() { return kk; } };
})();
