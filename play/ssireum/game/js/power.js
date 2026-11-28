/* ═════════════ 기운 효과(입자) ═════════════
   기술·「완벽!」·필살 때 내 로봇 몸에서 솟는 기운. 전체이용가: 상대를 태우거나 다치게 하는 표현 없음 —
   모두 「내 로봇이 힘을 내는 기운」이다. 손이 맞닿는 자리에서는 튀지 않는다(몸 둘레·발밑·등 뒤에서만).
   색은 단청(주홍·청록·금), 무늬는 태극·구름무늬. 효과 상점에서 바꿔 입는다(GEAR.power).
   입자는 그릇마다 상한을 두고, 느린 폰이면(PFX_LOW) 절반만 만든다. */
let PFX_LOW = false;
const PFX_SKIN = {
  dancheong: { pal: ["#e8452c", "#1fa38a", "#f2c14e"], flame: 1,   spark: 0.6, motif: "cloud" },
  flame:   { pal: ["#ff6a1a", "#ffb52e", "#fff1a8"], flame: 1.8, spark: 0.5, motif: "cloud" },
  bolt:    { pal: ["#7fd8ff", "#fff27a", "#ffffff"], flame: 0.4, spark: 1.8, motif: "bolt" },
  petal:   { pal: ["#ff9cc0", "#ffffff", "#ff6fa0"], flame: 0.4, spark: 0.3, motif: "petal" },
  dragon:  { pal: ["#ffd54a", "#ff9a2a", "#fff6c8"], flame: 1.2, spark: 1,   motif: "dragon" },
};
function pfxPool() { return { parts: [], ribbons: [] }; }
function pfxSkin(id) { return PFX_SKIN[id] || PFX_SKIN.dancheong; }
function pfxAdd(pool, p) { const cap = PFX_LOW ? 150 : 320; if (pool.parts.length >= cap) pool.parts.shift(); pool.parts.push(p); }
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

/* 몸 B = { x, y(몸 가운데), w, h(몸 크기), gy(땅), side(바라보는 쪽) } */
function pfxAura(pool, B, skinId, k, dt) {                // 계속 타오르는 기운(기운 가득·필살 중). k 0~1
  const S = pfxSkin(skinId), m = (PFX_LOW ? 0.5 : 1) * k;
  if (Math.random() < dt * 34 * m * S.flame) {             // 몸 둘레에서 솟는 불꽃 혀
    const a = rnd(0, Math.PI * 2);
    pfxAdd(pool, { k: "fl", back: Math.random() < 0.95, x: B.x + Math.cos(a) * B.w * 0.58, y: B.y + Math.sin(a) * B.h * 0.42 + B.h * 0.1, vx: rnd(-20, 20), vy: rnd(-260, -160), life: rnd(0.4, 0.7), t: 0, s: B.h * rnd(0.12, 0.2), c: pick(S.pal) });
  }
  if (Math.random() < dt * 20 * m) pfxAdd(pool, { k: "fl", back: true, x: B.x + rnd(-0.5, 0.5) * B.w * 1.1, y: B.gy - 4, vx: 0, vy: rnd(-220, -120), life: rnd(0.35, 0.6), t: 0, s: B.h * rnd(0.08, 0.13), c: pick(S.pal) });   // 발밑
  if (Math.random() < dt * 14 * m * S.spark) pfxSpark(pool, B, S, 1);
  if (S.motif === "petal" && Math.random() < dt * 16 * m) pfxPetal(pool, B, S);
  if (S.motif === "bolt" && Math.random() < dt * 3 * m) pool.parts.push({ k: "bo", x: B.x + rnd(-0.5, 0.5) * B.w, y: B.y - B.h * rnd(0.1, 0.5), s: B.h * 0.5, life: 0.14, t: 0, c: pick(S.pal), seed: Math.random() * 99 });
  if (S.motif === "dragon" && !pool.ribbons.length) pool.ribbons.push({ t: 0, life: 99, B, c: S.pal[0] });
  for (const r of pool.ribbons) r.B = B, r.on = k;
}
function pfxSpark(pool, B, S, pw) {                       // 금속 몸에서 튀는 스파크(몸 가장자리에서 바깥으로)
  const a = rnd(-Math.PI, 0), ex = B.x + Math.cos(a) * B.w * 0.45, ey = B.y + Math.sin(a) * B.h * 0.4;
  if (Math.abs(ex - (B.x + B.side * B.w * 0.5)) < B.w * 0.2 && ey > B.y - B.h * 0.1) return;   // 맞잡은 손 쪽은 비운다
  const v = rnd(260, 520) * pw;
  pfxAdd(pool, { k: "sk", x: ex, y: ey, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.25, 0.45), t: 0, s: rnd(10, 18) * pw, c: pick(S.pal) });
}
function pfxPetal(pool, B, S) {
  const a = rnd(0, Math.PI * 2);
  pfxAdd(pool, { k: "pt", x: B.x + Math.cos(a) * B.w * 0.7, y: B.y + Math.sin(a) * B.h * 0.5, vx: rnd(-60, 60) - B.side * 80, vy: rnd(-90, -20), life: rnd(0.9, 1.4), t: 0, s: rnd(7, 12), r: rnd(0, 6), vr: rnd(-6, 6), c: pick(S.pal) });
}
/* 한 번 터지는 기운. lv 1=기술, 2=완벽·넘어뜨리기, 3=필살·결정타 */
function pfxBurst(pool, B, skinId, lv) {
  const S = pfxSkin(skinId), m = PFX_LOW ? 0.5 : 1, n = (lv === 1 ? 18 : lv === 2 ? 34 : 54) * m;
  pfxAdd(pool, { k: "bl", x: B.x, y: B.y, life: 0.3 + lv * 0.1, t: 0, s: B.h * (0.6 + lv * 0.3), c: S.pal[lv === 3 ? 2 : 0], a: [0, 0.35, 0.6, 0.8][lv] });        // 빛 번짐
  for (let i = 0; i < n * S.flame * 0.7; i++) { const a = rnd(0, Math.PI * 2), fr = Math.random() < 0.06; pfxAdd(pool, { k: "fl", back: !fr, x: B.x + Math.cos(a) * B.w * (fr ? 0.62 : 0.5), y: B.y + Math.sin(a) * B.h * 0.48, vx: Math.cos(a) * rnd(40, 120), vy: rnd(-380, -200) * (0.7 + lv * 0.15), life: rnd(0.45, 0.8), t: 0, s: B.h * rnd(0.12, 0.2) * (0.8 + lv * 0.2), c: pick(S.pal) }); }
  for (let i = 0; i < n * 0.5 * S.spark; i++) pfxSpark(pool, B, S, 0.9 + lv * 0.25);
  for (let i = 0; i < n * 0.4; i++) pfxAdd(pool, { k: "fl", back: true, x: B.x - B.side * B.w * rnd(0.3, 0.7), y: B.gy - 4, vx: -B.side * rnd(30, 120), vy: rnd(-300, -150), life: rnd(0.4, 0.7), t: 0, s: B.h * rnd(0.1, 0.16), c: pick(S.pal) });   // 발밑·등 뒤
  if (lv >= 2) pfxAdd(pool, { k: "tg", x: B.x, y: B.y, gy: B.gy, life: 0.55 + lv * 0.1, t: 0, s: B.h * (0.5 + lv * 0.15) });                         // 태극 고리
  if (S.motif === "cloud" || lv === 3) for (let i = 0; i < (lv === 3 ? 6 : lv === 2 ? 3 : 1) * m; i++) { const a = rnd(0, Math.PI * 2); pfxAdd(pool, { k: "cl", back: true, x: B.x + Math.cos(a) * B.w * 0.8, y: B.y + Math.sin(a) * B.h * 0.55, vx: Math.cos(a) * 60, vy: -30, life: 0.9, t: 0, s: B.h * 0.16, c: pick(S.pal) }); }
  if (S.motif === "petal") for (let i = 0; i < n * 0.6; i++) pfxPetal(pool, B, S);
  if (S.motif === "bolt") for (let i = 0; i < lv * 2; i++) pfxAdd(pool, { k: "bo", x: B.x + rnd(-0.6, 0.6) * B.w, y: B.y - B.h * rnd(0, 0.6), s: B.h * rnd(0.5, 0.8), life: 0.18, t: 0, c: pick(S.pal), seed: Math.random() * 99 });
  if (S.motif === "dragon" && lv >= 2) pool.ribbons.push({ t: 0, life: 1.2, B, c: S.pal[0], burst: true });
}
function pfxUpdate(pool, dt) {
  const P = pool.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t += dt;
    if (p.k === "sk") { p.vy += 900 * dt; p.vx *= 0.97; }
    if (p.k === "fl") { p.vx *= 0.96; p.vy *= 0.97; }
    if (p.k === "pt") { p.vy += 40 * dt; p.r += p.vr * dt; }
    if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; }
    if (p.t >= p.life) P.splice(i, 1);
  }
  for (let i = pool.ribbons.length - 1; i >= 0; i--) { const r = pool.ribbons[i]; r.t += dt; if (r.t > r.life || (!r.burst && !(r.on > 0))) pool.ribbons.splice(i, 1); else if (!r.burst) r.on = 0; }
}
/* 밝은 모래판·하늘 위에서도 보이게: 모양은 보통 칠(진한 색 테두리 + 밝은 속), 빛 번짐만 더하기 혼합 */
function flameTongue(x, cx, by, s, c, a) {               // 아래가 둥글고 위가 뾰족한 불꽃 혀(by = 밑동)
  x.globalAlpha = a; x.fillStyle = c;
  x.beginPath(); x.moveTo(cx, by - s * 1.9); x.bezierCurveTo(cx + s * 0.75, by - s * 0.9, cx + s * 0.62, by, cx, by); x.bezierCurveTo(cx - s * 0.62, by, cx - s * 0.75, by - s * 0.9, cx, by - s * 1.9); x.fill();
  x.fillStyle = "rgba(255,250,225,.95)"; x.beginPath(); x.moveTo(cx, by - s * 1.1); x.bezierCurveTo(cx + s * 0.35, by - s * 0.5, cx + s * 0.3, by - s * 0.05, cx, by - s * 0.05); x.bezierCurveTo(cx - s * 0.3, by - s * 0.05, cx - s * 0.35, by - s * 0.5, cx, by - s * 1.1); x.fill();
}
function pfxDraw(pool, x, back) {
  x.save();
  for (const p of pool.parts) {
    const isBack = p.back || p.k === "bl" || p.k === "tg" || p.k === "cl";   // 빛 번짐·태극·구름무늬는 늘 몸 뒤
    if (isBack !== back) continue;
    const f = 1 - p.t / p.life;
    x.globalCompositeOperation = "source-over";
    if (p.k === "fl") {                                    // 불꽃 혀: 솟으며 줄어들고 흔들림
      const s = p.s * (p.back ? 1.25 : 0.8) * (0.35 + f * 0.75), wob = Math.sin(p.t * 30 + p.x) * s * 0.12;
      flameTongue(x, p.x + wob, p.y, s, p.c, Math.min(1, f * 1.6) * (p.back ? 0.9 : 0.35));
      if (!PFX_LOW && f > 0.5) { x.globalCompositeOperation = "lighter"; x.globalAlpha = (f - 0.5) * 0.8; x.drawImage(glowSprite(p.c), p.x - s, p.y - s * 1.6, s * 2, s * 2); }
    } else if (p.k === "sk") {                             // 스파크: 속도 방향 줄
      x.globalAlpha = f; x.strokeStyle = p.c; x.lineWidth = 6; x.lineCap = "round";
      x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); x.stroke();
      x.strokeStyle = "#fffbe8"; x.lineWidth = 2.5; x.stroke();
    } else if (p.k === "bl") {                             // 빛 번짐
      x.globalCompositeOperation = "lighter"; x.globalAlpha = Math.min(0.45, f * (p.a || 0.6)); const s = p.s * (1.1 - f * 0.4); x.drawImage(glowSprite(p.c), p.x - s, p.y - s, s * 2, s * 2);   // 밝기 상한(하얗게 날아가지 않게)
    } else if (p.k === "tg") {                             // 태극 고리: 주홍·청록 반원이 돌며 퍼짐
      const R = p.s * (0.6 + (1 - f) * 1.3), a0 = (1 - f) * 5; x.save(); x.translate(p.x, p.gy || p.y); x.scale(1, 0.28); x.translate(-p.x, -p.y);   // 발밑 바닥에 납작하게
      x.globalAlpha = Math.min(1, f * 1.5); x.lineWidth = 16 * f + 3;
      x.strokeStyle = "#e8452c"; x.beginPath(); x.arc(p.x, p.y, R, a0, a0 + Math.PI); x.stroke();
      x.strokeStyle = "#1fa38a"; x.beginPath(); x.arc(p.x, p.y, R, a0 + Math.PI, a0 + Math.PI * 2); x.stroke();
      x.strokeStyle = "rgba(255,240,200,.9)"; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, R * 0.82, -a0, -a0 + Math.PI * 1.4); x.stroke(); x.restore();
    } else if (p.k === "cl") {                             // 구름무늬: 말려 들어가는 소용돌이 셋
      x.globalAlpha = Math.min(1, f * 1.4); x.strokeStyle = p.c; x.lineWidth = 7; x.lineCap = "round"; const s = p.s * (0.7 + (1 - f) * 0.5);
      for (const [dx, sc] of [[-s * 0.7, 0.7], [0, 1], [s * 0.7, 0.7]]) { x.beginPath(); for (let a = 0; a < 9; a += 0.35) x.lineTo(p.x + dx + Math.cos(a) * a * s * 0.06 * sc, p.y + Math.sin(a) * a * s * 0.06 * sc); x.stroke(); }
    } else if (p.k === "pt") {
      x.globalAlpha = Math.min(1, f * 2); x.fillStyle = p.c; x.strokeStyle = "rgba(200,60,110,.6)"; x.lineWidth = 1.5;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.beginPath(); x.ellipse(0, 0, p.s * 0.55, p.s * 1.1, 0, 0, 7); x.fill(); x.stroke(); x.restore();
    } else if (p.k === "bo") {                             // 번개: 몸 둘레의 짧은 지그재그(손 쪽 아님)
      x.globalAlpha = f; x.strokeStyle = p.c; x.lineWidth = 7; x.lineJoin = "round"; x.beginPath(); let yy = p.y - p.s / 2, xx = p.x; x.moveTo(xx, yy);
      for (let i = 1; i <= 5; i++) { xx = p.x + Math.sin(p.seed + i * 2.3) * p.s * 0.18; yy = p.y - p.s / 2 + p.s * i / 5; x.lineTo(xx, yy); } x.stroke();
      x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.stroke();
    }
  }
  x.globalCompositeOperation = "lighter";
  if (!back) for (const r of pool.ribbons) {               // 황금 용 기운: 몸을 휘감아 오르는 비늘 띠
    const B = r.B, k = r.burst ? Math.max(0, 1 - r.t / r.life) : 0.8, n = PFX_LOW ? 14 : 26;
    for (let i = 0; i < n; i++) {
      const u = i / n, a = r.t * 4 + u * 7, rx = B.x + Math.cos(a) * B.w * (0.55 + u * 0.15), ry = B.gy - B.h * 0.1 - u * B.h * 1.2 + Math.sin(a) * B.h * 0.08;
      const s = B.h * (0.07 + (1 - u) * 0.05) * (i === n - 1 ? 1.8 : 1);
      x.globalAlpha = k * (0.35 + u * 0.65); x.drawImage(glowSprite(i === n - 1 ? "#fff6c8" : r.c), rx - s, ry - s, s * 2, s * 2);
    }
  }
  x.restore();
}
