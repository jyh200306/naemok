// policies.json에서 재검증 표를 만든다: node docs/make-verification.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const d = JSON.parse(readFileSync(new URL('../site/policies.json', import.meta.url)));
const K = { official: '공공기관', press: '언론·모집 공고', secondary: '블로그·정리 글' }, B = { notice: '공고로 확인', announced: '발표 (세부 공고 전)', lastYear: '2026년 공고로 예상' };
let o = `# 정책 데이터 재검증 표\n\n기준일 ${d.asOf}. 새 공고가 나오면 \`site/policies.json\`을 고치고 이 파일을 다시 만드세요.\n`;
for (const p of d.policies) { o += `\n## ${p.name} (${p.agency})\n`; for (const e of p.editions) o += `\n**${e.label}** · ${B[e.basis]} · ${e.window.text || `${e.window.start} ~ ${e.window.end || '상시'}`}\n\n${e.conditions.map((c) => `- [ ] ${c.label}`).join('\n')}\n${e.note ? `- 메모: ${e.note}\n` : ''}\n${e.sources.map((s) => `- 출처: [${s.title}](${s.url}) (${K[s.kind]}${s.published ? `, ${s.published}` : ''})`).join('\n')}\n`; }
o += `\n## 넣지 않은 제도\n\n- 서울 미래 청년 일자리: PRD 후보였지만 현재 조건을 확인하지 못해 뺐다.\n`;
writeFileSync(new URL('./policy-verification.md', import.meta.url), o);
