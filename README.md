# AI Atelier · AI 스킬 아틀리에

클로드와 작업한 대화 27개에서 뽑아 둔 **47개의 AI 스킬**을 목표 · 시행착오 · 해결 원리 · 복붙용 프롬프트로 모아 둔 아틀리에입니다.

- 라이브: https://whdhrdus07-beep.github.io/ai-atelier/

## 구성

```
index.html          앱 전체 (HTML + CSS + JS, 단일 파일)
data/skills.json    47개 스킬 데이터 (앱이 fetch)
data/skills.js      같은 데이터의 스크립트 폴백 (fetch가 막힐 때 사용)
build_skills.py     extracted-skills.json / .md 생성 스크립트 (원본 대화에서 추출)
extracted-skills.json / .md   추출 원본
```

`data/skills.js`를 고칠 때는 `data/skills.json`을 먼저 고친 뒤 아래처럼 다시 만듭니다.

```bash
python3 -c "import json;d=json.load(open('data/skills.json',encoding='utf-8'));open('data/skills.js','w',encoding='utf-8').write('/* AI Atelier 데이터 폴백 — data/skills.json 에서 자동 생성 */\nwindow.ATELIER_DATA = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')"
```

## 기능

- 검색: 제목 · 목표 · 시행착오 · 해결법 · 규칙 · 태그 · 프롬프트 · 원본 대화 (`/` 단축키)
- 카테고리 칩 6종(개수 표시) + 클릭 가능한 태그 필터
- ★ 즐겨찾기 (localStorage `aiAtelier.favs.v1`)
- `+ 새 스킬` 로 내 스킬 추가 (localStorage `aiAtelier.customSkills.v1`)
- `📋 AI 프롬프트 복사` · `📄 SKILL.md 저장` · `크게 보기` 모달
- JSON 백업 / 불러오기

## 패밀리 사이트

무료 허브 · 빌드잇 허브 · 컷 아틀리에 · AI 아틀리에 · 꼬마 프롬프트 제조기 · 포트폴리오
