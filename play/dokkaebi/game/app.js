// 신작6 틀린그림 — 화면 전환·저장·한영 문구
const STR = {
  ko: { adGift: '🎁 아이템 받기', noti: '알림(저녁 8시 오늘의 그림)', moreGames: 'MG Commerce 다른 게임', g_rs: '로봇씨름 — 로봇 씨름 액션', g_dg: '동글분식 — 한식 머지 퍼즐', g_ck: '천기누설 — 사주 매치3 퍼즐', g_js: '정시 퇴근 — 칼퇴 서바이벌', g_fa: 'FUSION ACE — 비행기 슈팅', shuffle: '🎲 무작위 여행', gTitle: '도깨비 여행', gSub: 'Spot the Difference', guide: '두 그림에서 다른 곳 5개를 찾아 눌러요! 위·아래 어느 그림을 눌러도 돼요', hintAd: '무료 힌트를 다 썼어요 — 🔍 돋보기 아이템을 써 보세요', shop: '상점', restore: '구매 복원', goAdfree: '광고 없이 즐기기 →', owned: '보유 중', equip: '착용', equipped: '착용 중', preview: '미리보기', unavailable: '지금은 구매할 수 없습니다', dex: '도감', kkDex: '꼬마 도깨비', itemGet: '아이템 획득', itemLimit: '보스 판은 아이템 2개까지', charmOn: '방망이 부적! 오답 1번 무효', charmUsed: '부적이 막아 줬어요!', attend: '출석 선물', regionDone: '지역 완성! 아이템 선물', noItem: '아이템이 없어요 — 1개 받을까요?', adItem: '아이템 받기', adItemLeft: '오늘 남은 횟수', lens: '돋보기', glass: '모래시계', charm: '방망이 부적', start: '여행 시작', duo: '둘이 하기', daily: '오늘의 그림', album: '수집첩', settings: '설정', vs: '대결', coop: '협동',
        sinmyeong: '신명 타임 ×2', twistEnd: '끝난 줄 알았지? 나 찾아봐!', twistGot: '찾았다! 보너스!', twistMiss: '히히, 다음엔 찾아봐~', flipEv: '깨비가 뒤집었다!', howto: '위아래 그림에서 다른 곳 5군데를 눌러요! 첫 판은 시간 제한 없어요', night: '밤', bgm: '배경음', sfx: '효과음', lang: '언어', privacy: '개인정보 옵션',
        best: '최고', streak: '연속', days: '일', sec: '초', next: '다음', again: '한 번 더', map: '지도', p1: '왼쪽', p2: '오른쪽',
        win: '승리!', together: '함께 성공!', newCard: '새 카드!', locked: '앞 판을 먼저 깨요', nightOpen: '별 3개로 밤 모드 열림',
        timeup: '아깝다! 조금만 더~', cont: '+20초 더', sudden: '동점! 마지막 한 곳!', draw: '무승부', prankOff: '장난 끄기', credits: '만든 사람들', creditArt: '그림: 앰지커머스(로컬 AI 생성 후 직접 편집)', creditSound: '효과음: 앰지커머스 직접 합성', creditFont: '글꼴: 오픈 폰트 라이선스(OFL)', fever: '도깨비 뿔났다! ×2', liveNow: '지금 바뀌었다!', caught: '딱 걸렸다!', dbl: '쌍뚝딱!', tease: '헤헤, 어렵지?', ready: '준비~', go: '시작!', boom: '신명 최고조!', timeBonus: '남은 시간', bolt: '번개! +50', kkCaught: '앗, 들켰다!', kkGive: '졌다 졌어~ 다 돌려놓을게!', bonusPost: '숨은 꼬마 도깨비! 보너스 엽서', vib: '진동', tapFlip: '눌러서 펼치기', tfGuide: '바뀌는 곳을 눌러 막아요!', bossGuide: '숨은 깨비도 찾아요!', duoGuide: '폰을 가로로 눕히고 나란히 앉아요', noTime: '⏳ 시간 제한 없는 판 · 천천히 찾아요', quiet: '📳 진동·무음 모드라 소리를 껐어요 (설정에서 켤 수 있어요)', coopFail: '아쉽다! 다음엔 같이 다 찾자' },
  en: { adGift: '🎁 Get an item', noti: 'Notifications (8 PM daily picture)', moreGames: 'More games by MG Commerce', g_rs: 'Robo Ssireum — robot wrestling', g_dg: 'Donggeul Bunsik — food merge puzzle', g_ck: 'Cheonki — match 3 puzzle RPG', g_js: 'On-Time Departure — office survivor', g_fa: 'FUSION ACE — plane shooter', shuffle: '🎲 Random Trip', gTitle: 'Dokkaebi Trip', gSub: 'Spot the Difference', guide: 'Find the 5 differences between the two pictures and tap them — either picture works!', hintAd: 'Free hint used — try the 🔍 Magnifier item', shop: 'Shop', restore: 'Restore purchases', goAdfree: 'Play without ads →', owned: 'Owned', equip: 'Wear', equipped: 'Wearing', preview: 'Preview', unavailable: 'Not available right now', dex: 'Collection', kkDex: 'Little Kkaebi', itemGet: 'Got an item!', itemLimit: 'Boss levels: max 2 items', charmOn: 'Club charm! Next miss is free', charmUsed: 'The charm saved you!', attend: 'Daily gift', regionDone: 'Region complete! Item gift', noItem: 'No items — get one?', adItem: 'Get an item', adItemLeft: 'Left today', lens: 'Magnifier', glass: 'Hourglass', charm: 'Club Charm', start: 'Start Trip', duo: '2 Players', daily: 'Daily Picture', album: 'Album', settings: 'Settings', vs: 'Versus', coop: 'Co-op',
        sinmyeong: 'Fever ×2', twistEnd: 'Thought you were done? Find me!', twistGot: 'Found you! Bonus!', twistMiss: 'Hehe, next time~', flipEv: 'Kkaebi flipped the picture!', howto: 'Tap the 5 differences between the two pictures! No time limit on your first one', night: 'Night', bgm: 'Music', sfx: 'Sound', lang: 'Language', privacy: 'Privacy options',
        best: 'Best', streak: 'Streak', days: 'd', sec: 's', next: 'Next', again: 'Again', map: 'Map', p1: 'Left', p2: 'Right',
        win: 'wins!', together: 'Cleared together!', newCard: 'New card!', locked: 'Clear the previous one first', nightOpen: '3 stars unlock Night',
        timeup: "Time's up!", cont: '+20s more', sudden: 'Tie! One more spot!', draw: 'Draw', prankOff: 'Pranks off', credits: 'Credits', creditArt: 'Art: MG Commerce (local AI generation, hand-edited)', creditSound: 'Sound effects: synthesized by MG Commerce', creditFont: 'Fonts: SIL Open Font License', fever: 'Kkaebi is fuming! ×2', liveNow: 'It just changed!', caught: 'Caught you!', dbl: 'Double tap! +200', tease: 'Hehe, tricky?', ready: 'Ready~', go: 'Go!', boom: 'Fever MAX!', timeBonus: 'Time left', bolt: 'Lightning! +50', kkCaught: 'Oops, spotted!', kkGive: 'You got me~ fixing it all!', bonusPost: 'Hidden Kkaebi! Bonus postcard', vib: 'Vibration', tapFlip: 'Tap to reveal', tfGuide: 'Tap the spot as it changes!', bossGuide: 'Find hidden Kkaebi too!', duoGuide: 'Lay the phone sideways, sit side by side', noTime: '⏳ No time limit this round · take your time', quiet: '📳 Phone is on vibrate/silent, so sound is off (turn on in Settings)', coopFail: 'So close! Find them all together next time' },
};
const SAVE_KEY = 'sd6_save_v1';
const App = (() => {
  const $ = id => document.getElementById(id);
  const SAVE_DEF = () => ({ lang: null, stars: {}, night: {}, cards: [], seen: {}, daily: { best: {}, streak: 0, last: '' }, bgm: true, sfx: true, vib: true, noPrank: false, plays: 0,
    skin: 'base', items: { lens: 1, glass: 1, charm: 1 }, kkDex: {}, regionDone: {}, attend: '', adItems: { day: '', n: 0 }, starItem: 0, reviewAsked: 0, attStreak: 0 });
  const SAVE_KEYS = Object.keys(SAVE_DEF());   // 저장 화이트리스트: 이 키만 읽고 쓴다(누락·찌꺼기 방지)
  let save = SAVE_DEF();
  try { const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; for (const k of SAVE_KEYS) if (k in raw && raw[k] !== null && (save[k] === null || typeof raw[k] === typeof save[k])) save[k] = raw[k];
    save.items = Object.assign({ lens: 0, glass: 0, charm: 0 }, save.items); } catch (e) {}
  const persist = () => { try { const o = {}; for (const k of SAVE_KEYS) o[k] = save[k]; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); } catch (e) {} };
  const lang = () => save.lang || ((navigator.language || 'en').startsWith('ko') ? 'ko' : 'en');
  window.T = k => (STR[lang()] || STR.en)[k] || k;
  const nm = o => lang() === 'ko' ? o.ko : o.en;

  function show(id) {
    for (const s of document.querySelectorAll('.scr')) s.classList.add('hide');
    $(id).classList.remove('hide');
    if (id === 'map' || id === 'home') reviewMaybe();
  }
  // 별점 요청(Google Play 앱 내 리뷰): 별을 받은 판이 5개·15개가 된 뒤 지도/처음 화면에 올 때 한 번씩. 실제 표시 여부는 Google 이 정함
  function reviewMaybe() {
    try {
      const C = window.Capacitor, R = C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.InAppReview; if (!R) return;
      const won = Object.keys(save.stars || {}).filter(k => save.stars[k] > 0).length, step = save.reviewAsked || 0, need = [5, 15][step];
      if (need === undefined || won < need) return;
      save.reviewAsked = step + 1; persist();
      setTimeout(() => R.requestReview().catch(() => {}), 1200);
    } catch (e) {}
  }
  function i18n() {
    document.documentElement.lang = lang(); document.title = lang() === 'ko' ? '도깨비 여행 틀린그림' : 'Dokkaebi Trip — Spot the Difference';
    for (const el of document.querySelectorAll('[data-t]')) el.textContent = T(el.dataset.t);
  }

  // ---------- 타이틀 ----------
  function title() { i18n(); applySkin(); show('title'); }

  // ---------- 아이템 ----------
  const ITEM_ICON = { lens: '🔍', glass: '⏳', charm: '🪄' };
  function giveItem(k, n) { save.items[k] = (save.items[k] || 0) + n; persist(); updItemBar(); }
  function updItemBar() {
    for (const b of document.querySelectorAll('#items button')) { const n = save.items[b.dataset.it] || 0; b.querySelector('b').textContent = n; b.classList.toggle('zero', !n); }
  }
  function onItemBtn(k) {
    if (!(save.items[k] > 0)) return adItem(k);
    if (G.useItem(k)) { save.items[k]--; persist(); updItemBar(); }
  }
  const today = () => new Date().toISOString().slice(0, 10);
  function adItem(k) {   // 광고 보고 아이템 1개(하루 3번, 광고 없이 구매자는 광고 없이)
    if (save.adItems.day !== today()) save.adItems = { day: today(), n: 0 };
    if (save.adItems.n >= 3) return toast(T('adItemLeft') + ' 0');
    const st = G.state; if (st) st.paused = true;
    (window.ADS ? ADS.rewarded : f => f())(() => {
      save.adItems.n++; giveItem(k, 1); toast(T('itemGet') + ' ' + ITEM_ICON[k] + ' (' + T('adItemLeft') + ' ' + (3 - save.adItems.n) + ')');
      if (G.state) { G.state.paused = false; }
    });
  }
  function attendance() {   // 하루 1번 출석: 아이템 하나씩
    if (save.attend === today()) return;
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    save.attStreak = save.attend === y ? (save.attStreak || 0) + 1 : 1;   // 연속 출석(11/27)
    save.attend = today(); giveItem('lens', 1); giveItem('glass', 1); giveItem('charm', 1);
    const d = save.attStreak, big = d % 7 === 0, mid = !big && d % 3 === 0;
    if (big) { giveItem('lens', 2); giveItem('glass', 2); giveItem('charm', 2); }
    else if (mid) giveItem(['lens', 'glass', 'charm'][d % 3 === 0 ? (d / 3) % 3 : 0], 1);
    const ko = lang() === 'ko';
    setTimeout(() => toast(T('attend') + ' 🔍⏳🪄 +1 · ' + (ko ? '연속 ' + d + '일' : d + '-day streak') + (big ? (ko ? ' 🎁 7일 보너스 +2씩!' : ' 🎁 7-day bonus +2 each!') : mid ? (ko ? ' ✨ 3일 보너스 +1' : ' ✨ 3-day bonus +1') : '')), 600);
  }
  // ---------- 도감 ----------
  const KK_TYPES = [
    { id: 'kk_gat', ch: 1, ko: '갓 쓴 궁궐 도깨비', en: 'Palace Kkaebi' }, { id: 'kk_hanbok', ch: 2, ko: '한복 도깨비', en: 'Hanbok Kkaebi' },
    { id: 'kk_fisher', ch: 3, ko: '어부 도깨비', en: 'Fisher Kkaebi' }, { id: 'kk_haenyeo', ch: 4, ko: '해녀 도깨비', en: 'Diver Kkaebi' },
    { id: 'kk_scholar', ch: 5, ko: '천문 도깨비', en: 'Stargazer Kkaebi' }, { id: 'kk_snowman', ch: 6, ko: '눈사람 도깨비', en: 'Snowman Kkaebi' },
    { id: 'kk_santa', ch: 6, ko: '산타 도깨비', en: 'Santa Kkaebi', winterXmas: true },
  ];
  function kkTypeOf(lv) { const xs = KK_TYPES.filter(t => t.ch === lv.ch); return (xs.find(t => t.winterXmas && /xmas/.test(lv.scene)) || xs.find(t => !t.winterXmas) || null); }
  function checkCollector() { if (KK_TYPES.every(t => save.kkDex[t.id]) && !SHOP.owns('skin_collector')) { SHOP.grantFree('skin_collector'); toast(T('kkDex') + ' ★ 스킨 선물!'); } }
  function checkRegion(ch) {
    if (!ch || save.regionDone[ch]) return;
    const cs = DATA.cards.filter(c => c.ch === ch); if (!cs.length || !cs.every(c => save.cards.includes(c.id))) return;
    save.regionDone[ch] = true; giveItem('lens', 2); giveItem('glass', 2); giveItem('charm', 2);
    setTimeout(() => toast(T('regionDone') + ' 🔍⏳🪄 +2'), 3200);
  }

  // ---------- 상점 ----------
  function applySkin() {
    const sk = save.skin && SHOP.owns(save.skin) ? save.skin : 'base', src = SHOP.SKIN_IMG[sk] || SHOP.SKIN_IMG.base;
    for (const id of ['kkHero', 'kkCorner', 'stFace']) { const el = $(id); if (el && el.getAttribute('src') !== src) { el.style.display = ''; el.src = src; el.onerror = () => { el.onerror = null; el.src = id === 'kkHero' ? SHOP.SKIN_IMG.base : 'img/kkaebi_small.png'; }; } }
  }
  function shop(back) {
    shopBack = back || null;
    const box = $('shopList'); box.innerHTML = '';
    const skins = ['base'].concat(SHOP.ITEMS.filter(i => i.kind === 'skin').map(i => i.id), ['skin_gold', 'skin_collector'].filter(s => SHOP.owns(s)));
    for (const it of SHOP.ITEMS) {
      const has = it.kind === 'bundle' ? !!SHOP.own().support : it.kind === 'adfree' ? SHOP.hasAdFree() : SHOP.owns(it.id);
      const d = document.createElement('div'); d.className = 'sitem ' + it.kind + (has ? ' has' : '');
      d.innerHTML = '<img src="' + it.img + '" alt="" onerror="this.style.visibility=\'hidden\'"><div class="sinfo"><b>' + nm(it) + '</b><p>' + (lang() === 'ko' ? it.dko : it.den) + '</p></div>' +
        '<button class="sbuy">' + (has ? T('owned') : it.price) + '</button>';
      d.querySelector('.sbuy').onclick = () => { if (!has) SHOP.buy(it.id); };
      if (it.kind === 'skin') d.querySelector('img').onclick = () => previewSkin(it.id);
      box.appendChild(d);
    }
    // 스킨 착용 줄
    const row = document.createElement('div'); row.className = 'skinrow';
    for (const s of skins) {
      const ok = SHOP.owns(s), b = document.createElement('button');
      b.className = 'skin' + (ok ? '' : ' lock') + ((save.skin || 'base') === s ? ' on' : '');
      b.innerHTML = '<img src="' + SHOP.SKIN_IMG[s] + '" alt="" onerror="this.style.visibility=\'hidden\'"><small>' + ((save.skin || 'base') === s ? T('equipped') : ok ? T('equip') : T('preview')) + '</small>';
      b.onclick = () => { if (!ok) return previewSkin(s); save.skin = s; persist(); applySkin(); SND.card && SND.card(); shop(shopBack); };
      row.appendChild(b);
    }
    box.prepend(row);
    show('shop');
  }
  let shopBack = null;
  function previewSkin(s) {
    const src = SHOP.SKIN_IMG[s]; if (!src) return;
    const ov = document.createElement('div'); ov.className = 'skinprev';
    ov.innerHTML = '<img src="' + src + '" alt=""><b>' + (SHOP.item(s) ? nm(SHOP.item(s)) : '') + '</b>';
    ov.onclick = () => ov.remove(); document.body.appendChild(ov);
  }

  // ---------- 지도 ----------
  const unlocked = i => i === 0 || !!save.stars[DATA.levels[i - 1].key];
  function map() {
    const box = $('mapList'); box.innerHTML = '';
    let cur = null;
    DATA.levels.forEach((lv, i) => {
      if (lv.ch !== cur) {
        cur = lv.ch;
        const ch = DATA.chapters.find(c => c.id === lv.ch);
        const h = document.createElement('h3');
        h.textContent = ch ? nm(ch) : (lang() === 'ko' ? '연습' : 'Practice');
        if (ch) h.style.color = ch.color;
        box.appendChild(h);
      }
      const b = document.createElement('button');
      b.className = 'node ' + lv.mode + (unlocked(i) ? '' : ' lock');
      const s = save.stars[lv.key] || 0;
      b.innerHTML = '<b>' + (lv.mode === 'boss' ? '🔍' : lv.key.split('-')[1] || '✎') + '</b><span>' + '★'.repeat(s) + '</span>' +
        (s === 3 && lv.mode === 'normal' ? '<em class="moon' + (save.night[lv.key] ? ' on' : '') + '">☾</em>' : '');
      b.onclick = e => {
        if (!unlocked(i)) return toast(T('locked'));
        const night = e.target.classList.contains('moon');
        startLevel(i, { night });
      };
      box.appendChild(b);
    });
    show('map');
  }

  // ---------- 판 ----------
  let curIdx = 0, curOpts = {};
  async function startLevel(i, o = {}) {
    curIdx = i; curOpts = o;
    const lv = DATA.levels[i];
    const first = lv.ch && DATA.levels.findIndex(x => x.ch === lv.ch) === i && !save.seen['story' + lv.ch];
    if (i === 0 && !save.seen.story0) await story(0);
    if (first) await story(lv.ch);
    const meta = SCENES_META[lv.scene] || {};
    const region = o.night ? 'night' : ({ 3: 'busan', 4: 'jeju', 5: 'gyeongju', 6: 'gangwon', 7: 'busan' }[lv.ch] || 'seoul');
    show('play');
    const lim = limitFor(lv, !!o.night);
    if (lv.mode === 'transform') toast(T('tfGuide')); else if (lv.mode === 'boss') toast(T('bossGuide'));
    else if (i === 0 && !lim) toast(T('howto'), 5000);
    const nx = DATA.levels[i + 1], live = lv.mode === 'boss' || (!lv.tut && (!nx || nx.ch !== lv.ch));
    await G.play(lv, { mode: lv.mode, night: !!o.night, region, alive: meta.alive || 'lanterns', live,
      limit: lim, guide: !save.seen.guide1 && (save.seen.guide1 = 1, persist(), true), mirror: mirrorFor(lv, !!o.night), twist: twistFor(lv, o), onTimeout, last: lv.mode === 'boss', onDone: r => done(lv, r, o) });
  }

  // 제한 시간(11/08 난이도 조정): 판별 시간 DATA.limit(틀린 곳 크기로 계산, 시간 끝 약 20% 목표).
  // 처음 하는 첫 판은 시간 없음(튜토리얼 대신), 보스 +25초(숨은 깨비), 밤 모드 10% 빡빡하게, 변신 판 없음
  function limitFor(lv, night) {
    if (lv.tut || lv.mode === 'transform') return 0;
    const t = (DATA.limit && DATA.limit[lv.scene]) || 90;
    // 11/10(팀장님 「시간 없으면 재밌나?」): 연습 판 2개만 시간 없음. 1장 첫 판은 처음엔 넉넉하게(+30초)
    if (lv === DATA.levels.find(l => !l.tut) && !save.stars[lv.key] && !night) return t + 30;
    if (lv.mode === 'boss') return Math.min(120, t + 25);
    return night ? Math.round(t * 0.9 / 5) * 5 : t;
  }
  // 반전 이벤트: 보스=판 도중 뒤집기, 1-3 첫 「끝난 줄 알았지?」, 2-2 첫 뒤집기, 그 뒤 일반 판 20%/15%
  function twistFor(lv, o) {
    if (lv.tut || lv.mode === 'transform' || lv === DATA.levels[0]) return null;
    if (lv.mode === 'boss') return 'flip';
    if (lv.key === '1-3' && !save.seen.twEnd) { save.seen.twEnd = 1; return 'end'; }
    if (lv.key === '2-2' && !save.seen.twFlip) { save.seen.twFlip = 1; return 'flip'; }
    const r = Math.random();
    return r < 0.2 ? 'end' : r < 0.35 && !o.night ? 'flip' : null;
  }
  // 보스·밤은 그림을 좌우로 뒤집어 정답 위치가 달라지게(같은 그림 반복 방지). 글자 있는 그림 제외
  function mirrorFor(lv, night) {
    if ((DATA.noMirror || []).includes(lv.scene) || lv.tut) return false;
    return lv.mode === 'boss' || night || Math.random() < 0.5;   // 11/27: 보통 판도 할 때마다 반반 확률로 좌우 반전
  }
  function onTimeout(c) {
    $('btnCont').classList.toggle('hide', !c.canContinue);
    $('timeup').classList.remove('hide');
    $('btnCont').onclick = () => { $('timeup').classList.add('hide'); (window.ADS ? window.ADS.rewarded : f => f())(c.cont); };
    $('btnRetry').onclick = () => { $('timeup').classList.add('hide'); c.giveUp(); curOpts.daily ? daily() : startLevel(curIdx, curOpts); };
  }

  function done(lv, r, o) {
    save.plays++;
    const key = lv.key;
    if (r.stars >= 3 && !(save.stars[key] >= 3) && !o.night && !lv.tut) giveItem(['lens', 'glass', 'charm'][save.starItem++ % 3], 1);
    if (r.kkBonus && lv.ch) { const t = kkTypeOf(lv); if (t && !save.kkDex[t.id]) { save.kkDex[t.id] = true; setTimeout(() => toast(T('kkDex') + ' — ' + nm(t)), 2600); checkCollector(); } }
    if (o.night) save.night[key] = Math.max(save.night[key] || 0, r.stars);
    else save.stars[key] = Math.max(save.stars[key] || 0, r.stars);
    // 카드: 판을 처음 깰 때마다 그 장 카드 하나(보통 판 → 음식, 보스 → 엽서 + 음식). 장이 길어도 도감을 다 채울 수 있게
    let card = null;
    const first = !save.seen['clr' + key]; save.seen['clr' + key] = 1;
    const pool = DATA.cards.filter(c => c.ch === lv.ch && !save.cards.includes(c.id));
    if (lv.ch && first && !o.night && pool.length) {
      card = lv.mode === 'boss' ? (pool.find(c => c.type === 'post') || pool[0]) : (pool.find(c => c.type === 'food') || pool[0]);
      save.cards.push(card.id);
      if (lv.mode === 'boss') { const f = pool.find(c => c.type === 'food' && c !== card); if (f) save.cards.push(f.id); }
    }
    // 숨은 꼬마 도깨비를 찾으면 그 장 엽서를 보너스로(없으면 같은 장 음식 카드)
    if (r.kkBonus && lv.ch && !card) {
      const b = DATA.cards.filter(c => c.ch === lv.ch && !save.cards.includes(c.id));
      card = b.find(c => c.type === 'post') || b[0] || null;
      if (card) save.cards.push(card.id);
    }
    checkRegion(lv.ch);
    persist();
    showStars(r.stars);
    setTimeout(() => SND.fanfare && SND.fanfare(r.stars), 300 + r.stars * 380);
    countScore(r);
    $('resCard').innerHTML = card ? cardHTML(card, lv) : '';
    offerGift();
    show('result');
    if (card) setTimeout(() => flipCard(), 300 + r.stars * 380 + 300);
    // 11/08 마지막 보스를 처음 깨면 반전 결말을 보여 준 뒤 지도로
    const endNow = lv === DATA.levels[DATA.levels.length - 1] && !o.daily && !o.night && !save.seen.storyend;
    const thenEnd = f => () => endNow ? story('end').then(f) : f();
    $('btnNext').onclick = () => afterResult(thenEnd(() => {
      const nx = curIdx + 1;
      if (nx < DATA.levels.length && !o.daily) startLevel(nx); else map();
    }));
    $('btnAgain').onclick = () => afterResult(() => startLevel(curIdx, curOpts));
    $('btnMap').onclick = () => afterResult(thenEnd(map));
  }
  // 결과: 남은 시간이 점수로 「촤라락」
  let csT = 0;
  function countScore(r) {
    clearInterval(csT);
    const el = $('resScore'), bonus = r.timeBonus || 0, base = r.score - bonus;
    if (!bonus) { el.textContent = r.score; return; }
    el.innerHTML = base + '<small class="tb">' + T('timeBonus') + ' ' + r.timeLeft + 's</small>';
    let i = 0; const steps = Math.min(24, r.timeLeft), per = bonus / steps;
    setTimeout(() => {
      csT = setInterval(() => {
        i++; const v = Math.round(base + per * i), left = Math.max(0, r.timeLeft - Math.round(r.timeLeft * i / steps));
        el.innerHTML = v + '<small class="tb">' + T('timeBonus') + ' ' + left + 's</small>';
        SND.tick(i);
        if (i >= steps) { clearInterval(csT); el.innerHTML = r.score + '<small class="tb done">+' + bonus + '</small>'; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      }, 45);
    }, 350 + r.stars * 380);
  }

  // 결과: 별이 하나씩 박힘
  function showStars(n) {
    const box = $('stars'); box.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const sp = document.createElement('span'); sp.className = 'st' + (i < n ? ' on' : ''); sp.textContent = i < n ? '★' : '☆';
      sp.style.animationDelay = (0.3 + i * 0.38) + 's'; box.appendChild(sp);
      if (i < n) setTimeout(() => SND.prank('item'), 300 + i * 380);
    }
  }
  // 결과: 카드 뒷면 → 뒤집어 공개(그림 + 한 줄 소개)
  function cardHTML(card, lv) {
    const img = card.type === 'food' ? 'img/cards/' + card.id + '.webp' : 'levels/' + lv.scene + '/base.webp';
    return '<div class="flip" id="flip"><div class="fin"><div class="fback"><b>' + T('newCard') + '</b><small>' + T('tapFlip') + '</small></div>' +
      '<div class="ffront"><img src="' + img + '" alt=""><b>' + nm(card) + '</b><p>' + (lang() === 'ko' ? card.dko : card.den) + '</p></div></div></div>';
  }
  function flipCard() {
    const f = $('flip'); if (!f || f.classList.contains('open')) return;
    f.classList.add('open'); SND.card();
  }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#flip')) flipCard(); });

  // 전면 광고: 3판에 1번, 첫 3판·튜토리얼·2인 제외, 결과 화면에서 버튼을 누른 뒤에만
  /* 261117 — 첫 3판을 넘기기 전에 떠나는 사람이 많다. 두 번째 접속부터는 그 접속의 첫 결과에도 띄운다(광고 뒤 90초 안은 없음) */
  const ITL_KEY = 'dokkaebi.itl.v1';
  const itlSt = () => { try { return JSON.parse(localStorage.getItem(ITL_KEY)) || {}; } catch (e) { return {}; } };
  const itlSave = o => { try { localStorage.setItem(ITL_KEY, JSON.stringify(o)); } catch (e) {} };
  try { const o = itlSt(); o.launch = (o.launch | 0) + 1; itlSave(o); } catch (e) {}
  function afterResult(go) {
    const lv = DATA.levels[curIdx], it = itlSt();
    const every3 = save.plays > 3 && save.plays % 3 === 0;
    const firstOfLaunch = (it.launch | 0) >= 2 && (it.shownLaunch | 0) !== (it.launch | 0);
    if (window.ADS && !lv.tut && (every3 || firstOfLaunch) && !(it.last && Date.now() - it.last < 90 * 1000)) {
      it.shownLaunch = it.launch | 0; it.last = Date.now(); itlSave(it);
      window.ADS.interstitial(go);
    } else go();
  }
  /* 261117 수익 — 결과 화면 「광고 보고 아이템 받기」(하루 3번, 판 안 아이템 광고와 같은 횟수를 나눠 쓴다) */
  function offerGift() {
    const b = $('btnAdGift'); if (!b) return;
    if (save.adItems.day !== today()) save.adItems = { day: today(), n: 0 };
    const left = 3 - save.adItems.n;
    b.classList.toggle('hide', left <= 0);
    b.textContent = T('adGift') + ' (' + left + ')';
    b.onclick = () => { b.classList.add('hide'); const ks = ['lens', 'glass', 'charm']; adItem(ks[Math.floor(Math.random() * 3)]); };
  }

  // ---------- 이야기 ----------
  function story(ch) {
    return new Promise(res => {
      const lines = DATA.story[ch] || []; let i = 0;
      const box = $('story');
      const next = () => {
        if (i >= lines.length) { box.classList.add('hide'); save.seen['story' + ch] = 1; persist(); return res(); }
        const [ko1, ko2, en1, en2] = lines[i++];
        $('stWho').textContent = lang() === 'ko' ? ko1 : en1;
        $('stLine').textContent = lang() === 'ko' ? ko2 : en2;
        box.dataset.who = ko1 === '깨비' ? 'kk' : 'me';
        $('stFace').style.visibility = ko1 === '깨비' ? 'visible' : 'hidden';
      };
      box.onclick = next; $('stSkip').onclick = e => { e.stopPropagation(); i = lines.length; next(); };
      box.classList.remove('hide'); next();
    });
  }

  // ---------- 오늘의 그림 (서버 없음: 기기 안 기록만) ----------
  function daily() {
    const d = new Date(), key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const pool = DATA.levels.map((l, i) => i).filter(i => DATA.levels[i].mode === 'normal' && !DATA.levels[i].tut);
    const i = pool[h % pool.length];
    const yest = new Date(d - 864e5), yk = yest.getFullYear() + '-' + (yest.getMonth() + 1) + '-' + yest.getDate();
    curIdx = i; curOpts = { daily: true, night: h % 3 === 0 };
    const lv = DATA.levels[i], meta = SCENES_META[lv.scene] || {};
    show('play');
    G.play(lv, { mode: 'normal', night: curOpts.night, alive: meta.alive, limit: limitFor(lv, curOpts.night), mirror: mirrorFor(lv, curOpts.night), onTimeout, onDone: r => {
      if (save.daily.last !== key) { save.daily.streak = save.daily.last === yk ? save.daily.streak + 1 : 1; save.daily.last = key; }
      save.daily.best[key] = Math.max(save.daily.best[key] || 0, r.score);
      persist();
      $('stars').textContent = '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars);
      $('resScore').textContent = r.score;
      $('resCard').innerHTML = '<div class="newcard"><small>' + T('daily') + '</small><b>' + T('best') + ' ' + save.daily.best[key] +
        '</b><p>' + T('streak') + ' ' + save.daily.streak + T('days') + '</p></div>';
      offerGift();
      show('result');
      $('btnNext').onclick = $('btnMap').onclick = () => afterResult(title);
      $('btnAgain').onclick = () => afterResult(daily);
    } });
  }

  // ---------- 2인 ----------
  function duo(mode) {
    const pool = DATA.levels.map((l, i) => i).filter(i => DATA.levels[i].mode === 'normal' && !DATA.levels[i].tut);
    const i = pool[Math.floor(Math.random() * pool.length)];
    const lv = DATA.levels[i], meta = SCENES_META[lv.scene] || {};
    curIdx = i; curOpts = { duo: mode };
    show('play'); if (!matchMedia('(pointer: fine)').matches) toast(T('duoGuide'));   // PC(마우스)에선 폰 안내 생략
    // 11/10: 협동도 둘이 함께 쓰는 시간 120초(시간이 없으면 긴장이 없다)
    G.play(lv, { mode, alive: meta.alive, limit: mode === 'vs' ? 90 : 120, noPrank: !!save.noPrank, onDone: r => {
      $('stars').textContent = mode === 'vs' ? (r.winner === -1 ? T('draw') : (r.winner === 0 ? T('p1') : T('p2')) + ' ' + T('win')) : r.winner === -2 ? T('coopFail') : T('together');
      $('resScore').textContent = mode === 'vs' ? r.p[0] + ' : ' + r.p[1] : Math.round(r.sec) + T('sec');
      $('resCard').innerHTML = '';
      if (mode === 'vs') SND.win2p();
      $('btnAdGift').classList.add('hide');
      show('result');
      $('btnNext').onclick = $('btnAgain').onclick = () => duo(mode);
      $('btnMap').onclick = title;
    } });
  }

  // ---------- 수집첩 ----------
  let dexTab = 'cards';
  function album(tab) {
    if (tab) dexTab = tab;
    const box = $('albumList'); box.innerHTML = '';
    const tabs = document.createElement('div'); tabs.className = 'dextabs';
    tabs.innerHTML = '<button data-k="cards" class="' + (dexTab === 'cards' ? 'on' : '') + '">' + T('dex') + '</button><button data-k="kk" class="' + (dexTab === 'kk' ? 'on' : '') + '">' + T('kkDex') + '</button>';
    tabs.onclick = e => { const k = e.target.dataset && e.target.dataset.k; if (k) album(k); };
    box.appendChild(tabs);
    if (dexTab === 'kk') {
      const g = document.createElement('div'); g.className = 'dexgrid';
      for (const t of KK_TYPES) {
        const has = !!save.kkDex[t.id], d = document.createElement('div'); d.className = 'dcard kk' + (has ? '' : ' empty');
        d.innerHTML = '<img src="img/kkdex/' + t.id + '.png" alt="" onerror="this.style.visibility=\'hidden\'"><b>' + (has ? nm(t) : '?') + '</b>';
        g.appendChild(d);
      }
      box.appendChild(g);
      $('albumCount').textContent = KK_TYPES.filter(t => save.kkDex[t.id]).length + ' / ' + KK_TYPES.length;
      return show('album');
    }
    for (const ch of DATA.chapters) {
      const cs = DATA.cards.filter(c => c.ch === ch.id); if (!cs.length) continue;
      const sc = (DATA.scenes[ch.id] || [])[0];
      const h = document.createElement('h3'); h.className = 'dexch' + (save.regionDone[ch.id] ? ' gold' : '');
      h.textContent = nm(ch) + '  ' + cs.filter(c => save.cards.includes(c.id)).length + '/' + cs.length; box.appendChild(h);
      const g = document.createElement('div'); g.className = 'dexgrid';
      for (const c of cs) {
        const has = save.cards.includes(c.id), d = document.createElement('div');
        const img = c.type === 'food' ? 'img/cards/' + c.id + '.webp' : (sc ? 'levels/' + sc + '/base.webp' : '');
        d.className = 'dcard ' + c.type + (has ? '' : ' empty') + (has && save.regionDone[ch.id] && c.type === 'post' ? ' goldframe' : '');
        d.innerHTML = '<img src="' + img + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'"><b>' + (has ? nm(c) : '?') + '</b>';
        if (has) d.onclick = () => toast(lang() === 'ko' ? c.dko : c.den);
        g.appendChild(d);
      }
      box.appendChild(g);
    }
    $('albumCount').textContent = save.cards.length + ' / ' + DATA.cards.length;
    show('album');
  }


  // ---------- 설정 ----------
  function settings() {
    $('setBgm').checked = save.bgm; $('setSfx').checked = save.sfx;
    $('setLang').value = lang(); $('setPrank').checked = !!save.noPrank; $('setVib').checked = save.vib !== false;
    $('rowNoti').classList.toggle('hide', !CKN.available()); $('setNoti').checked = CKN.isOn();
    show('settings');
  }

  let toastT;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.remove('hide');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hide'), ms || 2200);
  }

  function bind() {
    $('btnStart').onclick = () => { const i = DATA.levels.findIndex(l => !save.stars[l.key]); i === 0 ? startLevel(0) : map(); };
    $('btnDuoVs').onclick = () => duo('vs');
    $('btnDuoCoop').onclick = () => duo('coop');
    $('btnDaily').onclick = daily;
    $('btnAlbum').onclick = () => album();
    $('btnSettings').onclick = settings;
    $('btnShop').onclick = () => shop();
    // 무작위 여행(11/27): 열린 판 중 하나를 무작위로(직전 판은 피함), 차이·반전도 매번 새로
    $('btnShuffle').onclick = () => {
      const open = DATA.levels.map((l, i) => i).filter(i => unlocked(i) && !DATA.levels[i].tut && i !== curIdx);
      if (!open.length) return startLevel(0);
      startLevel(open[Math.floor(Math.random() * open.length)], {});
    };
    $('btnRestore').onclick = () => SHOP.restore(true);
    for (const b of document.querySelectorAll('#items button')) b.addEventListener('pointerdown', e => { e.stopPropagation(); onItemBtn(b.dataset.it); });
    for (const b of document.querySelectorAll('.lnkAdfree')) b.onclick = () => { $('timeup').classList.add('hide'); G.quit && G.quit(); shop(); };
    for (const b of document.querySelectorAll('.btnHome')) b.onclick = title;
    $('btnBack').onclick = () => { G.quit(); curOpts.duo || curOpts.daily ? title() : map(); };
    // 11/08 실기: 휴대폰 뒤로가기 — 판 안=「‹」와 같음, 이야기·시간 끝 창=무시, 타이틀=앱 닫기, 나머지=타이틀
    try {
      const CA = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
      if (CA) CA.addListener('backButton', () => {
        const on = id => { const e = $(id); return e && !e.classList.contains('hide'); };
        if (on('story') || on('timeup')) return;
        if (on('play')) return $('btnBack').click();
        if (on('title')) return CA.exitApp();
        title();
      });
    } catch (e) {}
    // 설정에서 직접 켜고 끄면 휴대폰 진동·무음 모드보다 그 선택을 따른다(11/10)
    $('setBgm').onchange = e => { save.bgm = e.target.checked; quietOverride = true; applySound(); persist(); };
    $('setSfx').onchange = e => { save.sfx = e.target.checked; quietOverride = true; applySound(); persist(); };
    $('setLang').onchange = e => { save.lang = e.target.value; persist(); i18n(); };
    $('setPrank').onchange = e => { save.noPrank = e.target.checked; persist(); };
    $('setVib').onchange = e => { save.vib = e.target.checked; window.HAPTIC_ON = save.vib; persist(); };
    $('setNoti').onchange = () => CKN.toggle();
    $('btnCredits').onclick = () => show('credits');
    $('btnCreditsBack').onclick = settings;
    $('btnPrivacy').onclick = () => window.ADS && window.ADS.privacy && window.ADS.privacy();
    document.addEventListener('pointerdown', () => { SND.init(); SND.loadSamples(); applySound(); SND.resume && SND.resume(); }, { once: true });
  }
  // 11/10(팀장님 「진동 모드인데도 소리가 크게 난다」): 휴대폰이 진동·무음이면 소리 없이(진동만). 설정에서 직접 켜면 그대로 남.
  let phoneQuiet = false, quietOverride = false;
  function applySound() { const q = phoneQuiet && !quietOverride; SND.setBgm(save.bgm && !q); SND.setSfx(save.sfx && !q); }
  async function checkRinger() {
    try {
      const C = window.Capacitor; if (!C || !(C.isNativePlatform ? C.isNativePlatform() : true)) return;
      const R = (C.Plugins && C.Plugins.Ringer) || (C.registerPlugin && C.registerPlugin('Ringer')); if (!R || !R.getMode) return;
      const { mode } = await R.getMode(); const q = mode === 'silent' || mode === 'vibrate';
      if (q === phoneQuiet) return;
      phoneQuiet = q; if (!q) quietOverride = false; applySound();
      if (q && !quietOverride && (save.bgm || save.sfx)) toast(T('quiet'));
    } catch (e) {}
  }
  checkRinger();
  G.setToast(toast);
  window.HAPTIC_ON = save.vib !== false;
  SHOP.init({ toast, onChange: () => { applySkin(); updAdLinks(); if (!$('shop').classList.contains('hide')) shop(shopBack); } });
  function updAdLinks() { for (const b of document.querySelectorAll('.lnkAdfree')) b.classList.toggle('hide', SHOP.hasAdFree()); }
  updAdLinks(); updItemBar(); attendance();
  /* 261117 수익·잔존 — 배너는 처음·지도·결과 화면에서만(이야기가 떠 있으면 숨김), 알림은 첫 결과 화면에서 한 번 묻는다 */
  const vis = id => { const e = $(id); return !!e && !e.classList.contains('hide'); };
  CKB.setup({
    unit: '',   // dokkaebi_banner
    ensureInit: async A => { try { await A.initialize({ tagForChildDirectedTreatment: false }); return true; } catch (e) { return false; } },
    noAds: () => SHOP.hasAdFree(),
    want: () => (vis('title') || vis('map') || vis('result')) && !vis('story'),
    tick: () => CKN.tick(vis('result') && !vis('story')),
  });
  const NK = [['오늘의 그림이 도착했어요', '깨비가 새 그림에 장난을 쳐 놨어요. 다른 곳 5군데, 찾을 수 있나요?'], ['깨비의 장난 시간', '오늘도 그림 속에 숨겨 둔 장난이 있어요. 잠깐 찾아볼까요?'], ['출석 보상이 기다려요', '오늘 들르면 아이템 🔍⏳🪄 를 받아요.'], ['지도에서 다음 그림이 기다려요', '다음 여행지 그림을 펼쳐 볼까요?'], ['3분 틀린그림 휴식', '짧게 한 판, 눈 쉬며 머리 식히기 어때요?']];
  const NE = [["Today's picture is here", 'Kkaebi pranked a new picture. Can you spot all 5 differences?'], ['Prank time', 'Kkaebi hid more tricks today. Take a quick look?'], ['Daily reward waiting', 'Stop by today for free items 🔍⏳🪄.'], ['Your next picture awaits', 'Open the next destination on the map?'], ['A 3-minute break', 'One quick round to rest your eyes and mind.']];
  CKN.setup({
    key: 'dokkaebi.noti.v1', hour: 20, min: 0, accent: '#e0a43a', bg: '#3a2a1a', toast: m => toast(m),
    daily: (d, k) => { const a = (lang() === 'ko' ? NK : NE)[(k - 1) % 5]; return { title: a[0], body: a[1] }; },
    ask: () => lang() === 'ko'
      ? { title: '오늘의 그림을 알려드릴까요?', body: '매일 저녁 8시, 깨비가 장난친 새 그림 소식을 한 줄로 알려드려요.', yes: '알려주세요', no: '괜찮아요' }
      : { title: "Get today's picture?", body: "Every evening at 8 PM, one line when Kkaebi's new prank picture is ready.", yes: 'Yes, notify me', no: 'No thanks' },
    msg: () => lang() === 'ko'
      ? { on: '알림을 켰어요 — 저녁 8시에 만나요', off: '알림을 껐어요', denied: '휴대폰 설정에서 도깨비 여행 알림을 허용해 주세요' }
      : { on: 'Notifications on — see you at 8 PM', off: 'Notifications off', denied: 'Please allow notifications for this game in your phone settings' },
    onChange: on => { const c = $('setNoti'); if (c) c.checked = on; },
  });
  document.addEventListener('visibilitychange', () => {
    const st = G.state;
    if (document.hidden) { SND.pauseAll && SND.pauseAll(); if (st && !st.done && !st.paused) { st.paused = true; st._bgPaused = true; } }
    else { SND.resumeAll && SND.resumeAll(); if (st && st._bgPaused) { st._bgPaused = false; st.paused = false; } checkRinger(); }
  });
  bind();
  const q = new URLSearchParams(location.search);
  if (q.get('lv')) { show('play'); G.play({ scene: q.get('lv') }, { mode: q.get('mode') || 'normal', night: q.has('night'), onDone: r => console.log('done', r) }); }
  else title();
  return { map, startLevel, daily, duo, album, get save() { return save; } };
})();

