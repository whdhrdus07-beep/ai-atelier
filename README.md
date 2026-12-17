# AI Atelier · AI 스킬 아틀리에 + 화풍 도감

클로드 두 계정에서 작업한 대화 52개에서 뽑아 둔 **88개의 AI 스킬**과, 예시 이미지·분위기 태그·복붙용 영문 프롬프트로 정리한 **화풍 도감 14종**을 한 화면에 모아 둔 아틀리에입니다.

- 라이브: https://whdhrdus07-beep.github.io/ai-atelier/

## 구성

```
index.html                     앱 전체 (HTML + CSS + JS, 단일 파일)
data/skills.json               88개 스킬 데이터 (앱이 fetch)
data/skills.js                 같은 데이터의 스크립트 폴백 (fetch가 막힐 때 사용)
data/styles.json               화풍 도감 14종 데이터 (예시 이미지 경로·분위기·용도·주의점·영문 프롬프트)
data/styles.js                 화풍 데이터의 스크립트 폴백
assets/styles/*.jpg            화풍 예시 이미지 14장 (1200×900 JPEG)
build_skills.py                extracted-skills.json / .md 생성 스크립트 (원본 대화에서 추출)
build_styles.py                data/styles.json → data/styles.js 폴백 생성
extracted-skills.json / .md    추출 원본
```

`data/*.js` 폴백을 고칠 때는 JSON을 먼저 고친 뒤 아래처럼 다시 만듭니다.

```bash
python3 -c "import json;d=json.load(open('data/skills.json',encoding='utf-8'));open('data/skills.js','w',encoding='utf-8').write('/* AI Atelier 데이터 폴백 — data/skills.json 에서 자동 생성 */\nwindow.ATELIER_DATA = '+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';')"
python3 build_styles.py
```

## 탭

- **🧠 AI 스킬** — 목표 · 시행착오 · 해결 원리 · 복붙용 프롬프트 · SKILL.md 저장 (카테고리 7종: 탬퍼몽키 · 크롤링·자동화 · 웹앱·UI · GitHub·배포 · 옵시디언·노션 · Windows·CLI · 글쓰기·번역)
- **🎨 화풍 도감** — 예시 이미지 · 분위기 태그 · 잘 맞는 용도 · 주의점/팁 · 영문 프롬프트 복사

## 기능

- 검색: 스킬은 제목 · 목표 · 시행착오 · 해결법 · 규칙 · 태그 · 프롬프트, 화풍은 이름 · 분위기 · 용도 · 주의점 · 팁 · 프롬프트 (`/` 단축키)
- 카테고리 칩 (스킬 7종 · 화풍 5종, 개수 표시) + 스킬 탭의 클릭 가능한 태그 필터
- ★ 즐겨찾기 (스킬 `aiAtelier.favs.v1` · 화풍 `aiAtelier.styleFavs.v1`)
- `+ 새 스킬` / `+ 새 화풍` 로 내 항목 추가 (localStorage, 화풍은 이미지 업로드 시 1200×900 JPEG로 자동 축소)
- `📋 프롬프트 복사` · `📄 SKILL.md 저장` · `크게 보기`·`자세히` 모달 · 예시 이미지 확대(라이트박스)
- JSON 백업 / 불러오기 (스킬·화풍·즐겨찾기 모두 포함)

## 화풍 도감 데이터 한 건의 형식

```json
{
  "id": "ghibli-cel",
  "title": "지브리풍 셀 애니",
  "category": "2D·웹툰",
  "image": "assets/styles/ghibli-cel.jpg",
  "source": "AI 생성 예시",
  "moods": ["따뜻함", "노스탤지어", "일상"],
  "uses": ["브이로그·일상 썸네일", "여행지 회상 장면"],
  "warn": "인물 얼굴을 크게 잡으면 ...",
  "tips": ["hand-painted gouache background ...", "..."],
  "prompt": "Studio Ghibli style hand-painted cel animation background, ..."
}
```

## 패밀리 사이트

무료 허브 · 빌드잇 허브 · 컷 아틀리에 · AI 아틀리에 · 뷰티 아틀리에 · 꼬마 프롬프트 제조기 · 포트폴리오
