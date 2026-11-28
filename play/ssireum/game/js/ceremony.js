/* 장사 결정전 우승 의식 — 실제 씨름처럼 꽃가마에 오르고 그 대회 트로피를 받는다.
   한복 입은 마을 가마꾼 넷이 가마를 메고 들썩들썩 걸어 들어오고(지역마다 옷 빛깔이 조금 다름), 꽃가루가 날리고, 장사 칭호가 뜬다. 탭하면 건너뛴다. */
let CER = null;
const BEARER_TINT = {};
function bearerSprite(id, deg) {
  const im = IMG["p_" + id]; if (!im || !deg) return im;
  const key = id + "_" + deg; if (BEARER_TINT[key]) return BEARER_TINT[key];
  const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, cs = Math.cos(deg * Math.PI / 180), sn = Math.sin(deg * Math.PI / 180);
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], gg = a[i + 1], b = a[i + 2]; if (a[i + 3] < 10) continue;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
    const skin = r > 95 && gg > 55 && b > 35 && r > gg && gg >= b * 0.9 && r - b > 25 && sat < 0.62 && mx > 130;   // 살빛(따뜻하고 밝은 살구색)
    if (skin || sat < 0.18 || mx < 60) continue;                                                                       // 흰 옷·검은 머리·살빛은 그대로
    // 색조 회전(YIQ)
    const y = 0.299 * r + 0.587 * gg + 0.114 * b, I = 0.596 * r - 0.274 * gg - 0.322 * b, Q = 0.211 * r - 0.523 * gg + 0.312 * b;
    const I2 = I * cs - Q * sn, Q2 = I * sn + Q * cs;
    a[i] = y + 0.956 * I2 + 0.621 * Q2; a[i + 1] = y - 0.272 * I2 - 0.647 * Q2; a[i + 2] = y - 1.106 * I2 + 1.703 * Q2;
  }
  g.putImageData(d, 0, 0); return (BEARER_TINT[key] = c);
}
function playCeremony(winner, title, bg, then, trophy) {
  const friends = SV.owned.filter(r => r !== winner && IMG["s_" + r]);
  const carriers = [friends[0] || "nureong", friends[1] || "kettle"];
  CER = { winner, title, bg, then, trophy, t: 0, carriers, F: [{}, {}], parts: [], done: false };
  show("cer"); bgmPlay("cer"); SFX.cheer(1.2); setTimeout(() => SFX.gong(), 400);
}
function ceremonyEnd() { if (!CER || CER.done) return; CER.done = true; const f = CER.then; CER = null; f(); }
document.addEventListener("pointerdown", () => { if (CER && CER.t > 1.2) ceremonyEnd(); });

function drawCeremony(x, dt) {
  const C = CER; if (!C) return;
  C.t += dt;
  const H = LAYOUT.H, gy = H * 0.84, t = C.t;
  drawCover(x, IMG["bg_" + C.bg], 720, H, 0, -LAYOUT.bgShift);
  x.fillStyle = "rgba(255,240,200,.18)"; x.fillRect(0, 0, 720, H);
  // 모래판
  const g = x.createRadialGradient(360, gy, 30, 360, gy, 420); g.addColorStop(0, "#f3dfb2"); g.addColorStop(1, "#d2ad70");
  x.fillStyle = g; x.beginPath(); x.ellipse(360, gy + 10, 420, 90, 0, 0, 7); x.fill();
  // 가마 위치: 왼쪽에서 걸어 들어와 가운데에 선다
  const walk = Math.min(1, t / 2.2), ease = 1 - Math.pow(1 - walk, 2.2);
  const cx = -220 + ease * 580, bob = walk < 1 ? Math.abs(Math.sin(t * 7)) * 8 : Math.sin(t * 3) * 2;
  const h = 210, gap = 250, shoulder = gy - h * 0.62;
  x.save(); x.translate(360, gy); x.scale(1.12, 1.12); x.translate(-360, -gy);   // 가마 행렬 크기
  // 가마꾼 넷(뒷줄 둘 → 앞줄 둘). 걸음마다 번갈아 들썩, 지역마다 옷 빛깔(색조)을 조금 바꾼다
  const hueOf = { dano: 0, market: 40, sea: -70, snow: 150, final: 0 }[C.bg] || 0;   // 옷 빛깔만(살빛은 그대로)
  const bearer = (id, px, back) => {
    const im = bearerSprite(id, hueOf); if (!im) return;
    const bh = h * 1.5 * (back ? 0.92 : 1), bw = bh * im.width / im.height;
    x.save(); if (back) { x.globalAlpha = 0.95; x.filter = "brightness(0.88)"; }
    x.drawImage(im, px - bw / 2, gy - bh - bob * 0.8 + (back ? -10 : 0), bw, bh); x.restore();
  };
  const reach = 175;   // 가마 가운데에서 가마꾼까지(몸통 바깥)
  bearer("bearer3", cx - reach - 40, true); bearer("bearer4", cx + reach + 40, true);   // 뒷줄(조금 작고 어둡게, 반 걸음 바깥)
  // 가마: 긴 막대 + 붉은 몸통 + 지붕 + 꽃
  const by = gy - h * 1.5 * 0.7 - bob, bx = cx;   // 막대 = 가마꾼 어깨 높이
  x.save();
  x.strokeStyle = "#7a4a22"; x.lineWidth = 12; x.lineCap = "round"; x.beginPath(); x.moveTo(bx - 260, by); x.lineTo(bx + 260, by); x.stroke();   // 가마채: 네 가마꾼 어깨에 걸침
  x.fillStyle = "#c8323a"; x.strokeStyle = "#6b1a1e"; x.lineWidth = 4;
  x.beginPath(); x.roundRect ? x.roundRect(bx - 110, by - 150, 220, 150, 12) : x.rect(bx - 110, by - 150, 220, 150); x.fill(); x.stroke();
  x.fillStyle = "#ffd54a"; x.fillRect(bx - 110, by - 18, 220, 10); x.fillRect(bx - 110, by - 150, 220, 10);
  for (let k = 0; k < 4; k++) { x.fillStyle = "#ffd54a"; x.beginPath(); x.arc(bx - 75 + k * 50, by - 80, 14, 0, 7); x.fill(); x.fillStyle = "#c8323a"; x.beginPath(); x.arc(bx - 75 + k * 50, by - 80, 7, 0, 7); x.fill(); }
  bearer("bearer1", cx - reach, false); bearer("bearer2", cx + reach, false);   // 앞줄
  // 열린 가마: 몸통 위 단상에 장사 로봇이 서서 양손을 흔든다(머리부터 발끝까지 다 보이게)
  const wave = Math.sin(t * 6) * 0.08, top = by - 150;
  drawSideRobot(x, C.winner, { F: C.wF || (C.wF = {}), face: 1, x: bx, gy: top, h: 150, belt: "gold", hat: "crown", raise: { x: bx + 40, y: top - 175 + Math.sin(t * 8) * 14 }, lean: wave, dt });
  // 지붕 + 꽃 장식
  const roofY = by - 360;
  x.strokeStyle = "#7a4a22"; x.lineWidth = 8; x.beginPath(); x.moveTo(bx - 110, by - 150); x.lineTo(bx - 110, roofY + 10); x.moveTo(bx + 110, by - 150); x.lineTo(bx + 110, roofY + 10); x.stroke();
  x.fillStyle = "#2f5fb3"; x.strokeStyle = "#1b3570"; x.lineWidth = 4; x.beginPath(); x.moveTo(bx - 135, roofY + 12); x.quadraticCurveTo(bx, roofY - 70, bx + 135, roofY + 12); x.closePath(); x.fill(); x.stroke();
  for (let i = 0; i < 9; i++) {
    const fx2 = bx - 115 + i * 29, fy = roofY - Math.sin((i / 8) * Math.PI) * 42;
    x.fillStyle = ["#ff7aa8", "#ffd54a", "#ffffff"][i % 3];
    for (let p = 0; p < 5; p++) { const a = p * 1.2566 + t; x.beginPath(); x.arc(fx2 + Math.cos(a) * 7, fy + Math.sin(a) * 7, 6, 0, 7); x.fill(); }
    x.fillStyle = "#ffb000"; x.beginPath(); x.arc(fx2, fy, 4, 0, 7); x.fill();
  }
  x.restore();
  x.restore();
  // 꽃가루
  if (Math.random() < 0.9) C.parts.push({ x: Math.random() * 720, y: -20, vx: (Math.random() - 0.5) * 60, vy: 120 + Math.random() * 120, r: Math.random() * 6, c: ["#ff7aa8", "#ffd54a", "#7fd0ff", "#ffffff", "#9be37a"][Math.random() * 5 | 0] });
  for (let i = C.parts.length - 1; i >= 0; i--) {
    const p = C.parts[i]; p.x += (p.vx + Math.sin(t * 3 + i) * 30) * dt; p.y += p.vy * dt; p.r += dt * 4;
    if (p.y > H) { C.parts.splice(i, 1); continue; }
    x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-5, -3, 10, 6); x.restore();
  }
  // 황소 트로피 + 장사 칭호 (가마가 선 뒤)
  if (t > 2.2) {
    const k = Math.min(1, (t - 2.2) / 0.5), sc = 0.3 + k * 0.7 + Math.sin(t * 4) * 0.02;
    x.save(); x.translate(360, H * 0.2); x.scale(sc, sc);
    x.globalCompositeOperation = "lighter";
    const gl = x.createRadialGradient(0, 0, 10, 0, 0, 170); gl.addColorStop(0, "rgba(255,240,170,.9)"); gl.addColorStop(1, "rgba(255,200,60,0)");
    x.fillStyle = gl; x.beginPath(); x.arc(0, 0, 170, 0, 7); x.fill();
    x.globalCompositeOperation = "source-over";
    for (let i = 0; i < 12; i++) { x.save(); x.rotate(t * 0.6 + i * 0.5236); x.fillStyle = "rgba(255,230,140,.35)"; x.beginPath(); x.moveTo(0, 0); x.lineTo(-14, -230); x.lineTo(14, -230); x.fill(); x.restore(); }
    const tr = (C.trophy && IMG["tr_" + C.trophy]) || IMG.trophy; if (tr) x.drawImage(tr, -90, -100, 180, 180 * tr.height / tr.width);
    x.restore();
    x.save(); x.globalAlpha = k; x.textAlign = "center"; x.font = "78px 'Black Han Sans'"; { const w = x.measureText(C.title).width; if (w > 650) x.font = Math.floor(78 * 650 / w) + "px 'Black Han Sans'"; }   // 긴 영어 칭호가 세로 화면 밖으로 안 잘리게
    x.lineWidth = 14; x.strokeStyle = "#5b3a00"; x.strokeText(C.title, 360, H * 0.2 + 175);
    const tg = x.createLinearGradient(0, H * 0.2 + 120, 0, H * 0.2 + 180); tg.addColorStop(0, "#fff6b0"); tg.addColorStop(1, "#ffb300");
    x.fillStyle = tg; x.fillText(C.title, 360, H * 0.2 + 175);
    x.font = "28px 'Jua'"; x.fillStyle = "#fff"; x.lineWidth = 6; x.strokeStyle = "rgba(30,30,50,.7)";
    const sub = t > 3 ? (C.trophy ? t_("cerSubT", { tr: tn("tro_" + C.trophy) }) : t_("cerSub")) : ""; { const w = x.measureText(sub).width; if (w > 660) x.font = Math.floor(28 * 660 / w) + "px 'Jua'"; } x.strokeText(sub, 360, H * 0.2 + 225); x.fillText(sub, 360, H * 0.2 + 225);
    x.restore();
  }
  if (t > 6.5) ceremonyEnd();
}
function t_(k, o) { return t(k, o); }
