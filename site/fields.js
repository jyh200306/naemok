// 질문 정의와 입력값 검증. 화면, 문장 읽기, Claude 응답이 모두 이 정의를 통과한다.
export const FIELDS = {
  birthYear: { label: '태어난 해', type: 'number', min: 1960, max: 2015, unit: '년', ph: '2001', core: true },
  sido: { label: '주민등록 지역', type: 'choice', options: [['서울', '서울'], ['경기', '경기'], ['인천', '인천'], ['기타', '그 밖의 지역']], core: true },
  planSeoul: { label: '서울로 이사할 계획', type: 'choice', options: [['yes', '있어요'], ['no', '없어요']], core: true, when: (p) => p.sido !== '서울' && !!(p.sido || p.planSeoul) },
  housing: { label: '사는 집', type: 'choice', options: [['monthly', '월세'], ['jeonse', '전세'], ['planned', '월세 구하는 중'], ['parents', '부모님 집']], core: true },
  deposit: { label: '보증금', type: 'number', min: 0, max: 200000, unit: '만 원', ph: '1000', core: true, when: (p) => ['monthly', 'jeonse', 'planned'].includes(p.housing) },
  rent: { label: '월세 (관리비 빼고)', type: 'number', min: 0, max: 1000, unit: '만 원', ph: '55', core: true, when: (p) => ['monthly', 'planned'].includes(p.housing) },
  income: { label: '내 월 소득 (세전)', type: 'number', min: 0, max: 5000, unit: '만 원', ph: '0', core: true, help: '소득이 없으면 0을 적어요' },
  work: { label: '일', type: 'choice', options: [['none', '구직 중'], ['part', '주 30시간 미만'], ['full', '주 30시간 이상']], core: true },
  school: { label: '학교', type: 'choice', options: [['graduated', '졸업·수료'], ['enrolled', '재학'], ['leave', '휴학']], core: true },
  ownsHome: { label: '내 이름으로 된 집', type: 'choice', options: [['no', '없어요'], ['yes', '있어요']] },
  registered: { label: '지금 집으로 전입신고', type: 'choice', options: [['yes', '했어요'], ['no', '아직이에요']], when: (p) => ['monthly', 'jeonse'].includes(p.housing) },
  movedAt: { label: '지금 집으로 이사한 달', type: 'month', when: (p) => ['monthly', 'jeonse'].includes(p.housing) },
  building: { label: '건축물대장에 적힌 집 종류', type: 'choice', options: [['house', '주택·아파트·빌라'], ['officetel', '오피스텔'], ['goshiwon', '고시원'], ['commercial', '근린생활시설'], ['public', '공공임대']], help: '원룸처럼 보여도 근린생활시설일 수 있어요. 정부24에서 건축물대장을 무료로 볼 수 있어요', when: (p) => ['monthly', 'jeonse', 'planned'].includes(p.housing) },
  insurance: { label: '건강보험', type: 'choice', options: [['self', '내 이름으로 내요'], ['dependent', '부모님 피부양자예요']], help: '서울시 사업은 건강보험료로 소득을 심사해요' },
  parentBand: { label: '부모님과 나의 소득 합계', type: 'choice', options: [['under', '기준 이하'], ['over', '기준 초과']], dynamicHelp: 'parent' },
  ownAssets: { label: '내 재산 (보증금·저축·차)', type: 'number', min: 0, max: 500000, unit: '만 원', ph: '1500' },
  familyAssets: { label: '부모님 포함 재산', type: 'number', min: 0, max: 5000000, unit: '만 원', ph: '30000' },
  military: { label: '군 복무', type: 'number', min: 0, max: 72, unit: '개월', ph: '18', help: '복무하지 않았으면 0을 적어요' },
  everWorked: { label: '취업한 적', type: 'choice', options: [['no', '없어요'], ['yes', '있어요']] },
  lastYearIncome: { label: '작년에 신고된 소득', type: 'choice', options: [['yes', '있어요'], ['no', '없어요']] },
  trips15: { label: '대중교통 한 달 15번 이상', type: 'choice', options: [['yes', '타요'], ['no', '안 타요']] },
  transitSpend: { label: '한 달 대중교통비', type: 'number', min: 0, max: 100, unit: '만 원', ph: '7' },
  householdSize: { label: '등본에 함께 있는 가구원', type: 'number', min: 1, max: 6, unit: '명', ph: '1' },
  householdIncome: { label: '가구 월 소득 합계', type: 'number', min: 0, max: 10000, unit: '만 원', ph: '400', when: (p) => (p.householdSize || 1) > 1 },
  married: { label: '결혼', type: 'choice', options: [['no', '안 했어요'], ['yes', '했어요']] },
};

export function clean(field, raw) {
  const f = FIELDS[field];
  if (!f || raw === null || raw === undefined || raw === '') return null;
  if (f.type === 'choice') return f.options.some(([v]) => v === raw) ? raw : null;
  if (f.type === 'month') return /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(raw) ? raw : null;
  const n = typeof raw === 'number' ? raw : Number(String(raw).replace(/,/g, ''));
  if (!Number.isFinite(n) || n < f.min || n > f.max) return null;
  return ['transitSpend', 'rent', 'income', 'householdIncome'].includes(field) ? Math.round(n * 10) / 10 : Math.round(n);
}

export function cleanAll(obj) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const k of Object.keys(FIELDS)) { const v = clean(k, obj[k]); if (v !== null) out[k] = v; }
  return out;
}
