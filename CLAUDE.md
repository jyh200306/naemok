# 내몫 (가칭) — 청년 지원 자격 판정 프로토타입

PRD: https://claude.ai/artifact/UHeZ8q1fUdFBcqMzZLTaeJ

## 어기지 말 것
1. 자격 판정은 `site/engine.js`의 규칙만 한다. LLM은 문장을 프로필로 바꾸는 일과 결과 설명에만 쓴다.
2. 결과는 met / unmet / unknown 세 값이다. 출처에서 확인하지 못한 조건은 unknown으로 둔다.
3. 금액·나이·소득 기준은 `site/policies.json`에만 쓴다. 코드에 적지 않는다.
4. 모든 기준(edition)에 https 출처와 basis(notice, announced, lastYear)를 붙인다.
5. 기관에 실제로 제출하거나 로그인하지 않는다. "신청 연습"은 화면 안에서만 끝난다.
6. 이름, 연락처, 계좌, 주민등록번호 칸을 만들지 않는다.
7. LLM 응답은 `cleanAll()`을 거치고, 화면에는 글자로만 넣는다.

## 구조
- `site/policies.json` 제도 14개, 기준 20개. 한 제도에 해마다 edition을 하나씩 둔다
- `site/engine.js` 판정, 겹침, 다음 질문, 할 일, 달력
- `site/fields.js` 질문 정의와 입력 검증
- `site/parse.js` 규칙으로 문장 읽기
- `site/views.js` 화면 템플릿 (HTML 문자열만), `site/app.js` 상태·이동·이벤트
- `site/styles.css` 디자인 토큰과 컴포넌트, `site/icons.js` 선 아이콘, `site/ics.js` 캘린더 파일
- `site/img/` 직접 렌더링한 이미지. 원본 장면은 `render/scenes.py` (Blender, `pip install bpy`)
- 주소는 `#find`, `#p-제도id`처럼 # 뒤에 이름만 쓴다. 빌드 단계 없음

## 명령
- `npm start` http://localhost:4173
- `npm test` 단위·골든·무작위 검사
- `python3 e2e/flow.py` 브라우저 흐름과 접근성
- `node docs/make-verification.mjs` 재검증 표 만들기

## 작업 방식
- 제도를 고치면 골든 케이스를 먼저 추가한다.
- 테스트가 하나라도 실패하면 게시하지 않는다.
- 화면 글은 한국어 해요체, 식별자는 영어.

## 디자인 규칙
- 버튼, 배지, 칩은 모두 알약 모양(100px)이다.
- 파란 버튼(`.btn.buy`)은 조건 입력, 결과, 제도 상세에서만 쓴다. 안내 화면의 주 버튼은 검정(`.btn.black`)이다.
- 이미지 타일은 모서리 32px, 아이콘 카드는 16px. 그림자는 요약 패널과 아래쪽 막대에만 쓴다.
- 강조색을 더 늘리지 않는다. 다른 회사의 로고, 전용 서체, 제품 이미지를 쓰지 않는다.
