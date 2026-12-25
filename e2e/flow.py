"""실제 브라우저에서 사이트를 끝까지 돌려 본다. 준비: pip install playwright, npm i --no-save axe-core"""
import json, pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
sv = subprocess.Popen(['node', str(ROOT/'server.js')], stdout=subprocess.DEVNULL); time.sleep(1)
URL = 'http://localhost:4173/'; ok = bad = 0
IDS = [p['id'] for p in json.loads((ROOT/'site/policies.json').read_text())['policies']]
def check(name, cond, info=''):
    global ok, bad
    ok, bad = ok + bool(cond), bad + (not cond)
    print(('PASS ' if cond else 'FAIL ') + name, '' if cond else info)
FAKE = """window.__calls=[];window.claude={use:async n=>{ if(n==='sample'){const f=async(q,o)=>{__calls.push(q);o.onText({text:'답 <img src=x onerror=window.__xss=1>'});return{text:''}};f.json=async q=>{__calls.push(q);if(window.__fail)throw{code:'rate_limited'};return{birthYear:1999,sido:'서울',work:'boss',rent:'48',evil:'<b>'}};return f} if(n==='downloads')return{save:async f=>{window.__file=f}};return null}};"""
JUNK = ['undefined', 'null', 'NaN', '[object']
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    def page(w=1280, h=900, init=None, at='home', scheme='light'):
        g = b.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme).new_page(); g.errs = []; g.ext = []
        g.on('pageerror', lambda e: g.errs.append(str(e))); g.on('console', lambda m: g.errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text else None)
        g.on('response', lambda r: g.errs.append(f'{r.status} {r.url}') if r.status >= 400 and 'localhost' in r.url else None)
        g.on('request', lambda r: g.ext.append(r.url) if 'localhost' not in r.url and 'fonts.g' not in r.url and not r.url.startswith('data:') else None)
        if init: g.add_init_script(init)
        g.goto(URL + '#' + at); g.wait_for_selector('#footer .cols'); return g
    def go(g, h): g.evaluate('h=>{location.hash=h}', h); g.wait_for_timeout(130)
    prof = lambda g: g.evaluate('JSON.parse(localStorage["naemok-v1"]||"{}").profile')
    g = page()
    # 모든 내부 링크가 실제 화면으로 이어지는지, 빈 상태와 채운 상태 모두 확인
    for state in ['빈 상태', '채운 상태']:
        if state == '채운 상태': go(g, 'find'); g.click('[data-preset=worker]')
        for h in ['home', 'find', 'results', 'programs', 'calendar', 'faq', 'about'] + ['p-' + i for i in IDS]:
            go(g, h); t = g.inner_text('#main'); links = g.evaluate('[...document.querySelectorAll("a[href^=\\"#\\"]:not(.skip)")].map(a=>a.hash.slice(1))')
            broken = [x for x in links if x not in ['home', 'find', 'results', 'programs', 'calendar', 'faq', 'about'] and x[2:] not in IDS]
            check(f'  {state} #{h}', len(t) > 40 and not any(x in t for x in JUNK) and not broken and g.locator('h1').count() == 1, (broken, t[:150]))
    go(g, 'p-없는제도'); check('없는 주소는 안전하게 목록이나 홈으로', g.locator('h1').count() == 1)
    check('이미지가 모두 열린다', g.evaluate('Promise.all(["hero","home","job","career","money"].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth>1);i.onerror=()=>r(false);i.src=`img/${n}.webp`}))).then(a=>a.every(Boolean))'))
    # 홈 -> 문장 입력 -> 조건 -> 결과 -> 상세 -> 연습 제출
    g = page(); g.fill('#say', '서울에서 월세로 살 예정인 25살 남자, 이번에 졸업했고 인턴이나 신입 자리 찾고 있어요'); g.click('[data-act=read]'); g.wait_for_selector('#rail .big')
    check('홈에서 쓴 문장이 조건 화면에 채워진다', g.input_value('#c-birthYear') == '2001' and g.get_attribute('[data-k=housing][data-v=planned]', 'aria-pressed') == 'true')
    g.click('#rail .btn.buy'); g.wait_for_selector('#head'); check('결과 화면으로 이동', '찾았어요' in g.inner_text('#head')); check('서울 전입신고가 먼저 할 일로 나온다', '서울로 전입신고하기' in g.inner_text('#plan'))
    go(g, 'find'); g.click('[data-preset=grad]'); go(g, 'results'); check('구직자 예시 13개', '13개' in g.inner_text('#head'), g.inner_text('#head'))
    n = g.locator('.pips .unknown').count(); g.fill('#next input', '1500'); g.press('#next input', 'Tab'); g.wait_for_timeout(80); check('추천 질문에 답하면 확인할 것이 줄어든다', g.locator('.pips .unknown').count() < n)
    for _ in range(25):
        if not g.locator('#next .f').count(): break
        if g.locator('#next .opt').count(): g.locator('#next .opt').first.click()
        elif g.locator('#next select').count(): g.locator('#next select').nth(0).select_option('2026'); g.locator('#next select').nth(1).select_option('10')
        else: g.locator('#next input').fill('18'); g.locator('#next input').blur()
        g.wait_for_timeout(30)
    check('추천 질문은 끝까지 답하면 사라진다', not g.locator('#next .f').count())
    g.click('[data-tab=home]'); check('분야로 거르기', g.locator('#list .item').count() < 13 and g.evaluate('document.activeElement.dataset.tab') == 'home')
    go(g, 'p-kua1'); t = g.inner_text('#main'); check('겹침과 취업 시 변동 경고', '하나만' in t and '취업하면' in t); check('동의 전에는 제출 불가', g.is_disabled('[data-act=mock]'))
    g.check('#agree'); g.click('[data-act=mock]'); check('연습 접수번호 발급, 외부 전송 없음', '연습-' in g.inner_text('#mock') and not g.ext, g.ext)
    g.check('#doc-kua1-0'); g.reload(); g.wait_for_selector('#mock'); check('새로 고쳐도 체크와 접수번호 유지', g.is_checked('#doc-kua1-0') and '연습-' in g.inner_text('#mock'))
    g.go_back(); g.wait_for_timeout(100); check('뒤로 가기', g.evaluate('location.hash') != '#p-kua1')
    # 조건 화면
    go(g, 'find'); g.click('[data-preset=worker]'); g.click('#form [data-k=housing][data-v=jeonse]'); check('전세로 바꾸면 월세 칸이 숨는다', g.is_hidden('#c-rent')); go(g, 'results'); check('전세로 바꾸면 월세 지원이 빠진다', not g.locator('.item[href="#p-rent-molit"]').count())
    go(g, 'find'); g.fill('#c-birthYear', '9999'); check('잘못된 값 안내', g.get_attribute('#c-birthYear', 'aria-invalid') == 'true' and g.is_visible('[data-f=birthYear] .err'))
    g.click('[data-act=wipe]'); g.click('[data-act=wipe]'); check('내 정보 지우기', g.evaluate('localStorage.length') == 0 and '아직' in g.inner_text('#rail') and g.input_value('#c-deposit') == '')
    # 목록
    go(g, 'programs'); check('제도 14개', g.locator('.prog').count() == 14); g.fill('#search', '월세'); check('검색', 1 < g.locator('.prog').count() < 14); g.fill('#search', 'zzz'); check('검색 결과 없음 안내', '없어요' in g.inner_text('#plist')); g.click('[data-act=clear]'); check('전체로 되돌리기', g.locator('.prog').count() == 14)
    go(g, 'home'); g.click('.tile[data-area=job]'); g.wait_for_selector('.prog'); check('홈 타일에서 분야가 걸러진다', g.locator('.prog').count() == 3)
    go(g, 'faq'); g.click('.faq summary >> nth=1'); check('질문 펼치기', g.is_visible('.faq details[open] p'))
    check('오류 없음', not g.errs, g.errs); check('Claude가 없으면 버튼을 숨긴다', not g.locator('[data-act=readai]').count())
    # 휴대폰 메뉴
    g = page(390, 800); g.click('#menu'); check('메뉴 열기', g.is_visible('#drawer')); g.keyboard.press('Escape'); check('Esc로 닫고 초점 복귀', g.is_hidden('#drawer') and g.evaluate('document.activeElement.id') == 'menu')
    g.click('#menu'); g.click('#drawer a[href="#calendar"]'); g.wait_for_selector('.cal'); check('메뉴로 이동', g.is_hidden('#drawer')); check('달력에 열두 달이 모두 보인다', g.locator('.months span:visible').count() == 12); go(g, 'find'); check('휴대폰 아래쪽 결과 버튼', g.is_visible('#bottom .buy'))
    # Claude 흉내
    g = page(init=FAKE, at='find'); g.wait_for_selector('[data-act=readai]'); g.fill('#say', '99년생 서울'); g.click('[data-act=readai]'); g.wait_for_function('document.querySelector("#saymsg").textContent.includes("채웠어요")')
    check('Claude 응답은 검증을 통과한 값만 쓴다', prof(g) == {'birthYear': 1999, 'sido': '서울', 'rent': 48}, prof(g))
    g.evaluate('window.__fail=1'); g.click('[data-act=readai]'); g.wait_for_timeout(100); check('사용량 초과 안내', '사용량' in g.inner_text('#saymsg'))
    go(g, 'results'); h = g.inner_text('#head'); g.fill('#q', '뭐부터 해?'); g.click('#ask button'); g.wait_for_function('document.querySelector("#ans").textContent.includes("답 <")'); check('답변은 글자로만 넣고 판정을 바꾸지 않는다', not g.evaluate('window.__xss') and g.inner_text('#head') == h)
    g.click('[data-act=ics]'); g.wait_for_timeout(100); ics = g.evaluate('window.__file.data'); check('캘린더 파일 형식', ics.startswith('BEGIN:VCALENDAR') and ics.count('BEGIN:VEVENT') == ics.count('END:VEVENT') > 3, ics[:300])
    # 크기와 접근성
    axe = (ROOT/'node_modules/axe-core/axe.min.js').read_text()
    for w in [320, 390, 720, 940, 1280, 1680]:
        g = page(w, 800, at='find', scheme='dark' if w == 940 else 'light'); g.click('[data-preset=worker]')
        if w in (390, 1280): g.evaluate(axe)
        for h in ['home', 'find', 'results', 'programs', 'p-rent-molit', 'calendar', 'faq', 'about']:
            go(g, h); over = g.evaluate('document.documentElement.scrollWidth') - w; check(f'{w}px #{h}: 가로 넘침 없음', over <= 0, over)
            if w in (390, 1280):
                g.wait_for_timeout(60); v = g.evaluate('axe.run().then(r=>r.violations.map(v=>v.id+": "+v.nodes.length+" "+v.nodes[0].target+" "+(v.nodes[0].any[0]?.message||"")))'); check(f'  접근성 {w}px #{h}', not v, json.dumps(v, ensure_ascii=False))
                small = g.evaluate('[...document.querySelectorAll("button,select,.btn,.pill,.logo,.num input")].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent.slice(0,20))'); check(f'  누르는 영역 {w}px #{h}', not small, small)
finally: sv.kill()
print(f'\n통과 {ok}, 실패 {bad}'); sys.exit(bad > 0)
