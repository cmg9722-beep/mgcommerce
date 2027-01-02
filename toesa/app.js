const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], won = n => Math.round(n).toLocaleString('ko-KR') + '원';
const now = new Date(), today = new Date(+now - now.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), K = s => { const d = C.D(s); return d ? C.ko(d, 0) : '○월 ○일'; }, MD = s => K(s).replace(/^\d+년 /, '');
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', 2200); };
async function copy(s) { try { await navigator.clipboard.writeText(s); } catch (e) { const a = document.createElement('textarea'); a.value = s; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return toast('복사가 막혀 있습니다. 글을 길게 눌러 복사해 주세요'); } toast('복사했습니다'); }
const num = e => +String(e.value).replace(/\D/g, '') || 0;
{ const m = $('.menu'), a = $('.menu [aria-current]'); if (a) m.scrollLeft = a.offsetLeft - (m.clientWidth - a.offsetWidth) / 2; }
$$('input[data-won]').forEach(e => e.addEventListener('input', () => { const n = num(e); e.value = n ? n.toLocaleString('ko-KR') : ''; }));
$$('.say').forEach(e => { const b = document.createElement('button'); b.type = 'button'; b.className = 'cp'; b.textContent = '복사'; b.setAttribute('aria-label', '이 문구 복사'); b.onclick = () => copy($('p', e).innerText); e.append(b); });
const val = (f, n) => (f.elements[n]?.value ?? '').trim();

/* 첫 화면: 전할 말 만들기 */
const F = $('#make'); if (F) {
  const d = F.elements.last; d.value = C.S(C.mon(C.D(today), 1)); let ch = 'sms';
  const R = { personal: '개인 사정으로', health: '건강이 좋지 않아', family: '집안 사정으로', job: '다른 일을 하게 되어', study: '학업 때문에', none: '' };
  const N = {
    good: ['보낸 뒤 사직서를 따로 내면 날짜가 분명해집니다.'],
    scared: ['문자도 사직 의사를 전하는 방법입니다. 보낸 화면을 꼭 캡처해 두세요.', '회사 규칙에 사직서를 내라고 되어 있으면 사직서도 함께 내세요.'],
    refused: ['회사가 받아 주지 않아도 퇴사할 수 있습니다. <a href="/toesa/angonwajum/">언제 끝나는지 날짜 계산하기</a>', '전화로만 말하지 말고 글로 남기세요. 보낸 날짜가 기준이 됩니다.'],
    now: ['회사가 동의하면 오늘 바로 끝납니다. 동의하지 않으면 법에서 정한 날까지 결근으로 처리될 수 있습니다. <a href="/toesa/angonwajum/">그 날짜 계산하기</a>', '결근이 길어지면 퇴직금이 줄어들 수 있으니, 되도록 날짜를 합의하세요.'],
    probation: ['수습 기간에도 일한 날의 월급은 받습니다.'],
    alba: ['일한 날까지의 돈은 그만둔 날부터 14일 안에 받아야 합니다.', '1년 넘게, 일주일에 15시간 이상 일했다면 <a href="/toesa/toejikgeum/">퇴직금</a>도 있습니다.'],
    bully: ['「개인 사정」이라고 쓰지 마세요. 나중에 실업급여를 신청할 때 불리할 수 있습니다.', '문자, 녹음, 날짜별 메모를 먼저 챙기세요. 상담은 고용노동부 1350(국번 없이)입니다.'],
    fired: ['그 자리에서 사직서에 서명하지 마세요. 「개인 사정」으로 적힌 사직서는 실업급여에 불리할 수 있습니다.', '권유를 받아들일지는 본인이 정합니다. 거절해도 됩니다.']
  };
  const text = () => {
    const s = val(F, 'sit'), to = val(F, 'to') || '팀장님', me = val(F, 'me') || '○○○', hi = `${to}, 안녕하세요. ${me}입니다.`, r = R[val(F, 'why')], rs = r ? r + ' ' : '', day = MD(d.value), sh = val(F, 'tone') == 'short';
    const B = {
      good: sh ? [`${rs}${day}까지 근무하고 퇴사하려고 합니다.`, '인수인계는 그 전에 마치겠습니다.', '그동안 감사했습니다.'] : [`드릴 말씀이 있습니다. ${rs}${day}까지 근무하고 퇴사하려고 합니다.`, '남은 기간 동안 맡은 일을 정리하고 인수인계까지 잘 마치겠습니다.', '그동안 챙겨 주셔서 감사했습니다.'],
      scared: sh ? [`글로 말씀드려 죄송합니다. ${rs}${day}까지 근무하고 퇴사하겠습니다.`, '확인하시면 답장 부탁드립니다.'] : ['직접 뵙고 말씀드려야 하는데, 글로 먼저 말씀드려 죄송합니다.', `오래 고민했고, ${rs}${day}까지 근무하고 퇴사하기로 결정했습니다.`, '필요한 절차와 인수인계는 알려 주시는 대로 따르겠습니다. 확인하시면 답장 부탁드립니다.'],
      refused: sh ? [`전에 말씀드린 대로 ${day}까지 근무하고 퇴사하겠습니다. 결정은 바뀌지 않습니다.`, '확인 답장 부탁드립니다.'] : [`전에 말씀드린 대로 ${rs}${day}까지 근무하고 퇴사하겠습니다.`, '충분히 생각하고 내린 결정이라 바뀌지 않습니다. 이 글로 사직 의사를 다시 분명히 전합니다.', '사직서가 필요하시면 바로 드리겠습니다. 받으셨으면 확인 답장 부탁드립니다.'],
      now: sh ? [`갑자기 말씀드려 죄송합니다. ${rs}오늘까지만 근무하고 퇴사하고 싶습니다.`, '가능한지 답장 부탁드립니다.'] : [`갑자기 말씀드려 정말 죄송합니다. ${rs}더 근무하기가 어려워, 오늘(${MD(today)})까지만 근무하고 퇴사하고 싶습니다.`, '하던 일은 글로 정리해서 보내 드리고, 궁금하신 점은 전화나 문자로 답해 드리겠습니다.', '오늘 날짜로 처리해 주실 수 있는지 답장 부탁드립니다.'],
      probation: sh ? [`입사한 지 얼마 되지 않아 죄송합니다. ${rs}${day}까지 근무하고 그만두려고 합니다.`, '그동안 감사했습니다.'] : ['입사한 지 얼마 되지 않아 이런 말씀을 드려 죄송합니다.', `일을 해 보며 고민했는데, ${rs}${day}까지 근무하고 그만두려고 합니다.`, '더 늦기 전에 말씀드리는 것이 맞다고 생각했습니다. 가르쳐 주셔서 감사했습니다.'],
      alba: sh ? [`${rs}${day}까지만 일하고 그만두려고 합니다.`, '그동안 감사했습니다.'] : [`${rs}${day}까지만 일하고 그만두려고 합니다.`, '다음 사람을 구하실 수 있게 미리 말씀드립니다. 남은 날은 빠지지 않고 나오겠습니다.', '그동안 감사했습니다.'],
      bully: sh ? [`직장에서 겪은 일로 더 근무하기 어려워 ${day}까지 근무하고 퇴사하겠습니다.`, '확인 답장 부탁드립니다.'] : [`직장에서 겪은 일로 근무를 계속하기가 어려워, ${day}까지 근무하고 퇴사하겠습니다.`, '퇴사하는 이유는 개인 사정이 아니라 이 일 때문입니다.', '퇴사 절차는 글로 안내해 주시고, 받으셨으면 확인 답장 부탁드립니다.'],
      fired: sh ? ['회사에서 퇴사를 권하신 것과 관련해 확인 부탁드립니다.', '퇴사 사유(권고사직), 날짜, 정산 금액을 글로 알려 주시면 보고 답드리겠습니다.'] : ['회사에서 퇴사를 권하신 것과 관련해 확인을 부탁드립니다.', '제가 먼저 그만두겠다고 한 것이 아니라 회사의 권유로 이해하고 있습니다.', '퇴사 사유(권고사직), 날짜, 퇴직금과 남은 연차 정산 내용을 글로 알려 주시면 살펴보고 답드리겠습니다.']
    }[s];
    if (ch == 'call') { const T = x => x.replace('이 글로 사직', '사직').replace('글로 먼저', '전화로 먼저').replace(/^글로 말씀/, '전화로 말씀').replace('오늘 날짜로 처리해 주실 수 있는지 답장 부탁드립니다.', '오늘 날짜로 처리해 주실 수 있을까요?').replace('가능한지 답장 부탁드립니다.', '괜찮으실까요?').replace('안내해 주시고, 받으셨으면 확인 답장 부탁드립니다.', '안내해 주시면 감사하겠습니다.').replace(/ ?(받으셨으면 |확인하시면 )?(확인 )?답장 부탁드립니다\./, ''); return [`「${hi} 지금 잠깐 통화 괜찮으세요?」`, ...B.map(T).filter(Boolean).map(x => `「${x}」`), s == 'fired' ? '(바로 답하라고 하면) 「지금 답하기는 어렵습니다. 글로 받아 보고 말씀드리겠습니다.」' : '(붙잡으시면) 「말씀은 감사하지만, 이미 정한 일입니다.」', '(마지막에) 「지금 말씀드린 내용은 문자로도 남겨 두겠습니다.」'].join('\n\n'); }
    if (ch == 'mail') return [hi, ...B, `${me} 드림`].join('\n\n'); return [hi, ...B].join('\n');
  };
  const subj = () => val(F, 'sit') == 'fired' ? '퇴사 권유 내용 확인 요청' : `퇴사 말씀드립니다 - ${val(F, 'me') || '○○○'}`;
  const draw = () => {
    const s = val(F, 'sit'); $('#why').hidden = s == 'bully' || s == 'fired'; $('#lastb').hidden = s == 'now' || s == 'fired'; $('#out').value = text(); $('#out').style.height = 'auto'; $('#out').style.height = $('#out').scrollHeight + 4 + 'px';
    $('#tip').innerHTML = N[s].map(x => `<li>${x}</li>`).join(''); $('#subj').hidden = ch != 'mail'; $('#subj b').textContent = subj(); $$('[data-ch]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ch == ch)); $('#sms').hidden = ch != 'sms'; $('#mail').hidden = ch != 'mail'; $('#ics').hidden = s == 'now' || s == 'fired';
  };
  F.addEventListener('input', draw); $$('[data-ch]').forEach(b => b.onclick = () => { ch = b.dataset.ch; draw(); });
  const ok = () => { if (/○/.test($('#out').value)) { toast('이름과 날짜를 먼저 채워 주세요'); F.elements.me.focus(); return 0; } return 1; };
  $('#copy').onclick = () => copy($('#out').value);
  $('#sms').onclick = () => ok() && (location.href = (/iPhone|iPad|Mac/.test(navigator.userAgent) ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent($('#out').value));
  $('#mail').onclick = () => ok() && (location.href = `mailto:?subject=${encodeURIComponent(subj())}&body=${encodeURIComponent($('#out').value.replace(/\n/g, '\r\n'))}`);
  if (navigator.share) $('#share').hidden = false; $('#share').onclick = () => ok() && navigator.share({ text: $('#out').value }).catch(() => { });
  /* 일정 이름에는 퇴사라는 말을 넣지 않는다. 회사 달력과 이어져 있을 수 있다 */
  $('#ics').onclick = () => { const w = val(F, 'when') || today, e = C.S(C.add(C.D(w), 1)), z = x => x.replace(/-/g, ''); save('할일.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MG Commerce//KO', 'BEGIN:VEVENT', `UID:${Date.now()}@mgcommerce.net`, `DTSTAMP:${z(today)}T000000Z`, `DTSTART;VALUE=DATE:${z(w)}`, `DTEND;VALUE=DATE:${z(e)}`, 'SUMMARY:준비한 글 보내기', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:준비한 글 보내기', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')); };
  F.elements.when.value = today; draw();
}
function save(n, t, s) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: t + ';charset=utf-8' })); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

/* 사직서 */
const P = $('#paperf'); if (P) {
  P.elements.write.value = today; P.elements.last.value = C.S(C.mon(C.D(today), 1));
  const draw = () => { $$('[data-v]').forEach(e => { const k = e.dataset.v, v = val(P, k); e.textContent = k == 'last' || k == 'write' ? K(v) : v || (k == 'why' ? '개인 사정' : k == 'co' ? '○○○ 대표' : ' '); }); }; P.addEventListener('input', draw); draw();
  $('#print').onclick = () => { if (!val(P, 'me')) { toast('이름을 먼저 적어 주세요'); P.elements.me.focus(); return; } window.print(); };
  const c = $('#sign'), x = c.getContext('2d'); let on = 0, used = 0; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#111'; const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { on = 1; used = 1; c.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pt(e)); x.lineTo(...pt(e)); x.stroke(); }; c.onpointermove = e => { if (on) { x.lineTo(...pt(e)); x.stroke(); } }; c.onpointerup = c.onpointercancel = () => { on = 0; if (used) { $('#sg').src = trim(); $('#sg').hidden = false; $('#seal').hidden = true; } };
  /* 쓴 부분만 잘라 내어 작게 찍히지 않게 */
  const trim = () => { const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data; let a = W, b = H, e = 0, f = 0; for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (d[(y * W + i) * 4 + 3]) { a = Math.min(a, i); e = Math.max(e, i); b = Math.min(b, y); f = Math.max(f, y); } const o = document.createElement('canvas'); o.width = e - a + 1; o.height = f - b + 1; o.getContext('2d').drawImage(c, -a, -b); return o.toDataURL(); };
  $('#unsign').onclick = () => { x.clearRect(0, 0, c.width, c.height); used = 0; $('#sg').hidden = true; $('#sg').removeAttribute('src'); $('#seal').hidden = false; };
}
const show = (e, h) => { e.innerHTML = h; e.hidden = false; }, big = (l, v) => `<p class="lb">${l}</p><p class="num">${v}</p>`;
/* 퇴직금 */
const T = $('#sev'); if (T) { T.elements.last.value = today; const f = () => {
  const r = C.severance({ start: val(T, 'start'), last: val(T, 'last'), pay3: num(T.elements.p1) + num(T.elements.p2) + num(T.elements.p3), bonus: num(T.elements.bonus), leave: num(T.elements.leave), fixed: num(T.elements.fixed), week: +val(T, 'week') || 0 }), o = $('#res');
  if (r.err) return show(o, `<p>${r.err}</p>`); if (r.no) return show(o, `<p><b>${r.no}</b></p><p class="s">일한 날: ${r.days.toLocaleString()}일</p>`);
  show(o, big('예상 퇴직금(세금 떼기 전)', won(r.sum)) + `<table><tr><th>일한 날</th><td>${r.days.toLocaleString()}일</td></tr><tr><th>하루 평균임금</th><td>${won(r.avg)} <small>최근 3개월 ${r.span}일로 나눔</small></td></tr>${r.ord ? `<tr><th>하루 통상임금</th><td>${won(r.ord)}</td></tr>` : ''}<tr><th>계산에 쓴 값</th><td>${r.used}${r.ord ? ' <small>둘 중 큰 쪽</small>' : ''}</td></tr><tr><th>받아야 하는 날</th><td>${C.ko(C.D(r.due))}까지</td></tr></table>`); };
  T.addEventListener('input', f); T.onsubmit = e => { e.preventDefault(); f(); $('#res').scrollIntoView({ behavior: 'smooth', block: 'center' }); }; $('#same').onclick = () => { T.elements.p2.value = T.elements.p3.value = T.elements.p1.value; f(); }; }
/* 연차 */
const Y = $('#lv'); if (Y) { const f = () => { const o = $('#res'), n = +val(Y, 'n') || 0, p = num(Y.elements.fixed), w = +val(Y, 'week') || 0, s = val(Y, 'start'); let h = ''; if (val(Y, 'small') == 'y') return show(o, '<p><b>일하는 사람이 5명 미만인 회사는 법으로 정한 연차가 없습니다.</b></p><p class="s">근로계약서에 연차를 준다고 적혀 있으면 계약대로 받을 수 있습니다.</p>'); if (w < 15) return show(o, '<p><b>일주일에 15시간 미만으로 일하면 법으로 정한 연차가 없습니다.</b></p>');
  if (p && n) h += big('예상 연차수당(세금 떼기 전)', won(C.leavePay(p, w, n))) + `<p class="s">하루 통상임금 ${won(C.ordinary(p, w))} × ${n}일</p>`; const g = s && C.leaveDays(s, today); if (g) h += `<p class="s">입사일로 따지면 ${g.years ? `만 ${g.years}년이 지나, 지난 1년을 80% 이상 출근했다면 올해 몫은 <b>${g.now}일</b>입니다.` : `아직 1년이 안 되어, 한 달 개근할 때마다 1일씩 지금까지 최대 <b>${g.now}일</b>입니다.`}</p>`; show(o, h || '<p>월급과 남은 연차 수를 넣어 주세요</p>'); };
  Y.addEventListener('input', f); Y.onsubmit = e => { e.preventDefault(); f(); }; }
/* 끝나는 날 */
const E = $('#endf'); if (E) { E.elements.notice.value = today; const s = E.elements.first; for (let i = 1; i < 29; i++) s.add(new Option(`매달 ${i}일`, i)); const f = () => { const k = val(E, 'kind'); $('#fb').hidden = k != 'month'; const o = $('#res'); if (k == 'term') return show(o, '<p><b>계약 기간이 정해져 있으면 날짜 계산이 다릅니다.</b></p><p class="s">회사와 날짜를 합의하는 것이 가장 좋습니다. 부득이한 사유가 있으면 기간 중에도 그만둘 수 있지만, 그 사유가 본인 잘못으로 생겼다면 손해를 물어야 할 수 있습니다(민법 661조). 1350에서 먼저 상담받으세요.</p>'); const r = C.ends({ notice: val(E, 'notice'), kind: k, first: +s.value }); if (!r) return show(o, '<p>말한 날을 넣어 주세요</p>'); show(o, big('회사가 끝까지 안 받아 줘도', C.ko(C.D(r)) + '이 지나면 끝') + '<p class="s">회사가 받아 주면 서로 정한 날에 더 빨리 끝납니다. 회사 규칙이나 계약에 정한 날이 있으면 그 날짜도 함께 확인하세요.</p>'); }; E.addEventListener('input', f); f(); }
/* 챙길 것 */
$$('.ck input').forEach(e => e.addEventListener('change', () => { const a = $$('.ck input'), n = a.filter(x => x.checked).length; $('#cn').textContent = `${a.length}개 중 ${n}개 챙김`; }));
