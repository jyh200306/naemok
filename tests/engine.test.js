import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../site/engine.js';
import { FIELDS, cleanAll } from '../site/fields.js';

const data = JSON.parse(readFileSync(new URL('../site/policies.json', import.meta.url)));
const TODAY = '2026-12-25';
const run = (p, today = TODAY) => Object.fromEntries(E.evaluateAll(p, data, today).map((r) => [r.policy.id, r]));
const ed = (id, edition, p, today = TODAY) => { const x = data.policies.find((q) => q.id === id); return E.evaluateEdition(x, x.editions.find((e) => e.id === edition), p, data, today); };

// 졸업 후 서울에서 월세로 살며 구직 중
const base = { birthYear: 2001, military: 18, sido: '서울', registered: 'yes', movedAt: '2026-12', housing: 'monthly', deposit: 1000, rent: 55, building: 'house', ownsHome: 'no',
  income: 0, householdSize: 1, insurance: 'self', parentBand: 'under', ownAssets: 1500, familyAssets: 30000, work: 'none', school: 'graduated', everWorked: 'no', lastYearIncome: 'yes', trips15: 'yes', transitSpend: 7 };
const w = (o) => ({ ...base, ...o });

// 사람이 공고를 읽고 직접 붙인 기대값: [이름, 프로필, 제도, 묶음]
const GOLD = [
  ['구직 중이면 국취 1유형을 지금 신청', base, 'kua1', 'now'],
  ['청년월세는 접수 끝, 다음 모집 대비', base, 'rent-molit', 'next'],
  ['소득 0원은 서울 월세지원 하한(48%)에 걸림', base, 'rent-seoul', 'no'],
  ['월 200만 원이면 서울 월세지원 대상', w({ income: 200, work: 'full' }), 'rent-seoul', 'next'],
  ['월세 61만 원은 서울 월세지원 초과', w({ income: 200, rent: 61 }), 'rent-seoul', 'no'],
  ['월세 60만 원은 경계 안', w({ income: 200, rent: 60 }), 'rent-seoul', 'next'],
  ['공공임대는 서울 월세지원 제외', w({ income: 200, building: 'public' }), 'rent-seoul', 'no'],
  ['경기 거주, 이사 계획 있으면 전입신고가 먼저', w({ income: 200, sido: '경기', planSeoul: 'yes' }), 'rent-seoul', 'fix'],
  ['경기 거주, 이사 계획 없으면 대상 아님', w({ income: 200, sido: '경기', planSeoul: 'no' }), 'rent-seoul', 'no'],
  ['월세 구하는 중이면 계약이 먼저', w({ housing: 'planned' }), 'rent-molit', 'fix'],
  ['부모님 집에 살면 청년월세 제외', w({ housing: 'parents' }), 'rent-molit', 'no'],
  ['집이 있으면 청년월세 제외', w({ ownsHome: 'yes' }), 'rent-molit', 'no'],
  ['재직이면 일경험 제외', w({ work: 'full', income: 250 }), 'work-exp', 'no'],
  ['주 30시간 미만은 일경험 가능', w({ work: 'part', income: 80 }), 'work-exp', 'check'],
  ['재직이면 국취 제외', w({ work: 'full', income: 250 }), 'kua1', 'no'],
  ['휴학생은 국취 확인 필요', w({ school: 'leave' }), 'kua1', 'check'],
  ['휴학생은 서울 청년수당 불가', w({ school: 'leave' }), 'seoul-allowance', 'no'],
  ['졸업 후 구직이면 청년수당 다음 모집', base, 'seoul-allowance', 'next'],
  ['취업 경험 없으면 첫취업지원 대상', base, 'first-job', 'next'],
  ['이사비는 다음 모집 대비', base, 'moving-seoul', 'next'],
  ['2023년에 이사했으면 이사비 제외', w({ movedAt: '2023-12' }), 'moving-seoul', 'no'],
  ['거래금액 2억 초과면 이사비 제외', w({ deposit: 15000, rent: 51 }), 'moving-seoul', 'no'],
  ['거래금액 정확히 2억이면 가능', w({ deposit: 15000, rent: 50 }), 'moving-seoul', 'next'],
  ['전입신고 전이면 이사비는 전입신고가 먼저', w({ registered: 'no' }), 'moving-seoul', 'fix'],
  ['대중교통 15번 미만이면 모두의 카드 제외', w({ trips15: 'no' }), 'kpass', 'no'],
  ['모두의 카드는 지금 신청', base, 'kpass', 'now'],
  ['연 소득 6천만 원 청약통장은 확인 필요', w({ income: 500, work: 'full' }), 'housing-saving', 'check'],
  ['소득 신고가 없으면 청약통장 확인 필요', w({ lastYearIncome: 'no' }), 'housing-saving', 'check'],
  ['졸업생은 내일배움카드 바로 가능', base, 'learn-card', 'now'],
  ['월 300만 원 재직자는 대기업 여부 확인', w({ work: 'full', income: 300 }), 'learn-card', 'check'],
  ['재직자는 2026년 월세 세액공제 대비', w({ work: 'full', income: 250, movedAt: '2026-03' }), 'rent-tax', 'next'],
  ['소득이 없으면 세액공제 대상 아님', base, 'rent-tax', 'no'],
  ['근린생활시설은 세액공제 확인 필요', w({ work: 'full', income: 250, building: 'commercial' }), 'rent-tax', 'next'],
  ['1980년생은 문화패스 대상 아님', w({ birthYear: 1980 }), 'culture-pass', 'no'],
];
for (const [name, p, id, group] of GOLD) test(`골든: ${name}`, () => assert.equal(run(p)[id].group, group));

test('2027년 소득 기준 완화가 반영된다: 월 250만 원', () => {
  const p = w({ income: 250, work: 'full' });
  assert.equal(ed('rent-molit', '2026', p).verdict, 'unmet');
  assert.equal(ed('rent-molit', '2027', p).verdict, 'met');
  assert.equal(run(p)['rent-molit'].compare.verdict, 'unmet');
});
test('2027년 1인 가구 소득 경계: 273만 원 통과, 274만 원 탈락', () => {
  assert.equal(ed('rent-molit', '2027', w({ income: 273, work: 'full' })).verdict, 'met');
  assert.equal(ed('rent-molit', '2027', w({ income: 274, work: 'full' })).verdict, 'unmet');
});
test('2026년은 근로소득의 70%만 반영한다: 219만 원 통과, 220만 원 탈락', () => {
  assert.equal(ed('rent-molit', '2026', w({ income: 219 })).verdict, 'met');
  assert.equal(ed('rent-molit', '2026', w({ income: 220 })).verdict, 'unmet');
});
test('만 30세 이상이나 기혼이면 부모 소득을 보지 않는다', () => {
  const over = { parentBand: 'over', familyAssets: 90000 };
  assert.equal(ed('rent-molit', '2027', w(over)).verdict, 'unmet');
  assert.equal(ed('rent-molit', '2027', w({ ...over, birthYear: 1995 })).verdict, 'met');
  assert.equal(ed('rent-molit', '2027', w({ ...over, married: 'yes' })).verdict, 'met');
});
test('지역을 말하지 않고 서울 이사 계획만 밝히면 전입신고를 먼저 할 일로 알려 준다', () => assert.equal(run({ ...w({ income: 200 }), sido: null, planSeoul: 'yes' })['rent-seoul'].group, 'fix'));
test('군 복무 연장', () => {
  const a = (o) => ed('rent-molit', '2027', w({ income: 200, ...o })).conditions.find((c) => c.id === 'age').result;
  assert.equal(a({ birthYear: 1990, military: 24 }), 'unknown'); // 만 36~37세
  assert.equal(a({ birthYear: 1991, military: 24 }), 'met');     // 만 35~36세
  assert.equal(a({ birthYear: 1991, military: 0 }), 'unmet');
  assert.equal(a({ birthYear: 1991, military: null }), 'unknown');
  assert.equal(a({ birthYear: 1985, military: 72 }), 'unmet');
});
test('생일에 따라 갈리는 나이는 확인 필요', () => {
  const c = ed('culture-pass', '2027', w({ birthYear: 1992 })).conditions[0];
  assert.equal(c.result, 'unknown');
});
test('접수가 끝난 제도는 어떤 경우에도 지금 신청 가능으로 나오지 않는다', () => {
  for (const r of Object.values(run(base))) if (r.state !== 'open') assert.notEqual(r.group, 'now');
});
test('2026년 접수 기간 안이면 청년월세가 지금 신청으로 바뀐다', () => {
  assert.equal(run(base, '2026-04-10')['rent-molit'].group, 'now');
});
test('해가 바뀌면 국취 수당이 65만 원 기준으로 바뀐다', () => {
  assert.equal(run(base, '2026-12-31').kua1.benefit.total, 360);
  assert.equal(run(base, '2027-01-01').kua1.benefit.total, 390);
});
test('겹쳐 받을 수 없는 제도는 하나만 합계에 들어간다', () => {
  const p = w({ income: 200, work: 'full' }), r = run(p);
  assert.equal(r['rent-molit'].pick, true);
  assert.equal(r['rent-seoul'].pick, false);
  assert.ok(r['rent-molit'].warnings.some((x) => x.kind === 'exclusive'));
  const s = run(base);
  assert.equal([s.kua1, s['first-job'], s['seoul-allowance']].filter((x) => x.pick).length, 1);
});
test('금액이 비슷하면 지금 신청할 수 있는 쪽을 먼저 권한다', () => { const r = run(base); assert.equal(r.kua1.pick, true); assert.equal(r['first-job'].pick, false); });
test('금액 계산', () => {
  assert.equal(run(base)['rent-molit'].benefit.total, 480);
  assert.equal(run(w({ rent: 15 }))['rent-molit'].benefit.total, 360);
  assert.equal(run(base).kpass.benefit.total, 25);                      // 7만 원의 30% = 2.1만
  assert.equal(run(w({ transitSpend: 10 })).kpass.benefit.total, 54);   // 10 - 5.5 = 4.5만
  const t = run(w({ work: 'full', income: 250, movedAt: '2026-12' }))['rent-tax'];
  assert.equal(t.benefit.total, 9);                                     // 55만 × 1개월 × 17%
});
test('빈 프로필은 모든 조건이 확인 필요거나, 답과 무관한 조건뿐이다', () => {
  for (const r of E.evaluateAll({}, data, TODAY)) for (const c of r.conditions) assert.equal(c.result, 'unknown', `${r.policy.id}/${c.id}`);
});
test('데이터: 모든 기준에 https 출처와 필수 정보가 있다', () => {
  const ids = new Set(data.policies.map((p) => p.id));
  for (const p of data.policies) {
    assert.ok(p.applyUrl.startsWith('https://') && p.contact && p.docs.length, p.id);
    p.exclusiveWith.forEach((x) => { assert.ok(ids.has(x)); assert.ok(data.policies.find((q) => q.id === x).exclusiveWith.includes(p.id), `${p.id}<->${x}`); });
    for (const e of p.editions) {
      assert.ok(e.sources.length && e.sources.every((s) => s.url.startsWith('https://') && s.title && ['official', 'press', 'secondary'].includes(s.kind)), `${p.id}/${e.id}`);
      if (e.basis !== 'notice') assert.ok(e.note || e.window.text, '예상 기준에는 설명이 필요');
      for (const c of e.conditions) { assert.ok(c.field in FIELDS, `${p.id}/${c.id}`); if (c.type === 'enum') for (const g of ['met', 'unmet', 'unknown', 'fix']) for (const v of Object.keys(c[g] || {})) assert.ok(FIELDS[c.field].options.some(([o]) => o === v), `${c.id}:${v}`); }
    }
  }
});

// ---- 무작위 성질 검사 ----
let seed = 20261225; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pickOne = (a) => a[Math.floor(rnd() * a.length)];
function randomProfile() {
  const p = {};
  for (const [k, f] of Object.entries(FIELDS)) {
    if (f.type === 'choice') p[k] = pickOne(f.options)[0];
    else if (f.type === 'month') p[k] = `${pickOne([2023, 2024, 2025, 2026])}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}`;
    else { const hi = { birthYear: 2012, deposit: 25000, rent: 120, income: 700, householdIncome: 1500, ownAssets: 60000, familyAssets: 90000 }[k] || f.max; p[k] = Math.round(f.min + rnd() * (hi - f.min)); }
  }
  if (rnd() < 0.5) p.birthYear = 1988 + Math.floor(rnd() * 20);
  if (p.sido === '서울') delete p.planSeoul;
  return cleanAll(p);
}
test('무작위 3,000명: 오류 없음, 같은 입력은 같은 결과', () => {
  for (let i = 0; i < 3000; i++) { const p = randomProfile(); assert.equal(JSON.stringify(E.evaluateAll(p, data, TODAY)), JSON.stringify(E.evaluateAll({ ...p }, data, TODAY))); }
});
test('무작위 10,000명: 답을 지우면 충족↔미충족으로 뒤집히지 않고 확인 필요로만 바뀐다', () => {
  const keys = Object.keys(FIELDS).filter((k) => !['householdSize', 'married', 'planSeoul'].includes(k));
  for (let i = 0; i < 10000; i++) {
    const p = randomProfile(), k = pickOne(keys), q = { ...p }; delete q[k];
    const a = E.evaluateAll(p, data, TODAY), b = E.evaluateAll(q, data, TODAY);
    data.policies.forEach((pol) => pol.editions.forEach((e) => {
      const x = E.evaluateEdition(pol, e, p, data, TODAY), y = E.evaluateEdition(pol, e, q, data, TODAY);
      x.conditions.forEach((c, j) => { const d = y.conditions[j].result; assert.ok(d === c.result || d === 'unknown', `${pol.id}/${c.id} ${k}: ${c.result}->${d}`); });
    }));
    assert.equal(a.length, b.length);
  }
});
test('무작위 3,000명: 확인 필요가 있으면 지금 신청으로 분류하지 않고, 합계는 음수가 아니다', () => {
  for (let i = 0; i < 3000; i++) {
    const p = randomProfile(); for (const k of Object.keys(p)) if (rnd() < 0.3) delete p[k];
    const rs = E.evaluateAll(p, data, TODAY);
    for (const r of rs) { if (r.group === 'now') assert.ok(r.conditions.every((c) => c.result === 'met') && r.state === 'open'); assert.ok(r.benefit.total >= 0 && !/NaN|undefined|null/.test(r.benefit.text + r.conditions.map((c) => c.reason).join())); }
    const s = E.summarize(rs); assert.ok(s.sure >= 0 && s.maybe >= 0);
    E.nextQuestions(rs); E.buildPlan(rs); E.calendar(rs);
  }
});
test('신청서 미리 채우기: 프로필에 있는 값은 모두 채우고 고유식별정보 칸이 없다', () => {
  for (const pol of data.policies) { const f = E.prefill(pol, base); assert.equal(f.filled, f.total, pol.id); assert.ok(!f.rows.some((r) => /주민등록번호|계좌|연락처|이름/.test(r.label))); }
});
