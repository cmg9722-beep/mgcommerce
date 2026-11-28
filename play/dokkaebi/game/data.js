// 신작6 틀린그림 — 장·판·카드·대사 데이터 (한/영)
const DATA = {
  chapters: [
    { id: 1, ko: '서울', en: 'Seoul', color: '#c8553d' },
    { id: 2, ko: '전주', en: 'Jeonju', color: '#d98f3e' },
    { id: 3, ko: '부산', en: 'Busan', color: '#3d7fc8' },
    { id: 4, ko: '제주', en: 'Jeju', color: '#e0892b' },
    { id: 5, ko: '경주', en: 'Gyeongju', color: '#8a6a3d' },
    { id: 6, ko: '겨울 여행', en: 'Winter Trip', color: '#5a8fb0' },
  ],
  // 장마다 6판: 장면 5개 + 보스(장의 첫 장면 재사용, 깨비 숨김). 변신 판은 3·5·7장 넷째 판.
  scenes: {
    1: ['s1_palace', 's1_gate', 's1_alley', 's1_pond', 's1_stonewall'],   // 11/27 QA: 첫 판은 후보가 가장 많은 궁궐(14개)
    2: ['s2_stream', 's2_maru', 's2_village', 's2_hanbok', 's2_restyard'],
    3: ['s3_harbor', 's3_lighthouse', 's3_beach', 's3_village'],
    4: ['s4_haenyeo', 's4_market', 's4_tangerine'],
    5: ['s5_village', 's5_cafestreet', 's5_tombpark', 's5_observatory'],
    6: ['w8_sunrise', 'w3_wintermarket', 'w6_xmascafe', 'w4_sled', 'w2_palacejang', 'w7_kimjang', 'w1_bukchon', 's6_snowvillage', 'w5_xmasstreet'],
  },

  transformCh: [3, 5],
  // 장 시작 대사(짧게: 한 12자·영 32자 안쪽)
  story: {
    0: [['깨비', '히히, 방망이 빌렸지!', 'Kkaebi', 'Hehe, I borrowed the club!'],
        ['깨비', '사진마다 장난칠 거야!', 'Kkaebi', "I'll prank every photo!"],
        ['나', '내가 다 되돌릴 거야!', 'Me', "I'll fix them all!"]],
    1: [['깨비', '궁궐이 너무 반듯해!', 'Kkaebi', 'The palace is too neat!']],
    2: [['깨비', '비빔밥은 섞어야 맛이지~', 'Kkaebi', 'Bibimbap needs mixing~']],
    3: [['깨비', '갈매기야, 숨바꼭질 하자!', 'Kkaebi', "Seagulls, let's play hide!"]],
    4: [['깨비', '귤 하나만 먹어도 되지?', 'Kkaebi', 'Just one tangerine, okay?']],
    5: [['깨비', '천 년 된 돌탑, 간지럽다!', 'Kkaebi', 'Old pagodas are ticklish!']],
    6: [['깨비', '눈사람 코를 바꿔 볼까?', 'Kkaebi', "Let's swap the snowman's nose!"]],
    7: [['깨비', '찜질방 계란 몰래 하나!', 'Kkaebi', 'One sauna egg for me!']],
    8: [['깨비', '미안… 나도 끼워 줄래?', 'Kkaebi', 'Sorry… can I join you?'],
        ['나', '그럼! 같이 먹자.', 'Me', "Of course! Let's eat."]],
    // 11/08 반전 결말: 내내 「장난꾸러기 깨비를 쫓는다」고 믿었는데, 사실 깨비가 나를 여행에 데려간 것
    end: [['깨비', '헉, 또 들켰다… 이게 마지막 사진이야.', 'Kkaebi', 'Eek, caught again… that was the last photo.'],
          ['나', '이제 장난 끝! 내가 다 되돌렸어.', 'Me', 'No more pranks! I fixed them all.'],
          ['깨비', '사실… 장난친 게 아니었어.', 'Kkaebi', "Actually… those weren't pranks."],
          ['깨비', '혼자 여행하기 싫었어. 바꿔 놓으면 네가 따라올 줄 알았지.', 'Kkaebi', "I didn't want to travel alone. I knew you'd follow if I changed things."],
          ['나', '…그럼 처음부터 우리 둘이 여행한 거였네!', 'Me', '…So we were traveling together all along!'],
          ['깨비', '히히, 다음 여행도 같이 갈래?', 'Kkaebi', 'Hehe, coming on the next trip too?']],
  },
  // 엽서(장마다 1) + 음식 카드(장마다 3). 한 줄 소개 한/영.
  cards: [
    { id: 'pc1', ch: 1, type: 'post', ko: '궁궐', en: 'Palace', dko: '처마 끝 단청이 꽃처럼 피는 곳', den: 'Painted eaves bloom like flowers.' },
    { id: 'f1a', ch: 1, type: 'food', ko: '떡볶이', en: 'Tteokbokki', dko: '매콤달콤 쫀득한 떡', den: 'Chewy rice cakes in sweet-spicy sauce.' },
    { id: 'f1b', ch: 1, type: 'food', ko: '빈대떡', en: 'Bindae-tteok', dko: '시장에서 지글지글 녹두전', den: 'Crispy mung bean pancake from the market.' },
    { id: 'f1c', ch: 1, type: 'food', ko: '약과', en: 'Yakgwa', dko: '꿀 머금은 전통 과자', den: 'Honey-soaked traditional cookie.' },
    { id: 'pc2', ch: 2, type: 'post', ko: '한옥마을', en: 'Hanok Village', dko: '기와지붕이 물결치는 마을', den: 'A sea of curved tile roofs.' },
    { id: 'f2a', ch: 2, type: 'food', ko: '비빔밥', en: 'Bibimbap', dko: '나물과 고추장을 쓱쓱', den: 'Rice bowl with colorful vegetables, mixed.' },
    { id: 'f2b', ch: 2, type: 'food', ko: '모둠전', en: 'Assorted Jeon', dko: '동그랑땡·호박전·동태전 한 접시', den: 'A platter of pan-fried savory pancakes.' },
    { id: 'f2c', ch: 2, type: 'food', ko: '한과', en: 'Hangwa', dko: '쌀과 꿀로 빚은 옛 과자', den: 'Old-style sweets of rice and honey.' },
    { id: 'pc3', ch: 3, type: 'post', ko: '바다 항구', en: 'Harbor', dko: '갈매기와 고깃배의 아침', den: 'Morning of gulls and fishing boats.' },
    { id: 'f3a', ch: 3, type: 'food', ko: '어묵', en: 'Eomuk', dko: '뜨끈한 국물 속 꼬치', den: 'Fish cake skewers in hot broth.' },
    { id: 'f3b', ch: 3, type: 'food', ko: '씨앗호떡', en: 'Seed Hotteok', dko: '씨앗 가득 달콤한 호떡', den: 'Sweet pancake stuffed with seeds.' },
    { id: 'f3c', ch: 3, type: 'food', ko: '밀면', en: 'Milmyeon', dko: '시원한 밀가루 냉면', den: 'Cold wheat noodles in chilled broth.' },
    { id: 'pc4', ch: 4, type: 'post', ko: '돌하르방', en: 'Dol Hareubang', dko: '섬을 지키는 돌 할아버지', den: 'Stone grandfathers guarding the island.' },
    { id: 'f4a', ch: 4, type: 'food', ko: '귤', en: 'Jeju Tangerine', dko: '겨울 햇살을 머금은 귤', den: 'Tangerines full of winter sun.' },
    { id: 'f4b', ch: 4, type: 'food', ko: '고기국수', en: 'Gogi Guksu', dko: '돼지고기 얹은 진한 국수', den: 'Rich noodle soup topped with pork.' },
    { id: 'f4c', ch: 4, type: 'food', ko: '오메기떡', en: 'Omegi-tteok', dko: '팥고물 묻힌 차조떡', den: 'Millet rice cake rolled in red bean.' },
    { id: 'pc5', ch: 5, type: 'post', ko: '첨성대', en: 'Cheomseongdae', dko: '별을 보던 천 년의 탑', den: 'A thousand-year-old star tower.' },
    { id: 'f5a', ch: 5, type: 'food', ko: '경주 팥빵', en: 'Red Bean Pastry', dko: '팥소 가득 동그란 빵', den: 'Round pastry filled with red bean.' },
    { id: 'f5b', ch: 5, type: 'food', ko: '한정식', en: 'Hanjeongsik', dko: '반찬이 한 상 가득', den: 'A full table of many small dishes.' },
    { id: 'f5c', ch: 5, type: 'food', ko: '쌈밥', en: 'Ssambap', dko: '채소에 싸 먹는 밥', den: 'Rice wrapped in fresh leaves.' },
    { id: 'pc6', ch: 6, type: 'post', ko: '설악 단풍', en: 'Autumn Peaks', dko: '붉게 물든 바위 산', den: 'Granite peaks in red autumn.' },
    { id: 'f6a', ch: 6, type: 'food', ko: '감자전', en: 'Gamja-jeon', dko: '바삭한 강원 감자전', den: 'Crispy potato pancake.' },
    { id: 'f6b', ch: 6, type: 'food', ko: '막국수', en: 'Makguksu', dko: '메밀로 만든 시원한 국수', den: 'Cool buckwheat noodles.' },
    { id: 'f6c', ch: 6, type: 'food', ko: '찐 옥수수', en: 'Steamed Corn', dko: '쫀득한 찰옥수수', den: 'Sticky sweet steamed corn.' },
    { id: 'f6d', ch: 6, type: 'food', ko: '붕어빵', en: 'Bungeoppang', dko: '팥이 꽉 찬 겨울 붕어빵', den: 'Fish-shaped pastry full of red bean.' },
    { id: 'f6e', ch: 6, type: 'food', ko: '호떡', en: 'Hotteok', dko: '꿀이 흐르는 달콤한 호떡', den: 'Sweet pancake with melted sugar.' },
    { id: 'f6f', ch: 6, type: 'food', ko: '군고구마', en: 'Roasted Sweet Potato', dko: '호호 불어 먹는 군고구마', den: 'Warm roasted sweet potato.' },
    { id: 'f6g', ch: 6, type: 'food', ko: '어묵', en: 'Eomuk', dko: '뜨끈한 국물의 어묵 꼬치', den: 'Fish cake skewers in hot broth.' },
    { id: 'f6h', ch: 6, type: 'food', ko: '팥죽', en: 'Patjuk', dko: '동지에 먹는 새알심 팥죽', den: 'Red bean porridge for the winter solstice.' },
  ],
};
// 난이도(11/08): 장 안 순서=쉬움→어려움, 판별 제한 시간(초), 보스=장에서 가장 어려운 그림을 좌우 반전
DATA.limit = {"s1_gate": 70, "s1_palace": 80, "s1_alley": 80, "s1_pond": 85, "s1_stonewall": 90, "s2_stream": 80, "s2_maru": 80, "s2_village": 80, "s2_hanbok": 85, "s2_restyard": 90, "s3_harbor": 75, "s3_lighthouse": 75, "s3_beach": 80, "s3_village": 80, "s4_haenyeo": 70, "s4_market": 75, "s4_tangerine": 75, "s5_village": 70, "s5_cafestreet": 75, "s5_tombpark": 75, "s5_observatory": 75, "w8_sunrise": 60, "w3_wintermarket": 60, "w6_xmascafe": 65, "w4_sled": 65, "w2_palacejang": 65, "w7_kimjang": 65, "w1_bukchon": 70, "s6_snowvillage": 70, "w5_xmasstreet": 70};
DATA.bossScene = {"1": "s1_stonewall", "2": "s2_restyard", "3": "s3_beach", "4": "s4_tangerine", "5": "s5_tombpark", "6": "w5_xmasstreet"};
DATA.noMirror = ['s1_alley'];   // 간판 글자가 있어 반전 금지
// 판 목록 펼치기: 장마다 [일반 4, (변신 또는 일반) 1, 보스 1]
DATA.levels = [];
DATA.levels.push({ key: 'tut1', ch: 0, scene: 'tut1', mode: 'normal', tut: true });
DATA.levels.push({ key: 'tut2', ch: 0, scene: 'tut2', mode: 'normal', tut: true });
for (const c of DATA.chapters) {
  const sc = DATA.scenes[c.id];
  sc.forEach((s, i) => DATA.levels.push({ key: c.id + '-' + (i + 1), ch: c.id, scene: s,
    mode: i === 3 && DATA.transformCh.includes(c.id) ? 'transform' : 'normal' }));
  DATA.levels.push({ key: c.id + '-boss', ch: c.id, scene: DATA.bossScene[c.id] || sc[0], mode: 'boss' });
}

// 그림이 준비된 판만 남긴다(시험판·제작 중)
if (typeof LEVELS_READY !== 'undefined') DATA.levels = DATA.levels.filter(l => LEVELS_READY.includes(l.scene));
