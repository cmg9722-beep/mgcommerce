/* 옆모습 로봇 — 몸통 그림(AI) + 코드로 그리는 팔다리.
   그림 한 장을 흔드는 대신 관절이 있는 팔다리가 실제로 움직인다:
   손은 상대 샅바를 잡고, 밀 때 팔이 뻗고, 발은 모래를 딛고 밀리면 끌려가며, 버틸 때 무릎을 굽힌다.
   몸통 그림은 art/side/<id>.webp (오른쪽을 봄, 팔다리 없음). 없으면 예전 정면 그림으로 그린다. */

/* 로봇별 몸통 기준점(몸통 그림 크기 비율): 어깨, 허리(샅바), 엉덩이 간격, 팔·다리 길이(몸통 높이 비율) */
const SIDE_DEF = { sh: [0.60, 0.55], waist: 0.80, hip: 0.22, arm: 0.42, leg: 0.30, limb: 0.085, cut: 0 };
/* cut: 몸통 그림 아래에서 잘라 낼 비율(그림에 그려진 짧은 다리·받침을 감추고 코드 다리를 붙인다) */
const SIDE = {
  // 11/02 새 로봇: 그림 아래에 그려진 다리·받침은 cut 으로 잘라 내고 팔다리를 따로 붙인다
  jige: { cut: 0.08 }, jeolgu: { cut: 0.1 }, dadeum: { cut: 0.04 }, gamasot: { cut: 0.12, waist: 0.82 }, maetdol: { cut: 0.08 }, jangdok: { cut: 0.05, waist: 0.84 },
  hoe: { cut: 0.3, waist: 0.82 }, mulle: { cut: 0.06 }, notdae: { cut: 0.34, waist: 0.8 }, haetae: { cut: 0.2, waist: 0.78 }, geobuk: { cut: 0.2, waist: 0.8 }, yeot: { cut: 0.3, waist: 0.8 },
  kkang:   { sh: [0.62, 0.50], waist: 0.74 },
  nureong: { sh: [0.62, 0.58], waist: 0.80 },
  bawi:    { sh: [0.66, 0.50], waist: 0.80, hip: 0.26, leg: 0.26 },
  beongae: { sh: [0.62, 0.86], waist: 0.92, cut: 0.42, arm: 0.52, leg: 0.45, hip: 0.14 },
  sot:     { sh: [0.66, 0.55], waist: 0.80, cut: 0.08, hip: 0.26, leg: 0.26 },
  jebi:    { sh: [0.62, 0.52], waist: 0.80, cut: 0.07, hip: 0.18, arm: 0.36 },
  hwangso: { sh: [0.64, 0.55], waist: 0.80, cut: 0.07, hip: 0.26, leg: 0.24, limb: 0.09 },
  kettle:  { sh: [0.60, 0.58], waist: 0.84, cut: 0.06 },
  can:     { sh: [0.58, 0.62], waist: 0.84 },
  mailbox: { sh: [0.62, 0.52], waist: 0.78, arm: 0.38 },
  lunch:   { sh: [0.62, 0.55], waist: 0.80, cut: 0.06 },
  pot:     { sh: [0.62, 0.60], waist: 0.82, cut: 0.05 },
  radio:   { sh: [0.62, 0.62], waist: 0.84, cut: 0.05 },
  toaster: { sh: [0.62, 0.62], waist: 0.84, cut: 0.06 },
  phone:   { sh: [0.62, 0.60], waist: 0.84 },
  jang:    { sh: [0.62, 0.60], waist: 0.82, cut: 0.17 },
  kkachi:  { sh: [0.56, 0.62], waist: 0.86, cut: 0.28, hip: 0.14, arm: 0.4 },
  paeng:   { sh: [0.62, 0.55], waist: 0.80 },
  horong:  { sh: [0.62, 0.62], waist: 0.84, cut: 0.06 },
  hahoe:   { sh: [0.62, 0.62], waist: 0.82, cut: 0.05 },
  dal:     { sh: [0.62, 0.62], waist: 0.84, cut: 0.06 },
};
for (const k in SIDE) SIDE[k] = { ...SIDE_DEF, ...SIDE[k] };
const LIMB_COL = { metal: "#b9c4cf", dark: "#56606e", hi: "#eef3f8" };

function sideSprite(id, hue) {
  const im = IMG["s_" + id]; if (!im) return null;
  hue = ((hue || 0) % 360 + 360) % 360;
  if (!hue) return im;
  const key = "s_" + id + "_" + hue;
  if (TINT_CACHE[key]) return TINT_CACHE[key];
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d"); x.filter = `hue-rotate(${hue}deg) saturate(1.05)`; x.drawImage(im, 0, 0);
  return (TINT_CACHE[key] = c);
}
/* 손·발 색: 몸통 아래쪽 평균색(색칠하면 같이 바뀐다) */
const ACCENT = {};
function accentOf(id, hue) {
  const key = id + "_" + (hue || 0);
  if (ACCENT[key]) return ACCENT[key];
  const s = sideSprite(id, hue); if (!s) return "#8fd0c0";
  const c = document.createElement("canvas"); c.width = c.height = 16;
  const x = c.getContext("2d"); x.drawImage(s, 0, s.height * 0.35, s.width, s.height * 0.45, 0, 0, 16, 16);
  const d = x.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  if (!n) return "#8fd0c0";
  return (ACCENT[key] = `rgb(${r / n | 0},${g / n | 0},${b / n | 0})`);
}

/* 눈 위치(몸통 그림 원본 비율: 가로 u, 세로 v, 반지름 r=그림 폭 비율) — 눈꺼풀을 덮어 깜빡이고 표정을 짓는다 */
const EYES = {
  kkang: [0.83, 0.40, 0.16], nureong: [0.73, 0.37, 0.10], bawi: [0.73, 0.33, 0.11], beongae: [0.88, 0.18, 0.10],
  sot: [0.69, 0.38, 0.10], jebi: [0.80, 0.31, 0.12], hwangso: [0.71, 0.33, 0.07], kettle: [0.78, 0.36, 0.12],
  can: [0.63, 0.22, 0.10], mailbox: [0.82, 0.23, 0.14], lunch: [0.74, 0.27, 0.13], pot: [0.72, 0.42, 0.14],
  radio: [0.85, 0.36, 0.13], toaster: [0.82, 0.42, 0.13], phone: [0.83, 0.33, 0.12], jang: [0.89, 0.28, 0.07],
  kkachi: [0.79, 0.16, 0.12], paeng: [0.74, 0.43, 0.11], horong: [0.75, 0.47, 0.11], dal: [0.72, 0.48, 0.10],
};
const LID_COL = { kkachi: "rgb(28,30,36)", dal: "rgb(238,238,234)", hwangso: "rgb(236,150,40)" };   // 자동으로 잘 안 잡히는 것만 손으로
function lidColor(id, spr) {
  if (LID_COL[id]) return LID_COL[id];
  const E = EYES[id]; if (!E) return null;
  const c = document.createElement("canvas"), w = 120, h = Math.round(120 * spr.height / spr.width);
  c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(spr, 0, 0, w, h);
  // 눈 둘레 바깥(1.4~1.9배)의 몸 색을 모은다 — 흰자 테두리·검은 선은 빼고 가운데값
  const cx = E[0] * w, cy = E[1] * h, px = [];
  for (const k of [1.4, 1.65, 1.9]) for (let a = 0; a < 6.28; a += 0.3) {
    const qx = Math.round(cx + Math.cos(a) * E[2] * w * k), qy = Math.round(cy + Math.sin(a) * E[2] * w * k);
    if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
    const d = x.getImageData(qx, qy, 1, 1).data; if (d[3] < 220) continue;
    const mx = Math.max(d[0], d[1], d[2]), mn = Math.min(d[0], d[1], d[2]);
    if (mx < 45) continue;                              // 검은 선
    px.push([d[0], d[1], d[2], mx - mn]);
  }
  if (!px.length) return (LID_COL[id] = "#888");
  const sat = px.filter(p => p[3] > 25), use = sat.length >= 4 ? sat : px;   // 색 있는 몸을 우선(흰 몸이면 그대로)
  const med = i => use.map(p => p[i]).sort((a, b) => a - b)[use.length >> 1];
  return (LID_COL[id] = `rgb(${med(0)},${med(1)},${med(2)})`);
}
/* 눈꺼풀: lid 0(뜸)~1(감음). squint 는 아래에서도 올라오는 찡그림 */
function drawLid(x, id, spr, sh0, bw, bh, bend, bulge, lid, squint) {
  const E = EYES[id]; if (!E || (lid <= 0.02 && squint <= 0.02)) return;
  const keep = sh0 / spr.height, v = E[1] / keep;
  if (v > 1) return;
  const ws = 1 + bulge * Math.sin(v * Math.PI), off = bend * (1 - v) * (1 - v);
  const ex = (E[0] - 0.5) * bw * ws + off, ey = -bh + v * bh, r = E[2] * bw * 1.08;
  const col = lidColor(id, spr) || "#888";
  x.save(); x.beginPath(); x.ellipse(ex, ey, r, r * 1.05, 0, 0, 7); x.clip();
  x.fillStyle = col;
  const top = ey - r * 1.05, hgt = r * 2.1 * lid;
  if (lid > 0.02) { x.fillRect(ex - r, top, r * 2, hgt); }
  if (squint > 0.02) { x.fillRect(ex - r, ey + r * 1.05 - r * 2.1 * squint, r * 2, r * 2.1 * squint); }
  // 눈꺼풀 그림자·속눈썹 선
  x.strokeStyle = "rgba(30,25,35,.75)"; x.lineWidth = Math.max(2, r * 0.12);
  if (lid > 0.02) { x.beginPath(); x.ellipse(ex, top + hgt, r * 0.98, r * 0.18, 0, 0, Math.PI); x.stroke(); }
  if (squint > 0.02) { const by = ey + r * 1.05 - r * 2.1 * squint; x.beginPath(); x.ellipse(ex, by, r * 0.9, r * 0.14, 0, Math.PI, 0); x.stroke(); }
  x.restore();
}
/* 몸통을 가로 띠 여러 장으로 나눠 그린다 — 위쪽일수록 bend 만큼 밀려서 허리가 활처럼 휘고,
   bulge 만큼 가운데가 불룩해진다(숨쉬기·부딪힘). 통그림이 통째로 기우는 느낌을 없앤다 */
function drawBent(x, spr, sh0, bw, bh, bend, bulge) {
  const N = 14;
  for (let i = 0; i < N; i++) {
    const v0 = i / N, v = (i + 0.5) / N;
    const off = bend * (1 - v) * (1 - v), ws = 1 + bulge * Math.sin(v * Math.PI);
    x.drawImage(spr, 0, sh0 * v0, spr.width, sh0 / N + 1, -bw * ws / 2 + off, -bh + bh * v0, bw * ws, bh / N + 1.2);
  }
}
/* 두 마디 관절 풀기: 시작점 a, 끝 목표 t, 길이 l1·l2, bend=+1/-1 (무릎·팔꿈치가 꺾이는 쪽) */
function ik2(ax, ay, tx, ty, l1, l2, bend) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy);
  const max = (l1 + l2) * 0.999;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; }
  const a = Math.atan2(dy, dx);
  const cos = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d || 1), -1, 1);
  const a1 = a + bend * Math.acos(cos);
  const jx = ax + Math.cos(a1) * l1, jy = ay + Math.sin(a1) * l1;
  return { jx, jy, ex: ax + dx, ey: ay + dy };
}
/* 팔다리 한 마디: 양철 장난감처럼 주름(고리) 있는 금속관 */
function seg(x, ax, ay, bx, by, w, far) {
  x.lineCap = "round";
  x.strokeStyle = LIMB_COL.dark; x.lineWidth = w + 5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  x.strokeStyle = far ? "#98a3ae" : LIMB_COL.metal; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  const len = Math.hypot(bx - ax, by - ay), nx = (bx - ax) / (len || 1), ny = (by - ay) / (len || 1);
  // 위쪽 빛
  x.strokeStyle = far ? "rgba(255,255,255,.25)" : LIMB_COL.hi; x.lineWidth = w * 0.22;
  x.beginPath(); x.moveTo(ax - ny * w * 0.22, ay + nx * w * 0.22); x.lineTo(bx - ny * w * 0.22, by + nx * w * 0.22); x.stroke();
  // 주름 고리
  x.strokeStyle = "rgba(60,70,85,.45)"; x.lineWidth = 2;
  for (let s = w * 0.9; s < len - w * 0.6; s += w * 0.55) {
    const cx = ax + nx * s, cy = ay + ny * s;
    x.beginPath(); x.moveTo(cx - ny * w * 0.48, cy + nx * w * 0.48); x.lineTo(cx + ny * w * 0.48, cy - nx * w * 0.48); x.stroke();
  }
}
function joint(x, px, py, r, col) {
  x.fillStyle = col || LIMB_COL.metal; x.strokeStyle = LIMB_COL.dark; x.lineWidth = 3;
  x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.stroke();
}
function mitten(x, px, py, r, ang, col, far) {
  x.save(); x.translate(px, py); x.rotate(ang);
  x.fillStyle = col; x.strokeStyle = LIMB_COL.dark; x.lineWidth = 3;
  x.beginPath(); x.ellipse(r * 0.3, 0, r * 1.05, r * 0.9, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.ellipse(r * 0.1, -r * 0.8, r * 0.38, r * 0.3, -0.5, 0, 7); x.fill(); x.stroke();   // 엄지
  x.fillStyle = far ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.35)"; x.beginPath(); x.ellipse(r * 0.1, -r * 0.25, r * 0.45, r * 0.25, 0, 0, 7); x.fill();
  x.restore();
}
function footShoe(x, px, py, r, face, col, far) {
  x.save(); x.translate(px, py); x.scale(face, 1);
  x.fillStyle = col; x.strokeStyle = LIMB_COL.dark; x.lineWidth = 3;
  x.beginPath(); x.moveTo(-r * 0.9, 0); x.quadraticCurveTo(-r, -r * 1.1, 0, -r * 1.05); x.quadraticCurveTo(r * 1.5, -r * 0.9, r * 1.55, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = far ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.3)"; x.beginPath(); x.ellipse(0, -r * 0.7, r * 0.6, r * 0.2, 0, 0, 7); x.fill();
  x.restore();
}


/* ═════ 로봇마다 다른 팔다리 ═════
   몸통에 맞춘 재질(관·용수철·네모 마디·나무 막대·옷소매·새 다리)과 손(벙어리장갑·공·발굽·날개·집게·북채)·발(장화·공·발굽·새발·바퀴·흡착판·받침·못·고무신·넓적발·운동화).
   색은 몸통 색에 맞추고, 꾸미기에서 몸을 색칠하면 같이 돈다. */
const LIMBS = {
  jige: { arm: ["smooth", "#b9824a"], leg: ["smooth", "#a97440"], hand: ["mitten", "#d9a46a"], foot: ["boot", "#6e4a2a"] },
  jeolgu: { arm: ["smooth", "#c08a55"], leg: ["smooth", "#ae7a48"], hand: ["ball", "#d8a26c"], foot: ["ball", "#7a5030"] },
  dadeum: { arm: ["smooth", "#d4a868"], leg: ["smooth", "#c2965a"], hand: ["mitten", "#e6c088"], foot: ["paddle", "#8a6236"] },
  gamasot: { arm: ["tube", "#3a3a40"], leg: ["tube", "#2e2e34"], hand: ["mitten", "#55555e"], foot: ["boot", "#222228"] },
  maetdol: { arm: ["tube", "#a9adb2"], leg: ["tube", "#9a9ea4"], hand: ["ball", "#c2c6cb"], foot: ["ball", "#7d8288"] },
  jangdok: { arm: ["smooth", "#9c5a2e"], leg: ["smooth", "#8a4e28"], hand: ["mitten", "#b9703c"], foot: ["boot", "#5e3418"] },
  hoe: { arm: ["tube", "#b8c2cc"], leg: ["smooth", "#a8794a"], hand: ["claw", "#c9d1d9"], foot: ["boot", "#6c7480"] },
  mulle: { arm: ["spring", "#b9824a"], leg: ["smooth", "#a97440"], hand: ["mitten", "#d9a46a"], foot: ["wheel", "#7a5030"] },
  notdae: { arm: ["tube", "#d9a83a"], leg: ["tube", "#c9962c"], hand: ["ball", "#f0c860"], foot: ["boot", "#9a7020"] },
  haetae: { arm: ["tube", "#7f878e"], leg: ["tube", "#6f777e"], hand: ["claw", "#9aa2a8"], foot: ["paddle", "#5a6066"] },
  yeot: { arm: ["tube", "#c9d1d9"], leg: ["tube", "#b4bdc6"], hand: ["claw", "#e1e6eb"], foot: ["boot", "#7d8792"] },
  geobuk: { arm: ["smooth", "#5fae84"], leg: ["smooth", "#4f9e74"], hand: ["mitten", "#79c79c"], foot: ["paddle", "#3e7a5a"] },
  kkang:   { arm: ["spring", "#8fd6c0"], leg: ["spring", "#8fd6c0"], hand: ["mitten", "#a6e3d0"], foot: ["boot", "#5f6b78"] },
  nureong: { arm: ["tube", "#c9a227"], leg: ["tube", "#c9a227"], hand: ["mitten", "#e2b833"], foot: ["ball", "#8a6d1f"] },
  bawi:    { arm: ["block", "#7d8c9c"], leg: ["block", "#6d7b8a"], hand: ["mitten", "#8796a6"], foot: ["paddle", "#556270"], thick: 1.35 },
  beongae: { arm: ["smooth", "#e2382f"], leg: ["smooth", "#e2382f"], hand: ["claw", "#c9302a"], foot: ["disc", "#c22a22"], thick: 0.72 },
  sot:     { arm: ["smooth", "#a65a2a"], leg: ["smooth", "#94501f"], hand: ["ball", "#b8663a"], foot: ["ball", "#7a3f1c"], thick: 1.3, legLen: 0.8 },
  jebi:    { arm: ["smooth", "#24345c"], leg: ["smooth", "#24345c"], hand: ["mitten", "#5fc8e8"], foot: ["boot", "#1a2440"], thick: 0.8 },
  hwangso: { arm: ["smooth", "#e0922a"], leg: ["smooth", "#d4851f"], hand: ["hoof", "#4a3020"], foot: ["hoof", "#4a3020"], thick: 1.45 },
  kettle:  { arm: ["smooth", "#a9dbe8"], leg: ["smooth", "#9ccfdc"], hand: ["mitten", "#bfe6f0"], foot: ["ball", "#86bfcf"] },
  can:     { arm: ["spring", "#f08a2a"], leg: ["smooth", "#e07a1e"], hand: ["ball", "#f5a04a"], foot: ["boot", "#b85f12"] },
  mailbox: { arm: ["tube", "#d93030"], leg: ["tube", "#c42828"], hand: ["mitten", "#e44848"], foot: ["boot", "#8f1a1a"] },
  lunch:   { arm: ["block", "#e6c21f"], leg: ["block", "#d6b21a"], hand: ["mitten", "#f0d23a"], foot: ["wheel", "#3e3e44"] },
  pot:     { arm: ["smooth", "#f2b6c8"], leg: ["smooth", "#eba7bc"], hand: ["ball", "#f7c9d6"], foot: ["cup", "#e88aa6"] },
  radio:   { arm: ["spring", "#2bb3b0"], leg: ["tube", "#2aa3a0"], hand: ["claw", "#8a8d96"], foot: ["paddle", "#6c6f7a"] },
  toaster: { arm: ["tube", "#b7a3e6"], leg: ["tube", "#a993dc"], hand: ["mitten", "#c7b5ef"], foot: ["paddle", "#8b75c9"] },
  phone:   { arm: ["spring", "#9aa33a"], leg: ["spring", "#8a9330"], hand: ["mitten", "#a7b03f"], foot: ["ball", "#6f7428"] },
  jang:    { arm: ["stick", "#c08a4a"], leg: ["smooth", "#3f6fc9"], hand: ["stickball", "#f2e2c0"], foot: ["sneaker", "#d9422f"] },
  kkachi:  { arm: ["bird", "#202228"], leg: ["bird", "#2a2c33"], hand: ["wing", "#1d1f26"], foot: ["bird", "#2a2c33"], thick: 0.9 },
  paeng:   { arm: ["stick", "#c58b4a"], leg: ["stick", "#b47a3c"], hand: ["ball", "#e04030"], foot: ["peg", "#8a5a2a"] },
  horong:  { arm: ["smooth", "#c99a3a"], leg: ["tube", "#b88a2e"], hand: ["mitten", "#d8a94a"], foot: ["ball", "#a77a22"] },
  hahoe:   { arm: ["sleeve", "#d63b30"], leg: ["sleeve", "#f2ece0"], hand: ["ball", "#e8c49a"], foot: ["gomusin", "#f7f6f0"], thick: 1.1 },
  dal:     { arm: ["smooth", "#eceae4"], leg: ["smooth", "#e2e0da"], hand: ["ball", "#f4f2ec"], foot: ["ball", "#d6d4ce"] },
};
const LIMB_DEF = { arm: ["tube", "#b9c4cf"], leg: ["tube", "#b9c4cf"], hand: ["mitten", "#b9c4cf"], foot: ["boot", "#5f6b78"] };
/* 색 돌리기(꾸미기 색칠과 같은 색상 회전) */
const HUE_CACHE = {};
function tint(hex, hue, k = 0) {
  const key = hex + hue + "_" + k; if (HUE_CACHE[key]) return HUE_CACHE[key];
  let r, g, b;
  if (hex[0] === "#") { r = parseInt(hex.slice(1, 3), 16) / 255; g = parseInt(hex.slice(3, 5), 16) / 255; b = parseInt(hex.slice(5, 7), 16) / 255; }
  else { const m = hex.match(/\d+/g) || [128, 128, 128]; r = m[0] / 255; g = m[1] / 255; b = m[2] / 255; }   // "rgb(r,g,b)" 도 받는다
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  h = (h + (hue || 0) / 360) % 1; l = Math.max(0, Math.min(1, l * (1 + k)));
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const out = s === 0 ? [l, l, l] : [f(p, q, h + 1 / 3), f(p, q, h), f(p, q, h - 1 / 3)];
  return (HUE_CACHE[key] = "rgb(" + out.map(v => Math.round(v * 255)).join(",") + ")");
}
const OUTL = "rgba(45,40,50,.85)";
/* 팔·다리 한 마디 */
function limbSeg(x, st, ax, ay, bx, by, w, col, far) {
  const len = Math.hypot(bx - ax, by - ay) || 1, nx = (bx - ax) / len, ny = (by - ay) / len, px = -ny, py = nx;
  const c = far ? tint(col, 0, -0.18) : col, hi = tint(col, 0, 0.35);
  x.lineCap = "round";
  if (st === "bird") w *= 0.42;
  if (st === "stick") w *= 0.7;
  if (st === "block") {
    const hw = w * 0.62;
    x.fillStyle = c; x.strokeStyle = OUTL; x.lineWidth = 3;
    x.beginPath(); x.moveTo(ax + px * hw, ay + py * hw); x.lineTo(bx + px * hw, by + py * hw); x.lineTo(bx - px * hw, by - py * hw); x.lineTo(ax - px * hw, ay - py * hw); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = far ? "rgba(255,255,255,.12)" : "rgba(255,255,255,.3)";
    x.beginPath(); x.moveTo(ax + px * hw * 0.9, ay + py * hw * 0.9); x.lineTo(bx + px * hw * 0.9, by + py * hw * 0.9); x.lineTo(bx + px * hw * 0.4, by + py * hw * 0.4); x.lineTo(ax + px * hw * 0.4, ay + py * hw * 0.4); x.fill();
    return;
  }
  if (st === "sleeve") {                                   // 천 소매: 시작이 넓고 끝이 좁음, 주름
    const w0 = w * 0.75, w1 = w * 0.55;
    x.fillStyle = c; x.strokeStyle = OUTL; x.lineWidth = 3;
    x.beginPath(); x.moveTo(ax + px * w0, ay + py * w0); x.lineTo(bx + px * w1, by + py * w1); x.lineTo(bx - px * w1, by - py * w1); x.lineTo(ax - px * w0, ay - py * w0); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = "rgba(0,0,0,.18)"; x.lineWidth = 2;
    for (let t = 0.3; t < 0.9; t += 0.3) { const cx = ax + (bx - ax) * t, cy = ay + (by - ay) * t, ww = w0 + (w1 - w0) * t; x.beginPath(); x.moveTo(cx + px * ww * 0.8, cy + py * ww * 0.8); x.quadraticCurveTo(cx + nx * 6, cy + ny * 6, cx - px * ww * 0.8, cy - py * ww * 0.8); x.stroke(); }
    return;
  }
  // 둥근 관 계열(tube·smooth·spring·stick·bird)
  x.strokeStyle = OUTL; x.lineWidth = w + 5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  if (st === "spring") {                                   // 용수철: 속심 + 감긴 고리
    x.strokeStyle = tint(col, 0, -0.35); x.lineWidth = w * 0.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
    x.strokeStyle = c; x.lineWidth = Math.max(3, w * 0.28);
    for (let s2 = w * 0.3; s2 < len - w * 0.2; s2 += w * 0.42) { const cx = ax + nx * s2, cy = ay + ny * s2; x.beginPath(); x.ellipse(cx, cy, w * 0.5, w * 0.2, Math.atan2(py, px), 0, 7); x.stroke(); }
    return;
  }
  x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
  x.strokeStyle = far ? "rgba(255,255,255,.15)" : hi; x.lineWidth = w * 0.22;
  x.beginPath(); x.moveTo(ax + px * w * 0.22, ay + py * w * 0.22); x.lineTo(bx + px * w * 0.22, by + py * w * 0.22); x.stroke();
  if (st === "tube") {                                     // 주름 고리
    x.strokeStyle = "rgba(40,40,55,.4)"; x.lineWidth = 2;
    for (let s2 = w * 0.9; s2 < len - w * 0.6; s2 += w * 0.55) { const cx = ax + nx * s2, cy = ay + ny * s2; x.beginPath(); x.moveTo(cx + px * w * 0.48, cy + py * w * 0.48); x.lineTo(cx - px * w * 0.48, cy - py * w * 0.48); x.stroke(); }
  }
  if (st === "stick") {                                    // 나무결
    x.strokeStyle = "rgba(90,50,20,.35)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(ax - px * w * 0.15, ay - py * w * 0.15); x.lineTo(bx - px * w * 0.15, by - py * w * 0.15); x.stroke();
  }
}
function limbJoint(x, st, px, py, r, col) {
  if (st === "sleeve" || st === "bird" || st === "spring") return;
  x.fillStyle = tint(col, 0, -0.1); x.strokeStyle = OUTL; x.lineWidth = 3;
  if (st === "block") { x.beginPath(); x.roundRect ? x.roundRect(px - r, py - r, r * 2, r * 2, r * 0.4) : x.rect(px - r, py - r, r * 2, r * 2); x.fill(); x.stroke(); return; }
  x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); x.stroke();
}
function limbHand(x, st, px, py, r, ang, col, far) {
  const c = far ? tint(col, 0, -0.2) : col;
  x.save(); x.translate(px, py); x.rotate(ang); x.fillStyle = c; x.strokeStyle = OUTL; x.lineWidth = 3;
  if (st === "ball" || st === "stickball") { x.beginPath(); x.arc(r * 0.35, 0, r * (st === "stickball" ? 0.75 : 0.95), 0, 7); x.fill(); x.stroke(); }
  else if (st === "hoof") { x.beginPath(); x.roundRect ? x.roundRect(-r * 0.2, -r * 0.85, r * 1.4, r * 1.7, r * 0.45) : x.rect(-r * 0.2, -r * 0.85, r * 1.4, r * 1.7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(r * 0.5, -r * 0.85); x.lineTo(r * 0.5, r * 0.85); x.stroke(); }
  else if (st === "wing") {                                // 날개깃 손: 검은 깃 + 흰 끝
    x.beginPath(); x.moveTo(-r * 0.3, -r * 0.5); x.quadraticCurveTo(r * 1.8, -r * 1.1, r * 2.2, 0); x.quadraticCurveTo(r * 1.6, r * 0.8, -r * 0.3, r * 0.5); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = "rgba(120,170,255,.45)"; x.lineWidth = 2; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(r * 0.2, -r * 0.2 + k * r * 0.25); x.lineTo(r * 1.8, -r * 0.2 + k * r * 0.2); x.stroke(); }
  }
  else if (st === "claw") {                                // 집게
    x.beginPath(); x.arc(0, 0, r * 0.55, 0, 7); x.fill(); x.stroke();
    x.lineWidth = r * 0.42; x.strokeStyle = OUTL; x.beginPath(); x.moveTo(r * 0.2, -r * 0.3); x.quadraticCurveTo(r * 1.3, -r * 0.9, r * 1.4, -r * 0.1); x.moveTo(r * 0.2, r * 0.3); x.quadraticCurveTo(r * 1.3, r * 0.9, r * 1.4, r * 0.1); x.stroke();
    x.lineWidth = r * 0.26; x.strokeStyle = c; x.stroke();
  }
  else {                                                   // 벙어리장갑
    x.beginPath(); x.ellipse(r * 0.3, 0, r * 1.05, r * 0.9, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(r * 0.1, -r * 0.8, r * 0.38, r * 0.3, -0.5, 0, 7); x.fill(); x.stroke();
  }
  x.fillStyle = far ? "rgba(0,0,0,.15)" : "rgba(255,255,255,.3)"; x.beginPath(); x.ellipse(r * 0.2, -r * 0.3, r * 0.4, r * 0.2, 0, 0, 7); x.fill();
  x.restore();
}
function limbFoot(x, st, px, py, r, face, col, far) {
  const c = far ? tint(col, 0, -0.2) : col;
  x.save(); x.translate(px, py); x.scale(face, 1); x.fillStyle = c; x.strokeStyle = OUTL; x.lineWidth = 3;
  const P = () => { x.fill(); x.stroke(); };
  if (st === "ball") { x.beginPath(); x.ellipse(r * 0.3, -r * 0.6, r * 1.0, r * 0.75, 0, 0, 7); P(); }
  else if (st === "hoof") { x.beginPath(); x.moveTo(-r * 0.8, 0); x.lineTo(-r * 0.6, -r * 1.2); x.lineTo(r * 0.9, -r * 1.2); x.lineTo(r * 1.1, 0); x.closePath(); P(); x.beginPath(); x.moveTo(r * 0.15, -r * 1.2); x.lineTo(r * 0.15, 0); x.stroke(); }
  else if (st === "bird") {                                // 세 갈래 발가락
    x.lineCap = "round"; x.strokeStyle = c; x.lineWidth = r * 0.35;
    for (const a of [-0.35, 0, 0.35]) { x.beginPath(); x.moveTo(0, -r * 0.2); x.lineTo(Math.cos(a) * r * 1.5, -r * 0.2 + Math.sin(a) * r * 0.3 + r * 0.15); x.stroke(); }
    x.beginPath(); x.moveTo(0, -r * 0.2); x.lineTo(-r * 0.8, 0); x.stroke();
  }
  else if (st === "jet") {                                   // 부스터 발: 금속 통 + 아래로 뿜는 작은 불
    x.beginPath(); x.roundRect ? x.roundRect(-r * 0.7, -r * 1.5, r * 1.6, r * 1.5, r * 0.3) : x.rect(-r * 0.7, -r * 1.5, r * 1.6, r * 1.5); P();
    x.fillStyle = "#ffb52e"; x.beginPath(); x.moveTo(-r * 0.4, 0); x.lineTo(r * 0.1, r * (0.6 + Math.random() * 0.3)); x.lineTo(r * 0.6, 0); x.fill();
  }
  else if (st === "wheel") { x.beginPath(); x.arc(r * 0.2, -r * 0.9, r * 0.95, 0, 7); P(); x.fillStyle = "#bbb"; x.beginPath(); x.arc(r * 0.2, -r * 0.9, r * 0.38, 0, 7); P(); }
  else if (st === "cup") { x.beginPath(); x.moveTo(-r * 0.9, 0); x.quadraticCurveTo(r * 0.2, -r * 1.6, r * 1.3, 0); x.closePath(); P(); }
  else if (st === "disc") { x.beginPath(); x.ellipse(r * 0.2, -r * 0.3, r * 1.4, r * 0.38, 0, 0, 7); P(); }
  else if (st === "peg") { x.beginPath(); x.moveTo(-r * 0.6, -r * 1.2); x.lineTo(r * 0.6, -r * 1.2); x.lineTo(0, 0); x.closePath(); P(); }
  else if (st === "paddle") { x.beginPath(); x.roundRect ? x.roundRect(-r * 0.9, -r * 0.7, r * 2.6, r * 0.7, r * 0.25) : x.rect(-r * 0.9, -r * 0.7, r * 2.6, r * 0.7); P(); }
  else if (st === "gomusin") {                             // 고무신: 코가 들린 하얀 배 모양
    x.beginPath(); x.moveTo(-r * 0.9, -r * 0.2); x.quadraticCurveTo(-r * 0.9, 0, 0, 0); x.lineTo(r * 1.2, 0); x.quadraticCurveTo(r * 1.9, -r * 0.1, r * 1.9, -r * 0.7); x.quadraticCurveTo(r * 1.2, -r * 0.6, r * 0.6, -r * 0.8); x.lineTo(-r * 0.6, -r * 0.8); x.closePath(); P();
  }
  else if (st === "sneaker") {
    x.beginPath(); x.moveTo(-r * 0.9, 0); x.quadraticCurveTo(-r, -r * 1.1, 0, -r * 1.05); x.quadraticCurveTo(r * 1.5, -r * 0.9, r * 1.55, 0); x.closePath(); P();
    x.fillStyle = "#fff"; x.fillRect(-r * 0.95, -r * 0.25, r * 2.5, r * 0.25); x.strokeStyle = "#fff"; x.lineWidth = 2; x.beginPath(); x.moveTo(r * 0.2, -r * 0.9); x.lineTo(r * 0.7, -r * 0.7); x.stroke();
  }
  else {                                                   // 장화
    x.beginPath(); x.moveTo(-r * 0.9, 0); x.quadraticCurveTo(-r, -r * 1.1, 0, -r * 1.05); x.quadraticCurveTo(r * 1.5, -r * 0.9, r * 1.55, 0); x.closePath(); P();
  }
  x.fillStyle = far ? "rgba(0,0,0,.15)" : "rgba(255,255,255,.28)"; x.beginPath(); x.ellipse(0, -r * 0.7, r * 0.55, r * 0.18, 0, 0, 7); x.fill();
  x.restore();
}

/* ═════ 강해지는 게 보이게: 단 기운 + 장비 효과 ═════ */
function hexA2(hex, a) { const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16); return `rgba(${r},${g},${b},${a})`; }
function danAura(x, id, cx, cy, bw, bh, dan, gear) {
  const now = performance.now() / 1000, base = (FX[id] || { c: "#6ff2cf" }).c;
  const au = gear && GEAR.aura.find(g => g.id === gear.aura && g.id !== "none");
  const col = dan >= 9 ? "#ffd54a" : au ? au.c : base;
  const k = Math.min(1, (dan - 2) / 7) * 1.2 + (au ? 0.6 : 0);
  x.save(); x.globalCompositeOperation = "lighter";
  const R = Math.max(bw, bh) * (0.62 + 0.04 * Math.sin(now * 3));
  const g = x.createRadialGradient(cx, cy, R * 0.3, cx, cy, R);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.6, hexA2(col, 0.3 * k + 0.08)); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, R * 0.9, R, 0, 0, 7); x.fill();
  // 6단 이상 / 기운 장비: 몸 둘레를 도는 빛 알갱이(장비 모양)
  const n = (dan >= 6 ? 6 : 0) + (au ? 9 : 0);
  for (let i = 0; i < n; i++) {
    const a = now * (1.2 + (i % 3) * 0.2) + i * 6.283 / n, px = cx + Math.cos(a) * bw * 0.62, py = cy + Math.sin(a) * bh * 0.5 + Math.sin(now * 2 + i) * 6;
    const front = Math.sin(a) > 0, s2 = (front ? 15 : 10) * (0.8 + 0.3 * Math.sin(now * 5 + i));
    const kind = au ? au.fx : "star", c2 = au && au.fx === "rainbow" ? `hsl(${(i * 52 + now * 120) % 360},90%,65%)` : col;
    x.fillStyle = c2.startsWith("#") ? hexA2(c2, 0.9) : c2; x.save(); x.translate(px, py); x.rotate(now * 2 + i);
    if (kind === "blossom") { for (let p = 0; p < 5; p++) { x.rotate(1.2566); x.beginPath(); x.ellipse(0, -s2 * 0.5, s2 * 0.32, s2 * 0.55, 0, 0, 7); x.fill(); } }
    else if (kind === "snow") { x.strokeStyle = x.fillStyle; x.lineWidth = 2; for (let p = 0; p < 3; p++) { x.rotate(1.047); x.beginPath(); x.moveTo(-s2, 0); x.lineTo(s2, 0); x.stroke(); } }
    else { x.beginPath(); for (let p = 0; p < 10; p++) { const aa = -1.5708 + p * 0.628, r2 = p % 2 ? s2 * 0.45 : s2; x.lineTo(Math.cos(aa) * r2, Math.sin(aa) * r2); } x.fill(); }
    x.restore();
  }
  x.restore();
}
function gearFx(x, gear, hands, feet, lw) {
  const now = performance.now() / 1000;
  x.save(); x.globalCompositeOperation = "lighter";
  const G = GEAR.glove.find(g => g.id === gear.glove), S = GEAR.shoe.find(g => g.id === gear.shoe);
  for (const [hx, hy] of hands) {
    if (!G || G.id === "none" || gear.calmHands) break;   // 경기 중엔 손에 불꽃 없음(주먹질처럼 보임) — 장갑 색만
    if (G.fx === "fire") for (let i = 0; i < 3; i++) { const h = lw * (2.6 + 0.8 * Math.sin(now * 17 + i * 2)); smallFlame(x, hx + (i - 1) * lw * 0.55, hy - lw * 0.2, h, "#ff7a2a"); }
    if (G.fx === "thunder") zig(x, hx, hy, lw * 1.8, now, "#fff27a");
    if (G.fx === "gold") sparkle2(x, hx, hy, lw * 1.2, now, "#ffe27a");
  }
  for (const [fx2, fy] of feet) {
    if (!S || S.id === "none" || gear.calmHands) break;   // 경기 중엔 신발 효과로 발을 덮지 않는다(색만)
    if (S.fx === "cloud") { x.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(fx2 + (i - 1.5) * lw * 0.8 + Math.sin(now * 3 + i) * 4, fy - 2 - (i % 2) * 5, lw * (0.8 + 0.15 * i), 0, 7); x.fill(); } }
    if (S.fx === "wind") { x.strokeStyle = "rgba(160,230,255,.8)"; x.lineWidth = 2.5; for (let i = 0; i < 2; i++) { const o2 = ((now * 2 + i * 0.5) % 1); x.beginPath(); x.arc(fx2 - lw * (1 + o2 * 2), fy - lw * 0.6 - i * 8, lw * 0.6, 3.4, 5.6); x.stroke(); } }
    if (S.fx === "thunder") zig(x, fx2, fy - lw * 0.4, lw * 1.4, now + 0.3, "#fff27a");
  }
  x.restore();
}
function smallFlame(x, bx, by, h, col) {
  const w = h * 0.42, sw = Math.sin(performance.now() / 55 + bx) * w * 0.4;
  for (const [k, c] of [[1, hexA2(col, 0.75)], [0.55, "rgba(255,246,200,.9)"]]) {
    x.fillStyle = c; x.beginPath(); x.moveTo(bx - w * k, by);
    x.quadraticCurveTo(bx - w * k, by - h * k * 0.6, bx + sw, by - h * k); x.quadraticCurveTo(bx + w * k, by - h * k * 0.6, bx + w * k, by);
    x.quadraticCurveTo(bx, by + w * k * 0.5, bx - w * k, by); x.fill();
  }
}
function zig(x, cx, cy, r, now, col) {
  if (Math.sin(now * 23) < -0.2) return;                  // 깜빡깜빡
  x.strokeStyle = col; x.lineWidth = 2.5;
  for (let k = 0; k < 2; k++) {
    const a = now * 7 + k * 3.1; x.beginPath(); let px = cx, py = cy; x.moveTo(px, py);
    for (let i = 0; i < 4; i++) { px += Math.cos(a) * r * 0.3 + (i % 2 ? 6 : -6); py += Math.sin(a) * r * 0.3 + (i % 2 ? -5 : 5); x.lineTo(px, py); }
    x.stroke();
  }
}
function sparkle2(x, cx, cy, r, now, col) {
  for (let i = 0; i < 3; i++) {
    const a = now * 2.4 + i * 2.1, px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * 0.7, s2 = 5 + 3 * Math.sin(now * 9 + i);
    x.fillStyle = hexA2(col, 0.95); x.beginPath(); x.moveTo(px, py - s2); x.lineTo(px + s2 * 0.3, py); x.lineTo(px, py + s2); x.lineTo(px - s2 * 0.3, py); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(px - s2, py); x.lineTo(px, py + s2 * 0.3); x.lineTo(px + s2, py); x.lineTo(px, py - s2 * 0.3); x.closePath(); x.fill();
  }
}
/* 몸 상태(F.rig): 발 위치(월드), 몸 높이, 마지막 위치 — 매 프레임 갱신 */
function rigOf(F) {
  return F.rig || (F.rig = { fF: null, fB: null, lastX: null, crouch: 0, step: 0 });
}
/* 한 대 그리기.
   o: { x(몸 가운데), gy(땅), face(1=오른쪽), lean(라디안), sq, crouch(0~1), grip: {x,y}|null, lift: 0~1(들림), flail, hue, belt, hat, flash, h(몸통 높이), dt } */
function drawSideRobot(x, id, o) {
  const spr = sideSprite(id, o.hue); if (!spr) return false;
  const M2 = SIDE[id] || SIDE_DEF, face = o.face || 1;
  const keep = 1 - (M2.cut || 0), sh0 = spr.height * keep;     // 아래를 잘라 낸 몸통
  const bh = o.h, bw = bh * spr.width / sh0;
  const LB = LIMBS[id] || LIMB_DEF, hue = o.hue || 0;
  const legL = bh * M2.leg * (LB.legLen || 1) * (1 - (o.crouch || 0) * 0.28), armL = bh * M2.arm, lw = Math.max(9, bh * M2.limb * (LB.thick || 1));
  const UP = o.up || null;   // 키운 단계 겉모습(grow.js upLook): 팔 쇠·놋쇠, 발 바퀴·부스터
  const cA = UP && UP.arm ? UP.arm : tint(LB.arm[1], hue), cL = UP && UP.foot === "jet" ? "#7d8794" : tint(LB.leg[1], hue);
  const gG = o.gear && GEAR.glove.find(g => g.id === o.gear.glove && g.id !== "none"), gS = o.gear && GEAR.shoe.find(g => g.id === o.gear.shoe && g.id !== "none");
  const cH = gG ? gG.c : tint(LB.hand[1], hue), cF = gS ? gS.c : tint(LB.foot[1], hue);
  if (o.ghost) {                                         // 잔상: 몸통만 반투명으로(관절 상태는 건드리지 않음)
    x.save(); x.globalAlpha = o.ghost; x.translate(o.x, o.gy - legL - (o.lift || 0)); x.rotate((o.lean || 0) * face); x.scale(face, 1);
    drawBent(x, spr, sh0, bw, bh, o.bend || 0, 0); x.restore(); return true;
  }
  const R = rigOf(o.F);
  // 엉덩이(몸통 밑변 가운데) 위치
  const hipX = o.x, hipY = o.gy - legL - (o.lift || 0);
  // 발: 땅에 딛고 있다가 몸이 멀어지면 한 걸음 옮긴다(밀리면 질질 끌림)
  // 씨름 자세: 두 발을 넓게 벌리고(앞발은 상대 쪽, 뒷발은 뒤로 버팀) 무릎을 굽혀 무게중심을 낮춘다
  const stance = bw * (0.62 + (o.crouch || 0) * 0.3) + legL * 0.5;
  // 뒷발은 너무 멀리 두지 않는다 → 뒷무릎도 굽었다 펴진다(버틸 때 굽혀 버티고, 밀 때 펴서 찬다)
  const tF0 = hipX + face * stance * 0.42, tB0 = hipX - face * stance * (0.46 + Math.max(0, o.drive || 0) * 0.08);
  if (R.fF === null || o.lift || o.flail) { R.fF = { x: tF0, y: o.gy, lift: 0, off: 0 }; R.fB = { x: tB0, y: o.gy, lift: 0, off: 0 }; R.step = null; R.next = 0.3; R.lastF = R.fB; }
  const dt = o.dt || 0.016, drive = o.drive || 0;
  const tF = tF0 + (R.fF.off || 0), tB = tB0 + (R.fB.off || 0);
  // 발 디딤 계획: 힘겨루기 중에도 0.5~0.8초마다 한 발씩 번갈아 옮겨 딛는다.
  // 밀고 들어갈 때(drive>0)는 앞발이 먼저, 밀릴 때(drive<0)는 뒷발이 먼저 물러난다. 디딘 발은 미끄러지지 않는다.
  R.next = (R.next ?? 0.4) - dt;
  if (!R.step) {
    const eF = Math.abs(tF - R.fF.x), eB = Math.abs(tB - R.fB.x), th = bw * 0.1;
    let f = null;
    if (eF > th || eB > th) f = eF >= eB ? R.fF : R.fB;                                   // 몸이 멀어졌으면 바로 따라 딛기
    else if (R.next <= 0 && o.step !== false) {                                           // 정해진 박자: 번갈아
      f = drive > 0.25 ? (R.lastF === R.fF ? R.fB : R.fF) : drive < -0.25 ? (R.lastF === R.fB ? R.fF : R.fB) : (R.lastF === R.fF ? R.fB : R.fF);
      f.off = (Math.random() - 0.5) * bw * 0.16 + drive * face * bw * 0.06;               // 다른 자리에 놓는다
    }
    if (f) { R.step = { f, sx: f.x, t: 0, dur: 0.2 + Math.random() * 0.06 }; R.lastF = f; R.next = 0.5 + Math.random() * 0.3 - Math.abs(drive) * 0.12; }
  }
  if (R.step) {
    const S = R.step; S.t += dt; S.tx = S.f === R.fF ? tF0 + (R.fF.off || 0) : tB0 + (R.fB.off || 0);
    const k = Math.min(1, S.t / S.dur); S.f.x = S.sx + (S.tx - S.sx) * (k * k * (3 - 2 * k)); S.f.lift = Math.sin(k * Math.PI) * Math.min(22, Math.abs(S.tx - S.sx) * 0.4 + 9);
    if (k >= 1) {
      S.f.lift = 0; R.step = null; R.stomp = (R.stomp || 0) + 1;
      if (typeof M !== "undefined" && M && M.parts) for (let i = 0; i < 4; i++) M.parts.push({ k: "dust", x: S.f.x + (Math.random() - 0.5) * 20, y: o.gy - 2, vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 30, life: 0.3, t: 0, s: 8 + Math.random() * 5 });   // 디딜 때만 짧게
    }
  }
  // 밀리는 중: 디딘 뒷발이 모래를 긁으며 조금씩 밀림(자국)
  for (const f of [R.fF, R.fB]) { f.slide = 0; if (o.drag && f !== (R.step && R.step.f)) { const d = (f === R.fF ? tF : tB) - f.x; if (Math.abs(d) > 2) { f.x += d * Math.min(1, dt * 6); f.slide = 1; } } f.y = o.gy - (f.lift || 0); }
  const lean = o.lean || 0, sq = o.sq || 0, bend = o.bend || 0, bulge = (o.bulge || 0) + sq * 0.6;
  // 몸통 좌표 → 화면 좌표(휘어짐 반영)
  const toW = (u, v) => {   // u: 몸통 가로 비율(0~1, 0=뒤), v: 몸통 세로 비율(0=꼭대기, 1=밑)
    const lx = (u - 0.5) * bw * face * (1 + sq) + face * bend * (1 - v) * (1 - v), ly = (v - 1) * bh * (1 - sq);
    return [hipX + lx * Math.cos(lean * face) - ly * Math.sin(lean * face), hipY + lx * Math.sin(lean * face) + ly * Math.cos(lean * face)];
  };
  const col = accentOf(id, o.hue);
  const hipF = toW(0.5 + M2.hip, 0.97), hipB = toW(0.5 - M2.hip, 0.97);
  const shN = toW(M2.sh[0], M2.sh[1]), shF = toW(M2.sh[0] - 0.22, M2.sh[1] - 0.03);
  // 손 목표: 상대 샅바(없으면 앞으로 살짝)
  let gN = o.grip ? [o.grip.x, o.grip.y] : [shN[0] + face * armL * 0.8, shN[1] + armL * 0.35];
  let gF = o.grip2 ? [o.grip2.x, o.grip2.y] : o.grip ? [o.grip.x - face * 10, o.grip.y - 14] : [shF[0] + face * armL * 0.75, shF[1] + armL * 0.4];   // 다른 손: 상대 다리샅바
  if (o.rest) { gN = [shN[0] + face * armL * 0.45, shN[1] + armL * 0.8]; gF = [shF[0] + face * armL * 0.3, shF[1] + armL * 0.82]; }   // 차렷: 팔을 내림
  if (o.armFlail) { const t = o.armFlail;                    // 휘청: 다리는 버티고 팔만 버둥
    gN = [shN[0] + Math.cos(t * 16) * armL * 0.6 - face * armL * 0.3, shN[1] - Math.abs(Math.sin(t * 13)) * armL * 0.9];
    gF = [shF[0] - Math.cos(t * 14) * armL * 0.5 - face * armL * 0.4, shF[1] - Math.abs(Math.cos(t * 11)) * armL * 0.8]; }
  if (o.flail) { const t = o.flail; gN = [shN[0] + Math.cos(t * 9) * armL, shN[1] - Math.abs(Math.sin(t * 9)) * armL]; gF = [shF[0] - Math.cos(t * 8) * armL, shF[1] - Math.abs(Math.cos(t * 7)) * armL]; }
  if (o.raise) { gN = [o.raise.x, o.raise.y]; gF = [o.raise.x - face * 12, o.raise.y + 4]; }
  const sp = (key, tx, ty) => {
    const h = R[key] || (R[key] = { x: tx, y: ty, vx: 0, vy: 0 });
    if (dt >= 0.3 || !isFinite(h.x)) { h.x = tx; h.y = ty; h.vx = h.vy = 0; return [tx, ty]; }
    const k = 300, d = 20;                                  // 약간 덜 감쇠 → 살짝 지나쳤다 돌아옴
    h.vx += ((tx - h.x) * k - h.vx * d) * dt; h.vy += ((ty - h.y) * k - h.vy * d) * dt;
    h.x += h.vx * dt; h.y += h.vy * dt; return [h.x, h.y];
  };
  gN = sp("hN", gN[0], gN[1]); gF = sp("hF", gF[0], gF[1]);
  const fN0 = o.flail ? [hipF[0] + Math.sin(o.flail * 10) * legL, hipF[1] + legL * 0.6] : o.lift ? [hipF[0] + face * 6, hipF[1] + legL * 0.95] : [R.fF.x, R.fF.y];
  const fN = o.kick ? [fN0[0] + (o.kick.x - fN0[0]) * o.kick.e, fN0[1] + (o.kick.y - fN0[1]) * o.kick.e] : fN0;   // 안다리: 앞발로 상대 다리를 건다
  const fB = o.flail ? [hipB[0] - Math.sin(o.flail * 11) * legL, hipB[1] + legL * 0.7] : o.lift ? [hipB[0] - face * 4 + Math.sin(performance.now() / 70) * 8, hipB[1] + legL * 0.9] : [R.fB.x, R.fB.y];
  x.save();
  if (o.alpha !== undefined) x.globalAlpha = o.alpha;
  // 뒤쪽 팔·다리(몸통 뒤)
  const legF = ik2(hipB[0], hipB[1], fB[0], fB[1], legL * 0.55, legL * 0.55, -face);
  limbSeg(x, LB.leg[0], hipB[0], hipB[1], legF.jx, legF.jy, lw, cL, true); limbSeg(x, LB.leg[0], legF.jx, legF.jy, legF.ex, legF.ey, lw, cL, true);
  limbFoot(x, UP && UP.foot ? UP.foot : LB.foot[0], legF.ex, legF.ey, lw * 0.95, face, cF, true);
  const armF = ik2(shF[0], shF[1], gF[0], gF[1], armL * 0.5, armL * 0.5, face);
  limbSeg(x, LB.arm[0], shF[0], shF[1], armF.jx, armF.jy, lw * 0.9, cA, true); limbSeg(x, LB.arm[0], armF.jx, armF.jy, armF.ex, armF.ey, lw * 0.9, cA, true);
  limbHand(x, LB.hand[0], armF.ex, armF.ey, lw * 0.85, Math.atan2(armF.ey - armF.jy, armF.ex - armF.jx), cH, true);
  // 몸통
  x.save(); x.translate(hipX, hipY); x.rotate(lean * face); x.scale(face * (1 + sq), 1 - sq);
  x.restore(); x.save();
  if (o.dan >= 3 || (o.gear && o.gear.aura && o.gear.aura !== "none")) danAura(x, id, hipX, hipY - bh * 0.5, bw, bh, o.dan || 1, o.gear);
  x.translate(hipX, hipY); x.rotate(lean * face); x.scale(face * (1 + sq), 1 - sq);
  if (o.legend) { x.save(); x.shadowColor = "rgba(255,206,60,.95)"; x.shadowBlur = 16; drawBent(x, spr, sh0, bw, bh, bend, bulge); x.restore(); }   // 전설: 금빛 테두리
  drawBent(x, spr, sh0, bw, bh, bend, bulge);
  // 눈 깜빡임(3~5초마다) + 표정(힘줄 때 찡그림, 맞으면 질끈)
  const Rg = o.F && (o.F.rig || (o.F.rig = {}));
  if (Rg) {
    const now = performance.now() / 1000;
    if (!Rg.blinkAt) Rg.blinkAt = now + 1 + Math.random() * 3;
    let lid = 0; const bt = now - Rg.blinkAt;
    if (bt > 0 && bt < 0.16) lid = Math.sin(bt / 0.16 * Math.PI); else if (bt >= 0.16) Rg.blinkAt = now + 2.5 + Math.random() * 3;
    lid = Math.max(lid, o.lidMin || 0);
    drawLid(x, id, spr, sh0, bw, bh, bend, bulge, lid, o.squint || 0);
  }
  x.save(); x.translate(bend * (1 - M2.waist) * (1 - M2.waist), 0);
  // 샅바 끈 스프링: 몸이 기울거나 움직인 만큼 반대로 쏠렸다가 출렁이며 제자리로
  if (R) { const dtt = o.dt || 0.016, drv = (lean - (R.pLean ?? lean)) / Math.max(0.001, dtt) + ((o.x - (R.pX ?? o.x)) / Math.max(0.001, dtt)) * 0.004 * face;
    R.pLean = lean; R.pX = o.x; if (dtt < 0.2) { R.tailV = (R.tailV || 0) + (-(R.tail || 0) * 90 - (R.tailV || 0) * 6 - drv * 0.9) * dtt; R.tail = clamp((R.tail || 0) + R.tailV * dtt, -0.9, 0.9); } }
  drawSideBelt(x, bw * (1 + bulge * Math.sin(M2.waist * Math.PI)), bh, M2.waist, o.belt, waistSpan(id + "_" + (o.hue || 0), spr, sh0, M2.waist), R ? R.tail || 0 : 0);
  x.restore();
  if (o.hat) { x.save(); x.translate(bend, 0); drawHat(x, id, bw, bh, o.hat); x.restore(); }
  if (o.flash > 0) { x.globalAlpha = o.flash * 0.8; x.globalCompositeOperation = "lighter"; drawBent(x, spr, sh0, bw, bh, bend, bulge); }
  x.restore();
  // 앞쪽 다리·팔
  const legN = ik2(hipF[0], hipF[1], fN[0], fN[1], legL * 0.55, legL * 0.55, -face);
  limbSeg(x, LB.leg[0], hipF[0], hipF[1], legN.jx, legN.jy, lw, cL, false); limbJoint(x, LB.leg[0], legN.jx, legN.jy, lw * 0.55, cL); limbSeg(x, LB.leg[0], legN.jx, legN.jy, legN.ex, legN.ey, lw, cL, false);
  if (!o.rest || o.belt) { const kn = toW(0.5 + 0.2, M2.waist); R.thigh = drawThighBand(x, o.belt || "blue", hipF[0], hipF[1], legN.jx, legN.jy, lw, kn); }
  limbFoot(x, UP && UP.foot ? UP.foot : LB.foot[0], legN.ex, legN.ey, lw, face, cF, false);
  const armN = ik2(shN[0], shN[1], gN[0], gN[1], armL * 0.5, armL * 0.5, face);
  limbJoint(x, LB.arm[0], shN[0], shN[1], lw * 0.62, cA);
  limbSeg(x, LB.arm[0], shN[0], shN[1], armN.jx, armN.jy, lw * 0.9, cA, false); limbJoint(x, LB.arm[0], armN.jx, armN.jy, lw * 0.5, cA); limbSeg(x, LB.arm[0], armN.jx, armN.jy, armN.ex, armN.ey, lw * 0.9, cA, false);
  limbHand(x, LB.hand[0], armN.ex, armN.ey, lw * 0.9, Math.atan2(armN.ey - armN.jy, armN.ex - armN.jx), cH, false);
  if (o.gear) gearFx(x, o.gear, [[armN.ex, armN.ey], [armF.ex, armF.ey]], [[legN.ex, legN.ey], [legF.ex, legF.ey]], lw);
  x.restore();
  // 모래 끌림 먼지
  if (o.drag && M && (R.fF.slide || R.fB.slide) && Math.random() < 0.12) { const f = R.fB.slide ? R.fB : R.fF; M.parts.push({ k: "dust", x: f.x - face * 10, y: o.gy - 2, vx: -face * 50, vy: -15, life: 0.3, t: 0, s: 9 }); }
  // 다른 로봇이 잡을 자리(내 샅바 앞쪽)를 알려 준다
  const wp = toW(0.5 + face * 0 + 0.36, M2.waist);
  return { gripX: wp[0], gripY: wp[1], bw, bh, top: toW(0.5, 0)[1] };
}
function shade(rgb, k) {
  const m = /rgb\((\d+),(\d+),(\d+)\)/.exec(rgb); if (!m) return rgb;
  const f = v => Math.max(0, Math.min(255, Math.round(+v * (1 + k))));
  return `rgb(${f(m[1])},${f(m[2])},${f(m[3])})`;
}
/* 허리 높이에서 몸통이 실제로 차지하는 가로 범위(그림의 불투명 픽셀) — 샅바가 몸 밖으로 삐져나오지 않게 */
const WAIST_SPAN = {};
function waistSpan(id, spr, sh0, wy) {
  if (WAIST_SPAN[id]) return WAIST_SPAN[id];
  const c = document.createElement("canvas"), w = 200, h = Math.round(200 * sh0 / spr.width);
  c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(spr, 0, 0, spr.width, sh0, 0, 0, w, h);
  const row = Math.round(h * wy), d = x.getImageData(0, Math.max(0, row - 3), w, 7).data;
  let L = w, R = 0;
  for (let i = 0; i < w; i++) { let a = 0; for (let k = 0; k < 7; k++) a = Math.max(a, d[(k * w + i) * 4 + 3]); if (a > 140) { L = Math.min(L, i); R = Math.max(R, i); } }
  // 긴 주둥이·꼬리처럼 가는 것까지 잡히지 않게: 가운데에서 이어진 구간만
  return (WAIST_SPAN[id] = R > L ? [L / w, R / w] : [0.1, 0.9]);
}
/* 메뉴용: 차렷 자세로 서서 숨쉬기·승리 동작(m: idleMotion/winMotion 결과) */
function drawStanding(x, id, cx, gy, h, o = {}) {
  const m = o.m || { dy: 0, sq: 0, r: 0 };
  if (!IMG["s_" + id]) { drawRobot(x, id, cx, gy + m.dy, { sx: 1 + m.sq, sy: 1 - m.sq, rot: m.r, hue: o.hue, belt: o.belt, hat: o.hat, h }); return; }
  x.fillStyle = "rgba(60,40,20,.25)"; x.beginPath(); x.ellipse(cx, gy + 4, h * 0.4, 12, 0, 0, 7); x.fill();
  const tt = performance.now() / 1000;
  drawSideRobot(x, id, { F: o.F || {}, x: cx, gy, h: h * 0.78, lift: Math.max(0, -m.dy), lean: m.r * 0.5, bend: m.r * 60 + Math.sin(tt * 1.7) * 3, bulge: Math.sin(tt * 2.4) * 0.025, sq: m.sq, hue: o.hue, belt: o.belt || "blue", hat: o.hat, crouch: 0.1, rest: !o.cheer, raise: o.cheer ? { x: cx + h * 0.2, y: gy - h * 1.2 } : null, dt: 0.03 });
}
/* 옆모습 샅바(실제 씨름처럼): 꼰 천 허리띠 + 앞쪽 매듭 + 허벅지로 내려가는 끈. 허벅지 고리는 다리를 그릴 때 따로 감는다 */
function beltFill(x, B, x0, y0, x1, y1) {
  if (B.pattern === "rainbow") { const g = x.createLinearGradient(x0, 0, x1, 0); B.c.forEach((c, i) => g.addColorStop(i / (B.c.length - 1), c)); return g; }
  const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, B.c[0]); g.addColorStop(0.5, B.c[0]); g.addColorStop(1, B.c[1]); return g;
}
/* 꼰 천: 비스듬한 꼬임 줄 + 위쪽 빛 */
function twist(x, x0, y0, w, h, step) {
  x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip();
  x.strokeStyle = "rgba(0,0,0,.22)"; x.lineWidth = Math.max(2, h * 0.16);
  for (let k = x0 - h; k < x0 + w + h; k += step) { x.beginPath(); x.moveTo(k, y0 + h); x.quadraticCurveTo(k + h * 0.3, y0 + h * 0.5, k + h * 0.75, y0); x.stroke(); }
  x.strokeStyle = "rgba(255,255,255,.28)"; x.lineWidth = Math.max(1.5, h * 0.09);
  for (let k = x0 - h + step * 0.45; k < x0 + w + h; k += step) { x.beginPath(); x.moveTo(k, y0 + h); x.quadraticCurveTo(k + h * 0.3, y0 + h * 0.5, k + h * 0.75, y0); x.stroke(); }
  x.restore();
}
function drawSideBelt(x, bw, bh, wy, beltId, span, sw = 0) {
  const B = BELTS.find(b => b.id === beltId) || BELTS[0];
  const y = -bh * (1 - wy), th = bh * 0.12;
  const L = -bw / 2 + bw * (span ? span[0] : 0) - 4, Wd = bw * (span ? span[1] - span[0] : 1) + 8;
  x.save();
  // 허리띠 본체(살짝 아래로 휜 꼰 천)
  x.fillStyle = beltFill(x, B, L, y - th / 2, L + Wd, y + th / 2); x.strokeStyle = "rgba(40,30,40,.7)"; x.lineWidth = 3;
  const bandPath = () => { x.beginPath(); x.moveTo(L, y - th / 2); x.quadraticCurveTo(L + Wd / 2, y - th / 2 + th * 0.25, L + Wd, y - th / 2);
    x.lineTo(L + Wd, y + th / 2); x.quadraticCurveTo(L + Wd / 2, y + th / 2 + th * 0.25, L, y + th / 2); x.closePath(); };
  // 261109 QA2: twist() 가 경로를 바꿔 놓아서, 뒤의 stroke() 가 허리띠 테두리 대신 꼬임 무늬의 마지막 사선(띠 밖으로 삐져나감)을 그었다
  // → 미리보기·홈에서 로봇 옆에 검은 사선이 떴고 허리띠 테두리는 빠졌다. 테두리 경로를 다시 만들고 긋는다
  bandPath(); x.fill();
  twist(x, L, y - th / 2, Wd, th * 1.2, th * 0.7); bandPath(); x.stroke();
  // 앞쪽 매듭 + 늘어진 끈 두 가닥
  const kx = L + Wd * 0.7, ky = y + th * 0.1;
  x.fillStyle = beltFill(x, B, kx - th, ky - th, kx + th, ky + th);
  x.beginPath(); x.ellipse(kx, ky, th * 0.62, th * 0.7, 0.3, 0, 7); x.fill(); x.stroke(); twist(x, kx - th * 0.6, ky - th * 0.7, th * 1.2, th * 1.4, th * 0.5);
  for (const [dx, len, a] of [[-th * 0.2, th * 1.6, 0.15], [th * 0.25, th * 1.3, -0.1]]) {
    x.save(); x.translate(kx + dx, ky + th * 0.5); x.rotate(a + sw * (len > th * 1.4 ? 1 : 0.7));
    x.fillStyle = beltFill(x, B, -th * 0.2, 0, th * 0.2, len); x.beginPath(); x.roundRect ? x.roundRect(-th * 0.22, 0, th * 0.44, len, th * 0.2) : x.rect(-th * 0.22, 0, th * 0.44, len); x.fill(); x.stroke();
    x.restore();
  }
  x.restore();
}
/* 다리샅바: 허벅지를 감은 고리(다리 마디를 따라 움직임) + 허리 매듭에서 내려오는 끈 */
function drawThighBand(x, beltId, ax, ay, bx, by, lw, strapFrom) {
  const B = BELTS.find(b => b.id === beltId) || BELTS[0];
  const t = 0.42, cx = ax + (bx - ax) * t, cy = ay + (by - ay) * t, ang = Math.atan2(by - ay, bx - ax);
  x.save(); x.strokeStyle = "rgba(40,30,40,.7)"; x.lineWidth = 3;
  if (strapFrom) {                                            // 허리에서 허벅지로 내려오는 끈
    x.fillStyle = beltFill(x, B, strapFrom[0], strapFrom[1], cx, cy);
    const nx = -(cy - strapFrom[1]), ny = cx - strapFrom[0], nl = Math.hypot(nx, ny) || 1, w2 = lw * 0.28;
    x.beginPath(); x.moveTo(strapFrom[0] + nx / nl * w2, strapFrom[1] + ny / nl * w2); x.lineTo(cx + nx / nl * w2, cy + ny / nl * w2); x.lineTo(cx - nx / nl * w2, cy - ny / nl * w2); x.lineTo(strapFrom[0] - nx / nl * w2, strapFrom[1] - ny / nl * w2); x.closePath(); x.fill(); x.stroke();
  }
  x.translate(cx, cy); x.rotate(ang);
  const bwid = lw * 0.75, blen = lw * 1.25;                   // 다리를 가로지르는 고리
  x.fillStyle = beltFill(x, B, -bwid, -blen, bwid, blen);
  const loopPath = () => { x.beginPath(); x.roundRect ? x.roundRect(-bwid / 2, -blen / 2 - 3, bwid, blen + 6, bwid * 0.35) : x.rect(-bwid / 2, -blen / 2, bwid, blen); };
  loopPath(); x.fill();
  twist(x, -bwid / 2, -blen / 2 - 3, bwid, blen + 6, bwid * 0.55); loopPath(); x.stroke();   // 허리띠와 같은 문제: twist 뒤 경로를 다시 만들어 테두리를 긋는다
  x.restore();
  return [cx, cy];
}
