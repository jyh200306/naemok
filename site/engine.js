// 판정 엔진. 규칙만 사용하고 외부 호출이 없다. 같은 입력이면 항상 같은 결과를 낸다.
// 결과는 met(충족) / unmet(미충족) / unknown(확인 필요) 세 값이다. 모르는 값은 추측하지 않고 unknown으로 둔다.

export const EMPTY_PROFILE = {
  birthYear: null, military: null, married: 'no',
  sido: null, planSeoul: null, registered: null, movedAt: null,
  housing: null, deposit: null, rent: null, building: null, ownsHome: null,
  income: null, householdSize: 1, householdIncome: null, insurance: null,
  parentBand: null, ownAssets: null, familyAssets: null,
  work: null, school: null, everWorked: null, lastYearIncome: null,
  trips15: null, transitSpend: null,
};

const METRO = ['서울', '경기', '인천'];
const won = (man) => man * 10000;
const R = (result, reason, extra = {}) => ({ result, reason, ...extra });
const met = (reason, extra) => R('met', reason, extra);
const unmet = (reason, extra) => R('unmet', reason, extra);
const unknown = (reason, extra) => R('unknown', reason, extra);
const blank = (v) => v === null || v === undefined || v === '';
export const fmtMan = (n) => {
  const v = Math.round(n);
  if (v >= 10000) {
    const uk = Math.floor(v / 10000), rest = v % 10000;
    return `${uk}억${rest ? ` ${rest.toLocaleString('ko-KR')}만` : ''} 원`;
  }
  return `${v.toLocaleString('ko-KR')}만 원`;
};

// 군 복무로 상한이 늘어나는 경우. over = 기본 상한을 넘은 햇수
function extension(over, ext, months, mode) {
  if (over <= 0) return 'met';
  if (!ext || over > ext) return 'unmet';
  if (blank(months)) return 'unknown';
  if (months === 0) return 'unmet';
  if (mode === 'unsure') return 'unknown'; // 연장 규정을 출처에서 확인하지 못한 제도
  if (mode === 'step') return months >= 24 ? 'met' : 'unknown';
  if (over <= Math.floor(months / 12)) return 'met';
  if (over > Math.ceil(months / 12)) return 'unmet';
  return 'unknown';
}

const same = (list) => list.every((x) => x === list[0]);

function householdIncome(p) {
  if ((p.householdSize || 1) <= 1) return { value: p.income, field: 'income' };
  return { value: p.householdIncome, field: 'householdIncome' };
}

const CHECKS = {
  birthYear(c, p) {
    if (blank(p.birthYear)) return unknown('태어난 해를 알려 주세요');
    const y = p.birthYear;
    if (y > c.max) return unmet(`${c.max}년생까지 신청할 수 있어요`);
    const r = extension(c.min - y, c.ext, p.military, c.extMode);
    if (r === 'met') return met(y >= c.min ? `${y}년생이라 나이가 맞아요` : `군 복무 기간을 더하면 나이가 맞아요`);
    if (r === 'unmet') return unmet(`${c.min}년생부터 신청할 수 있어요`);
    return unknown(blank(p.military) ? '군 복무 기간에 따라 달라져요' : '복무 기간별로 몇 살까지 늘어나는지 공고에서 확인하세요', { field: 'military' });
  },
  age(c, p, ctx) {
    if (blank(p.birthYear)) return unknown('태어난 해를 알려 주세요');
    const at = ctx.edition.ageAt || ctx.today;
    const older = Number(at.slice(0, 4)) - p.birthYear;
    const ages = [older - 1, older]; // 생일이 지났는지 모르므로 두 나이를 모두 본다
    const one = (a) => (a < c.min ? 'unmet' : extension(a - c.max, c.ext, p.military, c.extMode));
    const rs = ages.map(one);
    if (same(rs)) {
      if (rs[0] === 'met') return met(older <= c.max ? `만 ${ages[0]}~${ages[1]}세라 나이가 맞아요` : '군 복무 기간을 더하면 나이가 맞아요');
      if (rs[0] === 'unmet') return unmet(older < c.min ? `만 ${c.min}세부터 신청할 수 있어요` : `만 ${c.max}세까지 신청할 수 있어요`);
      return unknown('군 복무 기간에 따라 달라져요', { field: 'military' });
    }
    if (rs.includes('unknown')) return unknown('군 복무 기간과 생일에 따라 달라져요', { field: blank(p.military) ? 'military' : null });
    return unknown('생일이 지났는지에 따라 달라져요', { field: null });
  },
  enum(c, p) {
    const v = p[c.field];
    if (blank(v)) return unknown('아직 답하지 않았어요');
    if (c.met && c.met[v]) return met(c.met[v]);
    if (c.fix && c.fix[v]) return unmet(`${c.fix[v]}가 먼저예요`, { fix: c.fix[v] });
    if (c.unmet && c.unmet[v]) return unmet(c.unmet[v]);
    if (c.unknown && c.unknown[v]) return unknown(c.unknown[v], { field: null });
    return unknown('공고에서 확인해야 해요', { field: null });
  },
  region(c, p) {
    if (blank(p.sido) && p.planSeoul !== 'yes') return unknown('주민등록 지역을 알려 주세요');
    if (p.sido === c.value) return met(`주민등록이 ${c.value}이에요`);
    if (p.planSeoul === 'yes') return unmet(`${c.fix}가 먼저예요`, { fix: c.fix });
    return unmet(`${c.value}에 주민등록이 있어야 해요`);
  },
  lte(c, p) {
    const v = p[c.field];
    if (blank(v)) return unknown('금액을 알려 주세요');
    return v <= c.value ? met(`${fmtMan(v)}이라 기준 안이에요`) : unmet(`${fmtMan(v)}이라 기준 ${fmtMan(c.value)}을 넘어요`);
  },
  dealAmount(c, p) {
    if (blank(p.housing)) return unknown('전세인지 월세인지 알려 주세요', { field: 'housing' });
    if (blank(p.deposit)) return unknown('보증금을 알려 주세요', { field: 'deposit' });
    if (p.housing !== 'jeonse' && blank(p.rent)) return unknown('월세를 알려 주세요', { field: 'rent' });
    const v = p.deposit + (p.housing === 'jeonse' ? 0 : p.rent * 100);
    return v <= c.value ? met(`거래금액이 ${fmtMan(v)}이에요`) : unmet(`거래금액이 ${fmtMan(v)}이라 기준을 넘어요`);
  },
  movedSince(c, p) {
    if (p.registered === 'no') return unmet('이사한 집으로 전입신고하기가 먼저예요', { fix: '이사한 집으로 전입신고하기' });
    if (blank(p.movedAt)) return unknown('이사한 달을 알려 주세요');
    if (p.movedAt < c.value) return unmet('2024년보다 먼저 이사했어요');
    if (blank(p.registered)) return unknown('전입신고를 했는지 알려 주세요', { field: 'registered' });
    return met(`${p.movedAt.replace('-', '년 ').replace(/ 0?(\d+)$/, ' $1월')}에 이사했어요`);
  },
  paidIn(c, p) {
    if (blank(p.movedAt)) return unknown('지금 집으로 이사한 달을 알려 주세요');
    return Number(p.movedAt.slice(0, 4)) <= c.year ? met(`${c.year}년에 낸 월세가 있어요`) : unmet(`${c.year}년에는 월세를 내지 않았어요`);
  },
  median(c, p, ctx) {
    const table = ctx.data.median[ctx.edition.medianYear];
    const size = c.who === 'own' ? 1 : Math.min(Math.max(p.householdSize || 1, 1), table.length);
    const src = c.who === 'own' ? { value: p.income, field: 'income' } : householdIncome(p);
    if (blank(src.value)) return unknown('소득을 알려 주세요', { field: src.field });
    if (c.health && p.insurance !== 'self') {
      return p.insurance === 'dependent'
        ? unknown('건강보험료로 심사해서, 피부양자라면 부모님 소득이 반영될 수 있어요', { field: null })
        : unknown('건강보험을 누구 이름으로 내는지에 따라 달라져요', { field: 'insurance' });
    }
    const value = won(src.value) * (c.factor || 1);
    const base = table[size - 1];
    const pct = (value / base) * 100;
    const limit = Math.floor((base * c.pct) / 100 / 10000);
    if (c.gt && value <= (base * c.gt) / 100) return unmet(`소득이 중위소득 ${c.gt}% 이하라 더 두터운 주거급여 쪽을 봐야 해요`);
    if (value <= (base * c.pct) / 100) return met(`기준은 월 ${fmtMan(limit)}이고, 지금은 중위소득의 약 ${Math.round(pct)}%예요`);
    return unmet(`기준은 월 ${fmtMan(limit)}인데, 지금은 중위소득의 약 ${Math.round(pct)}%예요`);
  },
  annual(c, p) {
    if (blank(p.income)) return unknown('소득을 알려 주세요');
    const y = p.income * 12;
    if (c.needIncome && y === 0) return unmet('근로소득이 있어야 해요');
    if (c.zeroUnknown && y === 0) return unknown(c.zeroUnknown, { field: null });
    if (y > c.max) return unmet(`연 ${fmtMan(y)}이라 기준을 넘어요`);
    if (c.grey && y > c.grey) return unknown(c.greyReason, { field: null });
    return met(`연 ${fmtMan(y)} 정도라 기준 안이에요`);
  },
  parentIncome(c, p, ctx) {
    const ex = parentExempt(p, ctx);
    if (ex.state === 'yes') return met(ex.reason);
    if (p.parentBand === 'under') return met('부모님 포함 소득이 기준 안이에요');
    if (p.parentBand === 'over') return ex.state === 'maybe' ? unknown(ex.reason, { field: ex.field }) : unmet('부모님 포함 소득이 기준을 넘어요');
    return unknown('부모님 포함 소득을 확인해야 해요');
  },
  parentAsset(c, p, ctx) {
    const ex = parentExempt(p, ctx);
    if (ex.state === 'yes') return met(ex.reason);
    const r = CHECKS.lte(c, p, ctx);
    return r.result === 'unmet' && ex.state === 'maybe' ? unknown(ex.reason, { field: ex.field }) : r;
  },
  bigco(c, p) {
    if (p.work === 'none') return met('재직 중이 아니에요');
    if (blank(p.work)) return unknown('일하고 있는지 알려 주세요');
    if (blank(p.income)) return unknown('소득을 알려 주세요', { field: 'income' });
    if (p.income < 300) return met('월급이 300만 원보다 적어요');
    return unknown('대규모기업에 다니면 제외될 수 있어요. 고용24에서 확인하세요', { field: null });
  },
};

// 만 30세 이상이거나 결혼했으면 부모님 소득·재산을 보지 않는다. 나이를 확정할 수 없으면 maybe.
function parentExempt(p, ctx) {
  if (p.married === 'yes') return { state: 'yes', reason: '결혼했으면 부모님 소득과 재산을 보지 않아요' };
  if (blank(p.birthYear)) return { state: 'maybe', field: 'birthYear', reason: '만 30세 이상이면 부모님 쪽을 보지 않아요. 태어난 해를 알려 주세요' };
  const at = ctx.edition.ageAt || ctx.today;
  const older = Number(at.slice(0, 4)) - p.birthYear;
  if (older - 1 >= 30) return { state: 'yes', reason: '만 30세 이상이면 부모님 소득과 재산을 보지 않아요' };
  if (older >= 30) return { state: 'maybe', field: null, reason: '신청일에 만 30세가 되면 부모님 쪽을 보지 않아요' };
  return { state: 'no' };
}

export function windowState(w, today) {
  if (w.kind === 'rolling') return 'rolling';
  if (w.kind === 'expected') return 'expected';
  if (w.kind === 'later') return 'later';
  if (w.start && today < w.start) return 'soon';
  if (w.end && today > w.end) return 'closed';
  return 'open';
}

function benefitOf(ed, p) {
  const b = ed.benefit;
  const rentKnown = !blank(p.rent) && p.rent > 0;
  if (b.calc === 'fixed') return { total: b.total, text: b.text };
  if (b.calc === 'text') return { total: 0, text: b.text };
  if (b.calc === 'rentCap') {
    const m = rentKnown ? Math.min(p.rent, b.cap) : b.cap;
    return { total: m * b.months, text: `월 ${rentKnown ? '' : '최대 '}${m}만 원씩 ${b.months}개월` };
  }
  if (b.calc === 'rentTax') {
    if (!rentKnown) return { total: 0, text: '낸 월세의 15~17%' };
    let months = 12;
    if (b.year === 2026 && !blank(p.movedAt)) {
      const [y, m] = p.movedAt.split('-').map(Number);
      months = y < 2026 ? 12 : y === 2026 ? 13 - m : 0;
    }
    const rate = b.year >= 2027 || blank(p.income) || p.income * 12 <= 5500 ? 17 : 15;
    const base = Math.min(p.rent * months, b.cap);
    const total = Math.floor((base * rate) / 100);
    return { total, text: `월세 ${months}개월분의 ${rate}%, 최대 약 ${total}만 원` };
  }
  if (b.calc === 'saving') {
    const lo = Math.round(50 * 36 * b.rate / 100), hi = Math.round(50 * 36 * b.best / 100);
    return { total: lo, text: `월 50만 원씩 3년 저축하면 정부가 ${lo}만 원, 우대형은 ${hi}만 원` };
  }
  if (b.calc === 'culture') {
    if (blank(p.sido)) return { total: 10, text: '1년에 10만 원, 비수도권은 15만 원' };
    const v = METRO.includes(p.sido) ? 10 : 15;
    return { total: v, text: `1년에 ${v}만 원` };
  }
  if (b.calc === 'kpass') {
    if (blank(p.transitSpend)) return { total: 0, text: '교통비의 30% 또는 기준 금액 초과분' };
    const s = p.transitSpend;
    const metro = blank(p.sido) || METRO.includes(p.sido);
    const v = metro ? Math.max(s * 0.3, s - 5.5, 0) : s * 0.3;
    const m = Math.round(v * 10) / 10;
    return { total: Math.round(m * 12), text: `한 달에 약 ${m}만 원, 1년이면 ${Math.round(m * 12)}만 원` };
  }
  return { total: 0, text: '' };
}

const GROUP_RANK = { now: 0, check: 1, next: 2, fix: 3, no: 4 };

export function evaluateEdition(policy, edition, profile, data, today) {
  const p = { ...EMPTY_PROFILE, ...profile };
  const ctx = { edition, data, today };
  const conditions = edition.conditions.map((c) => {
    const r = CHECKS[c.type](c, p, ctx);
    return { id: c.id, label: c.label, result: r.result, reason: r.reason, fix: r.fix || null,
      field: r.result === 'unknown' ? (r.field === undefined ? c.field : r.field) : null };
  });
  const bad = conditions.filter((c) => c.result === 'unmet');
  const open = conditions.filter((c) => c.result === 'unknown');
  const state = windowState(edition.window, today);
  const verdict = bad.length ? 'unmet' : open.length ? 'unknown' : 'met';
  let group;
  if (bad.length) group = bad.every((c) => c.fix) ? 'fix' : 'no';
  else if (state === 'open') group = open.length ? 'check' : 'now';
  else if (state === 'rolling') group = 'check';
  else group = 'next';
  return { policyId: policy.id, editionId: edition.id, label: edition.label, basis: edition.basis, state, verdict, group,
    conditions, unknownCount: open.length, benefit: { ...benefitOf(edition, p), count: !!edition.benefit.count },
    window: edition.window, note: edition.note || null, sources: edition.sources };
}

export function evaluatePolicy(policy, profile, data, today) {
  const all = policy.editions.map((e) => evaluateEdition(policy, e, profile, data, today));
  const live = all.filter((e) => e.state !== 'closed');
  const pool = live.length ? live : all;
  const best = pool.reduce((a, b) => (GROUP_RANK[b.group] < GROUP_RANK[a.group] ? b : a));
  const result = live.length ? best : { ...best, group: best.group === 'now' ? 'next' : best.group };
  const past = all.find((e) => e.editionId === '2026' && e !== best && e.verdict !== best.verdict);
  return { ...result, policy, warnings: [], pick: null, compare: past ? { label: past.label, verdict: past.verdict, reason: (past.conditions.find((c) => c.result === past.verdict) || {}).reason } : null };
}

export function evaluateAll(profile, data, today) {
  const results = data.policies.map((x) => evaluatePolicy(x, profile, data, today));
  const byId = Object.fromEntries(results.map((r) => [r.policy.id, r]));
  const alive = (r) => r && r.group !== 'no';
  for (const r of results) {
    if (!alive(r)) continue;
    const rivals = r.policy.exclusiveWith.map((id) => byId[id]).filter(alive);
    if (rivals.length) {
      r.warnings.push({ kind: 'exclusive', text: r.policy.exclusiveNote });
      const top = [r, ...rivals].reduce((a, b) => (score(b) > score(a) ? b : a));
      r.pick = top === r;
    }
    if (['job', 'career'].includes(r.policy.area) && r.policy.id !== 'learn-card') {
      r.warnings.push({ kind: 'work', text: '취업하면 자격이 바뀌어요. 입사 날짜가 정해지면 먼저 문의하세요.' });
    }
  }
  return results;
}
// 겹쳐 받을 수 없는 제도 중에서는 금액이 큰 쪽을 앞에 두되, 지금 신청할 수 있으면 15%까지의 금액 차이는 넘어선다
const score = (r) => (r.group === 'fix' ? 0 : 1e6) + r.benefit.total * (['now', 'check'].includes(r.group) ? 11.5 : 10) - r.unknownCount;

export function summarize(results) {
  const alive = results.filter((r) => r.group !== 'no');
  const counted = alive.filter((r) => r.benefit.count && r.pick !== false);
  const sum = (list) => list.reduce((s, r) => s + r.benefit.total, 0);
  return {
    alive: alive.length,
    sure: sum(counted.filter((r) => r.verdict === 'met')),
    maybe: sum(counted.filter((r) => r.verdict !== 'met')),
    now: results.filter((r) => r.group === 'now').length,
  };
}

// 답하면 가장 많은 판정이 정해지는 질문 순서
export function nextQuestions(results) {
  const by = {};
  for (const r of results) {
    if (r.group === 'no') continue;
    for (const f of new Set(r.conditions.filter((c) => c.field).map((c) => c.field))) {
      (by[f] ||= { field: f, policies: [], amount: 0 }).policies.push(r.policy.short);
      by[f].amount += r.benefit.total;
    }
  }
  return Object.values(by).sort((a, b) => b.policies.length - a.policies.length || b.amount - a.amount);
}

export function buildPlan(results) {
  const alive = results.filter((r) => r.group !== 'no');
  const tasks = [];
  const fixes = {};
  for (const r of alive) for (const c of r.conditions) if (c.fix) (fixes[c.fix] ||= new Set()).add(r.policy.short);
  for (const [title, set] of Object.entries(fixes)) tasks.push({ when: '먼저', title, why: `${[...set].join(', ')} 자격이 열려요` });
  for (const r of alive.filter((x) => x.group === 'now' && x.pick !== false)) tasks.push({ when: '지금', title: `${r.policy.name} 신청하기`, why: r.benefit.text, id: r.policy.id });
  const docs = {};
  for (const r of alive.filter((x) => x.group !== 'fix')) for (const d of r.policy.docs) if (!d.auto) (docs[d.name] ||= { how: d.how, set: new Set() }).set.add(r.policy.short);
  Object.entries(docs).filter(([, d]) => d.set.size > 1).sort((a, b) => b[1].set.size - a[1].set.size)
    .forEach(([name, d]) => tasks.push({ when: '미리', title: `${name} 준비하기`, why: `${[...d.set].join(', ')}에 함께 써요. ${d.how}` }));
  return tasks;
}

// 지난 모집 기간을 다음 해로 옮겨 달력에 놓는다. 확정 날짜가 아니라 예상이다.
export function calendar(results, year = 2027) {
  const items = [];
  for (const r of results) {
    if (r.group === 'no') continue;
    const w = r.window;
    const refs = w.kind === 'expected' ? w.ref : [];
    if (!refs.length) { items.push({ id: r.policy.id, area: r.policy.area, short: r.policy.short, always: true, state: r.state, text: w.text || '언제든 신청' }); continue; }
    refs.forEach((x, i) => {
      const shift = (d) => `${year}${d.slice(4)}`;
      items.push({ id: r.policy.id, area: r.policy.area, short: r.policy.short, start: shift(x.start), end: shift(x.end), nth: i + 1, basis: r.basis, text: w.text });
    });
  }
  return items;
}

const FORM = [
  ['출생연도', 'birthYear', (v) => `${v}년`], ['주민등록 지역', 'sido', String], ['가구원 수', 'householdSize', (v) => `${v}명`],
  ['월 소득 (세전)', 'income', (v) => fmtMan(v)], ['집 형태', 'housing', (v) => ({ monthly: '월세', jeonse: '전세', parents: '부모님 집', planned: '월세 구하는 중' }[v])],
  ['보증금', 'deposit', (v) => fmtMan(v)], ['월세', 'rent', (v) => fmtMan(v)], ['이사한 달', 'movedAt', String],
  ['취업 상태', 'work', (v) => ({ none: '구직 중', part: '주 30시간 미만 근무', full: '주 30시간 이상 근무' }[v])],
  ['학업 상태', 'school', (v) => ({ graduated: '졸업·수료', enrolled: '재학', leave: '휴학' }[v])],
];
const FORM_BY_AREA = { home: ['birthYear', 'sido', 'householdSize', 'income', 'housing', 'deposit', 'rent', 'movedAt'], job: ['birthYear', 'sido', 'householdSize', 'income', 'work', 'school'], career: ['birthYear', 'sido', 'work', 'school'], money: ['birthYear', 'sido', 'income'] };
// 신청서 미리 채우기. 이름·연락처·계좌·주민등록번호는 다루지 않고 기관 화면에서 직접 쓰게 한다.
export function prefill(policy, profile) {
  const p = { ...EMPTY_PROFILE, ...profile };
  const keys = FORM_BY_AREA[policy.area];
  const rows = FORM.filter(([, k]) => keys.includes(k)).map(([label, k, f]) => ({ label, key: k, value: blank(p[k]) ? null : f(p[k]) }));
  return { rows, filled: rows.filter((r) => r.value !== null).length, total: rows.length };
}
