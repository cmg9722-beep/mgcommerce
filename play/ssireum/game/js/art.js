/* 그림 — AI 그림(FLUX, 상업 사용 가능 라이선스)으로 만든 로봇·배경·인물을 불러와 그린다.
   로봇 그림은 오른쪽을 본다. 상대는 좌우를 뒤집어 그린다.
   색칠(꾸미기)은 색상 회전으로, 샅바는 그림 위에 허리띠를 직접 그려서 바꾼다(그래서 어떤 로봇이든 청·홍 둘 다 맬 수 있다). */
const IMG = {};
/* 로봇별 그림 기준점(그림 크기 비율): belt=[허리 y, 왼끝 x, 오른끝 x], hat=[머리 꼭대기 x, y, 폭] — 그림을 보고 맞춘 값 */
const ART = {
  kkang:   { belt: [0.60, 0.22, 0.70], hat: [0.42, 0.10, 0.36] },
  nureong: { belt: [0.60, 0.20, 0.75], hat: [0.46, 0.08, 0.40] },
  bawi:    { belt: [0.62, 0.10, 0.88], hat: [0.48, 0.12, 0.40] },
  beongae: { belt: [0.66, 0.30, 0.66], hat: [0.48, 0.05, 0.40] },
  sot:     { belt: [0.62, 0.12, 0.86], hat: [0.48, 0.10, 0.38] },
  jebi:    { belt: [0.62, 0.28, 0.70], hat: [0.48, 0.05, 0.32] },
  hwangso: { belt: [0.62, 0.14, 0.84], hat: [0.48, 0.10, 0.36] },
  kettle:  { belt: [0.62, 0.18, 0.76], hat: [0.44, 0.08, 0.36] },
  can:     { belt: [0.62, 0.30, 0.78], hat: [0.44, 0.10, 0.36] },
  mailbox: { belt: [0.62, 0.22, 0.74], hat: [0.48, 0.05, 0.38] },
  lunch:   { belt: [0.62, 0.15, 0.82], hat: [0.48, 0.10, 0.38] },
  pot:     { belt: [0.62, 0.16, 0.80], hat: [0.48, 0.10, 0.38] },
  radio:   { belt: [0.62, 0.16, 0.80], hat: [0.48, 0.10, 0.36] },
  toaster: { belt: [0.62, 0.16, 0.80], hat: [0.48, 0.12, 0.36] },
  phone:   { belt: [0.62, 0.16, 0.80], hat: [0.48, 0.12, 0.38] },
  jang:    { belt: [0.62, 0.18, 0.80], hat: [0.48, 0.08, 0.38] },
  kkachi:  { belt: [0.62, 0.24, 0.74], hat: [0.46, 0.06, 0.34] },
  paeng:   { belt: [0.55, 0.14, 0.86], hat: [0.50, 0.06, 0.34] },
  horong:  { belt: [0.64, 0.18, 0.82], hat: [0.48, 0.14, 0.34] },
  hahoe:   { belt: [0.64, 0.20, 0.80], hat: [0.48, 0.06, 0.38] },
  dal:     { belt: [0.62, 0.14, 0.86], hat: [0.50, 0.06, 0.34] },
};
const ROBOT_IDS = Object.keys(ROBOTS);
const BG_IDS = ["junk", "dano", "market", "sea", "snow", "final"];
const PEOPLE_IDS = ["saebom", "grandpa", "hangyeol", "bearer1", "bearer2", "bearer3", "bearer4"];
const HAT_IDS = ["ribbon", "flower", "pouch", "crown"];   // 갓은 그림이 삿갓처럼 나와 한국 갓으로 안 보여서 뺐다

function loadImg(key, src) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => { IMG[key] = im; res(true); };
    im.onerror = () => res(false);
    im.src = src;
  });
}
async function loadArt(onProgress) {
  const list = [];
  for (const id of ROBOT_IDS) { list.push(["r_" + id, `art/robots/${id}.webp`]); list.push(["s_" + id, `art/side/${id}.webp`]); }
  const BG_FILE = {};   // 배경 대신 쓰기(임시 교체가 필요할 때만)
  for (const id of BG_IDS) list.push(["bg_" + id, `art/bg/${BG_FILE[id] || id}.jpg`]);
  for (const id of PEOPLE_IDS) list.push(["p_" + id, `art/people/${id}.webp`]);
  for (const id of HAT_IDS) list.push(["h_" + id, `art/hats/${id}.webp`]);
  for (const b of BOOSTERS) list.push(["b_" + b.id, `art/boost/${b.id}.webp`]);
  list.push(["trophy", "art/icons/trophy.webp"]);
  list.push(["fx_dust", "art/fx/fall_dust.webp"]);   // 넘어질 때 모래 먼지(구매 에셋 RPG VFX 를 구워 만든 시트, 4x4)
  for (const T of TROPHIES) list.push(["tr_" + T.id, `art/trophy/${T.id}.webp`]);   // 아직 없는 그림은 건너뜀(loadImg 실패 = 없음)
  let done = 0;
  await Promise.all(list.map(([k, s]) => loadImg(k, s).then(() => { done++; onProgress && onProgress(done / list.length); })));
}

/* 색칠한 로봇 그림 — (로봇, 색상) 조합마다 한 번만 만들어 둔다 */
const TINT_CACHE = {};
function robotSprite(id, hue) {
  const im = IMG["r_" + id]; if (!im) return null;
  hue = ((hue || 0) % 360 + 360) % 360;
  if (!hue) return im;
  const key = id + "_" + hue;
  if (TINT_CACHE[key]) return TINT_CACHE[key];
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d");
  x.filter = `hue-rotate(${hue}deg) saturate(1.05)`;
  x.drawImage(im, 0, 0);
  TINT_CACHE[key] = c;
  return c;
}
/* 흰색으로 번쩍(막기 성공·맞을 때) — 그림 모양 그대로 흰 실루엣 */
const FLASH_CACHE = {};
function flashSprite(id) {
  if (FLASH_CACHE[id]) return FLASH_CACHE[id];
  const im = IMG["r_" + id]; if (!im) return null;
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
  const x = c.getContext("2d"); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = "source-in"; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
  FLASH_CACHE[id] = c; return c;
}

/* 샅바 — 허리를 감싸는 천 띠. 둥근 몸에 맞게 아래로 살짝 휘고, 앞쪽에 매듭 */
function drawBelt(x, id, w, h, beltId) {
  const a = ART[id] || ART.kkang, B = BELTS.find(b => b.id === beltId) || BELTS[0];
  const y = h * a.belt[0] - h, x0 = w * a.belt[1] - w / 2, x1 = w * a.belt[2] - w / 2;
  const th = h * 0.075, sag = h * 0.025;
  x.save();
  x.beginPath();
  x.moveTo(x0, y - th / 2); x.quadraticCurveTo((x0 + x1) / 2, y - th / 2 + sag, x1, y - th / 2);
  x.lineTo(x1, y + th / 2); x.quadraticCurveTo((x0 + x1) / 2, y + th / 2 + sag, x0, y + th / 2); x.closePath();
  let fill;
  if (B.pattern === "rainbow") { fill = x.createLinearGradient(x0, 0, x1, 0); B.c.forEach((c, i) => fill.addColorStop(i / (B.c.length - 1), c)); }
  else { fill = x.createLinearGradient(0, y - th / 2, 0, y + th / 2 + sag); fill.addColorStop(0, B.c[0]); fill.addColorStop(1, B.c[1]); }
  x.fillStyle = fill; x.fill();
  x.save(); x.clip();
  if (B.pattern === "dots") { x.fillStyle = "rgba(255,255,255,.8)"; for (let i = x0; i < x1; i += th * 0.9) { x.beginPath(); x.arc(i + th * 0.4, y + sag * 0.5, th * 0.17, 0, 7); x.fill(); } }
  if (B.pattern === "stripe") { x.fillStyle = B.c[0]; x.fillRect(x0, y - th / 2, x1 - x0, th + sag); x.fillStyle = "rgba(255,255,255,.9)"; for (let i = x0; i < x1; i += th) x.fillRect(i, y - th, th * 0.35, th * 2 + sag); }
  if (B.pattern === "shine") { const g = x.createLinearGradient(x0, y - th, x1, y + th); g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.75)"); g.addColorStop(0.7, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(x0, y - th, x1 - x0, th * 2 + sag); }
  // 천 주름 + 위쪽 빛
  x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = th * 0.12;
  x.beginPath(); x.moveTo(x0, y - th * 0.28); x.quadraticCurveTo((x0 + x1) / 2, y - th * 0.28 + sag, x1, y - th * 0.28); x.stroke();
  x.restore();
  x.lineWidth = Math.max(2, th * 0.1); x.strokeStyle = "rgba(40,30,40,.55)"; x.stroke();
  // 매듭(앞쪽 = 오른쪽)
  const kx = x0 + (x1 - x0) * 0.78, ky = y + sag * 0.6;
  x.fillStyle = B.c[B.c.length > 2 ? 0 : 1];
  x.beginPath(); x.ellipse(kx, ky, th * 0.5, th * 0.62, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(kx - th * 0.2, ky + th * 0.4); x.lineTo(kx - th * 0.45, ky + th * 1.35); x.lineTo(kx + th * 0.05, ky + th * 1.25); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
function drawHat(x, id, w, h, hatId) {
  if (!hatId || hatId === "none") return;
  const im = IMG["h_" + hatId]; if (!im) return;
  const a = ART[id] || ART.kkang;
  const m = w * a.hat[2] * 1.15, k = m / Math.max(im.width, im.height);   // 긴 쪽 기준(세로로 긴 댕기가 너무 커지지 않게)
  const hw = im.width * k, hh = im.height * k;
  x.drawImage(im, w * a.hat[0] - w / 2 - hw / 2, h * a.hat[1] - h - hh * 0.78, hw, hh);
}

/* 로봇 한 대 그리기. (fx, fy)=발 위치. o: {face(1=오른쪽 보기), sx, sy, rot(라디안), hue, belt, hat, flash(0~1), alpha, h} */
function drawRobot(x, id, fx, fy, o = {}) {
  const spr = robotSprite(id, o.hue); if (!spr) return { w: 120, h: 200 };
  const h = o.h || (ROBOTS[id] ? ROBOTS[id].h : 250), w = h * spr.width / spr.height;
  x.save();
  x.translate(fx, fy);
  if (o.alpha !== undefined) x.globalAlpha = o.alpha;
  x.rotate((o.rot || 0) * (o.face || 1));
  x.scale((o.sx || 1) * (o.face || 1), o.sy || 1);
  x.drawImage(spr, -w / 2, -h, w, h);
  drawBelt(x, id, w, h, o.belt || "blue");
  drawHat(x, id, w, h, o.hat);
  if (o.flash > 0) { const f = flashSprite(id); if (f) { x.globalAlpha = (o.alpha ?? 1) * o.flash; x.drawImage(f, -w / 2, -h, w, h); } }
  x.restore();
  return { w, h };
}
function drawCover(x, im, W, H, dx = 0, dy = 0, zoom = 1) {
  if (!im) return false;
  const s = Math.max(W / im.width, H / im.height) * zoom, iw = im.width * s, ih = im.height * s;
  x.drawImage(im, (W - iw) / 2 + dx, (H - ih) / 2 + dy, iw, ih);
  return true;
}
/* 로봇 얼굴 썸네일(목록·수첩용) — 위쪽 60%만 잘라 정사각형으로 */
const THUMB_CACHE = {};
function robotThumb(id, hue, size = 128, dark = false, lv = 0) {   // lv: 키운 단계 겉모습(쇠·놋쇠 팔, 바퀴·부스터 발)
  const key = id + "_" + (hue || 0) + "_" + size + (dark ? "_d" : "") + (lv > 1 ? "_L" + lv : "");
  if (THUMB_CACHE[key]) return THUMB_CACHE[key];
  if (IMG["s_" + id] && typeof drawSideRobot === "function") {   // 옆모습 몸통 + 팔다리로 서 있는 모습
    // 넉넉한 캔버스에 그린 뒤, 그려진 부분만 잘라 정사각형에 꽉 차게
    const T = document.createElement("canvas"); T.width = T.height = 400;
    const tx = T.getContext("2d");
    tx.translate(200, 360); drawSideRobot(tx, id, { F: {}, x: 0, gy: 0, h: 200, hue, belt: "blue", crouch: 0.1, rest: true, dt: 1, up: lv > 1 && typeof upLook === "function" ? upLook(id, lv) : null, legend: !dark && typeof tierOf === "function" && tierOf(id) === "legend" });
    const d = tx.getImageData(0, 0, 400, 400).data; let L = 400, R = 0, Tp = 400, B = 0;
    for (let yy = 0; yy < 400; yy += 2) for (let xx = 0; xx < 400; xx += 2) if (d[(yy * 400 + xx) * 4 + 3] > 20) { if (xx < L) L = xx; if (xx > R) R = xx; if (yy < Tp) Tp = yy; if (yy > B) B = yy; }
    const c = document.createElement("canvas"); c.width = c.height = size;
    const x = c.getContext("2d"), bw = R - L + 4, bhh = B - Tp + 4, k = size * 0.94 / Math.max(bw, bhh);
    x.drawImage(T, L - 2, Tp - 2, bw, bhh, (size - bw * k) / 2, size - bhh * k - size * 0.02, bw * k, bhh * k);
    if (dark) { x.globalCompositeOperation = "source-in"; x.fillStyle = "#3b4a63"; x.fillRect(0, 0, size, size); }
    try { return (THUMB_CACHE[key] = c.toDataURL()); } catch (e) { return ""; }
  }
  const spr = robotSprite(id, hue); if (!spr) return "";
  const c = document.createElement("canvas"); c.width = c.height = size;
  const x = c.getContext("2d");
  const s = size * 0.94 / Math.max(spr.width, spr.height);         // 온몸이 다 들어가게(발이 잘리지 않게)
  x.drawImage(spr, (size - spr.width * s) / 2, size - spr.height * s - size * 0.03, spr.width * s, spr.height * s);
  if (dark) { x.globalCompositeOperation = "source-in"; x.fillStyle = "#3b4a63"; x.fillRect(0, 0, size, size); }
  try { return (THUMB_CACHE[key] = c.toDataURL()); } catch (e) { return ""; }
}
