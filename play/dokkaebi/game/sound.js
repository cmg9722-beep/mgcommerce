// 신작6 틀린그림 사운드: WebAudio 합성(국악) + 녹음 음원(국립국악원 배경, 11/28 효과음 일부 — 라이선스 장부 참고)
// 국악 평조 5음(황·태·중·임·남 ≈ Eb F Ab Bb C)을 바탕으로 가야금·대금·장구·꽹과리·징을 흉내 낸다.
const SND = (() => {
  let ctx = null, master, bgmBus, sfxBus, bgmTimer = null, bgmOn = true, sfxOn = true;
  let bgmVol = 0.4, sfxVol = 0.8, comboStep = 0;
  const SCALE = [0, 2, 5, 7, 9];          // 평조 음정(반음)
  const BASE = 155.56;                    // Eb3

  function init(override) {   // override: 측정·녹음용 OfflineAudioContext
    if (override) { ctx = null; for (const k in ksCache) delete ksCache[k]; }
    if (ctx) return ctx;
    ctx = override || new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createDynamicsCompressor();
    master.threshold.value = -14; master.ratio.value = 3;
    // 리미터: 여러 소리가 겹쳐도 0dBFS 를 넘지 않게(최종 단 -2dB 여유)
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
    const out = ctx.createGain(); out.gain.value = 0.78;
    master.connect(lim); lim.connect(out); out.connect(ctx.destination);
    bgmBus = ctx.createGain(); bgmBus.gain.value = bgmVol; bgmBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxVol; sfxBus.connect(master);
    // 공간감: 짧은 잔향(합성 임펄스)
    const rev = ctx.createConvolver();
    const len = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    rev.buffer = ir;
    const revG = ctx.createGain(); revG.gain.value = 0.28;
    rev.connect(revG); revG.connect(master);
    SND.rev = rev;
    return ctx;
  }
  const now = () => ctx.currentTime;
  const note = (deg, oct = 0) => {
    const n = SCALE.length, o = Math.floor(deg / n), s = ((deg % n) + n) % n;
    return BASE * Math.pow(2, oct + o + SCALE[s] / 12);
  };

  // 가야금: Karplus-Strong 뜯는 현 (버퍼를 미리 계산)
  const ksCache = {};
  function ksBuffer(freq, dur = 2.2) {
    const key = freq.toFixed(1);
    if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, N = Math.round(sr / freq), len = Math.round(sr * dur);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0), ring = new Float32Array(N);
    for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
    let p = 0, prev = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[p], nxt = ring[(p + 1) % N];
      const v = 0.4985 * (cur + nxt);
      ring[p] = v * 0.998 + prev * 0.0;
      prev = v; d[i] = cur; p = (p + 1) % N;
    }
    return (ksCache[key] = buf);
  }
  function gayageum(freq, t, vel = 0.5, bus = sfxBus, bend = 0) {
    const src = ctx.createBufferSource(); src.buffer = ksBuffer(freq);
    if (bend) { // 농현: 살짝 밀어 올림
      src.playbackRate.setValueAtTime(1, t);
      src.playbackRate.linearRampToValueAtTime(Math.pow(2, bend / 12), t + 0.25);
      src.playbackRate.linearRampToValueAtTime(1, t + 0.6);
    }
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.value = vel;
    src.connect(lp); lp.connect(g); g.connect(bus); g.connect(SND.rev);
    src.start(t);
  }
  // 대금: 사인+약한 3배음, 느린 떨림, 숨소리 잡음
  function daegeum(freq, t, dur, vel = 0.12, bus = bgmBus) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator();
    o.type = 'sine'; o2.type = 'sine';
    o.frequency.value = freq; o2.frequency.value = freq * 3;
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 4.8; lg.gain.value = freq * 0.006;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ctx.createGain(); g2.gain.value = 0.08;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + Math.min(0.5, dur * 0.3));
    g.gain.setValueAtTime(vel, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    // 숨소리
    const nb = ctx.createBufferSource(), nl = ctx.sampleRate * dur;
    const nbuf = ctx.createBuffer(1, nl, ctx.sampleRate), nd = nbuf.getChannelData(0);
    for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;
    nb.buffer = nbuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq * 2; bp.Q.value = 3;
    const ng = ctx.createGain(); ng.gain.value = 0.25;
    nb.connect(bp); bp.connect(ng); ng.connect(g);
    o.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(bus); g.connect(SND.rev);
    [o, o2, lfo, nb].forEach(n => { n.start(t); n.stop(t + dur + 0.05); });
  }
  // 장구: 덩(북편 낮은 울림) / 기덕(채편 탁)
  function janggu(kind, t, vel = 0.6, bus = sfxBus) {
    if (kind === 'deong' || kind === 'kung') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(kind === 'deong' ? 120 : 95, t);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
      g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.4);
    }
    if (kind === 'deong' || kind === 'deok') {
      const n = ctx.createBufferSource(), l = ctx.sampleRate * 0.08;
      const b = ctx.createBuffer(1, l, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < l; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / l, 4);
      n.buffer = b;
      const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1800; hp.Q.value = 1.2;
      const g = ctx.createGain(); g.gain.value = vel * 0.9;
      n.connect(hp); hp.connect(g); g.connect(bus); n.start(t);
    }
  }
  // 꽹과리: 비정수배 금속 배음 묶음, 빠른 감쇠
  function kkwaenggwari(t, vel = 0.35, dur = 0.35, bus = sfxBus) {
    vel *= 0.55;   // 11/10: 「찢어지는 소리」 → 소리 줄이고 4.2kHz 위 금속성 고음을 깎음
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.connect(g);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    [1, 1.47, 2.09, 2.56, 3.3, 4.1].forEach((r, i) => {
      const o = ctx.createOscillator(); o.type = i % 2 ? 'square' : 'triangle';
      o.frequency.value = 980 * r; o.connect(hp); o.start(t); o.stop(t + dur + 0.02);
    });
    hp.connect(lp); g.connect(bus); g.connect(SND.rev);
  }
  // 징: 낮은 울림 + 맥놀이, 긴 여운
  // 심장 박동: 낮은 사인파 두 번(쿵-쿵)
  function heart(t, vel = 0.7) {
    for (const [dt, v] of [[0, 1], [0.17, 0.7]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(78, t + dt); o.frequency.exponentialRampToValueAtTime(42, t + dt + 0.16);
      g.gain.setValueAtTime(0.0001, t + dt); g.gain.exponentialRampToValueAtTime(vel * v, t + dt + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.22);
      o.connect(g); g.connect(sfxBus); o.start(t + dt); o.stop(t + dt + 0.25);
    }
  }
  function jing(t, vel = 0.4, bus = sfxBus) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 3.5);
    [[110, 1], [111.6, 0.8], [220.7, 0.3], [331, 0.15]].forEach(([f, a]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(f * 1.03, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.3);
      og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 3.6);
    });
    g.connect(bus); g.connect(SND.rev);
  }
  // 「뿅!」: 위로 미끄러지는 방울 소리
  // 11/10 찾기 소리 재료: 둥근 거품 「뽁」, 따뜻한 마림바 「띵」, 낮은 「둥」 — 고음 금속성·찢어지는 성분 없음
  function pop(t, k = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(420 * k, t); o.frequency.exponentialRampToValueAtTime(150 * k, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.85, t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.16);
    // 아주 짧은 부드러운 톡(낮은 쪽만 남긴 잡음)
    const n = ctx.createBufferSource(), len = Math.round(ctx.sampleRate * 0.02), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    n.buffer = b; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; const ng = ctx.createGain(); ng.gain.value = 0.22;
    n.connect(lp); lp.connect(ng); ng.connect(sfxBus); n.start(t);
  }
  function marimba(t, f, vel = 0.4) {
    for (const [m, a, dec] of [[1, 1, 0.55], [3.93, 0.18, 0.12], [2, 0.12, 0.3]]) {   // 마림바 배음(1·약 4배)
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
      o.connect(g); g.connect(sfxBus); if (SND.rev && m === 1) g.connect(SND.rev); o.start(t); o.stop(t + dec + 0.03);
    }
  }
  function thump(t, vel = 0.5) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
  }
  function ppyong(t, pitchUp = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    const f0 = 520 * Math.pow(2, pitchUp / 12);
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t + 0.12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.25);
    // 방울 반짝
    const b = ctx.createOscillator(), bg = ctx.createGain();
    b.frequency.value = f0 * 4.1; bg.gain.setValueAtTime(0.12, t + 0.08);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    b.connect(bg); bg.connect(sfxBus); bg.connect(SND.rev); b.start(t + 0.08); b.stop(t + 0.55);
  }

  // ---------- 국립국악원 녹음 음원(공공누리 제1유형) — 없으면 합성음으로 대신 ----------
  const SAMPLES = { daegeum: 'audio/bgm_daegeum.ogg', geomungo: 'audio/bgm_geomungo.ogg', gayageum: 'audio/bgm_gayageum.ogg',
                    sinmyeong: 'audio/sinmyeong.ogg', alive: 'audio/alive.ogg', gliss: 'audio/gliss.ogg',
                    // 11/28 받아 둔 녹음 효과음(변환본만, 라이선스 장부 음원_원본/라이선스_장부.md): 도깨비 장난·보상·단추·판 결과
                    ice: 'audio/sfx_ice.ogg', shake: 'audio/sfx_shake.ogg', fake: 'audio/sfx_fake.ogg', item: 'audio/sfx_item.ogg',
                    coin: 'audio/sfx_coin.ogg', click: 'audio/sfx_click.ogg', jingle_1: 'audio/jingle_1.ogg', jingle_2: 'audio/jingle_2.ogg', jingle_3: 'audio/jingle_3.ogg' };
  // 녹음 효과음 음량(옛 합성음과 같은 크기로 맞춤 — QA/소리_재활용_1128.md 측정값)
  const SVOL = { ice: 1.24, shake: 0.85, fake: 0.87, item: 0.56, coin: 0.47, click: 0.4, jingle_1: 0.32, jingle_2: 0.67, jingle_3: 0.56 };   // 큰 쪽은 피크 -3dB 상한
  const buf = {};
  let loading = null;
  function loadSamples() {
    if (loading) return loading;
    loading = Promise.all(Object.entries(SAMPLES).map(([k, url]) =>
      fetch(url).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[k] = b; }).catch(() => {})));
    return loading;
  }
  function playBuf(k, bus, vol = 1, loop = false) {
    if (!buf[k]) return null;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf[k]; src.loop = loop; g.gain.value = vol;
    src.connect(g); g.connect(bus); src.start();
    return { src, g };
  }
  let bgmSrc = null;
  function duckBgm(to, sec) {
    if (!bgmSrc) return;
    const t = ctx.currentTime, gg = bgmSrc.g.gain;
    gg.cancelScheduledValues(t); gg.setTargetAtTime(to, t, 0.15);
    if (sec) gg.setTargetAtTime(1, t + sec, 0.4);
  }

  // ---------- 상황별 소리 ----------
  const S = {
    // 11/10(팀장님 「배경음과 찾았을 때 음이 비슷해, 스트레스 풀리는 소리, 찢어지는 소리 말고」):
    // 배경음과 같은 가야금·높은 꽹과리를 빼고 → 둥근 「뽁」(거품) + 맑은 마림바 「띵」. 콤보마다 한 칸씩 올라가고 화음이 붙음.
    found(combo = 0) {
      init(); const t = now(), c = Math.min(combo, 7);
      comboStep = combo;
      pop(t, 1 + c * 0.04);
      const MAJ = [0, 2, 4, 7, 9, 12, 14, 16];               // 장조 5음 위로(배경음 평조와 다른 밝은 음계)
      const f = 659.25 * Math.pow(2, MAJ[c] / 12);           // E5에서 시작
      marimba(t + 0.035, f, 0.42);
      if (combo >= 1) marimba(t + 0.10, f * 1.25, 0.24);     // 2연속: 위 3도 화음
      if (combo >= 2) marimba(t + 0.16, f * 1.5, 0.2);       // 3연속: 5도까지 → 「띠링~」
      if (combo >= 3) thump(t, 0.55);                         // 4연속 이상: 낮게 받쳐 주는 「둥」
    },
    combo2() { init(); kkwaenggwari(now() + 0.05, 0.35); },
    sinmyeong() {                // 신명 타임 시작: 꽹과리 연타 + 빠른 가야금산조(녹음), 없으면 장구 휘모리 합성
      init(); const t = now(), beat = 0.18;
      if (buf.sinmyeong) {
        for (let i = 0; i < 3; i++) kkwaenggwari(t + i * 0.11, 0.28 - i * 0.05, 0.18);
        duckBgm(0.25, 8.2); playBuf('sinmyeong', sfxBus, 0.9);
        return;
      }
      for (let i = 0; i < 4; i++) kkwaenggwari(t + i * 0.11, 0.3 - i * 0.04, 0.18);
      for (let i = 0; i < 44; i++) {   // 8초
        const k = i % 4 === 0 ? 'deong' : (i % 2 ? 'deok' : 'kung');
        janggu(k, t + 0.45 + i * beat, i % 4 === 0 ? 0.55 : 0.32);
        if (i % 4 === 2) kkwaenggwari(t + 0.45 + i * beat, 0.12, 0.12);
      }
    },
    sinmyeongEnd() { init(); jing(now(), 0.45); },
    wrong() {                    // 틀림: 둥근 「톡」 + 도깨비 킥킥(피리 흉내)
      init(); const t = now();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(300, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.08);
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.15);
      [0.16, 0.27].forEach((d, i) => {
        const p = ctx.createOscillator(), pg = ctx.createGain(); p.type = 'triangle';
        p.frequency.setValueAtTime(880 + i * 120, t + d); p.frequency.linearRampToValueAtTime(700, t + d + 0.08);
        pg.gain.setValueAtTime(0.12, t + d); pg.gain.exponentialRampToValueAtTime(0.001, t + d + 0.09);
        p.connect(pg); pg.connect(sfxBus); p.start(t + d); p.stop(t + d + 0.1);
      });
    },
    wrong3() {
      init(); const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600;
      o.frequency.setValueAtTime(160, t); o.frequency.linearRampToValueAtTime(110, t + 0.5);
      g.gain.setValueAtTime(0.25, t); g.gain.linearRampToValueAtTime(0, t + 0.55);
      o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.6);
    },
    hint() { init(); const t = now(); janggu('deok', t, 0.6); janggu('deok', t + 0.12, 0.45); ppyong(t + 0.2, -5); },
    alive(region = 'seoul') {    // 그림이 살아남: 가야금 훑기 → 징 → 밝은 대금 선율 + 지역 효과
      init(); const t = now();
      if (buf.alive) {
        duckBgm(0.2, 4); playBuf('alive', sfxBus, 1); jing(t + 1.2, 0.25);
        if (region === 'busan') seagull(t + 0.9);
        if (region === 'fest') firework(t + 0.8);
        return;
      }
      for (let i = 0; i < 12; i++) gayageum(note(i), t + i * 0.045, 0.35 + i * 0.02);
      jing(t + 0.6, 0.35);
      [[7, 0.5], [9, 0.4], [10, 0.7]].reduce((tt, [deg, d]) => { daegeum(note(deg, 1), tt, d + 0.2, 0.16, sfxBus); return tt + d; }, t + 0.7);
      if (region === 'busan') seagull(t + 0.9);
      if (region === 'fest') firework(t + 0.8);
    },
    card() {
      init(); const t = now(), n = ctx.createBufferSource(), l = ctx.sampleRate * 0.25;
      const b = ctx.createBuffer(1, l, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < l; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / l) * 0.5;
      n.buffer = b; const bp = ctx.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 2500;
      const g = ctx.createGain(); g.gain.value = 0.35; n.connect(bp); bp.connect(g); g.connect(sfxBus); n.start(t);
      gayageum(note(12), t + 0.2, 0.3);
    },
    // 남은 10초: 장구가 점점 빨라짐 + 초침 똑딱 (stopTension 으로 끔)
    // 남은 10초: 심장 박동(쿵-쿵) + 장구 덕. 5초부터 박동이 빨라짐(tensionFast)
    tension() {
      init(); if (S._ten) return;
      let t = now() + 0.05;
      const sched = () => {
        while (t < now() + 1.5) {
          const gap = S._fast ? 0.42 : 0.75;
          heart(t, S._fast ? 0.9 : 0.7);
          if (S._fast) janggu('deok', t + 0.21, 0.22);
          t += gap;
        }
      };
      sched(); S._ten = setInterval(sched, 400);
    },
    tensionFast(on) { S._fast = !!on; },
    stopTension() { clearInterval(S._ten); S._ten = null; S._fast = false; },
    // 마지막 1곳: 「팡」 — 북 두 번 + 꽹과리 연타 + 징
    pang() {
      init(); const t = now();
      janggu('kung', t, 1.0); janggu('kung', t + 0.09, 0.9); janggu('deong', t + 0.02, 0.8);
      for (let i = 0; i < 6; i++) kkwaenggwari(t + 0.12 + i * 0.07, 0.3 - i * 0.03, 0.14);
      jing(t + 0.55, 0.5);
    },
    // 남은 시간 점수 환산 「촤라락」 한 칸
    tick(i = 0) { init(); ppyong(now(), Math.min(i, 12)); },
    timeUp() {
      init(); S.stopTension(); const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
      o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(100, t + 0.7);
      g.gain.setValueAtTime(0.3, t); g.gain.linearRampToValueAtTime(0, t + 0.8);
      o.connect(lp); lp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.85);
      jing(t + 0.3, 0.3);
    },
    prank(kind) {               // ice 찡 / shake 부르르 / fake 뿅? / clear 탁 / item 얻음
      init(); const t = now();
      if (buf[kind] && kind !== 'clear') { playBuf(kind, sfxBus, SVOL[kind]); return; }   // 11/28 녹음 효과음(없으면 아래 합성음)
      if (kind === 'ice') { [2400, 3100].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f;
        g.gain.setValueAtTime(0.15, t + i * 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g); g.connect(sfxBus); g.connect(SND.rev); o.start(t); o.stop(t + 0.65); }); }
      else if (kind === 'shake') { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
        o.type = 'square'; o.frequency.value = 90; l.frequency.value = 18; lg.gain.value = 0.2; l.connect(lg); lg.connect(g.gain);
        g.gain.value = 0.15; o.connect(g); g.connect(sfxBus); o.start(t); l.start(t); o.stop(t + 0.5); l.stop(t + 0.5); }
      else if (kind === 'fake') { ppyong(t, -3); ppyong(t + 0.12, -7); }
      else if (kind === 'clear') janggu('deok', t, 0.7);
      else if (kind === 'item') { gayageum(note(10), t, 0.5); gayageum(note(12), t + 0.08, 0.5); }
    },
    coin() { init(); if (buf.coin) { playBuf('coin', sfxBus, SVOL.coin); return; } coin(now()); },
    click() { init(); if (buf.click) playBuf('click', sfxBus, SVOL.click); },
    // 결과 팡파르: 별 1·2·3
    fanfare(n = 1) {
      init(); const t = now() + 0.05;
      const seq = n >= 3 ? [0, 2, 3, 4, 5, 7] : n === 2 ? [0, 2, 4, 5] : [0, 3, 2];
      const jk = 'jingle_' + Math.max(1, Math.min(3, n));
      if (buf[jk]) playBuf(jk, sfxBus, SVOL[jk]);                 // 11/28 판 결과 징글(녹음) — 꽹과리·징·방울(국악)은 그대로 얹음
      else seq.forEach((d, i) => gayageum(note(5 + d), t + i * 0.11, 0.55));
      if (n >= 2) kkwaenggwari(t + seq.length * 0.11, 0.25, 0.2);
      if (n >= 3) { jing(t + seq.length * 0.11 + 0.1, 0.35); bangul(t + 0.2, 0.08); }
    },
    // 지역별 끝맺음 악기
    endInst(kind) {
      init(); const t = now() + 0.05;
      if (kind === 'palace') { bell(t, 392, 0.3); bell(t + 0.25, 523, 0.26); bell(t + 0.5, 659, 0.24); }
      else if (kind === 'market') { janggu('kung', t, 0.8); janggu('deok', t + 0.15, 0.6); janggu('deok', t + 0.25, 0.6); janggu('kung', t + 0.4, 0.9); }
      else if (kind === 'sea') jing(t, 0.5);
      else if (kind === 'winter') { bangul(t, 0.14); bangul(t + 0.3, 0.12); bangul(t + 0.6, 0.1); }
    },
    // 긴장 층: 0=없음, 1=남은 20초(장구 굿거리 층 + 곡 빠르게), 2=피버(몰아치기)
    intensity(lv) {
      init(); if (S._lvl === lv) return; S._lvl = lv;
      clearInterval(S._layT); S._layT = null;
      // 11/10: 녹음 곡 재생 속도를 올리면 음높이까지 올라가 흔들려 들림(팀장님 「부자연스럽다」) → 곡은 그대로, 장구 층만
      if (!lv) return;
      let t = now() + 0.05, k = 0;
      const gap = lv === 2 ? 0.16 : 0.3;
      const sched = () => {
        while (t < now() + 1.2) {
          const pos = k % 8;
          if (lv === 2) { kkwaenggwari(t, pos % 2 ? 0.12 : 0.2, 0.1, bgmBus); if (pos % 4 === 0) janggu('kung', t, 0.5, bgmBus); }
          else { if (pos === 0 || pos === 3 || pos === 6) janggu(pos ? 'deok' : 'kung', t, 0.35, bgmBus); }
          k++; t += gap;
        }
      };
      sched(); S._layT = setInterval(sched, 400);
    },
    // 앱 백그라운드·광고 동안 모든 소리 멈춤 → 돌아오면 다시
    pauseAll() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resumeAll() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setVol(kind, v) { if (kind === 'bgm') { bgmVol = v; if (bgmBus && bgmOn) bgmBus.gain.value = v; } else { sfxVol = v; if (sfxBus && sfxOn) sfxBus.gain.value = v; } },
    win2p() { init(); const t = now(); for (let i = 0; i < 8; i++) kkwaenggwari(t + i * 0.13, 0.28, 0.15); jing(t + 1.1, 0.4); },
    setBgm(on) { bgmOn = on; if (!on) stopBgm(); },
    setSfx(on) { sfxOn = on; if (sfxBus) sfxBus.gain.value = on ? sfxVol : 0; },
  };
  // 편종(낮은 종)·방울(높은 종): 비배음 사인 부분음
  function bell(t, f, vel = 0.3, dur = 1.6, bus = sfxBus) {
    for (const [m, a] of [[1, 1], [2.76, 0.45], [5.4, 0.25], [8.93, 0.12]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel * a, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.3);
      o.connect(g); g.connect(bus); if (SND.rev) g.connect(SND.rev); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function bangul(t, vel = 0.12, bus = sfxBus) {   // 방울 「찰랑」: 높은 종 셋을 흩어서
    for (let i = 0; i < 3; i++) bell(t + i * 0.035 + Math.random() * 0.02, 2200 + Math.random() * 900, vel, 0.35, bus);
  }
  function coin(t, vel = 0.18) { bell(t, 1850, vel, 0.4); bell(t + 0.06, 2470, vel * 0.8, 0.35); }   // 엽전 「짤랑」
  function seagull(t) {
    [0, 0.35].forEach(d => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(1500, t + d); o.frequency.linearRampToValueAtTime(2300, t + d + 0.1);
      o.frequency.linearRampToValueAtTime(1300, t + d + 0.28);
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.08, t + d + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.3);
      o.connect(g); g.connect(sfxBus); g.connect(SND.rev); o.start(t + d); o.stop(t + d + 0.32);
    });
  }
  function firework(t) {
    [0, 0.4, 0.7].forEach(d => {
      const n = ctx.createBufferSource(), l = ctx.sampleRate * 0.9;
      const b = ctx.createBuffer(1, l, ctx.sampleRate), dd = b.getChannelData(0);
      for (let i = 0; i < l; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / l, 6) * (Math.random() < 0.02 ? 3 : 1);
      n.buffer = b; const g = ctx.createGain(); g.gain.value = 0.3;
      n.connect(g); g.connect(sfxBus); g.connect(SND.rev); n.start(t + d);
    });
  }

  // ---------- 배경음(A안: 집중용 잔잔한 국악풍, 장단 없음, 생성형으로 끝없이 이어짐) ----------
  function startBgm(region = 'seoul') {
    init(); if (!bgmOn || bgmTimer || bgmSrc) return;
    const key = { busan: 'gayageum', jeju: 'gayageum', market: 'gayageum', jeonju: 'gayageum', gyeongju: 'geomungo', gangwon: 'geomungo', winter: 'geomungo', xmas: 'daegeum', night: 'geomungo', lobby: 'geomungo' }[region] || 'daegeum';
    S._lvl = 0; S._wantBgm = region;
    // 11/10(팀장님 「배경음이 부자연스럽다」): 녹음 곡만 반복. 곡과 박자·음높이가 안 맞던 지역 합성 층(편종·장구·파도·방울·캐럴)은 끔,
    // 곡이 아직 안 불러졌으면 무작위 합성 선율 대신 조용히 기다렸다가 준비되는 대로 곡을 튼다.
    if (buf[key]) { bgmSrc = playBuf(key, bgmBus, 1, true); return; }
    loadSamples().then(() => { if (!bgmSrc && !bgmTimer && bgmOn && S._wantBgm === region && buf[key]) bgmSrc = playBuf(key, bgmBus, 1, true); });
    return;
    let t = now() + 0.2, bar = 0;
    const phrase = [[0, 2], [2, 1], [3, 1], [4, 2], [3, 1], [2, 1], [1, 2], [0, 2]];
    function schedule() {
      while (t < now() + 4) {
        const sec = 60 / 66;                     // 템포 약 66
        // 대금 지속음(두 마디마다)
        if (bar % 2 === 0) daegeum(note(bar % 4 === 0 ? 0 : 3, 0), t, sec * 8, 0.05);
        // 가야금: 성긴 선율(무작위 변주, 음 사이 쉼 많음)
        let tt = t;
        for (const [deg, len] of phrase) {
          if (Math.random() < 0.55) gayageum(note(deg + (Math.random() < 0.3 ? 5 : 0) + (bar % 3)), tt, 0.16 + Math.random() * 0.06, bgmBus, Math.random() < 0.2 ? 1 : 0);
          tt += len * sec * 0.5;
        }
        if (region === 'busan' && bar % 2 === 1) wave(t);
        t += sec * 4; bar++;
      }
    }
    schedule();
    bgmTimer = setInterval(schedule, 1000);
  }
  function wave(t) {
    const n = ctx.createBufferSource(), l = ctx.sampleRate * 3;
    const b = ctx.createBuffer(1, l, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < l; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = last * Math.sin(Math.PI * i / l) * 4; }
    n.buffer = b; const g = ctx.createGain(); g.gain.value = 0.25; n.connect(g); g.connect(bgmBus); n.start(t);
  }
  // 지역 색깔 층(곡 위에 성기게): 궁궐 편종·시장 장구·바다 파도·겨울 방울·성탄 캐럴(징글벨 — 1857년 공유저작물)
  let regT = null;
  const CAROL = [[4,1],[4,1],[4,2],[4,1],[4,1],[4,2],[4,1],[7,1],[0,1.5],[2,.5],[4,4],[5,1],[5,1],[5,1.5],[5,.5],[5,1],[4,1],[4,1],[4,.5],[4,.5],[4,1],[2,1],[2,1],[4,1],[2,2],[7,2]];
  function regionLayer(region) {
    clearInterval(regT); regT = null;
    let t = now() + 1.5, i = 0;
    const sched = () => {
      while (t < now() + 3) {
        if (region === 'xmas') {
          const [st, len] = CAROL[i % CAROL.length], semi = [0, 2, 4, 5, 7, 9, 11, 12][st] || 0;
          gayageum(BASE * 2 * Math.pow(2, semi / 12), t, 0.16, bgmBus); if (i % 4 === 0) bangul(t, 0.03, bgmBus);
          t += len * 0.3; i++; if (i % CAROL.length === 0) t += 2.4;
        } else if (region === 'winter') { bangul(t, 0.035, bgmBus); t += 2.4 + Math.random() * 1.6; }
        else if (region === 'palace' || region === 'seoul') { bell(t, [392, 440, 523][i++ % 3], 0.05, 2.4, bgmBus); t += 6 + Math.random() * 4; }
        else if (region === 'market' || region === 'jeonju') { janggu('deok', t, 0.16, bgmBus); janggu('deok', t + 0.45, 0.12, bgmBus); janggu('kung', t + 0.9, 0.18, bgmBus); t += 1.8; }
        else if (region === 'busan' || region === 'jeju') { wave(t); t += 5 + Math.random() * 3; }
        else t += 10;
      }
    };
    sched(); regT = setInterval(sched, 1000);
  }
  function stopBgm() {
    clearInterval(regT); regT = null; clearInterval(S._layT); S._layT = null; S._lvl = 0; S._wantBgm = null;
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
    if (bgmSrc) { try { bgmSrc.src.stop(); } catch (e) {} bgmSrc = null; }
  }
  S.startBgm = startBgm; S.stopBgm = stopBgm; S.init = init;
  S.loadSamples = () => { init(); return loadSamples(); };
  S.hasSamples = () => Object.keys(buf).length;
  S.resume = () => { if (ctx && ctx.state === 'suspended' && ctx.resume) ctx.resume(); };
  return S;
})();
if (typeof module !== 'undefined') module.exports = SND;
