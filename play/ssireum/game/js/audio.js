/* 소리 — WebAudio 로 직접 합성한다(출처: 이 파일의 코드, 라이선스: 앰지커머스 자체 제작).
   11/27 타격감 보강: 밀기·기술·막기·넘어짐·헛손질에 실제 녹음 타격음(game/sfx/*.ogg)을 합성음 밑에 겹친다.
   출처: Unity Asset Store 「Battle Sound Library - Magic, Melee」(앰지커머스 구매, 표준 EULA — 게임 안 사용 가능·원본 재배포 금지).
   원본 wav 를 그대로 넣지 않고 모노·32kHz·0.6초로 자르고 음량을 맞춘 ogg 만 넣는다(장부: 기획서 27장). 파일이 없거나 못 읽으면 합성음만 난다.
   11/01 팀장님 「사운드가 너무 약해」 「장면마다 음악이 다 똑같아」 반영:
   - 음량: 마스터 증폭 + 리미터(폰 스피커 기준으로 크게, 찢어지지 않게). 중요한 순간(기술·승리)은 더 크게.
   - 타격감: 깡!·턱!·쿵 에 저음(서브) 쿵 + 울림(리버브)을 더한다.
   - 씨름 분위기: 샅바 잡는 기합, 심판 호루라기, 힘겨루기 때 금속 삐걱임, 발 구름, 관중 함성.
   - 장면별 음악(크로스페이드): 대기·이야기 / 겨루기(힘겨루기가 길어질수록 북이 빨라짐) / 기술 스팅 / 승리 풍물 / 패배 / 꽃가마 잔치. */
const AU = { ctx: null, master: null, sfxG: null, bgmG: null, rev: null, noise: null, bgm: null, held: false, tension: 0 };
let SND = { sfx: 1, bgm: 1, vibe: 1 };
const VOL = { master: 1.5, sfx: 1.0, bgm: 0.62, rev: 0.32 };

function auInit() {
  if (AU.ctx) { if (AU.ctx.state === "suspended" && !AU.held) AU.ctx.resume().catch(() => {}); return; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = new C(); AU.ctx = ctx;
    // 리미터: 크게 올려도 찢어지지 않게(빠른 어택, 높은 비율)
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 2; lim.ratio.value = 14; lim.attack.value = 0.002; lim.release.value = 0.12;
    lim.connect(ctx.destination); AU.lim = lim;
    AU.master = ctx.createGain(); AU.master.gain.value = VOL.master; AU.master.connect(lim);
    AU.sfxG = ctx.createGain(); AU.sfxG.gain.value = SND.sfx ? VOL.sfx : 0; AU.sfxG.connect(AU.master);
    AU.bgmG = ctx.createGain(); AU.bgmG.gain.value = SND.bgm ? VOL.bgm : 0; AU.bgmG.connect(AU.master);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = buf;
    // 울림: 지수 감쇠 잡음으로 만든 공간 울림(모래판 경기장)
    const rl = Math.floor(ctx.sampleRate * 1.4), ir = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < rl; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
    AU.rev = ctx.createConvolver(); AU.rev.buffer = ir;
    const rg = ctx.createGain(); rg.gain.value = VOL.rev; AU.rev.connect(rg); rg.connect(AU.sfxG);
    auSet();   // 261115 진동·무음 확인 전이면 처음부터 무음으로 만든다
    sampLoad();
  } catch (e) { AU.ctx = null; }
}
/* 녹음 타격음: 처음 소리를 켤 때 한 번 읽어 둔다. 종류마다 2~3개 중 무작위 + 음높이 조금씩 달리(같은 소리 반복 느낌 줄임) */
const SAMP_LIST = { push: 3, big: 3, block: 3, fall: 3, whoosh: 2 }, SAMP = {};
function sampLoad() {
  if (!AU.ctx || AU.sampTried) return; AU.sampTried = true;
  for (const k in SAMP_LIST) for (let i = 1; i <= SAMP_LIST[k]; i++)
    fetch(`sfx/${k}${i}.ogg`).then(r => r.ok ? r.arrayBuffer() : null).then(b => b && AU.ctx.decodeAudioData(b)).then(buf => { if (buf) (SAMP[k] || (SAMP[k] = [])).push(buf); }).catch(() => {});
}
function samp(k, t, vol = 0.8, rate = 1) {
  const L = SAMP[k]; if (!L || !L.length || !AU.ctx) return;
  const c = AU.ctx, s = c.createBufferSource(), g = c.createGain();
  s.buffer = L[Math.random() * L.length | 0]; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
  g.gain.value = vol; s.connect(g); g.connect(AU.sfxG); s.start(t);
}
function auSet() {
  if (!AU.ctx) return;
  const q = !!window.__pq || !!window.__pqPending;   // 휴대폰 진동·무음이면 저장값은 두고 소리만 끈다(261112). 261115 확인 전에도 끔
  AU.sfxG.gain.value = SND.sfx && !q ? VOL.sfx : 0;
  AU.bgmG.gain.value = SND.bgm && !q ? VOL.bgm : 0;
}
function holdSound(b) {
  AU.held = b;
  if (!AU.ctx) return;
  try { b ? AU.ctx.suspend() : AU.ctx.resume(); } catch (e) {}
}

/* ── 부품 ── */
function tone(f, t0, dur, { type = "sine", vol = 0.3, f2 = null, att = 0.004, out = null, rev = 0 } = {}) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(out || AU.sfxG); if (rev && AU.rev) { const s = c.createGain(); s.gain.value = rev; g.connect(s); s.connect(AU.rev); }
  o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(t0, dur, { vol = 0.3, type = "bandpass", f = 1000, f2 = null, q = 1, att = 0.004, out = null, rev = 0 } = {}) {
  const c = AU.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; s.loop = true;
  fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl); fl.connect(g); g.connect(out || AU.sfxG); if (rev && AU.rev) { const r = c.createGain(); r.gain.value = rev; g.connect(r); r.connect(AU.rev); }
  s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
}
/* 금속(깡통) — 배음이 정수배가 아니어야 「깡」 소리가 난다 */
function metal(t0, base, vol, dur, out, rev = 0) {
  const parts = [1, 2.76, 5.4, 8.93, 13.3];
  parts.forEach((p, i) => tone(base * p * (1 + (Math.random() - 0.5) * 0.01), t0, dur / (1 + i * 0.5), { vol: vol / (1 + i * 0.7), type: i ? "sine" : "triangle", out, rev }));
  noise(t0, 0.03, { vol: vol * 0.6, type: "highpass", f: 3000, out });
}
/* 묵직한 저음 쿵(서브) — 폰 스피커에서도 들리게 2배음을 함께 */
function thump(t0, f, vol, dur, rev = 0.4) {
  tone(f, t0, dur, { vol, f2: f * 0.45, rev });
  tone(f * 2, t0, dur * 0.6, { vol: vol * 0.55, f2: f * 0.9, type: "triangle" });
  noise(t0, 0.06, { vol: vol * 0.5, type: "lowpass", f: 900, q: 0.7 });
}
/* 사람 목소리 같은 기합(모음 「합!/하!」): 톱니파 + 성대 포먼트 필터 */
function voice(t0, f0, dur, vol, vowel = "a") {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain(), F = { a: [800, 1200], o: [500, 900], e: [550, 1800] }[vowel];
  o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 1.15, t0); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  for (const ff of F) { const b = c.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = ff; b.Q.value = 6; o.connect(b); b.connect(g); }
  g.connect(AU.sfxG); const r = c.createGain(); r.gain.value = 0.3; g.connect(r); r.connect(AU.rev);
  o.start(t0); o.stop(t0 + dur + 0.02);
  noise(t0, 0.05, { vol: vol * 0.4, type: "highpass", f: 2500 });
}

/* ── 효과음 ── */
const SFX = {
  _ok() { return AU.ctx && SND.sfx && !AU.held; },
  _t() { return AU.ctx.currentTime; },
  click() { if (!this._ok()) return; const t = this._t(); tone(880, t, 0.06, { vol: 0.2, type: "triangle" }); tone(1320, t + 0.02, 0.05, { vol: 0.1 }); },
  push() { if (!this._ok()) return; const t = this._t();
    thump(t, 110, 0.45, 0.16, 0.2); noise(t, 0.1, { vol: 0.28, f: 700, q: 0.8 }); metal(t, 420 + Math.random() * 60, 0.12, 0.14); samp("push", t, 0.55, 1.15); },
  bigPush() { if (!this._ok()) return; const t = this._t();
    thump(t, 80, 0.9, 0.42, 0.6); noise(t, 0.35, { vol: 0.45, f: 400, f2: 1800, q: 0.7, rev: 0.3 }); metal(t, 300, 0.4, 0.55, null, 0.5); voice(t, 160, 0.22, 0.25, "a"); samp("big", t, 0.9); },
  block() { if (!this._ok()) return; const t = this._t();   // 「턱!」 — 저음 쿵 + 금속
    thump(t, 95, 1.0, 0.24, 0.5); noise(t, 0.06, { vol: 0.5, f: 2400, q: 0.6 }); metal(t, 640, 0.32, 0.4, null, 0.5); samp("block", t, 0.85); },
  clash() { if (!this._ok()) return; const t = this._t();   // 「깡!」
    thump(t, 120, 0.7, 0.2, 0.4); metal(t, 520, 0.55, 0.9, null, 0.7); metal(t + 0.01, 780, 0.22, 0.6); samp("big", t, 0.6, 1.2); },
  cut() { if (!this._ok()) return; const t = this._t(); thump(t, 130, 0.45, 0.12); noise(t, 0.14, { vol: 0.32, f: 1500, f2: 600 }); metal(t, 700, 0.18, 0.25); samp("whoosh", t, 0.6); samp("push", t + 0.05, 0.4, 1.3); },
  bounce() { if (!this._ok()) return; const t = this._t(); tone(300, t, 0.24, { vol: 0.38, f2: 520, type: "triangle" }); metal(t, 380, 0.14, 0.2); },
  tired() { if (!this._ok()) return; const t = this._t(); voice(t, 140, 0.25, 0.18, "o"); voice(t + 0.32, 130, 0.25, 0.15, "o"); },
  tel() { if (!this._ok()) return; const t = this._t();    // 「!」 — 눈으로 늦으면 소리로 듣게
    tone(1180, t, 0.08, { vol: 0.26, type: "square" }); tone(1580, t + 0.06, 0.09, { vol: 0.22, type: "square" }); },
  fake() { if (!this._ok()) return; const t = this._t(); tone(900, t, 0.2, { vol: 0.2, type: "triangle", f2: 1300 }); },
  brace() { if (!this._ok()) return; const t = this._t(); thump(t, 70, 0.4, 0.14, 0.1); noise(t, 0.1, { vol: 0.2, f: 300, q: 0.7 }); },
  lift() { if (!this._ok()) return; const t = this._t();
    voice(t, 150, 0.45, 0.32, "a"); tone(200, t, 0.6, { vol: 0.35, f2: 700, type: "triangle" }); noise(t, 0.6, { vol: 0.22, f: 500, f2: 3000 });
    thump(t + 0.55, 70, 1.0, 0.5, 0.7); metal(t + 0.55, 260, 0.5, 1.0, null, 0.6); samp("whoosh", t + 0.3, 0.5, 0.8); samp("fall", t + 0.55, 1.0); },
  fall() { if (!this._ok()) return; const t = this._t();   // 「쿵」
    thump(t, 60, 1.0, 0.55, 0.8); tone(420, t, 0.35, { vol: 0.3, f2: 120, type: "triangle" }); noise(t, 0.4, { vol: 0.4, f: 500, q: 0.6, rev: 0.4 }); samp("fall", t, 1.0, 0.9);
    for (let i = 0; i < 4; i++) tone(1800 + i * 400, t + 0.15 + i * 0.07, 0.15, { vol: 0.1 }); },
  roll() { if (!this._ok()) return; const t = this._t(); for (let i = 0; i < 4; i++) { metal(t + i * 0.13, 300 + i * 25, 0.1, 0.12); thump(t + i * 0.13, 90, 0.25, 0.1, 0); } },
  coin() { if (!this._ok()) return; const t = this._t(); tone(1320, t, 0.12, { vol: 0.2 }); tone(1760, t + 0.07, 0.22, { vol: 0.2 }); },
  star(i) { if (!this._ok()) return; const t = this._t(); tone(880 * Math.pow(1.26, i), t, 0.4, { vol: 0.26, type: "triangle", rev: 0.4 }); },
  gong() { if (!this._ok()) return; const t = this._t();     // 꽹과리 — 판 시작
    [0, 0.16, 0.24].forEach((d, i) => metal(t + d, 880 + i * 30, i === 2 ? 0.32 : 0.22, i === 2 ? 0.9 : 0.25, null, 0.4)); },
  grip() { if (!this._ok()) return; const t = this._t();     // 샅바 잡는 기합 「합!」 + 천 당기는 소리
    voice(t, 175, 0.3, 0.7, "a"); voice(t + 0.02, 120, 0.32, 0.45, "o"); noise(t, 0.2, { vol: 0.4, f: 1800, q: 1.2 }); thump(t, 90, 0.4, 0.15, 0.2); },
  whistle() { if (!this._ok()) return; const t = this._t();  // 심판 호루라기(떨리는 높은 소리)
    const c = AU.ctx, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
    o.type = "sine"; o.frequency.value = 2900; l.frequency.value = 42; lg.gain.value = 140; l.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.02); g.gain.setValueAtTime(0.28, t + 0.32); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(AU.sfxG); o.start(t); l.start(t); o.stop(t + 0.45); l.stop(t + 0.45);
    noise(t, 0.4, { vol: 0.06, type: "highpass", f: 4000 }); },
  creak() { if (!this._ok()) return; const t = this._t();    // 힘겨루기: 금속이 삐걱
    const c = AU.ctx, o = c.createOscillator(), b = c.createBiquadFilter(), g = c.createGain(), f0 = 90 + Math.random() * 60;
    o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t);
    for (let k = 1; k < 8; k++) o.frequency.linearRampToValueAtTime(f0 * (0.85 + Math.random() * 0.4), t + k * 0.05);
    b.type = "bandpass"; b.frequency.value = 900 + Math.random() * 500; b.Q.value = 9;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(b); b.connect(g); g.connect(AU.sfxG); o.start(t); o.stop(t + 0.45); },
  stomp() { if (!this._ok()) return; const t = this._t(); thump(t, 75, 0.3, 0.1, 0); noise(t, 0.08, { vol: 0.14, type: "lowpass", f: 700 }); },
  cheer(power = 1) { if (!this._ok()) return; const t = this._t();   // 관중 함성
    const c = AU.ctx, g = c.createGain(); g.connect(AU.sfxG);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.3 * power, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    noise(t, 2.6, { vol: 0.7, f: 1100, q: 0.5, att: 0.05, out: g });
    noise(t, 2.4, { vol: 0.4, f: 2600, q: 1.5, att: 0.1, out: g });
    for (let i = 0; i < 10; i++) { const d = Math.random() * 0.9; voice(t + d, 220 + Math.random() * 180, 0.5, 0.14 * power, ["a", "o", "e"][i % 3]); } },
  win() { if (!this._ok()) return; const t = this._t(); [0, 4, 7, 12, 16].forEach((s, i) => tone(523 * Math.pow(2, s / 12), t + i * 0.08, 0.4, { vol: 0.24, type: "triangle", rev: 0.4 })); },
  lose() { if (!this._ok()) return; const t = this._t(); [7, 5, 3, 0].forEach((s, i) => tone(392 * Math.pow(2, s / 12), t + i * 0.14, 0.35, { vol: 0.18, type: "triangle" })); },
  /* 기술마다 다른 짧은 스팅: 들배지기 = 솟구치는 음 + 징 / 안다리 = 미끄러져 내려가는 음 + 쿵 / 잡채기 = 휙 + 탁 */
  sting(k) { if (!this._ok()) return; const t = this._t();
    if (k === "lift") { [0, 5, 9, 12].forEach((s, i) => tone(392 * Math.pow(2, s / 12), t + i * 0.05, 0.3, { vol: 0.22, type: "square" })); metal(t + 0.22, 180, 0.5, 1.2, null, 0.7); }
    else if (k === "trip") { tone(900, t, 0.3, { vol: 0.3, f2: 180, type: "triangle" }); thump(t + 0.2, 55, 1.0, 0.5, 0.7); }
    else if (k === "pull") { noise(t, 0.22, { vol: 0.5, f: 600, f2: 4000, q: 2 }); thump(t + 0.12, 90, 0.8, 0.25, 0.5); metal(t + 0.12, 520, 0.3, 0.4); }
    else { thump(t, 80, 0.8, 0.3, 0.5); } },
  /* 로봇 고유 효과음 */
  sig(kind) { if (!this._ok()) return; const t = this._t();
    switch (kind) {
      case "rocket": noise(t, 0.7, { vol: 0.55, f: 300, f2: 2500, q: 0.8, rev: 0.3 }); thump(t, 70, 0.6, 0.5); break;           // 부스터 분사(쉬익-)
      case "steam": noise(t, 0.6, { vol: 0.45, type: "highpass", f: 2500, att: 0.02 }); tone(1600, t, 0.5, { vol: 0.08, f2: 1100 }); break; // 칙-
      case "spring": tone(180, t, 0.5, { vol: 0.4, f2: 720, type: "triangle" }); tone(360, t + 0.12, 0.35, { vol: 0.2, f2: 900 }); break; // 띠용
      case "magnet": tone(110, t, 0.6, { vol: 0.35, type: "sawtooth" }); tone(220, t, 0.6, { vol: 0.15, type: "square" }); break;      // 우웅
      case "wheel": for (let i = 0; i < 6; i++) metal(t + i * 0.06, 500 + i * 40, 0.08, 0.08); noise(t, 0.45, { vol: 0.3, f: 800, q: 3 }); break; // 드르륵
      case "propeller": { const c = AU.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain();
        s.buffer = AU.noise; f.type = "bandpass"; f.frequency.value = 500; g.gain.value = 0.0001; l.frequency.value = 22; lg.gain.value = 0.35; l.connect(lg); lg.connect(g.gain);
        s.connect(f); f.connect(g); g.connect(AU.sfxG); s.start(t); l.start(t); s.stop(t + 0.7); l.stop(t + 0.7); break; }                  // 푸다다닥
      case "drum": [0, 0.12, 0.24, 0.3].forEach((d, i) => thump(t + d, i % 2 ? 140 : 80, 0.6, 0.18, 0.3)); break;                           // 덩 덕 쿵
      case "chime": [0, 4, 7, 11, 14].forEach((s, i) => tone(1047 * Math.pow(2, s / 12), t + i * 0.05, 0.5, { vol: 0.14, rev: 0.6 })); break; // 반짝
      default: thump(t, 90, 0.6, 0.3, 0.4);
    } },
};

/* ── 장면별 음악(크로스페이드) ──
   장단: 덩(쿵+덕) · 쿵(낮음) · 덕(높음). 장면마다 장단·빠르기·선율·악기가 다르다.
   menu/story: 중모리풍 느긋함 / fight: 자진모리 + 힘겨루기가 길수록(AU.tension 0~1) 북이 빨라짐
   win: 휘모리 풍물(꽹과리·징·함성) / lose: 느린 해금 / cer: 가장 흥겨운 잔치(동살풀이풍, 꽹과리 쇠가락) */
const BGM_STYLES = {
  menu:   { bpm: 84,  root: 62, drum: 0.7,  pat: "D..K..T..K..", kkw: 0,   mel: 1,   melType: "haegeum" },
  junk:   { bpm: 88,  root: 60, drum: 0.6,  pat: "D..K..T..K..", kkw: 0,   mel: 1,   melType: "haegeum" },
  fight:  { bpm: 104, root: 62, drum: 1.1,  pat: "D.KT.KT.KT..", kkw: 0.5, mel: 0.6, melType: "haegeum", tense: true },
  win:    { bpm: 140, root: 64, drum: 1.3,  pat: "D.KDTKD.KDTK", kkw: 1.4, mel: 1.1, melType: "taepyeong" },
  lose:   { bpm: 66,  root: 57, drum: 0.35, pat: "D.....K.....", kkw: 0,   mel: 0.8, melType: "haegeum", minor: true },
  cer:    { bpm: 150, root: 65, drum: 1.4,  pat: "DTKDTKDTKDTK", kkw: 1.8, mel: 1.2, melType: "taepyeong", gong: true },
};
function janggu(kind, t, v, out) {
  if (kind === "D" || kind === "K") { tone(95, t, 0.32, { vol: 0.5 * v, f2: 55, out }); noise(t, 0.05, { vol: 0.1 * v, f: 300, out }); }
  if (kind === "D" || kind === "T") { noise(t, 0.07, { vol: 0.24 * v, type: "highpass", f: 2200, out }); tone(420, t, 0.05, { vol: 0.1 * v, type: "triangle", out }); }
}
function melodyNote(type, midi, t, dur, v, out) {
  const c = AU.ctx, f = 440 * Math.pow(2, (midi - 69) / 12);
  const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), fl = c.createBiquadFilter(), g = c.createGain();
  if (type === "taepyeong") {               // 태평소 느낌: 밝고 쨍한 겹리드
    o.type = "square"; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.04);
    lfo.frequency.value = 6.5; lg.gain.value = f * 0.02; fl.type = "bandpass"; fl.frequency.value = f * 3; fl.Q.value = 1.1;
  } else {                                  // 해금 느낌: 밀어 올리는 활 소리
    o.type = "sawtooth"; o.frequency.setValueAtTime(f * 0.985, t); o.frequency.linearRampToValueAtTime(f, t + 0.08);
    lfo.frequency.value = 5.2; lg.gain.value = f * 0.012; fl.type = "bandpass"; fl.frequency.value = f * 2.2; fl.Q.value = 1.4;
  }
  lfo.connect(lg); lg.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11 * v, t + 0.04);
  g.gain.setValueAtTime(0.11 * v, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(out);
  o.start(t); lfo.start(t); o.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
}
/* 장면 이름: 배경 키(dano 등)는 겨루기 화면이면 fight, 아니면 menu 로 바꿔 쓴다 */
function sceneOf(style) { return BGM_STYLES[style] ? style : (typeof SCREEN !== "undefined" && SCREEN === "play" ? "fight" : "menu"); }
function bgmPlay(style) {
  if (!AU.ctx) return;
  const name = sceneOf(style);
  if (AU.bgm && AU.bgm.style === name) return;
  const st = BGM_STYLES[name], c = AU.ctx, now = c.currentTime;
  // 크로스페이드: 앞 곡은 0.6초 동안 줄이고, 새 곡은 0.5초 동안 키운다
  if (AU.bgm) { const old = AU.bgm; old.out.gain.cancelScheduledValues(now); old.out.gain.setValueAtTime(old.out.gain.value, now); old.out.gain.linearRampToValueAtTime(0.0001, now + 0.6); setTimeout(() => { clearInterval(old.timer); try { old.out.disconnect(); } catch (e) {} }, 700); }
  const out = c.createGain(); out.gain.setValueAtTime(0.0001, now); out.gain.linearRampToValueAtTime(1, now + 0.5); out.connect(AU.bgmG);
  const scale = st.minor ? [0, 3, 5, 7, 10, 12, 15, 17] : [0, 2, 5, 7, 9, 12, 14, 17];
  let seed = name.length * 97 + st.root;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const phrase = []; let idx = 2;
  for (let i = 0; i < 16; i++) { idx = Math.max(0, Math.min(scale.length - 1, idx + Math.floor(rnd() * 5) - 2)); phrase.push(rnd() < 0.18 ? null : scale[idx]); }
  phrase[15] = 0; phrase[7] = scale[3];
  const B = { style: name, step: 0, next: now + 0.1, timer: 0, out };
  B.timer = setInterval(() => {
    if (!AU.ctx || AU.held) return;
    const tens = st.tense ? AU.tension : 0;
    const eighth = 60 / (st.bpm * (1 + tens * 0.55)) / 3;      // 힘겨루기가 길어질수록 빨라짐(최대 1.55배)
    while (B.next < AU.ctx.currentTime + 0.25) {
      const s = B.step % 12, bar = Math.floor(B.step / 12), k = st.pat[s];
      if (k !== ".") janggu(k, B.next, st.drum * (s === 0 ? 1.15 : 0.85) * (1 + tens * 0.5), out);
      if (tens > 0.4 && s % 2 === 1) janggu("T", B.next, 0.5 * tens, out);   // 고조: 잔가락 추가
      if (st.kkw && s % 3 === 0) metal(B.next, 880 + (s % 6 ? 40 : 0), 0.05 * st.kkw, 0.12, out);   // 꽹과리 쇠가락
      if (st.gong && s === 0 && bar % 2 === 0) metal(B.next, 140, 0.18, 1.6, out);                 // 징
      if (s % 3 === 0) { const n = phrase[(bar * 4 + s / 3) % 16]; if (n !== null) melodyNote(st.melType, st.root + n, B.next, eighth * (s % 6 === 0 ? 2.8 : 2.2), st.mel, out); }
      if (s === 0) tone(440 * Math.pow(2, (st.root - 24 - 69) / 12) * 2, B.next, eighth * 10, { vol: 0.09, type: "triangle", out });
      B.next += eighth; B.step++;
    }
  }, 60);
  AU.bgm = B;
}
function bgmStop() {
  if (!AU.bgm || !AU.ctx) return;
  const old = AU.bgm, now = AU.ctx.currentTime; AU.bgm = null;
  old.out.gain.cancelScheduledValues(now); old.out.gain.setValueAtTime(old.out.gain.value, now); old.out.gain.linearRampToValueAtTime(0.0001, now + 0.4);
  setTimeout(() => { clearInterval(old.timer); try { old.out.disconnect(); } catch (e) {} }, 500);
}

/* 진동 — 앱에서는 Capacitor Haptics, 브라우저에서는 navigator.vibrate */
function haptic(level) {
  if (!SND.vibe) return;
  try {
    const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (H && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) { H.impact({ style: level === 3 ? "HEAVY" : level === 2 ? "MEDIUM" : "LIGHT" }); return; }
    if (navigator.vibrate) navigator.vibrate(level === 3 ? 45 : level === 2 ? 25 : 10);
  } catch (e) {}
}
