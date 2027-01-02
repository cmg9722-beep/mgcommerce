/* 날짜와 돈 계산. 화면과 시험이 같은 파일을 쓴다 */
(function (g) {
  const D = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return null; const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3])); return d.getUTCMonth() == m[2] - 1 ? d : null; };
  const S = d => d.toISOString().slice(0, 10), add = (d, n) => new Date(+d + n * 864e5), gap = (a, b) => Math.round((b - a) / 864e5);
  const mon = (d, n) => { const y = d.getUTCFullYear(), m = d.getUTCMonth() + n, last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))); };
  const ko = (d, w = 1) => `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일` + (w ? `(${'일월화수목금토'[d.getUTCDay()]})` : '');
  /* 주 소정근로시간 → 하루 시간, 한 달 기준시간(주휴 포함). 주 40시간이면 209 */
  const hours = w => { w = Math.min(Math.max(w, 0), 40); const day = w / 5, rest = w >= 15 ? day : 0; return { day, month: Math.round((w + rest) * 365 / 7 / 12) }; };
  /* 하루 통상임금 */
  const ordinary = (pay, w) => { const h = hours(w); return h.month ? pay / h.month * h.day : 0; };
  /* 퇴직금. 마지막 근무일의 다음 날이 퇴직일 */
  function severance({ start, last, pay3, bonus = 0, leave = 0, fixed = 0, week = 40 }) {
    const a = D(start), l = D(last); if (!a || !l) return { err: '날짜를 넣어 주세요' };
    const out = add(l, 1), days = gap(a, out); if (days <= 0) return { err: '마지막 근무일이 입사일보다 빠릅니다' };
    if (week < 15) return { days, no: '일주일에 15시간 미만으로 일했다면 법으로 정한 퇴직금 대상이 아닙니다' };
    const y = mon(a, 12); if (out < y) return { days, no: `일한 지 1년이 안 되어 법으로 정한 퇴직금이 없습니다. ${ko(add(y, -1))}까지 일하면 1년이 됩니다` };
    if (!(pay3 > 0)) return { days, err: '최근 3개월 월급을 넣어 주세요' };
    const from = mon(out, -3), span = gap(from, out), avg = (pay3 + bonus * 3 / 12 + leave * 3 / 12) / span, ord = fixed > 0 ? ordinary(fixed, week) : 0, base = Math.max(avg, ord);
    return { days, span, avg, ord, base, used: ord > avg ? '통상임금' : '평균임금', sum: Math.floor(base * 30 * days / 365), due: S(add(out, 14 - 1)) };
  }
  /* 회사가 안 받아 줘도 끝나는 날(민법 660조). 돌려주는 날은 계약이 살아 있는 마지막 날 */
  function ends({ notice, kind, first = 1 }) {
    const n = D(notice); if (!n) return null; if (kind != 'month') return S(mon(n, 1));
    let s = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), first)); if (s > n) s = mon(s, -1); return S(add(mon(s, 2), -1));
  }
  const leavePay = (fixed, week, n) => Math.floor(ordinary(fixed, week) * n);
  /* 입사일 기준으로 지금까지 생긴 연차 */
  function leaveDays(start, at) {
    const a = D(start), t = D(at); if (!a || !t || t < a) return null; let y = 0; while (mon(a, 12 * (y + 1)) <= t) y++;
    if (!y) { let m = 0; while (m < 11 && mon(a, m + 1) <= t) m++; return { years: 0, now: m }; } return { years: y, now: Math.min(25, 15 + Math.floor((y - 1) / 2)) };
  }
  const o = { D, S, add, gap, mon, ko, hours, ordinary, severance, ends, leavePay, leaveDays }; g.C = o; if (typeof module != 'undefined') module.exports = o;
})(typeof window != 'undefined' ? window : globalThis);
