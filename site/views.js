// 화면 템플릿. 상태를 바꾸지 않고 HTML 문자열만 만든다.
import * as E from './engine.js';
import { FIELDS } from './fields.js';
import { icon } from './icons.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const LABEL = { met: '충족', unmet: '미충족', unknown: '확인 필요' };
const TCLS = { met: 't-ok', unmet: 't-no', unknown: 't-ask' };
export const BASIS = { notice: '공고로 확인한 기준', announced: '발표된 내용 (세부 공고 전)', lastYear: '2026년 공고로 예상한 기준' };
const KIND = { official: '공공기관', press: '언론·모집 공고', secondary: '블로그·정리 글' };
export const GROUPS = [['now', '지금 신청할 수 있어요', '입력한 조건이 모두 맞고 접수 중이에요'], ['check', '확인하면 정해져요', '접수 중이거나 공고마다 모집해요. 남은 조건만 확인하세요'], ['next', '다음 모집에 맞춰 준비해요', '지금은 접수 기간이 아니에요'], ['fix', '먼저 할 일이 있어요', '아래 일을 마치면 자격이 열려요']];
const AREA_COPY = { home: '월세, 이사비, 세액공제', job: '구직하는 동안 받는 수당', career: '인턴 경험과 직업훈련비', money: '교통비, 적금, 청약, 문화비' };
const STATE = { open: ['ok', '접수 중'], rolling: ['dim', '공고마다 모집'], expected: ['new', '2027년 예정'], later: ['dim', '내년 이후'], soon: ['new', '곧 시작'], closed: ['dim', '접수 끝'] };
const badge = (s) => `<span class="badge ${STATE[s][0]}">${STATE[s][1]}</span>`;
const areaName = (c, id) => c.data.areas.find((a) => a.id === id).name;
const crumb = (...parts) => `<nav class="crumb" aria-label="현재 위치">${parts.map(([t, h], i) => (h ? `<a href="${h}">${esc(t)}</a><span aria-hidden="true">›</span>` : `<span aria-current="page">${esc(t)}</span>`)).join('')}</nav>`;
const pickText = (r) => (r.pick ? '금액과 신청 시기를 보면 이쪽을 먼저 살펴보세요.' : '금액과 신청 시기를 보면 다른 쪽을 먼저 살펴보세요.');

export const FAQ = [
  ['여기서 바로 신청되나요?', '아니요. 자격을 미리 따져 보고 서류를 준비하는 곳이에요. 신청은 각 제도의 공식 사이트에서 직접 해야 해요. "신청 연습"도 화면 안에서만 끝나요.'],
  ['판정 결과를 그대로 믿어도 되나요?', '참고용이에요. 최종 결정은 소관 기관이 해요. 제도마다 기준과 출처를 적어 두었으니 신청 전에 공식 공고를 확인하세요.'],
  ['"확인 필요"는 무슨 뜻인가요?', '아직 답하지 않은 조건이거나, 공고에서 확인하지 못한 조건이에요. 추측해서 통과나 탈락으로 표시하지 않아요.'],
  ['2027년 날짜는 확정된 건가요?', '대부분 아니에요. 2026년 모집 기간을 한 해 옮긴 예상이에요. 공고가 나오면 바뀔 수 있어요.'],
  ['입력한 정보는 어디에 저장되나요?', '지금 쓰는 브라우저에만 저장돼요. 이름, 연락처, 계좌, 주민등록번호는 묻지 않아요. "내 정보 지우기"를 누르면 바로 지워져요. Claude 기능을 쓸 때만 적은 내용과 판정 결과가 Claude에 전달돼요.'],
  ['월세 지원 두 가지를 함께 받을 수 있나요?', '국토교통부 청년월세와 서울시 청년월세지원은 겹쳐 받을 수 없어요. 결과 화면의 합계도 하나만 더해요.'],
];
const faqList = (list) => `<div class="faq">${list.map(([q, a]) => `<details><summary>${esc(q)}${icon('down', 20)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const sayBox = (c, title) => `<div class="say"><label for="say">${title}</label><textarea id="say" maxlength="1000" placeholder="서울에서 보증금 1000만 원, 월세 55만 원에 살아요. 2001년생이고 졸업 후 구직 중이에요">${esc(c.say)}</textarea><div class="cta"><button class="btn buy" type="button" data-act="read">문장으로 채우기</button>${c.ai ? '<button class="btn line" type="button" data-act="readai">Claude로 읽기</button>' : ''}</div><p class="msg" id="saymsg" role="status">${esc(c.sayMsg)}</p></div>`;

/* ---------- 홈 ---------- */
export function home(c) {
  const all = E.evaluateAll({}, c.data, c.today), open = all.filter((r) => r.state === 'open').slice(0, 4), h = c.data.highlights;
  const fact = (x) => { const w = x.before ? Math.round((x.before / x.after) * 100) : 0; return `<div><h3>${esc(x.name)}</h3><p class="l">${esc(x.label)}</p>${x.before ? `<div class="bar b"><b>2026년 ${x.before}${esc(x.unit)}</b><i style="width:${w}%"></i></div><div class="bar a"><b>2027년 ${x.after}${esc(x.unit)}</b><i style="width:100%"></i></div>` : `<div class="bar b"><b>2026년 ${esc(x.beforeText)}</b></div><div class="bar a"><b>2027년 ${esc(x.afterText)}</b><i style="width:100%"></i></div>`}<p class="n">${esc(x.note)}</p></div>`; };
  return `<section class="hero"><img src="img/hero.webp" width="2000" height="1125" alt="열쇠, 교통카드, 동전이 놓인 작은 주택 모형" fetchpriority="high"><div class="wrap"><h1 class="hero-display">조건만 넣으면<br>받을 지원이 나와요</h1><p class="lead">월세, 구직수당, 일경험, 저축까지 청년 지원 ${c.data.policies.length}개를 나이, 집, 소득으로 따져 드려요.</p><div class="cta"><a class="btn black" href="#find">내 지원 찾기</a><a class="btn line" href="#programs">전체 제도 보기</a></div></div></section>
<section class="wrap sec"><h2 class="display-lg">무엇이 필요하세요?</h2><div class="tiles">${c.data.areas.map((a) => `<a class="tile" href="#programs" data-area="${a.id}"><img src="img/${a.id}.webp" width="1200" height="900" loading="lazy" alt=""><div><h3 class="heading-lg">${a.name}</h3><p>${AREA_COPY[a.id]}, ${c.data.policies.filter((p) => p.area === a.id).length}개</p></div></a>`).join('')}</div></section>
<section class="wrap sec"><div class="strip"><h2 class="display-lg">2027년에는 문턱이 낮아져요</h2><p class="lead">12월 2일에 확정된 예산에 담긴 변화예요. 올해 안 됐던 지원도 다시 확인해 보세요.</p><div class="facts">${h.map(fact).join('')}</div><a class="btn white" href="#find">나도 되는지 확인하기</a><p class="src1">출처: ${h.map((x) => `<a href="${esc(x.source.url)}" target="_blank" rel="noopener">${esc(x.source.title)}</a>`).join(', ')}. 세부 기준은 공고에서 바뀔 수 있어요.</p></div></section>
<section class="wrap sec"><div class="start"><div><h2 class="heading-lg">한 문장으로 시작하세요</h2><p class="lead">나이, 사는 곳, 월세, 하는 일을 편하게 적으면 알아서 칸을 채워요. 빠진 것만 이어서 고르면 돼요.</p></div>${sayBox(c, '내 상황')}</div></section>
<section class="wrap sec"><div class="head"><h2 class="heading-lg">지금 접수 중인 제도</h2><a class="btn ghost" href="#programs">전체 보기</a></div><div class="four th">${open.map((r) => `<a class="thumb" href="#p-${r.policy.id}"><span><img src="img/${r.policy.img || r.policy.area}.webp" width="1200" height="900" loading="lazy" alt=""></span><h3>${esc(r.policy.name)}</h3><p class="sm mute">${esc(r.policy.one)}</p></a>`).join('')}</div></section>
<section class="wrap sec"><h2 class="heading-md">결과만 말하지 않고, 이유까지 보여 드려요</h2><div class="four">${[['list', '조건마다 이유', '충족, 미충족, 확인 필요로 나누고 왜 그런지 한 줄씩 적어요.'], ['link', '제도마다 출처', '공공기관 공고인지 언론 보도인지 구분해서 링크를 달아요.'], ['lock', '내 브라우저에만', '입력한 내용은 서버로 보내지 않고 이 브라우저에만 저장해요.'], ['info', '모르면 모른다고', '확인하지 못한 조건은 통과로 표시하지 않아요.']].map(([i, t, d]) => `<div class="why">${icon(i, 32)}<h3>${t}</h3><p class="sm mute">${d}</p></div>`).join('')}</div></section>
<section class="wrap sec"><div class="head"><h2 class="heading-lg">자주 묻는 질문</h2><a class="btn ghost" href="#faq">모두 보기</a></div>${faqList(FAQ.slice(0, 4))}</section>`;
}

/* ---------- 조건 입력 ---------- */
export function control(c, k, prefix) {
  const f = FIELDS[k], v = c.state.profile[k], id = `${prefix}-${k}`, m = c.data.median[2027];
  let body;
  if (f.type === 'choice') body = `<div class="opts" role="group" aria-label="${esc(f.label)}">${f.options.map(([o, l]) => `<button type="button" class="opt" data-k="${k}" data-v="${esc(o)}" aria-pressed="${v === o}">${esc(l)}</button>`).join('')}</div>`;
  else if (f.type === 'month') { const [y, mo] = (v || '-').split('-'); body = `<div class="num"><select id="${id}" data-month="${k}" aria-label="이사한 해"><option value="">연도</option>${[2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020].map((n) => `<option ${String(n) === y ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="${id}-m" data-month="${k}" aria-label="이사한 달"><option value="">월</option>${Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((n) => `<option value="${n}" ${n === mo ? 'selected' : ''}>${Number(n)}월</option>`).join('')}</select></div>`; }
  else body = `<div class="num"><input id="${id}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" value="${v ?? ''}" placeholder="${esc(f.ph)}"><span>${esc(f.unit)}</span></div><p class="err" hidden>${f.min.toLocaleString('ko-KR', { useGrouping: k !== 'birthYear' })}부터 ${f.max.toLocaleString('ko-KR', { useGrouping: k !== 'birthYear' })} 사이로 적어 주세요</p>`;
  const help = f.dynamicHelp === 'parent' ? `나까지 3명이면 월 ${E.fmtMan(m[2] / 10000)}, 4명이면 월 ${E.fmtMan(m[3] / 10000)}이 기준이에요 (2027년)` : f.help;
  const t = f.type === 'choice' ? 'span' : 'label';
  return `<div class="f" data-f="${k}"${f.when && !f.when(c.state.profile) ? ' hidden' : ''}><${t}${t === 'label' ? ` for="${id}"` : ''}>${esc(f.label)}</${t}>${body}${help ? `<p class="help">${esc(help)}</p>` : ''}</div>`;
}
const STEPS = [['나', ['birthYear']], ['사는 곳', ['sido', 'planSeoul', 'housing', 'deposit', 'rent']], ['일과 소득', ['work', 'school', 'income']]];
export function find(c) {
  const core = STEPS.flatMap(([, k]) => k), extra = Object.keys(FIELDS).filter((k) => !core.includes(k));
  return `<div class="wrap has-bottom">${crumb(['홈', '#home'], ['내 지원 찾기'])}<div class="split"><div><h1 class="display-lg">내 조건을 알려 주세요</h1><p class="lead" style="margin-top:10px">아는 것만 골라도 돼요. 답할수록 결과가 정확해져요.</p>
<div class="panel" style="margin-top:28px">${sayBox(c, '한 문장으로 적어도 돼요')}</div>
<div class="f"><span>예시로 채워 보기</span><div class="pills wrapy" role="group" aria-label="예시로 채워 보기">${c.presets.map((x) => `<button class="pill" type="button" data-preset="${x.id}" aria-pressed="${c.state.preset === x.id}">${x.name}</button>`).join('')}</div></div>
<div id="form">${STEPS.map(([t, keys]) => `<section class="step"><h2 class="heading-sm">${t}</h2>${keys.map((k) => control(c, k, 'c')).join('')}</section>`).join('')}
<details class="more" ${c.more ? 'open' : ''}><summary>더 정확하게 (선택)${icon('down', 20)}</summary>${extra.map((k) => control(c, k, 'x')).join('')}</details></div>
<div class="cta" style="margin-top:32px"><button class="btn ghost" type="button" data-act="wipe">내 정보 지우기</button></div><p class="msg" id="wipemsg" role="status" style="margin-top:10px">입력한 내용은 이 브라우저에만 저장돼요.</p></div>
<aside class="rail" id="rail" aria-label="지금까지 결과"></aside></div></div><div class="bottom" id="bottom"></div>`;
}
const top = (rs) => rs.filter((r) => r.group !== 'no' && r.pick !== false && r.benefit.total).sort((a, b) => b.benefit.total - a.benefit.total).slice(0, 4);
export function rail(c) {
  if (c.empty) return `<h2 class="heading-sm">아직 입력한 조건이 없어요</h2><p class="mute" style="margin-top:8px">왼쪽에서 하나만 골라도 결과가 바로 나타나요.</p>`;
  return `<p class="sm mute" role="status">받을 가능성이 있는 지원</p><p class="big">${c.sum.alive}개</p><ul class="rows" style="margin:10px 0 20px">${top(c.results).map((r) => `<li><span>${esc(r.policy.short)}</span><b>${E.fmtMan(r.benefit.total)}</b></li>`).join('')}</ul><a class="btn buy" href="#results">결과 보기</a>`;
}
export const bottom = (c) => `<b>${c.empty ? '조건을 골라 주세요' : `받을 가능성 ${c.sum.alive}개`}</b><a class="btn buy" href="#results">결과 보기</a>`;

/* ---------- 결과 ---------- */
export const whoLine = (p) => [p.birthYear && `${p.birthYear}년생`, p.sido && (p.sido === '기타' ? '비수도권' : p.sido), p.housing && { monthly: `월세${p.rent ? ` ${p.rent}만 원` : ''}`, jeonse: '전세', planned: '월세 구하는 중', parents: '부모님 집' }[p.housing], p.work && { none: '구직 중', part: '단시간 근무', full: '재직 중' }[p.work]].filter(Boolean).join(', ');
function item(r) {
  const u = r.unknownCount, fix = r.conditions.find((x) => x.fix), first = r.conditions.find((x) => x.result === 'unknown');
  const st = r.group === 'fix' ? `<span class="t-no">${esc(fix.fix)}</span>` : u ? `<span class="t-ask">확인할 것 ${u}개: ${esc(first.field ? FIELDS[first.field].label : first.label)}</span>` : `<span class="t-ok">조건이 모두 맞아요${r.state === 'rolling' ? '. 열린 공고를 확인하세요' : ''}</span>`;
  const chg = r.compare && r.compare.verdict === 'unmet' && r.verdict !== 'unmet' ? `<p class="note"><b>${esc(r.compare.label)}이면 탈락이에요.</b> 기준이 바뀌어 ${r.verdict === 'met' ? '신청할 수 있게 됐어요' : '가능성이 생겼어요'}.</p>` : '';
  return `<li><a class="item" href="#p-${r.policy.id}"><h3>${esc(r.policy.name)}</h3><p class="mute">${esc(r.policy.one)}</p><p class="amt">${r.benefit.total ? E.fmtMan(r.benefit.total) : ''}<small>${esc(r.benefit.text)}</small></p><div class="st"><span class="pips" aria-hidden="true">${r.conditions.map((x) => `<i class="${x.result}"></i>`).join('')}</span>${st}${r.window.text ? `<span>${esc(r.window.text)}</span>` : ''}${r.pick === false ? '<span>겹치는 제도가 있어요</span>' : ''}</div>${chg}</a></li>`;
}
export function results(c) {
  if (c.empty) return `<div class="wrap sec"><h1 class="display-lg">아직 입력한 조건이 없어요</h1><p class="lead" style="margin:12px 0 24px">나이나 사는 곳처럼 아는 것부터 골라 주세요.</p><div class="cta"><a class="btn buy" href="#find">조건 입력하기</a></div></div>`;
  const s = c.sum, rs = c.results.filter((r) => c.area === 'all' || r.policy.area === c.area), no = rs.filter((r) => r.group === 'no');
  const by = (g) => rs.filter((r) => r.group === g).sort((a, b) => (b.pick !== false) - (a.pick !== false) || a.unknownCount - b.unknownCount || b.benefit.total - a.benefit.total);
  const q = E.nextQuestions(c.results).find((x) => { const w = FIELDS[x.field].when; return !w || w(c.state.profile); }), cnt = (a) => c.results.filter((r) => r.group !== 'no' && (a === 'all' || r.policy.area === a)).length;
  const plan = E.buildPlan(c.results);
  return `<div class="wrap">${crumb(['홈', '#home'], ['내 지원 찾기', '#find'], ['결과'])}<div class="split"><div><h1 class="display-lg" id="head">${s.alive ? `받을 가능성이 있는 지원 ${s.alive}개를 찾았어요` : '지금 조건에 맞는 지원이 없어요'}</h1><p class="lead" id="who" style="margin-top:10px">${esc(whoLine(c.profile))}</p>
${q ? `<section class="panel" id="next" style="margin-top:28px"><h2 class="heading-sm">이 질문에 답하면 ${q.policies.length}개 결과가 더 정확해져요</h2><p class="sm mute" style="margin-top:4px">${esc(q.policies.join(', '))}</p>${control(c, q.field, 'n')}</section>` : ''}
<div class="pills" style="margin-top:32px" id="tabs" role="group" aria-label="분야">${[{ id: 'all', name: '전체' }, ...c.data.areas].map((a) => `<button class="pill" type="button" data-tab="${a.id}" aria-pressed="${c.area === a.id}">${a.name} ${cnt(a.id)}</button>`).join('')}</div>
<div id="list">${GROUPS.map(([g, t, d]) => { const l = by(g); return l.length ? `<section class="grp"><h2 class="heading-sm">${t}</h2><p class="mute">${d}</p><ul class="cards">${l.map(item).join('')}</ul></section>` : ''; }).join('')}
${no.length ? `<details class="more" id="no"><summary>해당되지 않는 지원 ${no.length}개와 이유${icon('down', 20)}</summary><ul class="srcs">${no.map((r) => `<li><a href="#p-${r.policy.id}"><b>${esc(r.policy.name)}</b></a><small>${esc(r.conditions.find((x) => x.result === 'unmet' && !x.fix).reason)}</small></li>`).join('')}</ul></details>` : ''}</div>
${plan.length ? `<section class="block"><h2 class="heading-sm">할 일 순서</h2><ol class="plan" id="plan">${plan.map((x) => `<li><b>${x.when}</b>${esc(x.title)}<p>${esc(x.why)}</p></li>`).join('')}</ol></section>` : ''}
${c.ai ? `<section class="block panel" id="askbox"><h2 class="heading-sm">결과에 대해 물어보기</h2><p class="msg" style="margin-top:4px">Claude가 위 판정 결과만 보고 답해요. 판정은 바꾸지 않아요.</p><form class="askf" id="ask"><input class="in" id="q" aria-label="질문" placeholder="월세 지원은 뭐부터 준비하면 돼?" maxlength="200"><button class="btn buy">물어보기</button></form><p class="ans" id="ans" role="status">${esc(c.answer)}</p></section>` : ''}</div>
<aside class="rail" aria-label="요약"><p class="sm mute">${s.sure ? '조건이 모두 맞는 현금성 지원' : '남은 조건까지 맞으면'}</p><p class="big">${E.fmtMan(s.sure || s.maybe)}</p>${s.sure && s.maybe ? `<p class="mute" style="margin-top:4px">남은 조건까지 맞으면 ${E.fmtMan(s.maybe)}이 더해질 수 있어요.</p>` : ''}<p class="sm mute" style="margin:6px 0 18px">겹쳐 받을 수 없는 제도는 하나만 셌어요.</p><a class="btn buy" href="#find">조건 바꾸기</a>${c.dl ? '<button class="btn ghost" type="button" data-act="ics">신청 시기를 캘린더 파일로 받기</button>' : '<a class="btn ghost" href="#calendar">2027 달력 보기</a>'}<p class="msg" id="icsmsg" role="status"></p>
</aside></div></div>`;
}

/* ---------- 전체 제도 ---------- */
export function programs(c) {
  return `<div class="wrap" style="padding-bottom:80px">${crumb(['홈', '#home'], ['전체 제도'])}<h1 class="display-lg" style="margin-top:20px">청년 지원 제도 ${c.data.policies.length}개</h1><p class="lead" style="margin-top:10px">서울과 중앙정부 제도예요. 눌러서 조건, 서류, 출처를 확인하세요.</p>
<div class="filters"><div class="pills" role="group" aria-label="분야">${[{ id: 'all', name: '전체' }, ...c.data.areas].map((a) => `<button class="pill" type="button" data-tab="${a.id}" aria-pressed="${c.area === a.id}">${a.name}</button>`).join('')}</div><div class="search">${icon('search', 22)}<input id="search" type="search" aria-label="제도 검색" placeholder="제도 이름이나 기관" value="${esc(c.query)}"></div></div><div id="plist" aria-live="polite">${programList(c)}</div></div>`;
}
export function programList(c) {
  const q = c.query.replace(/\s/g, '').toLowerCase(), base = E.evaluateAll({}, c.data, c.today);
  const l = base.filter((r) => (c.area === 'all' || r.policy.area === c.area) && (!q || [r.policy.name, r.policy.short, r.policy.agency, r.policy.one].join('').replace(/\s/g, '').toLowerCase().includes(q)));
  if (!l.length) return `<div class="panel"><h2 class="heading-sm">찾는 제도가 없어요</h2><p class="mute" style="margin:6px 0 16px">다른 낱말로 찾거나 분야를 전체로 바꿔 보세요.</p><button class="btn line" type="button" data-act="clear">전체 보기</button></div>`;
  return `<div class="three">${l.map((r) => { const mine = c.empty ? null : c.results.find((x) => x.policy.id === r.policy.id); return `<a class="prog" href="#p-${r.policy.id}"><div class="topl">${icon(r.policy.area, 32)}${badge(r.state)}</div><h2 class="heading-sm">${esc(r.policy.name)}</h2><p class="sm mute">${esc(r.policy.agency)}</p><p>${esc(r.policy.one)}</p><p class="ben">${mine ? `<span class="${TCLS[mine.verdict]}">내 조건: ${LABEL[mine.verdict]}</span>` : esc(r.window.text || '언제든 신청할 수 있어요')}</p></a>`; }).join('')}</div>`;
}

/* ---------- 제도 상세 ---------- */
export function detail(c, id) {
  const r = c.results.find((x) => x.policy.id === id); if (!r) return null;
  const p = r.policy, f = E.prefill(p, c.profile), done = c.state.docs[p.id] || {}, mock = c.state.mock[p.id], open = r.state === 'open';
  const eds = p.editions.length > 1 ? p.editions.map((e) => E.evaluateEdition(p, e, c.profile, c.data, c.today)) : [];
  const verdict = c.empty ? '<p class="mute" style="margin:6px 0 18px">내 조건을 넣으면 받을 수 있는지 알려 드려요.</p>' : `<p style="margin:6px 0 18px"><span class="${TCLS[r.verdict]}">${LABEL[r.verdict]}</span> <span class="mute">${r.verdict === 'met' ? '입력한 조건이 모두 맞아요' : r.verdict === 'unmet' ? '맞지 않는 조건이 있어요' : `${r.unknownCount}개를 더 확인해야 해요`}</span></p>`;
  return `<div class="wrap">${crumb(['홈', '#home'], ['전체 제도', '#programs'], [p.name])}<div class="split"><div><div class="shot"><img src="img/${p.img || p.area}.webp" width="1200" height="900" alt=""></div>
<h1 class="display-lg" style="margin-top:32px">${esc(p.name)}</h1><p class="lead" style="margin-top:10px">${esc(p.one)}</p>
${r.warnings.map((w) => `<p class="note plain">${esc(w.text)} ${w.kind === 'exclusive' ? pickText(r) : ''}</p>`).join('')}
<section class="block"><h2 class="heading-sm">${c.empty ? '이런 조건을 봐요' : '내 조건 판정'}</h2><p class="mute">${esc(r.label)}, ${BASIS[r.basis]}</p><ul class="cond">${r.conditions.map((x) => `<li><span class="${c.empty ? 'mute' : TCLS[x.result]}">${c.empty ? '조건' : LABEL[x.result]}</span><div>${esc(x.label)}${c.empty ? '' : `<p>${esc(x.reason)}</p>`}</div></li>`).join('')}</ul>${r.note ? `<p class="note plain">${esc(r.note)}</p>` : ''}</section>
${eds.length ? `<section class="block"><h2 class="heading-sm">해마다 다른 기준</h2><table class="spec"><tbody>${eds.map((e) => `<tr><th scope="row">${esc(e.label)}${c.empty ? '' : `<br><span class="${TCLS[e.verdict]}">${LABEL[e.verdict]}</span>`}</th><td>${e.conditions.filter((x) => ['own-income', 'salary', 'household', 'income', 'age', 'birth'].includes(x.id)).map((x) => esc(x.label)).join('<br>')}<br><span class="mute">${BASIS[e.basis]}</span></td></tr>`).join('')}</tbody></table></section>` : ''}
<section class="block"><h2 class="heading-sm">직접 확인할 것</h2><ul class="bul" style="margin-top:8px">${p.selfChecks.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
<section class="block chk"><h2 class="heading-sm">서류 준비</h2>${p.docs.map((d, i) => `<label for="doc-${p.id}-${i}"><input id="doc-${p.id}-${i}" type="checkbox" data-doc="${i}" ${done[i] ? 'checked' : ''}><span>${esc(d.name)}<small>${esc(d.auto ? '동의하면 기관이 전산으로 확인해요' : d.how)}</small></span></label>`).join('')}${p.docsNote ? `<p class="msg" style="margin-top:10px">${esc(p.docsNote)}</p>` : ''}</section>
<section class="block"><h2 class="heading-sm">핵심 정보</h2><table class="spec"><tbody>${[['운영 기관', p.agency], ['혜택', r.benefit.text], ['신청 시기', r.window.text || '언제든 신청할 수 있어요'], ['신청하는 곳', p.applyAt], ['문의', p.contact], ['데이터 기준일', c.data.asOf]].map(([a, b]) => `<tr><th scope="row">${a}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table></section>
<section class="block mock" id="mock"><h2 class="heading-sm">신청 연습</h2><p class="mute">기관으로 전송되지 않아요.</p>${mock ? `<p style="margin-top:14px">연습 접수번호 <b>${esc(mock.no)}</b></p><ol class="bul" style="margin:8px 0 18px"><li>접수: 연습으로 완료했어요</li><li>심사: 실제로는 기관이 자격을 확인해요</li><li>결과: 실제로는 문자나 우편으로 알려 줘요</li></ol><button class="btn ghost" type="button" data-act="mockreset">연습 지우기</button>`
    : `<table class="spec"><tbody>${f.rows.map((x) => `<tr><th scope="row">${esc(x.label)}</th><td>${x.value === null ? '<span class="t-ask">비어 있어요</span>' : esc(x.value)}</td></tr>`).join('')}</tbody></table><p class="msg" style="margin-top:10px">${f.total}칸 중 ${f.filled}칸을 미리 채웠어요. 이름, 연락처, 계좌는 공식 사이트에서 직접 적으세요.</p><div class="chk"><label for="agree"><input id="agree" type="checkbox"><span>적힌 내용을 확인했고, 연습용 동의와 서명을 할게요</span></label></div><button class="btn line" style="margin-top:16px" type="button" data-act="mock" disabled>연습으로 제출하기</button>`}</section>
<section class="block"><h2 class="heading-sm">출처</h2><ul class="srcs">${r.sources.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><small>${KIND[s.kind]}${s.published ? `, ${s.published} 게시` : ''}</small></li>`).join('')}</ul><p class="msg" style="margin-top:12px">참고용 판정이며 최종 결정은 소관 기관이 해요.</p></section></div>
<aside class="rail" aria-label="신청 요약">${badge(r.state)}<p class="big" style="margin-top:12px">${r.benefit.total ? `${E.fmtMan(r.benefit.total)}` : esc(p.short)}</p><p class="mute" style="margin-top:4px">${esc(r.benefit.text)}</p><hr style="border:0;border-top:1px solid var(--hairline-soft);margin:18px 0">${verdict}<a class="btn buy" href="${esc(p.applyUrl)}" target="_blank" rel="noopener">${open ? '공식 사이트에서 신청하기' : '공식 사이트 보기'}</a><a class="btn ghost" href="${c.empty ? '#find' : '#results'}">${c.empty ? '내 조건 넣기' : '전체 결과 보기'}</a></aside></div></div>`;
}

/* ---------- 달력, 질문, 안내 ---------- */
export function calendar(c) {
  const mine = c.onlyMine && !c.empty, rs = mine ? c.results : E.evaluateAll({}, c.data, c.today), items = E.calendar(rs), by = new Map();
  items.forEach((i) => { if (!by.has(i.id)) by.set(i.id, []); by.get(i.id).push(i); });
  const day = (s) => { const [y, m, d] = s.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 1)) / 864e5; }, md = (d) => d.split('-').slice(1).map(Number).join('/');
  const txt = (i) => (i.always ? i.text : i.id === 'rent-tax' ? '연말정산 때 (보통 1~2월)' : i.id === 'first-job' ? '2027년 신설, 접수 방법 발표 전' : i.id === 'future-saving' ? '1분기 3차 모집 예정' : `${md(i.start)}~${md(i.end)}`);
  const row = ([id, l]) => { const always = l[0].always, none = always && !['open', 'rolling'].includes(l[0].state); return `<div class="crow"><div><a href="#p-${id}">${esc(l[0].short)}</a><small>${esc(l.map(txt).join(', '))}</small></div><div class="track" aria-hidden="true">${none ? '' : always ? '<i class="soft" style="left:0;width:100%"></i>' : l.map((i) => `<i class="${day(i.end) - day(i.start) > 80 ? 'soft' : ''}" style="left:${(day(i.start) / 365) * 100}%;width:${Math.max(((day(i.end) - day(i.start) + 1) / 365) * 100, 1.2)}%"></i>`).join('')}</div></div>`; };
  const order = [...by].sort((a, b) => (a[1][0].always ? 1 : 0) - (b[1][0].always ? 1 : 0) || (a[1][0].start || '').localeCompare(b[1][0].start || ''));
  return `<div class="wrap" style="padding-bottom:80px">${crumb(['홈', '#home'], ['2027 달력'])}<h1 class="display-lg" style="margin-top:20px">2027년 신청 달력</h1><p class="lead" style="margin-top:10px">진한 막대는 2026년 모집 기간을 한 해 옮긴 예상이에요. 옅은 막대는 언제든 신청하거나 날짜가 넓게 잡힌 제도예요.</p>
<div class="cta" style="margin-top:20px">${c.empty ? '<a class="btn black" href="#find">내 조건으로 보기</a>' : `<div class="pills" role="group" aria-label="보기"><button class="pill" type="button" data-mine="0" aria-pressed="${!mine}">전체 제도</button><button class="pill" type="button" data-mine="1" aria-pressed="${mine}">내게 맞는 것만</button></div>`}</div>
<div class="cal"><div class="crow h"><span></span><div class="months" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<span>${i + 1}월</span>`).join('')}</div></div>${order.map(row).join('')}</div></div>`;
}
export const faq = (c) => `<div class="wrap" style="padding-bottom:80px">${crumb(['홈', '#home'], ['자주 묻는 질문'])}<h1 class="display-lg" style="margin:20px 0 24px">자주 묻는 질문</h1>${faqList(FAQ)}<section class="block"><h2 class="heading-lg">더 궁금하면 담당 기관에 물어보세요</h2><table class="spec"><tbody>${c.data.policies.filter((p) => /^\d/.test(p.contact)).map((p) => `<tr><th scope="row"><a href="#p-${p.id}">${esc(p.name)}</a></th><td>${esc(p.contact)}</td></tr>`).join('')}</tbody></table></section></div>`;
export function about(c) {
  const srcs = new Map(); c.data.policies.forEach((p) => p.editions.forEach((e) => e.sources.forEach((s) => srcs.set(s.url, s)))); const n = (k) => [...srcs.values()].filter((s) => s.kind === k).length;
  return `<div class="wrap" style="padding-bottom:80px">${crumb(['홈', '#home'], ['판정 기준과 출처'])}<h1 class="display-lg" style="margin-top:20px">판정 기준과 출처</h1><p class="lead" style="margin-top:10px">정책 정보는 ${c.data.asOf}에 확인했어요. 공공기관 자료 ${n('official')}개, 언론과 모집 공고 ${n('press')}개, 정리 글 ${n('secondary')}개를 썼어요.</p>
<section class="block"><h2 class="heading-sm">이렇게 판정해요</h2><ul class="bul" style="margin-top:8px"><li>정해진 규칙으로만 판정해요. 같은 조건이면 늘 같은 결과가 나와요.</li><li>AI는 문장을 읽어 칸을 채우거나 결과를 설명할 때만 써요. 판정에는 쓰지 않아요.</li><li>출처에서 확인하지 못한 조건은 "확인 필요"로 남겨요.</li></ul></section>
<section class="block"><h2 class="heading-sm">알아 두세요</h2><ul class="bul" style="margin-top:8px"><li>아직 실험 단계의 서비스이고, 정부 기관과 관련이 없어요.</li><li>2027년 기준 대부분은 세부 공고가 나오기 전 내용이에요.</li><li>서울시와 중앙정부 제도만 있어요. 다른 지역 제도는 없어요.</li></ul></section>
<section class="block"><h2 class="heading-sm">출처 전체</h2><ul class="srcs">${[...srcs.values()].map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><small>${KIND[s.kind]}${s.published ? `, ${s.published} 게시` : ''}</small></li>`).join('')}</ul></section>
<section class="block"><button class="btn line" type="button" data-act="obreplay">처음 안내 다시 보기</button></section></div>`;
}

/* ---------- 첫 방문 온보딩 ---------- */
const OB = [
  { eb: '시작하기 전에', h: '조건 몇 개면\n받을 지원이 나와요', b: '서울시·중앙정부 청년 지원 14개를 모아놨어요. 나이, 사는 곳, 소득만 답해도 3분 안에 알 수 있어요.', ico: 'compass' },
  { eb: '이것만은 알아두세요', h: '여기서 신청이\n끝나지는 않아요', b: '조건을 미리 따져보고 서류를 준비하는 곳이에요. 실제 신청은 각 공식 사이트에서 직접 해요. "신청 연습"도 화면 안에서만 끝나요.', ico: 'shield' },
  { eb: '입력 전에 약속할게요', h: '이름도 계좌도\n묻지 않아요', b: '입력한 내용은 지금 쓰는 브라우저에만 저장돼요. 확인하지 못한 조건은 "확인 필요"로 남기지, 추측해서 통과라고 하지 않아요.', ico: 'lock' },
];
const obDots = (i, n) => `<div class="dots" role="status" aria-label="${n}단계 중 ${i + 1}단계">${Array.from({ length: n }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`;
export function onboard(c) {
  const i = c.obStep;
  if (i < OB.length) {
    const s = OB[i];
    return `<div class="obcard"><button class="obskip" type="button" data-act="obskip">건너뛰기</button><div class="ic">${icon(s.ico, 28)}</div><p class="eb">${esc(s.eb)}</p><h2 tabindex="-1">${esc(s.h).replace(/\n/g, '<br>')}</h2><p class="body">${esc(s.b)}</p><div class="spacer"></div><button class="btn black" type="button" data-act="obnext">다음</button>${obDots(i, OB.length + 1)}</div>`;
  }
  return `<div class="obcard"><div class="ic">${icon('play', 28)}</div><p class="eb">준비됐어요</p><h2 tabindex="-1">내 조건을<br>넣어볼까요?</h2><p class="body">아는 것만 골라도 결과가 나와요. 답할수록 더 정확해져요.</p><div class="spacer"></div><button class="btn buy" type="button" data-act="obfinish" data-go="find">조건 입력 시작</button><button class="btn line" type="button" data-act="obfinish" data-go="programs">제도부터 둘러볼게요</button>${obDots(OB.length, OB.length + 1)}</div>`;
}
export const footer = (c) => `<div class="wrap"><div class="cols"><div><h2>지원 찾기</h2><ul><li><a href="#find">조건 입력</a></li><li><a href="#results">내 결과</a></li><li><a href="#calendar">2027 달력</a></li></ul></div><div><h2>분야</h2><ul>${c.data.areas.map((a) => `<li><a href="#programs" data-area="${a.id}">${a.name}</a></li>`).join('')}</ul></div><div><h2>안내</h2><ul><li><a href="#faq">자주 묻는 질문</a></li><li><a href="#about">판정 기준과 출처</a></li></ul></div><div><h2>공식 사이트</h2><ul>${[['복지로', 'https://www.bokjiro.go.kr'], ['고용24', 'https://www.work24.go.kr'], ['청년몽땅정보통', 'https://youth.seoul.go.kr'], ['서울주거포털', 'https://housing.seoul.go.kr']].map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul></div></div><div class="legal"><p>참고용 판정이에요. 최종 결정은 소관 기관이 해요. 신청 전에 공식 공고를 꼭 확인하세요.</p><p>내몫은 정부 기관과 관련이 없는 실험 단계 서비스예요. 정책 정보 기준일 ${c.data.asOf}.</p></div></div>`;
export const drawer = () => `<div class="top"><b class="logo">메뉴</b><button class="x" type="button" data-act="close" aria-label="메뉴 닫기">${icon('close')}</button></div><ul>${[['#home', '홈'], ['#programs', '전체 제도'], ['#calendar', '2027 달력'], ['#faq', '자주 묻는 질문'], ['#about', '판정 기준과 출처']].map(([h, t]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul><a class="btn black" href="#find">내 지원 찾기</a>`;
