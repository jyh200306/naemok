// 문장을 프로필로 바꾼다. 인터넷이나 AI 없이 동작하는 규칙 파서다. 확실한 것만 채운다.
import { cleanAll } from './fields.js';

const money = (s) => { // "1억 2천", "1,000만", "55", "3천" -> 만원
  let t = s.replace(/[,\s]/g, ''), v = 0, m;
  if ((m = t.match(/^(\d+(?:\.\d+)?)억/))) { v += Number(m[1]) * 10000; t = t.slice(m[0].length); }
  if ((m = t.match(/^(\d+(?:\.\d+)?)천/))) { v += Number(m[1]) * 1000; t = t.slice(m[0].length); }
  if ((m = t.match(/^(\d+(?:\.\d+)?)백/))) { v += Number(m[1]) * 100; t = t.slice(m[0].length); }
  if ((m = t.match(/^(\d+(?:\.\d+)?)/))) v += Number(m[1]);
  return Math.round(v * 10) / 10;
};
const NUM = '((?:\\d[\\d,.]*\\s*억\\s*)?(?:\\d[\\d,.]*\\s*천\\s*)?(?:\\d[\\d,.]*\\s*백\\s*)?(?:\\d[\\d,.]*)?)\\s*(?:만\\s*원?|원)?';
const near = (t, words) => {
  const m = t.match(new RegExp(`(?:${words})(?:은|는|이|가|도)?\\s*(?:약|대략|한)?\\s*${NUM}`));
  return m && /\d/.test(m[1] || '') ? money(m[1]) : null;
};

export function parseText(text, year = 2026) {
  const t = ` ${text} `, p = {};
  let m;
  if ((m = t.match(/((?:19|20)\d{2})\s*년\s*생/))) p.birthYear = Number(m[1]);
  else if ((m = t.match(/(\d{2})\s*년\s*생/))) p.birthYear = Number(m[1]) + (Number(m[1]) > 30 ? 1900 : 2000);
  else if ((m = t.match(/(\d{2})\s*(?:살|세)/))) p.birthYear = year - Number(m[1]);

  const plan = /서울(?:로|에서|에)?[^.]{0,14}(?:이사\s*(?:할|갈|예정|계획)|살\s*예정|구하는|구할|알아보|전입\s*예정)/.test(t);
  if ((m = t.match(/(서울|경기|인천|부산|대구|대전|광주|울산|세종|강원|충북|충남|충청|전북|전남|전라|경북|경남|경상|제주)[^.,]{0,8}(?:에\s*살|살고|살아|거주|주민등록)/)))
    p.sido = ['서울', '경기', '인천'].includes(m[1]) ? m[1] : '기타';
  if (plan && p.sido !== '서울') p.planSeoul = 'yes';
  if (!p.sido && !plan && /서울/.test(t)) p.sido = '서울';

  const rent = near(t, '월세'), dep = near(t, '보증금');
  if (/월세[^.]{0,12}(?:구하|알아보|살\s*예정|구할|찾)/.test(t) || (plan && /월세/.test(t))) p.housing = 'planned';
  else if (/부모님[^.]{0,6}(?:집|함께|같이|이랑|과)[^.]{0,6}(?:살|거주)|본가/.test(t)) p.housing = 'parents';
  else if (/월세|자취/.test(t)) p.housing = 'monthly';
  else if (/전세/.test(t)) p.housing = 'jeonse';
  if (rent !== null) p.rent = rent;
  if (dep !== null) p.deposit = dep;
  if ((m = t.match(/(\d{2,5})\s*\/\s*(\d{2,3})(?!\d)/)) && rent === null) { p.deposit = Number(m[1]); p.rent = Number(m[2]); p.housing ||= 'monthly'; }

  const year1 = near(t, '연봉'), mon = near(t, '월급|월\\s*소득|소득|월\\s*수입');
  if (year1 !== null) p.income = Math.round((year1 / 12) * 10) / 10;
  else if (mon !== null) p.income = mon;
  else if (/(?:소득|수입)[^.]{0,4}(?:없|0원)/.test(t)) p.income = 0;

  if (/알바|아르바이트|파트타임/.test(t)) p.work = 'part';
  else if (/구직|취준|백수|미취업|무직|퇴사|(?:인턴|신입|일자리)[^.]{0,8}(?:찾|구하|지원)/.test(t)) p.work = 'none';
  else if (/재직|회사원|직장인|계약직|정규직|회사에?\s*다|직장에?\s*다|근무\s*중|인턴\s*중/.test(t)) p.work = 'full';

  if (/휴학/.test(t)) p.school = 'leave';
  else if (/졸업\s*(?:예정|을?\s*앞)/.test(t)) p.school = 'enrolled';
  else if (/졸업|수료|중퇴/.test(t)) p.school = 'graduated';
  else if (/재학|대학생|학년/.test(t)) p.school = 'enrolled';

  if ((m = t.match(/(?:군\s*복무|복무|군대)[^\d.]{0,8}(\d{1,2})\s*개월/)) || (m = t.match(/(\d{1,2})\s*개월\s*(?:군\s*)?복무/))) p.military = Number(m[1]);
  else if (/미필|면제/.test(t)) p.military = 0;

  if (/근린생활시설|근생/.test(t)) p.building = 'commercial';
  else if (/오피스텔/.test(t)) p.building = 'officetel';
  else if (/고시원/.test(t)) p.building = 'goshiwon';
  else if (/공공임대|행복주택/.test(t)) p.building = 'public';
  if (/무주택/.test(t)) p.ownsHome = 'no';
  if (/피부양자/.test(t)) p.insurance = 'dependent';
  if (/취업[^.]{0,4}(?:한\s*적|경험)[^.]{0,3}없/.test(t)) p.everWorked = 'no';
  const tr = near(t, '교통비'); if (tr !== null) p.transitSpend = tr;
  return cleanAll(p);
}
