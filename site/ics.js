// 예상 모집 시작 2주 전에 "공고 확인하기" 일정을 만든다.
export function toICS(items) {
  const d8 = (s) => s.replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const back = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10); };
  const T = (s) => s.replace(/([\\;,])/g, '\\$1');
  const ev = items.filter((i) => !i.always && i.id !== 'first-job').map((i) => ['BEGIN:VEVENT', `UID:naemok-${i.id}-${i.nth}-2027`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d8(back(i.start, 14))}`, `DTEND;VALUE=DATE:${d8(back(i.start, 13))}`, `SUMMARY:${T(`${i.short} 공고 확인하기`)}`, `DESCRIPTION:${T('2026년 모집 기간으로 예상한 날짜예요. 공식 공고를 확인하세요.')}`, 'END:VEVENT'].join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//naemok//KO', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}
