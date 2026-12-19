/* AI Atelier 만능 수집기 · 페이지 전체 진단 탬퍼몽키 생성기
   - COLLECTOR_SITES: 사이트별 수집 규칙 (셀렉터·힌트·스킬 유래 노트)
   - assemble(cfg): Tampermonkey .user.js 헤더 + 설정 + 런타임을 조립
   - runtime(CONFIG, assemble): 생성된 .user.js 안에서 실행되는 본체
     (1) 만능 수집 모드  (2) 페이지 전체 진단 + 맞춤 .user.js 자동 저장
   생성된 스크립트는 runtime.toString()/assemble.toString() 으로 스스로를 다시 찍어낼 수 있습니다. */
(function (global) {
  "use strict";

  var COLLECTOR_VERSION = "1.0.0";

  /* 스킬 id → 수집·진단 핵심 스킬 기본 선택 */
  var CORE_SKILL_IDS = [
    "naver-blog-iframe-selector",
    "snapshot-debug-button",
    "diagnostic-report-batch",
    "lazy-render-scroll-retry",
    "badge-climb-capture",
    "readiness-count-check",
    "pagination-three-state",
    "empty-is-not-end",
    "save-retry-backoff",
    "structure-copy-button",
    "match-scope-mismatch",
    "translation-extension-dom",
    "alt-selector-trap",
    "index-key-fragile-state",
    "late-render-null-guard",
    "retry-ladder",
    "download-intercept-hooks",
    "not-active-back-guard",
    "dedupe-record-and-autoclose",
    "skip-tracker-ui",
    "floating-panel-drag",
    "toast-singleton",
    "collect-then-download-two-phase",
    "site-scan-json-add-screen",
    "zero-price-order-flow",
    "partial-list-refuse-save",
    "unattended-batch-ui",
    "profile-cache-tab"
  ];

  /* ── 사이트 규칙 ───────────────────────────────────────────── */
  var COLLECTOR_SITES = [
    {
      key: "auto", label: "자동 매칭", emoji: "🪄", color: "#9d8bff", hosts: [], match: ["*://*/*"],
      desc: "열린 페이지 도메인에 맞는 사이트 규칙을 자동으로 고릅니다. 모든 사이트에서 실행됩니다.",
      cards: [], titleSelectors: [], bodySelectors: [], frameSelectors: [], downloadHints: [], notes: []
    },
    {
      key: "acon", label: "ACON", emoji: "🎯", color: "#f4a86b", hosts: ["acon3d.com"], match: ["*://*.acon3d.com/*"],
      desc: "에이콘3D — 0원 주문·작가 일괄 다운로드·옵시디언 저장",
      cards: ["[class*='product-item']", "[class*='ProductItem']", "[class*='product_card']", "[class*='ProductCard']", "a[href*='/product/']"],
      titleSelectors: ["h1", "[class*='product-name']", "[class*='ProductName']", "[class*='product-title']"],
      bodySelectors: ["[class*='product-detail']", "[class*='ProductDetail']", "main", "article"],
      frameSelectors: [],
      downloadHints: ["다운로드", "받기", "무료", "FREE", "0원", "장바구니", "주문"],
      notes: [
        "가격·무료 판정은 카드의 가격 영역에서만 한다 (스크랩 수 같은 숫자를 가격으로 오판 금지)",
        "0원 주문: 이름칸 기본값(미정) → 필수 체크박스만 → 주문하기 활성화 확인 후 클릭",
        "수집(읽기)과 주문·다운로드(쓰기)는 2단계 버튼으로 분리",
        "다운로드는 URL.createObjectURL · a.click · fetch · window.open 4곳을 가로채 원본 확보",
        "받은 상품 기록은 GM_setValue에 남겨 중복 다운로드 방지 · 받은 카드는 반투명·숨김 처리",
        "다운로드 모드 '브라우저 API' + 허용 확장자(zip/7z/rar/skp/blend) 확인"
      ]
    },
    {
      key: "tumblbug", label: "Tumblbug", emoji: "🧶", color: "#ff9fce", hosts: ["tumblbug.com"], match: ["*://*.tumblbug.com/*"],
      desc: "텀블벅 — 후기·스토리·업데이트·커뮤니티 수집",
      cards: ["[class*='ProjectCard']", "[class*='project-card']", "[class*='project_card']", "a[href*='/projects/']"],
      titleSelectors: ["h1", "[class*='project-title']", "[class*='ProjectTitle']"],
      bodySelectors: ["[class*='project-detail']", "[class*='ProjectDetail']", "main", "article"],
      frameSelectors: [],
      downloadHints: ["다운로드", "후원", "알림신청", "응원"],
      notes: [
        "SPA 목록→상세 이동 직후 이전 글 중복 저장 방지 — 첫 줄 비교 + 길이 안정 대기",
        "페이지네이션 3상태(이동/마지막/모름), 0건은 끝이 아니다 — 재확인 후 종료",
        "뱃지는 부모 상향 탐색으로 수집, 준비 상태는 개수까지 확인",
        "빈 탭으로 이동해 기다리지 않기, 숨은 탭은 visibilitychange로 일시정지"
      ]
    },
    {
      key: "naver", label: "Naver", emoji: "🟢", color: "#5ee2a8", hosts: ["blog.naver.com", "section.blog.naver.com", "m.blog.naver.com", "place.naver.com", "smartstore.naver.com", "naver.com"], match: ["*://*.naver.com/*"],
      desc: "네이버 — 블로그 iframe 본문·스마트에디터·마이플레이스",
      cards: ["li.item", "[class*='card']", "[class*='Card']", "a[href*='blog.naver.com']"],
      titleSelectors: ["meta[property='og:title']", "h3.se_textarea_period", "h1", ".se-title-text"],
      bodySelectors: ["#postViewArea", ".se-main-container", ".se_component_wrap", "#content-area", "article"],
      frameSelectors: ["iframe#mainFrame", "iframe[name='mainFrame']"],
      downloadHints: ["첨부파일", "다운로드", "파일", "저장"],
      notes: [
        "블로그 본문은 iframe#mainFrame 안 — top 문서와 iframe 문서를 모두 순회",
        "카테고리 #categoryTitle, 날짜 se_publishDate 우선 (하단 글 목록 값 제외)",
        "첨부파일 se-file은 다운로드 링크로 남겨 원본 보존",
        "스마트에디터 붙여넣기는 서식 자동 변환 — 마크다운은 HTML 조각으로 넘김"
      ]
    },
    {
      key: "postype", label: "Postype", emoji: "📮", color: "#ffb86b", hosts: ["postype.com"], match: ["*://*.postype.com/*"],
      desc: "포스타입 — 시리즈·글·이미지 저장",
      cards: ["[class*='PostCard']", "[class*='post_card']", "a[href*='/post/']"],
      titleSelectors: ["h1", "[class*='PostTitle']", "[class*='post-title']"],
      bodySelectors: ["[class*='PostContent']", "[class*='post-content']", "article", "main"],
      frameSelectors: [],
      downloadHints: ["다운로드", "원본", "저장"],
      notes: [
        "한글 파일명 255바이트 한계 — 바이트 단위로 안전하게 절단",
        "시리즈 이어 저장과 덮어쓰기 모드 분리",
        "이미지 용량 예산(장당·총량) 초과 시 리사이즈, 매직넘버로 MIME 판별"
      ]
    },
    {
      key: "creativefabrica", label: "Creative Fabrica", emoji: "🧵", color: "#c3b8f8", hosts: ["creativefabrica.com"], match: ["*://*.creativefabrica.com/*"],
      desc: "크리에이티브 파브리카 — 데일리 기프트·지연 렌더 목록",
      cards: ["[class*='ProductCard']", "[class*='product-card']", "[class*='product_card']", "a[href*='/fonts/']", "a[href*='/graphics/']"],
      titleSelectors: ["h1", "[class*='product-title']"],
      bodySelectors: ["main", "article"],
      frameSelectors: [],
      downloadHints: ["Free", "무료", "Download", "Get Free", "Daily Gift"],
      notes: [
        "지연 렌더 목록 — 스크롤 유도 후 재시도 상한을 둔다",
        "'not active'·비활성·만료 문구 감지 시 뒤로가기·안내 (5분 5회 상한)",
        "로그 제목이 아니라 글자 내용으로 요소를 찾는다"
      ]
    },
    {
      key: "fab", label: "Epic Games Fab", emoji: "⚡", color: "#7cc4ff", hosts: ["fab.com"], match: ["*://*.fab.com/*"],
      desc: "에픽게임즈 Fab — 기간한정 무료 수집",
      cards: ["[class*='ProductCard']", "[class*='product-card']", "a[href*='/listings/']", "article"],
      titleSelectors: ["h1", "[class*='title']"],
      bodySelectors: ["main", "article"],
      frameSelectors: [],
      downloadHints: ["Free", "Add to cart", "Get", "무료"],
      notes: [
        "기간한정 무료 마감 시각은 America/New_York 표기 시간대를 명시해 파싱",
        "서버 렌더 HTML이면 정적 파싱만으로 충분 — 0건이면 차단 의심"
      ]
    },
    {
      key: "github", label: "GitHub", emoji: "🐙", color: "#9d8bff", hosts: ["github.com"], match: ["*://github.com/*", "*://*.github.com/*"],
      desc: "GitHub — 저장소·README·이슈·배포",
      cards: [".repo-list li", "[data-testid='results-list'] article", "div.Box-row", "article.markdown-body"],
      titleSelectors: ["h1", "strong[itemprop='name']", "meta[property='og:title']"],
      bodySelectors: ["article.markdown-body", ".markdown-body", "#readme", "main"],
      frameSelectors: [],
      downloadHints: ["Download", "Raw", "Download ZIP", "Code"],
      notes: [
        "README·이슈 본문은 article.markdown-body 우선",
        "정적 HTML·Pages 배포, GitHub Actions는 UTC 기준 cron"
      ]
    },
    {
      key: "youtube", label: "YouTube", emoji: "▶️", color: "#ff7a90", hosts: ["youtube.com", "m.youtube.com", "youtu.be"], match: ["*://*.youtube.com/*", "*://youtu.be/*"],
      desc: "YouTube — 댓글·설명·메타 지연 대응",
      cards: ["ytd-rich-item-renderer", "ytd-grid-video-renderer", "ytd-comment-thread-renderer", "ytd-comment-view-model", "ytd-video-renderer"],
      titleSelectors: ["ytd-watch-metadata h1", "h1.title", "meta[name='title']", "meta[property='og:title']"],
      bodySelectors: ["#description-inline-expander", "ytd-watch-metadata", "ytd-comments", "main"],
      frameSelectors: [],
      downloadHints: ["Download", "다운로드", "공유", "저장"],
      notes: [
        "SPA 메타 지연 — 화면 제목(h1) 우선, 직전 이름과 같고 URL이 다르면 중단",
        "댓글·설명은 지연 스크롤 필요 — 자동 스크롤 옵션 켜기",
        "영상 다운로드는 yt-dlp + H.264(mp4) 우선"
      ]
    },
    {
      key: "instagram", label: "Instagram / Threads", emoji: "📸", color: "#f4a86b", hosts: ["instagram.com", "threads.net", "threads.com"], match: ["*://*.instagram.com/*", "*://*.threads.net/*", "*://*.threads.com/*"],
      desc: "인스타그램 · 스레드 — 게시물·메타 수집",
      cards: ["article", "[role='article']"],
      titleSelectors: ["h1", "meta[property='og:title']"],
      bodySelectors: ["article", "main"],
      frameSelectors: [],
      downloadHints: ["Save", "저장", "Download", "공유"],
      notes: [
        "로그인 벽 감지 시 수집을 멈추고 안내",
        "딥링크는 실제 a href로 — iframe 미리보기에서는 열리지 않는다"
      ]
    },
    {
      key: "zepeto", label: "ZEPETO", emoji: "🕺", color: "#6fe3c2", hosts: ["zepeto.me", "zepeto.com", "studio.zepeto.me"], match: ["*://*.zepeto.me/*", "*://*.zepeto.com/*"],
      desc: "제페토 — 크루·프로필·라이브",
      cards: ["[class*='card']", "li[class*='item']", "article"],
      titleSelectors: ["h1", "[class*='nickname']", "[class*='name']"],
      bodySelectors: ["main", "article"],
      frameSelectors: [],
      downloadHints: ["다운로드", "저장", "Download", "팔로우"],
      notes: [
        "자동 로그인은 사람 클릭 1회 후에만 자동화 (자동완성·OAuth 폴백)",
        "숨은 탭·지연 렌더는 서명 변경 대기와 재시도 사다리로"
      ]
    },
    {
      key: "notion", label: "Notion", emoji: "🗂️", color: "#ececf6", hosts: ["notion.so", "notion.site", "www.notion.so"], match: ["*://*.notion.so/*", "*://*.notion.site/*"],
      desc: "Notion — 웹클리퍼 본문·DB·API",
      cards: [".notion-page-content > div", "[class*='notion-collection'] > div", ".notion-selectable"],
      titleSelectors: ["h1", ".notion-page-content [data-block-id] h1", "meta[property='og:title']"],
      bodySelectors: [".notion-page-content", "main", "article"],
      frameSelectors: [],
      downloadHints: ["Download", "Export", "다운로드"],
      notes: [
        "웹클리퍼 마크다운 충실도 — 체크박스·표·수식 보존",
        "노션 API는 통합 토큰·페이지 연결·DB ID 3종 세트"
      ]
    },
    {
      key: "pinterest", label: "Pinterest", emoji: "📌", color: "#ff7a90", hosts: ["pinterest.com", "pinterest.co.kr", "www.pinterest.com"], match: ["*://*.pinterest.com/*", "*://*.pinterest.co.kr/*"],
      desc: "Pinterest — 핀·보드 이미지 수집",
      cards: ["[data-test-id='pin']", "[data-testid='pin']", "a[href*='/pin/']"],
      titleSelectors: ["h1", "meta[property='og:title']"],
      bodySelectors: ["main"],
      frameSelectors: [],
      downloadHints: ["Download image", "저장", "Save"],
      notes: [
        "핀 이미지는 orig(원본) 주소 우선 — srcset은 가장 큰 후보",
        "취향 보드와 비슷한 이미지인지 보고 맞는 보드에 핀"
      ]
    },
    {
      key: "clipstudio", label: "Clip Studio", emoji: "🖌️", color: "#7cc4ff", hosts: ["clip-studio.com", "assets.clip-studio.com"], match: ["*://*.clip-studio.com/*"],
      desc: "클립스튜디오 에셋 — 기간한정·무료 소재",
      cards: ["[class*='asset-item']", "[class*='assetItem']", "li[class*='item']", "a[href*='/assets/']"],
      titleSelectors: ["h1", "meta[property='og:title']"],
      bodySelectors: ["main", "[class*='asset-detail']", "article"],
      frameSelectors: [],
      downloadHints: ["다운로드", "무료", "ダウンロード", "Download"],
      notes: [
        "에셋 다운로드는 로그인 필요 — 로그인 벽과 로그아웃 상태를 먼저 확인",
        "기간한정 무료·0원·DL 수 확인"
      ]
    },
    {
      key: "generic", label: "범용 / 웹 자동화", emoji: "🪄", color: "#9d8bff", hosts: [], match: ["*://*/*"],
      desc: "어느 사이트에서도 쓰는 범용 규칙 — 자동 감지로 카드·본문을 찾습니다.",
      cards: [], titleSelectors: [], bodySelectors: [], frameSelectors: [], downloadHints: ["다운로드", "받기", "Download"], notes: []
    }
  ];

  /* ── .user.js 조립기 ─────────────────────────────────────────
     생성된 스크립트 안에도 같은 소스가 들어가 스스로를 다시 찍어냅니다.
     외부 함수를 쓰지 마세요(문자열 변환 시 함께 실리지 않음). */
  function assemble(cfg) {
    var lines = [];
    var name = cfg.name || "AI 아틀리에 만능 수집기";
    var siteLabel = cfg.siteLabel || "자동 매칭";
    lines.push("// ==UserScript==");
    lines.push("// @name         " + name + " · " + siteLabel + (cfg.diagnosis ? " (진단 맞춤)" : ""));
    lines.push("// @namespace    https://whdhrdus07-beep.github.io/ai-atelier/");
    lines.push("// @version      " + (cfg.version || "1.0.0"));
    lines.push("// @description  " + String(cfg.description || "AI 아틀리에 스킬을 합친 만능 수집기 + 페이지 전체 진단").replace(/\r?\n/g, " ").slice(0, 220));
    lines.push("// @author       화니 · AI 아틀리에");
    var matches = cfg.matchPatterns && cfg.matchPatterns.length ? cfg.matchPatterns : ["*://*/*"];
    for (var i = 0; i < matches.length; i++) lines.push("// @match        " + matches[i]);
    lines.push("// @run-at       document-idle");
    lines.push("// @grant        GM_getValue");
    lines.push("// @grant        GM_setValue");
    lines.push("// @grant        GM_download");
    lines.push("// ==/UserScript==");
    lines.push("// AI 아틀리에 만능 수집기 v" + (cfg.version || "1.0.0") + " · 생성 " + (cfg.generatedAt || ""));
    lines.push("// 내장 스킬 " + ((cfg.selectedSkills && cfg.selectedSkills.length) || 0) + "개 · 사이트 규칙 " + ((cfg.siteRules && cfg.siteRules.length) || 0) + "개");
    lines.push("");
    lines.push("(function(){");
    lines.push("  \"use strict\";");
    var json = JSON.stringify(cfg, null, 2).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
    lines.push("  var AI_ATELIER_COLLECTOR_CONFIG = " + json + ";");
    lines.push("");
    lines.push(assemble.toString());
    lines.push("");
    lines.push(runtime.toString());
    lines.push("");
    lines.push("  runtime(AI_ATELIER_COLLECTOR_CONFIG, assemble);");
    lines.push("})();");
    lines.push("");
    return lines.join("\n");
  }

  /* ── 생성된 .user.js 본체 ─────────────────────────────────── */
  function runtime(CONFIG, assemble) {
    "use strict";
    var VERSION = CONFIG.version || "1.0.0";
    var OPT = CONFIG.options || {};
    var RULES = Array.isArray(CONFIG.siteRules) ? CONFIG.siteRules : [];
    var SELECTED = Array.isArray(CONFIG.selectedSkills) ? CONFIG.selectedSkills : [];
    var DIAG = CONFIG.diagnosis || null;
    var PANEL_ID = "ai-atelier-collector-panel";
    var hostName = String(location.hostname || "").toLowerCase();
    var busy = false, stopFlag = false, lastResult = null, lastDiag = null;
    var LAZY_DEFAULT = ["data-src", "data-original", "data-lazy-src", "data-lazy", "data-url", "data-image", "data-echo", "data-original-src", "data-actualsrc", "data-srcset"];
    var DL_EXT = /\.(zip|7z|rar|skp|blend|cs3o|clip|psd|ai|eps|pdf|png|jpe?g|gif|webp|mp4|mp3|wav|svg|ttf|otf|woff2?|obj|fbx|stl|exe|dmg|apk)(\?|#|$)/i;

    /* 같은 출처 iframe 안에서는 패널을 띄우지 않는다(부모가 내부를 읽음) */
    try {
      if (window.top !== window.self) {
        var sameTop = false;
        try { sameTop = !!(window.top.document && window.top.location.host === location.host); } catch (e) {}
        if (sameTop) return;
      }
    } catch (e) {}
    if (location.protocol !== "http:" && location.protocol !== "https:") return;

    /* ── 공통 유틸 ── */
    function qsa(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
    function qs(sel, root) { try { return (root || document).querySelector(sel); } catch (e) { return null; } }
    function txt(el) { if (!el) return ""; var s = el.innerText != null ? el.innerText : (el.textContent || ""); return String(s).replace(/\s+/g, " ").trim(); }
    function abs(u) { try { return new URL(String(u), location.href).href; } catch (e) { return String(u || ""); } }
    function isOur(el) { try { return !!(el && el.closest && el.closest("#" + PANEL_ID)); } catch (e) { return false; } }
    function uniq(arr) { var m = {}, out = []; arr.forEach(function (x) { if (x != null && x !== "" && !m[x]) { m[x] = 1; out.push(x); } }); return out; }
    function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    function gmGet(k, fb) { try { if (typeof GM_getValue === "function") { var v = GM_getValue(k, fb); return v; } } catch (e) {} try { var r = GM_getValue ? null : localStorage.getItem(k); return r == null ? fb : JSON.parse(r); } catch (e2) { return fb; } }
    function gmSet(k, v) { try { if (typeof GM_setValue === "function") { GM_setValue(k, v); return; } } catch (e) {} try { localStorage.setItem(k, JSON.stringify(v)); } catch (e2) {} }
    function cssPath(el) {
      if (!el || el.nodeType !== 1) return "";
      var parts = [], cur = el, depth = 0;
      while (cur && cur.nodeType === 1 && depth < 5) {
        if (cur.id && /^[A-Za-z][\w-]*$/.test(cur.id)) { parts.unshift("#" + cur.id); break; }
        var tag = cur.tagName.toLowerCase();
        var cn = typeof cur.className === "string" ? cur.className.trim().split(/\s+/) : [];
        var cls = cn.filter(function (c) { return c && /^[A-Za-z_][\w-]*$/.test(c) && !/\d{5,}|^css-|^sc-|^jsx-/.test(c); }).slice(0, 2);
        var sel = tag + (cls.length ? "." + cls.join(".") : "");
        var parent = cur.parentElement;
        if (parent) {
          var sibs = Array.prototype.filter.call(parent.children, function (c) { return c.tagName === cur.tagName; });
          if (sibs.length > 1) sel += ":nth-of-type(" + (sibs.indexOf(cur) + 1) + ")";
        }
        parts.unshift(sel);
        cur = cur.parentElement; depth++;
      }
      return parts.join(" > ");
    }
    function selectorOk(sel, root) { try { return !!(sel && (root || document).querySelector(sel)); } catch (e) { return false; } }
    function saveFile(name, text, mime) {
      try {
        var blob = new Blob([text], { type: mime || "text/plain;charset=utf-8" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = name; a.style.display = "none";
        (document.body || document.documentElement).appendChild(a);
        a.click();
        setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 5000);
        return true;
      } catch (e) { return false; }
    }
    function legacyCopy(text) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
        ta.remove(); return ok;
      } catch (e) { return false; }
    }
    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
      return Promise.resolve(legacyCopy(text));
    }
    function stamp() {
      var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
      return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
    }

    /* ── 사이트 규칙 매칭 ── */
    function hostMatch(host, list) {
      for (var i = 0; i < (list || []).length; i++) {
        var h = String(list[i]).toLowerCase();
        if (host === h || host.slice(-(h.length + 1)) === "." + h) return true;
      }
      return false;
    }
    function getRuleByKey(key) { for (var i = 0; i < RULES.length; i++) if (RULES[i].key === key) return RULES[i]; return null; }
    function maxHostLen(r) { var m = 0; (r.hosts || []).forEach(function (h) { if (h.length > m) m = h.length; }); return m; }
    function normalizeRule(r, matchedBy) {
      return {
        key: r.key || "custom", label: r.label || "진단 맞춤", emoji: r.emoji || "🔬", hosts: r.hosts || [], match: r.match || [],
        cards: (r.cards || []).slice(), titleSelectors: (r.titleSelectors || []).slice(), bodySelectors: (r.bodySelectors || []).slice(),
        frameSelectors: (r.frameSelectors || []).slice(), downloadHints: (r.downloadHints || []).slice(), notes: (r.notes || []).slice(),
        matchedBy: matchedBy || "", source: matchedBy || ""
      };
    }
    function activeRule() {
      var stack = [];
      if (DIAG && DIAG.profile && DIAG.profile.rule && hostMatch(hostName, DIAG.profile.rule.hosts || [hostName])) stack.push(normalizeRule(DIAG.profile.rule, "진단 맞춤"));
      var preset = getRuleByKey(CONFIG.preset);
      if (preset && preset.key !== "auto" && hostMatch(hostName, preset.hosts) && !(preset.hosts && preset.hosts.length === 0)) stack.push(normalizeRule(preset, "프리셋"));
      var best = null;
      RULES.forEach(function (r) { if (r.hosts && r.hosts.length && hostMatch(hostName, r.hosts)) { if (!best || maxHostLen(r) > maxHostLen(best)) best = r; } });
      if (best) stack.push(normalizeRule(best, "도메인 매칭"));
      var gen = getRuleByKey("generic") || { key: "generic", label: "범용", emoji: "🪄" };
      stack.push(normalizeRule(gen, "범용"));
      var out = { key: stack[0].key, label: stack[0].label, emoji: stack[0].emoji, cards: [], titleSelectors: [], bodySelectors: [], frameSelectors: [], downloadHints: [], notes: [], matchedBy: [], hosts: [] };
      stack.forEach(function (r) {
        out.cards = out.cards.concat(r.cards); out.titleSelectors = out.titleSelectors.concat(r.titleSelectors);
        out.bodySelectors = out.bodySelectors.concat(r.bodySelectors); out.frameSelectors = out.frameSelectors.concat(r.frameSelectors);
        out.downloadHints = out.downloadHints.concat(r.downloadHints); out.notes = out.notes.concat(r.notes);
        if (r.matchedBy && out.matchedBy.indexOf(r.matchedBy) === -1) out.matchedBy.push(r.matchedBy);
      });
      if (stack.length > 1) { out.label = stack[0].label; out.emoji = stack[0].emoji; }
      return out;
    }

    /* ── 문서 루트(상단 + 같은 출처 iframe + 열린 Shadow DOM) ── */
    function getRoots() {
      var roots = [{ root: document, label: "top" }];
      qsa("iframe,frame").forEach(function (f, i) {
        if (isOur(f)) return;
        try { var d = f.contentDocument; if (d && d.documentElement) roots.push({ root: d, label: "iframe:" + (f.id || f.name || i) }); } catch (e) {}
      });
      var guard = 0;
      function walk(root, depth) {
        if (depth > 4 || guard > 6000) return;
        var all = qsa("*", root);
        var lim = Math.min(all.length, 3500);
        for (var i = 0; i < lim; i++) {
          var el = all[i]; guard++;
          if (el.shadowRoot && !isOur(el)) {
            roots.push({ root: el.shadowRoot, label: "shadow:" + el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") });
            walk(el.shadowRoot, depth + 1);
          }
        }
      }
      walk(document, 0);
      return roots;
    }

    /* ── 이미지 ── */
    function bestFromSrcset(ss) {
      var best = "", bw = 0;
      String(ss || "").split(",").forEach(function (p) {
        var bits = p.trim().split(/\s+/); if (!bits[0]) return;
        var w = parseFloat(bits[1]) || 1; if (w >= bw) { bw = w; best = bits[0]; }
      });
      return best;
    }
    function isPlaceholder(u) {
      if (!u) return true;
      if (/^data:image\/(gif|svg)/i.test(u)) return true;
      if (/(blank|placeholder|spacer|transparent|lazy|loading)[^/]*\.(gif|png|svg|jpg)/i.test(u)) return true;
      return false;
    }
    function imgUrlFor(img) {
      var rawSrc = img.getAttribute ? (img.getAttribute("src") || "") : "";
      var cur = rawSrc ? (img.currentSrc || img.src || "") : "";
      for (var i = 0; i < LAZY_DEFAULT.length; i++) {
        var a = LAZY_DEFAULT[i], v = img.getAttribute ? img.getAttribute(a) : null;
        if (v && v.trim()) {
          if (a === "data-srcset" || a === "srcset") { var b = bestFromSrcset(v); if (b) return { src: abs(b), lazy: true, attr: a }; }
          else {
            var absV = abs(v.trim());
            if (!cur || isPlaceholder(cur) || absV !== cur) return { src: absV, lazy: true, attr: a };
          }
        }
      }
      if (!cur || isPlaceholder(cur)) {
        var ss = img.getAttribute("srcset") || img.getAttribute("data-srcset");
        var b2 = ss ? bestFromSrcset(ss) : "";
        if (b2) return { src: abs(b2), lazy: true, attr: "srcset" };
      }
      return { src: cur ? abs(cur) : "", lazy: false, attr: "src" };
    }
    function extractImages(roots) {
      var seen = {}, out = [];
      roots.forEach(function (r) {
        qsa("img", r.root).forEach(function (img) {
          if (isOur(img)) return;
          var u = imgUrlFor(img);
          if (!u.src) return;
          if (/^data:/i.test(u.src)) {
            var keyD = "data:" + (img.alt || "") + ":" + u.src.length;
            if (seen[keyD]) return; seen[keyD] = 1;
            out.push({ src: "(data URI " + u.src.length + "자)", alt: (img.getAttribute("alt") || "").slice(0, 120), width: img.naturalWidth || img.width || 0, height: img.naturalHeight || img.height || 0, lazy: false, attr: "data-uri", from: r.label });
            return;
          }
          var key = u.src.split("#")[0];
          if (seen[key]) return; seen[key] = 1;
          out.push({ src: u.src, alt: (img.getAttribute("alt") || img.getAttribute("title") || "").slice(0, 160), width: img.naturalWidth || img.width || 0, height: img.naturalHeight || img.height || 0, lazy: u.lazy, attr: u.attr, from: r.label });
        });
        if (r.root !== document) return;
      });
      qsa("[style*='background']").slice(0, 1500).forEach(function (el) {
        if (isOur(el) || out.length >= 500) return;
        var st = el.getAttribute("style") || "";
        var m = st.match(/url\((['"]?)([^'")]+)\1\)/i);
        if (!m || !m[2] || /^data:/i.test(m[2])) return;
        var u = abs(m[2]), key = "bg:" + u;
        if (seen[key]) return; seen[key] = 1;
        out.push({ src: u, alt: "", width: 0, height: 0, lazy: false, attr: "background", from: "bg" });
      });
      return out;
    }

    /* ── 링크 ── */
    function isDownloadHref(href, a) {
      if (a && a.hasAttribute && a.hasAttribute("download")) return true;
      return DL_EXT.test(href || "");
    }
    function extractLinks(roots, rule) {
      var seen = {}, out = [];
      var hintRe = new RegExp("(" + (rule.downloadHints || []).concat(["다운로드", "받기", "Download"]).map(escapeRe).join("|") + ")", "i");
      roots.forEach(function (r) {
        qsa("a[href]", r.root).forEach(function (a) {
          if (isOur(a)) return;
          var raw = a.getAttribute("href") || "";
          if (!raw || /^javascript:/i.test(raw)) return;
          var href = abs(raw);
          if (seen[href]) return; seen[href] = 1;
          if (out.length >= 500) return;
          var t = (txt(a) || a.getAttribute("aria-label") || a.getAttribute("title") || "").slice(0, 120);
          var dl = isDownloadHref(href, a);
          var ext = dl ? "" : (href.indexOf("http") === 0 ? (hostName && href.indexOf("//" + hostName) === -1 ? "external" : "internal") : "internal");
          out.push({ text: t, href: href, type: dl ? "download" : ext, download: dl, hint: !!hintRe.test(t) });
        });
      });
      return out;
    }
    function extractDownloads(roots, rule) {
      var seen = {}, out = [];
      var hints = uniq((rule.downloadHints || []).concat(["다운로드", "받기", "Download", "무료"]));
      var re = new RegExp("(" + hints.map(escapeRe).join("|") + ")", "i");
      roots.forEach(function (r) {
        qsa("a,button,[role='button'],input[type='button'],input[type='submit']", r.root).forEach(function (el) {
          if (isOur(el)) return;
          var t = (txt(el) || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\s+/g, " ").trim();
          var href = el.tagName === "A" ? abs(el.getAttribute("href") || el.href) : (el.getAttribute("data-href") || el.getAttribute("formaction") || "");
          var hit = re.test(t) || (el.tagName === "A" && isDownloadHref(href, el));
          if (!hit) return;
          var key = t + "|" + href + "|" + cssPath(el);
          if (seen[key]) return; seen[key] = 1;
          if (out.length >= 100) return;
          out.push({ text: t.slice(0, 90), tag: el.tagName.toLowerCase(), href: href, selector: cssPath(el), disabled: !!el.disabled || el.getAttribute("aria-disabled") === "true", downloadAttr: el.tagName === "A" && (el.hasAttribute("download") || DL_EXT.test(href)) });
        });
      });
      return out;
    }

    /* ── 메타·구조화 데이터 ── */
    function extractMeta() {
      var meta = {};
      qsa("meta").forEach(function (m) {
        var k = m.getAttribute("property") || m.getAttribute("name") || m.getAttribute("itemprop");
        if (!k) return;
        var v = (m.getAttribute("content") || "").trim();
        if (v && meta[k.toLowerCase()] == null) meta[k.toLowerCase()] = v.slice(0, 500);
      });
      var can = qs("link[rel='canonical']"); if (can) meta.canonical = abs(can.getAttribute("href") || "");
      return meta;
    }
    function scriptText() {
      var s = qsa("script").filter(function (x) { return !x.src && !/ld\+json/i.test(x.type || ""); }).slice(0, 30);
      var out = ""; for (var i = 0; i < s.length; i++) out += "\n" + String(s[i].textContent || "").slice(0, 20000);
      return out.slice(0, 300000);
    }
    function extractStructured(roots) {
      var out = { types: [], jsonLd: [], hasNextData: false, nextDataKeys: [], nextDataPageKeys: [], hasNuxt: false, hasInitialState: false, stateScripts: [], ogImage: (qs("meta[property='og:image']") || {}).content || "" };
      roots.forEach(function (r) {
        qsa("script[type='application/ld+json']", r.root).slice(0, 20).forEach(function (s) {
          try {
            var d = JSON.parse(s.textContent);
            var arr = Array.isArray(d) ? d : (d && d["@graph"] ? d["@graph"] : [d]);
            arr.forEach(function (x) { if (x && x["@type"]) out.types.push(String(x["@type"])); });
            out.jsonLd.push(d);
          } catch (e) {}
        });
      });
      out.types = uniq(out.types);
      var next = qs("#__NEXT_DATA__");
      if (next) {
        out.hasNextData = true;
        try {
          var nd = JSON.parse(next.textContent || "{}");
          out.nextDataKeys = Object.keys(nd || {});
          if (nd && nd.props && nd.props.pageProps) out.nextDataPageKeys = Object.keys(nd.props.pageProps).slice(0, 30);
        } catch (e) {}
      }
      var st = scriptText();
      out.hasNuxt = !!qs("#__NUXT__") || /window\.__NUXT__/.test(st);
      out.hasInitialState = /window\.__INITIAL_STATE__|__APOLLO_STATE__|window\.__PRELOADED_STATE__/.test(st);
      qsa("script[type='application/json']").slice(0, 15).forEach(function (s) { out.stateScripts.push(s.id ? "#" + s.id : "(application/json)"); });
      return out;
    }

    /* ── 반복 카드 후보 감지 ── */
    function signature(el) {
      var tag = el.tagName.toLowerCase();
      if (/^(script|style|noscript|svg|template|br|option|meta|link)$/.test(tag)) return "";
      var cn = typeof el.className === "string" ? el.className : "";
      var cls = cn.trim().split(/\s+/).filter(function (c) { return c && /^[A-Za-z_][\w-]*$/.test(c) && !/^(active|selected|open|on|show|hidden|first|last|current|hover|focus|is-|has-)/i.test(c); }).slice(0, 2).join(".");
      return tag + (cls ? "." + cls : "");
    }
    function itemSelectorFor(g, container) {
      var tag = g[0].tagName.toLowerCase();
      var cn = typeof g[0].className === "string" ? g[0].className.trim().split(/\s+/).filter(function (c) { return c && /^[A-Za-z_][\w-]*$/.test(c); }) : [];
      var tries = [];
      if (cn.length) { tries.push(tag + "." + cn.join(".")); tries.push(tag + "." + cn[0]); }
      if (cn.length > 1) tries.push(tag + "." + cn[0] + "." + cn[1]);
      tries.push(tag);
      for (var i = 0; i < tries.length; i++) {
        try {
          var got = container.querySelectorAll(tries[i]);
          if (got.length === g.length || (got.length >= g.length && got.length <= Math.ceil(g.length * 1.5))) return tries[i];
        } catch (e) {}
      }
      return "";
    }
    function containerPenalty(el) {
      var c = (((el.className || "") + " " + (el.id || "") + " " + (el.getAttribute ? (el.getAttribute("role") || "") : "")) + "").toLowerCase();
      if (/nav|menu|footer|header|breadcrumb|paginat|tab|social|share|toolbar|sidebar|comment|related|filter|sort|gnb|lnb/.test(c)) return 0.15;
      if (/^(NAV|FOOTER|HEADER)$/.test(el.tagName)) return 0.3;
      if (/^(UL|OL)$/.test(el.tagName)) return 0.75;
      return 1;
    }
    function candFromEls(containerSel, itemSel, els, source) {
      var textSum = 0, imgN = 0, linkN = 0, sample = null, sampleTitle = "";
      var sampleEls = els.slice(0, 8);
      sampleEls.forEach(function (e) {
        if (!e || !e.querySelector) return;
        var t = txt(e); textSum += Math.min(t.length, 2000);
        if (e.querySelector("img")) imgN++;
        if (e.tagName === "A" || e.querySelector("a[href]")) linkN++;
        if (!sample && t.length > 8) sample = e;
      });
      if (!sample) sample = els[0];
      var avg = textSum / Math.max(1, sampleEls.length);
      if (sample) {
        var h = sample.querySelector ? sample.querySelector("h1,h2,h3,h4,strong,[class*='title'],[class*='Title'],[class*='name']") : null;
        sampleTitle = (h ? txt(h) : txt(sample)).slice(0, 80);
      }
      var score = els.length * (1 + (avg > 15 ? 1.5 : 0.2) + (imgN >= els.length * 0.5 ? 0.8 : 0) + (linkN >= els.length * 0.8 ? 0.4 : 0));
      return { containerSelector: containerSel, itemSelector: itemSel, count: els.length, avgText: Math.round(avg), imgCount: imgN, linkCount: linkN, sampleTitle: sampleTitle, source: source, score: Math.round(score * 100) / 100, els: els };
    }
    function repeatedCandidates(roots, rule, limit) {
      var cands = [], seen = {};
      ((rule && rule.cards) || []).forEach(function (c) {
        var els = [];
        if (typeof c === "string") roots.forEach(function (r) { els = els.concat(qsa(c, r.root)); });
        else if (c && c.container && c.item) roots.forEach(function (r) { qsa(c.container, r.root).forEach(function (cont) { els = els.concat(qsa(c.item, cont)); }); });
        if (els.length >= 2) {
          var k = "rule:" + (typeof c === "string" ? c : c.container + ">" + c.item);
          if (!seen[k] && els.length <= 1500) { seen[k] = 1; cands.push(candFromEls(typeof c === "string" ? c : c.container, typeof c === "string" ? c : c.item, els, "사이트 규칙")); }
        }
      });
      roots.forEach(function (r) {
        if (r.root !== document && r.label.indexOf("iframe") === 0) return; /* iframe 내부는 규칙 우선 */
        var all = qsa("*", r.root);
        var maxScan = Math.min(all.length, 4500);
        for (var i = 0; i < maxScan; i++) {
          var el = all[i];
          if (isOur(el) || !el.children || el.children.length < 3) continue;
          if (/^(SCRIPT|STYLE|NOSCRIPT|SVG|SELECT|OPTION|HEAD|HTML|TABLE|TBODY|THEAD|TR)$/.test(el.tagName)) continue;
          var groups = {};
          for (var j = 0; j < el.children.length; j++) {
            var ch = el.children[j]; if (!ch || ch.nodeType !== 1) continue;
            var k = signature(ch); if (!k) continue;
            (groups[k] = groups[k] || []).push(ch);
          }
          for (var k2 in groups) {
            var g = groups[k2]; if (g.length < 3) continue;
            var sel = itemSelectorFor(g, el); if (!sel) continue;
            var cs = cssPath(el);
            var dkey = cs + "||" + sel;
            if (seen[dkey]) continue; seen[dkey] = 1;
            var cand = candFromEls(cs, sel, g, "자동 감지");
            cand.score = Math.round(cand.score * containerPenalty(el) * 100) / 100;
            if (cand.score > 0.5) cands.push(cand);
          }
        }
      });
      cands.sort(function (a, b) { return b.score - a.score; });
      var out = [], sigs = {};
      for (var i = 0; i < cands.length && out.length < (limit || 10); i++) {
        var c = cands[i]; var sk = c.itemSelector + "@" + c.source;
        if (sigs[sk]) continue; sigs[sk] = 1; out.push(c);
      }
      return out;
    }

    /* ── 제목·본문 ── */
    function titleCandidates(roots, rule) {
      var out = [];
      function add(source, value, selector) {
        value = String(value || "").replace(/\s+/g, " ").trim();
        if (!value) return;
        for (var i = 0; i < out.length; i++) if (out[i].text === value) return;
        out.push({ source: source, text: value.slice(0, 200), selector: selector || "" });
      }
      add("document.title", document.title, "");
      var og = qs("meta[property='og:title']"); if (og) add("og:title", og.content, "meta[property='og:title']");
      var tw = qs("meta[name='twitter:title']"); if (tw) add("twitter:title", tw.content, "meta[name='twitter:title']");
      var sels = (rule.titleSelectors || []).concat(["h1", "h2"]);
      sels.forEach(function (s) {
        roots.forEach(function (r) {
          qsa(s, r.root).slice(0, 3).forEach(function (el) {
            if (isOur(el)) return;
            var v = el.tagName === "META" ? (el.getAttribute("content") || "") : txt(el);
            add("sel " + s, v, cssPath(el));
          });
        });
      });
      return out;
    }
    function bestTitle(titles) {
      var i;
      for (i = 0; i < titles.length; i++) if (/^h1/i.test(titles[i].source) && titles[i].text.length >= 2 && titles[i].text.length <= 160) return titles[i].text;
      for (i = 0; i < titles.length; i++) if (titles[i].source === "og:title") return titles[i].text;
      return (titles[0] && titles[0].text) || document.title || "";
    }
    function pickBodyEl(roots, rule) {
      var sels = (rule.bodySelectors || []).concat(["article", "main", "[role='main']", ".se-main-container", "#postViewArea", ".markdown-body", "#content", ".entry-content", ".post-content"]);
      for (var i = 0; i < sels.length; i++) {
        for (var r = 0; r < roots.length; r++) {
          var el = qs(sels[i], roots[r].root);
          if (el && txt(el).length > 120) return { el: el, selector: sels[i], root: roots[r] };
        }
      }
      var best = null, bestLen = 0;
      roots.forEach(function (rr) {
        if (rr.root !== document) return;
        var body = rr.root.body; if (!body) return;
        qsa("section,div,article,main", rr.root).slice(0, 2000).forEach(function (el) {
          if (isOur(el)) return;
          var t = (el.innerText || "").length;
          if (t > bestLen && t < 60000 && el.querySelectorAll("p,br").length > 2) { best = el; bestLen = t; }
        });
        if (!best) { best = body; bestLen = txt(body).length; }
      });
      return best ? { el: best, selector: cssPath(best), root: null } : { el: null, selector: "" };
    }
    function bodyCandidates(roots, limit) {
      var out = [];
      roots.forEach(function (r) {
        if (r.root !== document) return;
        var els = qsa("article,main,section,div,td", r.root).slice(0, 2000);
        els.forEach(function (el) {
          if (isOur(el)) return;
          var len = (el.innerText || "").replace(/\s+/g, " ").length;
          if (len < 200 || len > 60000) return;
          var pCount = el.querySelectorAll("p").length;
          if (pCount < 1 && !/^(ARTICLE|MAIN|SECTION)$/.test(el.tagName)) return;
          out.push({ el: el, textLength: len, pCount: pCount, imgCount: el.querySelectorAll("img").length, linkCount: el.querySelectorAll("a[href]").length, tag: el.tagName.toLowerCase(), selector: cssPath(el), rootLabel: r.label });
        });
      });
      out.sort(function (a, b) {
        var sa = a.textLength * (a.pCount > 3 ? 1.5 : 1) / (1 + Math.max(0, a.linkCount - 20) * 0.02);
        var sb = b.textLength * (b.pCount > 3 ? 1.5 : 1) / (1 + Math.max(0, b.linkCount - 20) * 0.02);
        return sb - sa;
      });
      var picked = [];
      for (var i = 0; i < out.length && picked.length < limit; i++) {
        var c = out[i], skip = false;
        for (var j = 0; j < picked.length; j++) {
          if (c.el.contains(picked[j].el)) { skip = true; break; } /* 이미 더 안쪽 본문을 골랐다 */
        }
        if (skip) continue;
        for (var k = picked.length - 1; k >= 0; k--) { if (picked[k].el.contains(c.el)) picked.splice(k, 1); }
        picked.push(c);
      }
      return picked;
    }
    function htmlToMarkdown(el) {
      if (!el) return "";
      function walk(node) {
        if (node.nodeType === 3) return node.nodeValue.replace(/\s+/g, " ");
        if (node.nodeType !== 1) return "";
        var tag = node.tagName.toLowerCase();
        if (/^(script|style|noscript|svg|canvas|template|select|option|button|nav|footer)$/.test(tag)) return "";
        if (isOur(node)) return "";
        if (tag === "br") return "\n";
        if (tag === "img") { var u = imgUrlFor(node); return u.src && !/^data:/i.test(u.src) ? "![" + (node.getAttribute("alt") || "").trim() + "](" + u.src + ")" : ""; }
        var inner = "";
        for (var i = 0; i < node.childNodes.length; i++) inner += walk(node.childNodes[i]);
        if (/^h[1-6]$/.test(tag)) return "\n\n" + new Array(parseInt(tag.charAt(1), 10) + 1).join("#") + " " + inner.trim() + "\n\n";
        if (tag === "p") return "\n\n" + inner.trim() + "\n\n";
        if (tag === "li") return "\n- " + inner.trim();
        if (tag === "ul" || tag === "ol") return "\n" + inner + "\n";
        if (tag === "a") { var href = node.getAttribute("href") ? abs(node.getAttribute("href")) : ""; var t = inner.trim(); return t ? (href ? "[" + t + "](" + href + ")" : t) : href; }
        if (tag === "strong" || tag === "b") return "**" + inner.trim() + "**";
        if (tag === "em" || tag === "i") return "_" + inner.trim() + "_";
        if (tag === "pre") return "\n```\n" + String(node.textContent || "").replace(/```/g, "'''") + "\n```\n";
        if (tag === "code") return "`" + inner.trim() + "`";
        if (tag === "blockquote") return "\n> " + inner.trim().replace(/\n+/g, "\n> ") + "\n";
        if (tag === "tr") return "\n" + inner + "\n";
        if (tag === "td" || tag === "th") return inner.trim() + " | ";
        if (/^(div|section|article|header|table|tbody|thead|dd|dt|figure|figcaption)$/.test(tag)) return "\n" + inner + "\n";
        return inner;
      }
      var s = walk(el);
      s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").replace(/[ ]{2,}/g, " ");
      return s.trim().slice(0, 40000);
    }
    function collectCards(roots, rule) {
      var els = [];
      (rule.cards || []).forEach(function (c) {
        if (typeof c === "string") roots.forEach(function (r) { els = els.concat(qsa(c, r.root)); });
        else if (c && c.container && c.item) roots.forEach(function (r) { qsa(c.container, r.root).forEach(function (cont) { els = els.concat(qsa(c.item, cont)); }); });
      });
      var byRule = els.length > 0;
      if (!byRule) {
        var cands = repeatedCandidates(roots, { cards: [] }, 3);
        if (cands.length) els = cands[0].els || [];
      }
      var seen = [], out = [];
      els.forEach(function (el) {
        if (!el || isOur(el) || seen.indexOf(el) > -1) return;
        seen.push(el);
        if (out.length < 150) out.push(cardInfo(el, out.length + 1));
      });
      return { cards: out, byRule: byRule };
    }
    function cardInfo(el, idx) {
      var text = txt(el).slice(0, 700);
      var h = el.querySelector ? el.querySelector("h1,h2,h3,h4,h5,strong,[class*='title'],[class*='Title'],[class*='name'],[class*='Name']") : null;
      var title = txt(h) || (el.tagName === "A" ? text : "") || text.slice(0, 90);
      if (title.length > 120) title = title.slice(0, 120);
      var a = el.querySelector ? el.querySelector("a[href]") : null;
      if (!a && el.tagName === "A") a = el;
      var href = a ? abs(a.getAttribute("href") || a.href || "") : "";
      var priceEl = el.querySelector ? el.querySelector("[class*='price'],[class*='Price'],[class*='amount'],[class*='Amount'],.price") : null;
      var price = priceEl ? txt(priceEl).slice(0, 60) : "";
      var free = /(FREE|무료|0\s*원|₩\s*0\b|0\.00)/i.test(price) || /(FREE|무료|0\s*원|한정\s*무료)/i.test(text.slice(0, 240));
      var imgs = [];
      if (el.querySelectorAll) qsa("img", el).slice(0, 4).forEach(function (im) { var u = imgUrlFor(im); if (u.src && !/^data:/i.test(u.src)) imgs.push({ src: u.src, alt: (im.getAttribute("alt") || "").slice(0, 120), lazy: u.lazy, attr: u.attr }); });
      if (!imgs.length && el.tagName === "IMG") { var u2 = imgUrlFor(el); if (u2.src && !/^data:/i.test(u2.src)) imgs.push({ src: u2.src, alt: (el.getAttribute("alt") || "").slice(0, 120), lazy: u2.lazy, attr: u2.attr }); }
      return { index: idx, title: title, link: href, price: price, free: free, images: imgs, text: text, tag: el.tagName.toLowerCase() };
    }

    /* ── 프레임·그림자·양식·차단 신호 ── */
    function extractFrames() {
      return qsa("iframe,frame").map(function (f) {
        if (isOur(f)) return null;
        var src = abs(f.getAttribute("src") || f.src || "");
        var same = false, len = 0;
        try { if (f.contentDocument && f.contentDocument.documentElement) { same = true; len = txt(f.contentDocument.body || f.contentDocument.documentElement).length; } } catch (e) {}
        return { src: src, id: f.id || "", name: f.name || "", title: f.title || "", selector: f.id ? "iframe#" + f.id : cssPath(f), sameOrigin: same, textLength: len, isMain: /mainFrame|main_frame|content|editor/i.test((f.id || "") + " " + (f.name || "")) };
      }).filter(Boolean);
    }
    function extractShadow(roots) {
      var count = 0, hosts = [];
      roots.forEach(function (r) {
        qsa("*", r.root).slice(0, 3500).forEach(function (el) {
          if (el.shadowRoot && !isOur(el)) { count++; if (hosts.length < 20) hosts.push({ tag: el.tagName.toLowerCase(), id: el.id || "", cls: String(el.className || "").slice(0, 80), textLength: txt(el.shadowRoot).length }); }
        });
      });
      return { count: count, hosts: hosts };
    }
    function extractFreeSignals(roots) {
      var out = [], re = /(FREE|무료|0\s*원|₩\s*0\b|\b0\.00\b|기간\s*한정\s*무료|한정\s*무료)/i;
      var all = [];
      roots.forEach(function (r) { all = all.concat(qsa("span,div,p,strong,em,li,td,dd,b", r.root).slice(0, 1200)); });
      for (var i = 0; i < all.length && out.length < 30; i++) {
        var el = all[i]; if (isOur(el) || el.children.length > 3) continue;
        var t = txt(el); if (!t || t.length > 40) continue;
        if (re.test(t)) out.push({ text: t, selector: cssPath(el) });
      }
      return out;
    }
    function extractForms() {
      var inputs = qsa("input");
      var pw = inputs.filter(function (i) { return i.type === "password"; });
      var checks = inputs.filter(function (i) { return i.type === "checkbox"; });
      var btns = qsa("button,[role='button']").filter(function (b) { return !isOur(b); });
      var cap = qsa("iframe[src*='captcha'],iframe[src*='recaptcha'],[class*='captcha'],[id*='captcha'],.g-recaptcha");
      return { inputs: inputs.length, checkboxes: checks.slice(0, 10).map(function (c) { return { name: c.name || "", id: c.id || "", checked: !!c.checked, required: !!c.required }; }), buttons: btns.length, hasPassword: pw.length > 0, captcha: cap.length > 0 };
    }
    function detectBlocks(bodyText) {
      var signs = [];
      var rules = [
        ["login", "로그인 벽", /(로그인\s*(후|이 필요|해\s*주세요|하고)|login required|please (log|sign) in|sign in to (continue|view)|로그인이 필요합니다)/i],
        ["captcha", "캡차·로봇 확인", /(captcha|로봇이 아닙니다|자동입력 방지|verify you are human|보안\s*확인)/i],
        ["blocked", "접근 차단 (403·429)", /(403|forbidden|access denied|접근이 (제한|차단)|비정상적인 접근|cloudflare|too many requests|429)/i],
        ["notfound", "없는 페이지 (404)", /(404|page not found|존재하지 않는 (페이지|글)|삭제된 (글|페이지)|찾을 수 없습니다)/i],
        ["inactive", "비활성·만료 화면", /(not active|inactive|비활성|기간이 만료|만료된 (상품|페이지)|판매가 종료|이벤트가 종료)/i],
        ["error", "사이트 오류 (500)", /(500|internal server error|오류가 발생|일시적인 오류|잠시 후 다시 시도|service unavailable)/i]
      ];
      rules.forEach(function (r) {
        var m = String(bodyText).match(r[2]);
        if (m) signs.push({ type: r[0], label: r[1], evidence: String(m[0]).slice(0, 80), snippet: String(bodyText).slice(Math.max(0, m.index - 30), m.index + 70).replace(/\s+/g, " ") });
      });
      var fonts = qsa("span font, p font, div font").length;
      var trEls = qsa("[class*='translat'],[id*='translat'],[data-translate]").length;
      if (fonts >= 3 || trEls >= 3) signs.push({ type: "translation", label: "번역 확장이 DOM을 감쌈", evidence: "font " + fonts + "개 · 번역 요소 " + trEls + "개", snippet: "" });
      if (String(bodyText).replace(/\s+/g, "").length < 120) signs.push({ type: "empty", label: "본문이 거의 비어 있음", evidence: "텍스트 " + String(bodyText).replace(/\s+/g, "").length + "자", snippet: "" });
      return signs;
    }
    function extractDynamic() {
      var h = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
      var more = [];
      qsa("button,a,[role='button']").forEach(function (el) {
        if (isOur(el)) return;
        var t = txt(el);
        if (t && t.length <= 24 && /(더\s*보기|더\s*불러오기|load\s*more|show\s*more|see\s*more|다음\s*페이지)/i.test(t) && more.indexOf(t) === -1) more.push(t);
      });
      var pag = qsa("a[rel='next'],.pagination a,[class*='pagination'] a,[class*='pager'] a").length;
      var scrollers = [];
      qsa("div,section,ul,main,aside").slice(0, 1200).forEach(function (el) {
        if (scrollers.length >= 6 || isOur(el)) return;
        try {
          var cs = getComputedStyle(el);
          if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 80 && el.clientHeight > 160) scrollers.push({ selector: cssPath(el), scrollHeight: el.scrollHeight, clientHeight: el.clientHeight });
        } catch (e) {}
      });
      return { scrollHeight: h, innerHeight: window.innerHeight, canScroll: h > window.innerHeight + 100, hasMore: more.length > 0, moreTexts: more.slice(0, 6), paginationLinks: pag, scrollContainers: scrollers.slice(0, 5), infiniteHints: qsa("[class*='infinite'],[class*='InfiniteScroll'],[data-infinite]").length };
    }
    function extractNetwork() {
      var xhr = [], seen = {};
      try {
        (performance.getEntriesByType("resource") || []).forEach(function (e) {
          var it = String(e.initiatorType || "").toLowerCase();
          if (it === "xmlhttprequest" || it === "fetch") {
            try { var u = new URL(e.name); var k = u.origin + u.pathname; if (!seen[k]) { seen[k] = 1; xhr.push(k + (u.search ? u.search.slice(0, 80) : "")); } } catch (err) {}
          }
        });
      } catch (e) {}
      var scripts = qsa("script[src]").map(function (s) { return (s.getAttribute("src") || "").slice(0, 140); }).slice(0, 20);
      return { xhr: xhr.slice(0, 25), scripts: scripts };
    }
    function domMetrics() {
      var body = document.body;
      var nodes = body ? body.getElementsByTagName("*") : [];
      var maxDepth = 0, step = Math.max(1, Math.floor(nodes.length / 800));
      for (var i = 0; i < nodes.length; i += step) { var d = 0, p = nodes[i]; while (p && p !== body) { d++; p = p.parentElement; } if (d > maxDepth) maxDepth = d; }
      return { elements: document.getElementsByTagName("*").length, maxDepth: maxDepth, bodyChildren: body ? body.children.length : 0, scripts: document.scripts.length, styles: document.querySelectorAll("style,link[rel='stylesheet']").length, textLength: body ? (body.innerText || "").replace(/\s+/g, " ").length : 0, htmlBytes: document.documentElement ? document.documentElement.outerHTML.length : 0 };
    }

    /* ── 수집 ── */
    function autoScroll(cb) {
      return new Promise(function (resolve) {
        if (!OPT.autoScroll) { resolve(0); return; }
        var steps = 0, stable = 0, lastH = 0, maxSteps = 24;
        function tick() {
          if (stopFlag) { resolve(steps); return; }
          var h = Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0);
          if (h === lastH) stable++; else stable = 0;
          lastH = h;
          window.scrollBy(0, Math.max(300, window.innerHeight * 0.85));
          steps++;
          if (cb) cb(steps, h);
          if (stable >= 3 || steps >= maxSteps || (window.innerHeight + window.scrollY >= h - 4 && stable >= 2)) {
            window.scrollTo(0, 0);
            setTimeout(function () { resolve(steps); }, 420);
            return;
          }
          setTimeout(tick, 250);
        }
        tick();
      });
    }
    function waitImages(ms) {
      return new Promise(function (resolve) {
        var pend = qsa("img").filter(function (i) { return !i.complete; }).slice(0, 60);
        if (!pend.length) { resolve(); return; }
        var left = pend.length, done = false;
        var t = setTimeout(function () { if (!done) { done = true; resolve(); } }, ms || 2200);
        function fin() { left--; if (left <= 0 && !done) { done = true; clearTimeout(t); resolve(); } }
        pend.forEach(function (i) { i.addEventListener("load", fin, { once: true }); i.addEventListener("error", fin, { once: true }); });
      });
    }
    function collectPage(onProgress) {
      return new Promise(function (resolve, reject) {
        try {
          var rule = activeRule();
          onProgress = onProgress || function () {};
          onProgress(OPT.autoScroll ? "스크롤 유도…" : "수집 준비…");
          autoScroll(function (s) { onProgress("스크롤 유도 " + s + "…"); }).then(function () {
            return waitImages(OPT.imageWait || 2200);
          }).then(function () {
            if (stopFlag) throw new Error("사용자가 중지했어요");
            onProgress("DOM 분석 중…");
            var roots = getRoots();
            var meta = extractMeta();
            var titles = titleCandidates(roots, rule);
            var title = bestTitle(titles);
            var structured = extractStructured(roots);
            var images = extractImages(roots);
            var links = extractLinks(roots, rule);
            var downloads = extractDownloads(roots, rule);
            var cards = collectCards(roots, rule);
            var body = pickBodyEl(roots, rule);
            var bodyText = body.el ? (body.el.innerText || "").replace(/\s+/g, " ").trim() : "";
            var bodyMd = body.el ? htmlToMarkdown(body.el) : "";
            var frames = extractFrames();
            var result = {
              generator: "AI Atelier 만능 수집기",
              collectorVersion: VERSION,
              collectedAt: new Date().toISOString(),
              url: location.href,
              host: hostName,
              site: { key: rule.key, label: rule.label, emoji: rule.emoji, matchedBy: rule.matchedBy, notes: rule.notes },
              page: {
                title: title, titleCandidates: titles.slice(0, 6), lang: document.documentElement.lang || "",
                canonical: meta.canonical || "", author: meta.author || meta["article:author"] || "", published: meta["article:published_time"] || meta["datepublished"] || "",
                description: meta.description || meta["og:description"] || "", keywords: meta.keywords || "", siteName: meta["og:site_name"] || ""
              },
              stats: { images: images.length, links: links.length, cards: cards.cards.length, cardsByRule: cards.byRule, downloads: downloads.length, textLength: bodyText.length, skills: SELECTED.length },
              images: images.slice(0, 400),
              links: links.slice(0, 400),
              downloads: downloads.slice(0, 120),
              cards: cards.cards,
              body: { selector: body.selector, text: bodyText.slice(0, 20000), markdown: bodyMd.slice(0, 30000) },
              structured: { jsonLdTypes: structured.types, jsonLdCount: structured.jsonLd.length, hasNextData: structured.hasNextData, nextDataKeys: structured.nextDataKeys, nextDataPageKeys: structured.nextDataPageKeys, hasNuxt: structured.hasNuxt, hasInitialState: structured.hasInitialState, stateScripts: structured.stateScripts, ogImage: structured.ogImage },
              meta: meta,
              frames: frames,
              skillsApplied: SELECTED.map(function (s) { return { id: s.id, title: s.title }; }),
              options: { autoScroll: !!OPT.autoScroll, fromDiagnosis: !!OPT.fromDiagnosis }
            };
            lastResult = result;
            resolve(result);
          }).catch(reject);
        } catch (e) { reject(e); }
      });
    }
    function yamlStr(s) { return JSON.stringify(String(s == null ? "" : s).replace(/\s+/g, " ")); }
    function buildMarkdown(res) {
      var L = [], i;
      L.push("---");
      L.push("title: " + yamlStr(res.page.title));
      L.push("source: " + res.url);
      L.push("site: " + yamlStr(res.site.label));
      L.push("collected: " + res.collectedAt);
      L.push("---");
      L.push("");
      L.push("# " + (res.page.title || "제목 없음"));
      L.push("");
      L.push("- 원본: " + res.url);
      L.push("- 사이트: " + res.site.label + (res.page.siteName ? " (" + res.page.siteName + ")" : "") + (res.site.matchedBy && res.site.matchedBy.length ? " · " + res.site.matchedBy.join(" / ") : ""));
      if (res.page.description) L.push("- 설명: " + res.page.description);
      if (res.page.author) L.push("- 작성자: " + res.page.author);
      if (res.page.published) L.push("- 게시일: " + res.page.published);
      L.push("- 수집: " + res.collectedAt + " · 내장 스킬 " + res.stats.skills + "개");
      L.push("");
      L.push("## 본문");
      L.push("");
      L.push(res.body.markdown || res.body.text || "—");
      L.push("");
      if (res.cards.length) {
        L.push("## 카드 (" + res.cards.length + (res.stats.cardsByRule ? " · 사이트 규칙" : " · 자동 감지") + ")");
        L.push("");
        res.cards.slice(0, 80).forEach(function (c) {
          L.push("### " + c.index + ". " + (c.title || "제목 없음"));
          if (c.link) L.push("- 링크: " + c.link);
          if (c.price) L.push("- 가격: " + c.price);
          if (c.free) L.push("- 무료 표시: 예");
          if (c.images.length) L.push("- 대표 이미지: " + c.images[0].src);
          if (c.text) L.push("- 내용: " + c.text.slice(0, 240));
          L.push("");
        });
      }
      if (res.images.length) {
        L.push("## 이미지 (" + res.images.length + ")");
        L.push("");
        res.images.slice(0, 150).forEach(function (im) { L.push("- ![" + (im.alt || "").replace(/\]/g, "") + "](" + im.src + ")" + (im.lazy ? " (지연 " + im.attr + ")" : "")); });
        L.push("");
      }
      if (res.downloads.length) {
        L.push("## 다운로드 대상 (" + res.downloads.length + ")");
        L.push("");
        res.downloads.slice(0, 80).forEach(function (d) { L.push("- " + (d.text || "다운로드") + (d.href ? " — " + d.href : "") + (d.disabled ? " (비활성)" : "")); });
        L.push("");
      }
      if (res.links.length) {
        L.push("## 링크 (" + res.links.length + ")");
        L.push("");
        res.links.slice(0, 80).forEach(function (k) { L.push("- [" + (k.text || k.href) + "](" + k.href + ")" + (k.type === "download" ? " · 다운로드" : "")); });
        L.push("");
      }
      L.push("<!-- generated by AI Atelier 만능 수집기 v" + res.collectorVersion + " -->");
      return L.join("\n");
    }

    /* ── 페이지 전체 진단 ── */
    function stripCand(c) {
      return { containerSelector: c.containerSelector, itemSelector: c.itemSelector, count: c.count, avgText: c.avgText, imgCount: c.imgCount, linkCount: c.linkCount, sampleTitle: c.sampleTitle, source: c.source, score: c.score };
    }
    function diagnosePage() {
      var rule = activeRule();
      var roots = getRoots();
      var bodyText = document.body ? String(document.body.innerText || "").slice(0, 30000) : "";
      var imgs = extractImages(roots);
      var frames = extractFrames();
      var shadow = extractShadow(roots);
      var structured = extractStructured(roots);
      var lists = repeatedCandidates(roots, rule, 8);
      var bodies = bodyCandidates(roots, 4);
      var titles = titleCandidates(roots, rule);
      var downloads = extractDownloads(roots, rule);
      var freeSignals = extractFreeSignals(roots);
      var forms = extractForms();
      var blocks = detectBlocks(bodyText);
      var dynamic = extractDynamic();
      var network = extractNetwork();
      var meta = extractMeta();
      var metrics = domMetrics();
      var lazyCounts = {}, lazyTotal = 0, missingAlt = 0, srcsetCount = 0, dataUri = 0;
      imgs.forEach(function (im) {
        if (im.lazy) { lazyTotal++; lazyCounts[im.attr || "lazy"] = (lazyCounts[im.attr || "lazy"] || 0) + 1; }
        if (!im.alt && im.attr !== "background") missingAlt++;
        if (im.attr === "data-uri") dataUri++;
      });
      srcsetCount = qsa("img[srcset], img[data-srcset], picture source[srcset]").length;
      var allLinks = extractLinks(roots, rule);
      var issues = [];
      function issue(level, code, title, fix) { issues.push({ level: level, code: code, title: title, fix: fix || "" }); }
      var crossFrames = frames.filter(function (f) { return !f.sameOrigin; });
      var sameFrames = frames.filter(function (f) { return f.sameOrigin; });
      if (sameFrames.length) issue("info", "frame-same", "같은 출처 iframe " + sameFrames.length + "개 — 내부 문서까지 함께 수집", "iframe 내용도 자동으로 순회하도록 맞춤 규칙에 포함");
      if (crossFrames.length) issue("warn", "frame-cross", "교차 출처 iframe " + crossFrames.length + "개 — 내용을 읽지 못함", "iframe 주소를 직접 열어 수집하거나, 같은 출처에서 다시 실행");
      if (lazyTotal > 0) issue("warn", "lazy", "지연 로딩 이미지 " + lazyTotal + "개 (" + Object.keys(lazyCounts).map(function (k) { return k + " " + lazyCounts[k]; }).join(", ") + ")", lazyTotal + "개를 data-*·srcset에서 꺼내 수집하도록 맞춤 규칙에 반영");
      if (shadow.count > 0) issue("info", "shadow", "Shadow DOM " + shadow.count + "곳 — 열린 섀도 루트까지 스캔", "섀도 루트 안 카드·이미지도 수집 범위에 포함");
      blocks.forEach(function (b) {
        if (b.type === "login") issue("warn", "login", "로그인 벽 의심: " + b.evidence, "로그인 후 페이지에서 다시 진단하거나 로그인 상태를 확인");
        else if (b.type === "captcha") issue("warn", "captcha", "캡차·로봇 확인: " + b.evidence, "사람이 직접 통과한 뒤 다시 실행");
        else if (b.type === "blocked") issue("warn", "blocked", "접근 차단 징후: " + b.evidence, "잠시 후 다시 시도하거나 로그인·권한 확인");
        else if (b.type === "notfound") issue("warn", "notfound", "없는 페이지·삭제된 글 징후: " + b.evidence, "주소가 맞는지 확인");
        else if (b.type === "inactive") issue("warn", "inactive", "비활성·만료 화면 징후: " + b.evidence, "만료 전 페이지인지 확인 — 뒤로가기 규칙 참고");
        else if (b.type === "error") issue("warn", "error", "사이트 오류 징후: " + b.evidence, "잠시 후 다시 시도");
        else if (b.type === "translation") issue("warn", "translation", "번역 확장이 DOM을 감쌈 (" + b.evidence + ")", "textContent·meta 기반 수집과 대안 선택자를 사용하고, 번역은 스크립트가 직접");
        else if (b.type === "empty") issue("warn", "empty", "본문이 거의 비어 있음 (" + b.evidence + ")", "자동 스크롤·지연 렌더 대기 후 다시 진단");
      });
      var ogTitle = meta["og:title"] || "";
      if (ogTitle && document.title && ogTitle.replace(/\s+/g, " ").trim() !== document.title.replace(/\s+/g, " ").trim()) {
        issue("info", "title-mismatch", "og:title과 문서 제목이 다름 — 화면 제목(h1) 우선", "SPA 메타 지연 — 제목은 화면 h1을 1순위로");
      }
      if (!lists.length) issue("warn", "no-cards", "반복 카드 후보를 찾지 못함 — 전체 페이지(본문·이미지·링크) 중심으로 맞춤 규칙 구성", "자동 스크롤을 켜고 다시 진단하거나, 카드가 없는 상세 페이지면 그대로 수집");
      else issue("info", "cards", "반복 카드 후보 " + lists.length + "개 — 1순위 " + lists[0].itemSelector + " × " + lists[0].count + " (" + lists[0].source + ")", "1순위 셀렉터를 맞춤 규칙 cards에 반영");
      if (dynamic.hasMore || dynamic.scrollHeight > dynamic.innerHeight * 2.5 || dynamic.scrollContainers.length) issue("info", "scroll", "동적 스크롤 필요 — 페이지 높이 " + dynamic.scrollHeight + "px · 화면 " + dynamic.innerHeight + "px" + (dynamic.hasMore ? " · 더보기: " + dynamic.moreTexts.join(", ") : "") + (dynamic.scrollContainers.length ? " · 내부 스크롤 " + dynamic.scrollContainers.length : ""), "자동 스크롤 옵션을 켜고 수집 (맞춤 스크립트에 autoScroll 반영)");
      var disabledDl = downloads.filter(function (d) { return d.disabled; });
      if (disabledDl.length) issue("warn", "dl-disabled", "비활성 다운로드 버튼 " + disabledDl.length + "개 — 조건(체크·로그인) 충족 후 활성화", "필수 체크박스·로그인 상태를 먼저 확인");
      if (downloads.length) issue("info", "downloads", "다운로드·무료 버튼 " + downloads.length + "개 발견", "맞춤 규칙 downloadHints에 버튼 글자를 반영");
      if (freeSignals.length) issue("info", "free", "무료·0원 표시 " + freeSignals.length + "곳 (예: " + freeSignals[0].text + ")", "카드 가격 영역에서만 무료 판정");
      if (structured.hasNextData) issue("info", "nextdata", "__NEXT_DATA__ 발견 — 키 " + structured.nextDataKeys.length + "개" + (structured.nextDataPageKeys.length ? " · pageProps " + structured.nextDataPageKeys.slice(0, 6).join(", ") : ""), "DOM 누락 시 __NEXT_DATA__ JSON에서 직접 보완");
      if (structured.types.length) issue("info", "jsonld", "JSON-LD " + structured.types.join(", "), "이미지·제목·가격 보완용으로 사용");
      if (structured.hasNuxt || structured.hasInitialState) issue("info", "state", "초기 상태 스크립트 감지 (" + [structured.hasNuxt ? "NUXT" : "", structured.hasInitialState ? "INITIAL_STATE" : ""].filter(Boolean).join(" · ") + ")", "JSON 상태에서 누락 필드 보완");
      if (network.xhr.length) issue("info", "xhr", "XHR·fetch JSON 엔드포인트 " + network.xhr.length + "개", "API 응답을 직접 쓰면 누락을 줄임: " + network.xhr.slice(0, 3).join(", "));
      if (!titles.length) issue("warn", "no-title", "제목 후보를 찾지 못함", "h1·og:title·document.title 확인");
      if (missingAlt > 0) issue("info", "alt", "alt 없는 이미지 " + missingAlt + "개", "대표 이미지는 크기·위치 기반으로 선택 (alt 문구 의존 금지)");
      if (metrics.textLength < 200 && !lists.length) issue("warn", "thin", "본문 텍스트가 " + metrics.textLength + "자뿐 — 지연 렌더·차단 가능성", "스크롤·로그인 후 다시 진단");
      if (!issues.some(function (x) { return x.level === "warn"; })) issue("ok", "clean", "치명적인 차단·누락 신호 없음", "그대로 수집해도 좋아요");

      /* 맞춤 규칙(profile.rule) 구성 */
      var matchPattern = hostName.indexOf(".") > -1 ? "*://*." + hostName + "/*" : "*://" + hostName + "/*";
      var titleSel = "";
      for (var ti = 0; ti < titles.length; ti++) { if (/h1|title/i.test(titles[ti].selector) && titles[ti].selector) { titleSel = titles[ti].selector; break; } }
      if (!titleSel && titles.length) titleSel = titles[0].selector || "";
      var bodySel = "";
      for (var bi = 0; bi < bodies.length; bi++) { if (bodies[bi].textLength >= 200) { bodySel = bodies[bi].selector; break; } }
      if (!bodySel && bodies.length) bodySel = bodies[0].selector;
      var cardRules = [], globalItems = [], seenItems = {};
      lists.slice(0, 4).forEach(function (c) {
        if (!c.itemSelector) return;
        cardRules.push({ container: c.containerSelector, item: c.itemSelector });
        try {
          if (!seenItems[c.itemSelector] && document.querySelectorAll(c.itemSelector).length >= 2) { seenItems[c.itemSelector] = 1; globalItems.push(c.itemSelector); }
        } catch (e) {}
      });
      var diagCards = globalItems.concat(cardRules);
      if (rule.cards && rule.cards.length) diagCards = diagCards.concat(rule.cards.filter(function (c) { return typeof c === "string"; }));
      var frameSels = frames.filter(function (f) { return f.sameOrigin; }).map(function (f) { return f.selector; });
      var dlTexts = uniq(downloads.map(function (d) { return d.text; }).filter(function (t) { return t && t.length <= 24; })).slice(0, 8);
      var notes = issues.filter(function (i) { return i.level === "warn" || i.level === "info"; }).slice(0, 10).map(function (i) { return i.title + (i.fix ? " → " + i.fix : ""); });
      var diagRule = {
        key: "diag-" + hostName, label: hostName + " 진단 맞춤", emoji: "🔬", hosts: [hostName], match: [matchPattern],
        cards: uniq(diagCards), titleSelectors: titleSel ? [titleSel] : [], bodySelectors: bodySel ? [bodySel] : [],
        frameSelectors: uniq(frameSels), downloadHints: dlTexts.length ? dlTexts : (rule.downloadHints || []).slice(0, 5),
        notes: notes, desc: "페이지 전체 진단에서 뽑은 셀렉터·추출 로직"
      };
      var profile = {
        matchPattern: matchPattern,
        titleSelector: titleSel,
        bodySelector: bodySel,
        lazyAttrs: Object.keys(lazyCounts),
        frameSelectors: uniq(frameSels),
        cardCandidates: lists.slice(0, 4).map(stripCand),
        freeTexts: freeSignals.slice(0, 5).map(function (f) { return f.text; }),
        downloadTexts: dlTexts,
        needsScroll: !!(dynamic.hasMore || dynamic.scrollHeight > dynamic.innerHeight * 2.5 || dynamic.scrollContainers.length),
        hasLoginWall: blocks.some(function (b) { return b.type === "login"; }),
        rule: diagRule,
        summary: "카드 " + (lists[0] ? lists[0].itemSelector + " × " + lists[0].count : "자동 감지 없음") + " · 본문 " + (bodySel || "자동") + " · 제목 " + (titleSel || "자동") + " · 지연 이미지 " + lazyTotal + " · iframe " + frames.length + " · 스크롤 " + (dynamic.canScroll ? "필요" : "불필요")
      };
      var diag = {
        generator: "AI Atelier 페이지 전체 진단", collectorVersion: VERSION, at: new Date().toISOString(),
        url: location.href, host: hostName, title: bestTitle(titles), lang: document.documentElement.lang || "",
        rule: { key: rule.key, label: rule.label, matchedBy: rule.matchedBy },
        viewport: { width: window.innerWidth, height: window.innerHeight, scrollHeight: dynamic.scrollHeight },
        dom: metrics, meta: { og: { title: meta["og:title"] || "", description: meta["og:description"] || "", image: meta["og:image"] || "", site_name: meta["og:site_name"] || "" }, twitter: { title: meta["twitter:title"] || "", image: meta["twitter:image"] || "" }, canonical: meta.canonical || "", titleCandidates: titles.slice(0, 8) },
        structured: { types: structured.types, jsonLdCount: structured.jsonLd.length, hasNextData: structured.hasNextData, nextDataKeys: structured.nextDataKeys, nextDataPageKeys: structured.nextDataPageKeys, hasNuxt: structured.hasNuxt, hasInitialState: structured.hasInitialState, stateScripts: structured.stateScripts },
        frames: frames, shadow: shadow,
        images: { total: imgs.length, lazy: lazyTotal, lazyAttrs: lazyCounts, srcset: srcsetCount, missingAlt: missingAlt, dataUri: dataUri, samples: imgs.slice(0, 12) },
        lists: { candidates: lists.map(stripCand) },
        body: { selector: bodySel, textLength: metrics.textLength, text: bodyText.slice(0, 400) },
        freeSignals: freeSignals.slice(0, 12), downloads: downloads.slice(0, 30), forms: forms, blocks: blocks,
        dynamic: dynamic, network: network, links: { total: allLinks.length, downloads: allLinks.filter(function (l) { return l.type === "download"; }).length },
        headings: qsa("h1,h2,h3,h4").filter(function (h) { return !isOur(h) && txt(h); }).slice(0, 20).map(function (h) { return h.tagName.toLowerCase() + ": " + txt(h).slice(0, 100); }),
        issues: issues, profile: profile
      };
      diag.textReport = diagReport(diag);
      return diag;
    }
    function diagReport(d) {
      var L = [];
      function line(s) { L.push(s); }
      line("====== 페이지 전체 진단 ======");
      line("URL: " + d.url);
      line("제목: " + (d.title || "(제목 없음)"));
      line("사이트 규칙: " + d.rule.label + " (" + (d.rule.matchedBy || []).join(" / ") + ")");
      line("DOM: 요소 " + d.dom.elements + "개 · 최대 깊이 " + d.dom.maxDepth + " · HTML " + Math.round(d.dom.htmlBytes / 1024) + "KB · 텍스트 " + d.dom.textLength + "자 · 스크립트 " + d.dom.scripts + "개");
      line("화면: " + d.viewport.width + "×" + d.viewport.height + " · 페이지 높이 " + d.dynamic.scrollHeight + "px" + (d.profile.needsScroll ? " (스크롤 필요)" : ""));
      line("");
      line("[카드·컨테이너 후보 " + d.lists.candidates.length + "개]");
      d.lists.candidates.slice(0, 5).forEach(function (c, i) {
        line(" " + (i + 1) + ". " + c.itemSelector + " × " + c.count + "  (컨테이너 " + c.containerSelector + " · " + c.source + " · 텍스트 " + c.avgText + " · 이미지 " + c.imgCount + ")");
        if (c.sampleTitle) line("    예: " + c.sampleTitle);
      });
      if (!d.lists.candidates.length) line(" (없음 — 전체 페이지 수집으로 동작)");
      line("");
      line("[이미지] 전체 " + d.images.total + " · 지연 " + d.images.lazy + (d.images.lazy ? " (" + Object.keys(d.images.lazyAttrs).map(function (k) { return k + " " + d.images.lazyAttrs[k]; }).join(", ") + ")" : "") + " · srcset " + d.images.srcset + " · alt 없음 " + d.images.missingAlt + " · data URI " + d.images.dataUri);
      line("[iframe] " + d.frames.length + "개" + (d.frames.length ? " — " + d.frames.map(function (f) { return (f.id || f.selector) + (f.sameOrigin ? " (읽기 가능)" : " (교차 출처)"); }).join(", ") : ""));
      line("[Shadow DOM] " + d.shadow.count + "곳" + (d.shadow.count ? " — " + d.shadow.hosts.map(function (h) { return h.tag; }).join(", ") : ""));
      line("[구조화 데이터] JSON-LD " + (d.structured.types.join(", ") || "없음") + " · __NEXT_DATA__ " + (d.structured.hasNextData ? d.structured.nextDataKeys.length + "키" : "없음") + " · NUXT " + (d.structured.hasNuxt ? "있음" : "없음") + " · INITIAL_STATE " + (d.structured.hasInitialState ? "있음" : "없음"));
      line("[무료·0원 표시] " + d.freeSignals.length + "곳" + (d.freeSignals.length ? " — " + d.freeSignals.slice(0, 4).map(function (f) { return f.text; }).join(" / ") : ""));
      line("[다운로드 버튼] " + d.downloads.length + "개" + (d.downloads.length ? " — " + d.downloads.slice(0, 5).map(function (x) { return x.text + (x.disabled ? "(비활성)" : ""); }).join(" / ") : ""));
      line("[양식] input " + d.forms.inputs + " · 체크박스 " + d.forms.checkboxes.length + " · 비밀번호칸 " + (d.forms.hasPassword ? "있음" : "없음") + " · 캡차 " + (d.forms.captcha ? "있음" : "없음"));
      line("[차단·오류 신호] " + (d.blocks.length ? d.blocks.map(function (b) { return b.label + "(" + b.evidence + ")"; }).join(" · ") : "없음"));
      line("[동적 스크롤] 더보기 " + (d.dynamic.hasMore ? d.dynamic.moreTexts.join(", ") : "없음") + " · 페이지네이션 링크 " + d.dynamic.paginationLinks + " · 내부 스크롤 " + d.dynamic.scrollContainers.length + " · 무한스크롤 힌트 " + d.dynamic.infiniteHints);
      line("[XHR·JSON] " + (d.network.xhr.length ? d.network.xhr.slice(0, 6).join(", ") : "없음"));
      line("");
      line("[진단 결과]");
      d.issues.forEach(function (x) { line(" " + (x.level === "warn" ? "⚠️" : (x.level === "ok" ? "✅" : "ℹ️")) + " " + x.title + (x.fix ? "  → " + x.fix : "")); });
      line("");
      line("[맞춤 규칙 요약] " + d.profile.summary);
      line("[@match] " + d.profile.matchPattern);
      line("=============================");
      return L.join("\n");
    }

    /* ── 진단 맞춤 .user.js 만들기 ── */
    function buildRevisedScript(diag) {
      var cfg = JSON.parse(JSON.stringify(CONFIG));
      var vp = String(cfg.version || "1.0.0").split(".");
      while (vp.length < 3) vp.push("0");
      vp[2] = String(parseInt(vp[2], 10) + 1);
      cfg.version = vp.join(".");
      cfg.generatedAt = new Date().toISOString();
      cfg.preset = "auto";
      cfg.siteLabel = diag.host + " 진단 맞춤";
      cfg.name = CONFIG.name || "AI 아틀리에 만능 수집기";
      cfg.matchPatterns = [diag.profile.matchPattern];
      cfg.options = cfg.options || {};
      cfg.options.fromDiagnosis = true;
      if (diag.profile.needsScroll) cfg.options.autoScroll = true;
      cfg.diagnosis = {
        at: diag.at, url: diag.url, host: diag.host, title: diag.title,
        textReport: diag.textReport, issues: diag.issues,
        profile: { matchPattern: diag.profile.matchPattern, titleSelector: diag.profile.titleSelector, bodySelector: diag.profile.bodySelector, lazyAttrs: diag.profile.lazyAttrs, frameSelectors: diag.profile.frameSelectors, cardCandidates: diag.profile.cardCandidates, freeTexts: diag.profile.freeTexts, downloadTexts: diag.profile.downloadTexts, needsScroll: diag.profile.needsScroll, hasLoginWall: diag.profile.hasLoginWall, rule: diag.profile.rule, summary: diag.profile.summary }
      };
      cfg.description = "페이지 전체 진단 맞춤 수집기 · " + diag.host + " · " + diag.profile.summary.slice(0, 150);
      if (typeof assemble === "function") return assemble(cfg);
      return "";
    }
    function diagFileName(diag) {
      var safe = String(diag.host || "page").replace(/[^a-z0-9.-]/gi, "_");
      return "ai-collector-" + safe + "-" + stamp() + ".user.js";
    }

    /* ── 패널 UI ── */
    var POS_KEY = "aiAtelier.collector.pos.v1", COL_KEY = "aiAtelier.collector.collapsed.v1";
    var panelRefs = null;
    function panelCSS() {
      return "" +
        ":host{all:initial}" +
        ".aic-wrap{position:fixed;right:14px;bottom:14px;z-index:2147483600;width:288px;max-width:calc(100vw - 24px);font-family:'Pretendard',-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:12px;color:#ececf6;line-height:1.45;letter-spacing:-.01em}" +
        ".aic-panel{border:1px solid rgba(157,139,255,.45);border-radius:16px;background:linear-gradient(178deg,#1a1a27,#101018);box-shadow:0 22px 60px -18px rgba(0,0,0,.95),0 0 0 1px rgba(0,0,0,.5);overflow:hidden}" +
        ".aic-head{display:flex;align-items:center;gap:8px;padding:9px 10px;background:linear-gradient(160deg,rgba(157,139,255,.3),rgba(157,139,255,.08));cursor:grab;user-select:none;touch-action:none}" +
        ".aic-head:active{cursor:grabbing}" +
        ".aic-logo{width:24px;height:24px;border-radius:8px;display:grid;place-items:center;background:linear-gradient(150deg,#b7aaff,#6f5cf5);font-size:14px;flex:none}" +
        ".aic-tt{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.2}" +
        ".aic-tt b{font-size:12.5px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
        ".aic-tt small{font-size:10px;color:#b9b0e8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
        ".aic-min{flex:none;width:22px;height:22px;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.2);color:#dcd6ff;font-size:13px;line-height:1;cursor:pointer;padding:0}" +
        ".aic-body{padding:9px 10px 10px;display:flex;flex-direction:column;gap:6px}" +
        ".aic-row{display:flex;gap:6px;flex-wrap:wrap}" +
        ".aic-btn{flex:1;min-width:0;height:32px;padding:0 8px;border-radius:9px;border:1px solid rgba(157,139,255,.32);background:rgba(157,139,255,.12);color:#ececf6;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap;font-family:inherit}" +
        ".aic-btn:hover{background:rgba(157,139,255,.24)}" +
        ".aic-btn.primary{background:linear-gradient(160deg,#b7aaff,#7b68ff);border-color:transparent;color:#0d0b1a}" +
        ".aic-btn.stop{background:rgba(255,122,144,.18);border-color:rgba(255,122,144,.55);color:#ffd3db;flex:0 0 auto}" +
        ".aic-mini{flex:1;min-width:0;height:25px;padding:0 4px;border-radius:7px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#b8b8d2;font-size:10.5px;font-weight:650;cursor:pointer;white-space:nowrap;font-family:inherit}" +
        ".aic-mini:hover{color:#fff;border-color:rgba(157,139,255,.5)}" +
        ".aic-status{font-size:10.8px;color:#a9a9c6;min-height:15px;word-break:break-word}" +
        ".aic-status.busy{color:#cfc6ff}" +
        ".aic-status.bad{color:#ff9fb0}" +
        ".aic-status.ok{color:#6fe3c2}" +
        ".aic-out{margin:0;max-height:210px;overflow:auto;background:#07070c;border:1px solid rgba(255,255,255,.08);border-radius:9px;padding:8px;font:10.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#cfd0e8;white-space:pre-wrap;word-break:break-word;scrollbar-width:thin}" +
        ".aic-pill{position:fixed;right:14px;bottom:14px;z-index:2147483600;height:34px;padding:0 12px;border-radius:999px;border:1px solid rgba(157,139,255,.5);background:linear-gradient(160deg,#b7aaff,#7b68ff);color:#0d0b1a;font-weight:800;font-size:12px;cursor:pointer;box-shadow:0 12px 30px -12px rgba(0,0,0,.9);font-family:'Pretendard',-apple-system,'Apple SD Gothic Neo',sans-serif}" +
        ".aic-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483601;background:rgba(18,18,28,.97);border:1px solid rgba(157,139,255,.5);color:#fff;padding:8px 14px;border-radius:10px;font-size:11.5px;font-weight:650;box-shadow:0 16px 40px -16px #000;opacity:0;transition:opacity .2s;pointer-events:none;font-family:'Pretendard',-apple-system,'Apple SD Gothic Neo',sans-serif}" +
        ".aic-toast.show{opacity:1}";
    }
    function panelHTML(rule) {
      var site = (rule.emoji || "🧰") + " " + (rule.label || "범용");
      return '<div class="aic-wrap" id="aicWrap">' +
        '<div class="aic-panel" id="aicPanel">' +
          '<div class="aic-head" id="aicHead" title="끌어서 이동 · 두 번 누르면 원래 위치">' +
            '<span class="aic-logo">🧰</span>' +
            '<span class="aic-tt"><b>만능 수집기 v' + VERSION + '</b><small id="aicSite">' + site + (rule.matchedBy && rule.matchedBy.length ? " · " + rule.matchedBy.join(" / ") : "") + '</small></span>' +
            '<button class="aic-min" id="aicMin" type="button" title="접기" aria-label="접기">–</button>' +
          '</div>' +
          '<div class="aic-body">' +
            '<div class="aic-row"><button class="aic-btn primary" id="aicCollect" type="button" title="이미지·링크·메타·본문·카드·다운로드 대상을 모읍니다">📦 이 페이지 수집</button></div>' +
            '<div class="aic-row"><button class="aic-btn" id="aicDiag" type="button" title="페이지 전체를 진단하고 맞춤 .user.js를 바로 저장합니다">🔬 페이지 전체 진단</button><button class="aic-btn stop" id="aicStop" type="button" hidden>⏹ 중지</button></div>' +
            '<div class="aic-row"><button class="aic-btn" id="aicDiagSave" type="button" title="진단을 다시 돌리고 맞춤 .user.js를 저장">⤓ 진단 .user.js 저장</button></div>' +
            '<div class="aic-row">' +
              '<button class="aic-mini" id="aicCopyJson" type="button">📋 JSON</button>' +
              '<button class="aic-mini" id="aicCopyMd" type="button">📄 MD</button>' +
              '<button class="aic-mini" id="aicSaveJson" type="button">⤓ JSON</button>' +
              '<button class="aic-mini" id="aicSaveMd" type="button">⤓ MD</button>' +
              '<button class="aic-mini" id="aicOutToggle" type="button">👁 결과</button>' +
            '</div>' +
            '<div class="aic-status" id="aicStatus">준비됨 · ' + SELECTED.length + '개 스킬 내장</div>' +
            '<pre class="aic-out" id="aicOut" hidden></pre>' +
          '</div>' +
        '</div>' +
        '<button class="aic-pill" id="aicPill" type="button" hidden>🧰 만능 수집기</button>' +
        '<div class="aic-toast" id="aicToast"></div>' +
      '</div>';
    }
    function mountPanel() {
      if (document.getElementById(PANEL_ID)) return;
      var rule = activeRule();
      var host = document.createElement("div");
      host.id = PANEL_ID;
      host.setAttribute("data-ai-collector-ui", "1");
      var root = host;
      try { root = host.attachShadow({ mode: "open" }); } catch (e) { root = host; }
      root.innerHTML = "<style>" + panelCSS() + "</style>" + panelHTML(rule);
      (document.body || document.documentElement).appendChild(host);
      var refs = {
        host: host, root: root,
        wrap: root.getElementById("aicWrap"), panel: root.getElementById("aicPanel"), head: root.getElementById("aicHead"),
        min: root.getElementById("aicMin"), pill: root.getElementById("aicPill"), site: root.getElementById("aicSite"),
        collect: root.getElementById("aicCollect"), diag: root.getElementById("aicDiag"), diagSave: root.getElementById("aicDiagSave"), stop: root.getElementById("aicStop"),
        copyJson: root.getElementById("aicCopyJson"), copyMd: root.getElementById("aicCopyMd"), saveJson: root.getElementById("aicSaveJson"), saveMd: root.getElementById("aicSaveMd"), outToggle: root.getElementById("aicOutToggle"),
        status: root.getElementById("aicStatus"), out: root.getElementById("aicOut"), toast: root.getElementById("aicToast")
      };
      panelRefs = refs;
      var toastT = null;
      function toast(msg) {
        if (!refs.toast) return;
        refs.toast.textContent = msg; refs.toast.classList.add("show");
        clearTimeout(toastT); toastT = setTimeout(function () { refs.toast.classList.remove("show"); }, 2200);
      }
      function status(msg, cls) { refs.status.textContent = msg; refs.status.className = "aic-status" + (cls ? " " + cls : ""); }
      function showOut(text) { refs.out.hidden = false; refs.out.textContent = text; refs.out.scrollTop = 0; }
      function setBusy(b) {
        busy = b;
        refs.collect.disabled = b; refs.diag.disabled = b; refs.diagSave.disabled = b;
        refs.stop.hidden = !b;
        refs.collect.style.opacity = b ? ".55" : ""; refs.diag.style.opacity = b ? ".55" : ""; refs.diagSave.style.opacity = b ? ".55" : "";
      }
      /* 위치 복원 */
      try {
        var pos = gmGet(POS_KEY, null);
        if (pos && typeof pos.l === "number" && typeof pos.t === "number") {
          refs.wrap.style.left = Math.max(4, Math.min(pos.l, window.innerWidth - 60)) + "px";
          refs.wrap.style.top = Math.max(4, Math.min(pos.t, window.innerHeight - 60)) + "px";
          refs.wrap.style.right = "auto"; refs.wrap.style.bottom = "auto";
        }
      } catch (e) {}
      try { if (gmGet(COL_KEY, false)) { refs.panel.hidden = true; refs.pill.hidden = false; } } catch (e) {}
      refs.min.addEventListener("click", function () { refs.panel.hidden = true; refs.pill.hidden = false; gmSet(COL_KEY, true); });
      refs.pill.addEventListener("click", function () { refs.panel.hidden = false; refs.pill.hidden = true; gmSet(COL_KEY, false); });
      /* 드래그 */
      var drag = null;
      function onDown(ev) {
        if (ev.target && ev.target.closest && ev.target.closest("button")) return;
        var p = ev.touches ? ev.touches[0] : ev;
        var r = refs.wrap.getBoundingClientRect();
        drag = { x: p.clientX, y: p.clientY, l: r.left, t: r.top };
        ev.preventDefault();
      }
      function onMove(ev) {
        if (!drag) return;
        var p = ev.touches ? ev.touches[0] : ev;
        var l = Math.max(2, Math.min(drag.l + (p.clientX - drag.x), window.innerWidth - 80));
        var t = Math.max(2, Math.min(drag.t + (p.clientY - drag.y), window.innerHeight - 40));
        refs.wrap.style.left = l + "px"; refs.wrap.style.top = t + "px"; refs.wrap.style.right = "auto"; refs.wrap.style.bottom = "auto";
      }
      function onUp() { if (drag) { var r = refs.wrap.getBoundingClientRect(); gmSet(POS_KEY, { l: Math.round(r.left), t: Math.round(r.top) }); } drag = null; }
      refs.head.addEventListener("mousedown", onDown); refs.head.addEventListener("touchstart", onDown, { passive: false });
      document.addEventListener("mousemove", onMove); document.addEventListener("touchmove", onMove, { passive: false });
      document.addEventListener("mouseup", onUp); document.addEventListener("touchend", onUp);
      refs.head.addEventListener("dblclick", function () { refs.wrap.style.left = ""; refs.wrap.style.top = ""; refs.wrap.style.right = "14px"; refs.wrap.style.bottom = "14px"; gmSet(POS_KEY, null); });
      window.addEventListener("resize", function () {
        var r = refs.wrap.getBoundingClientRect();
        if (r.left > window.innerWidth - 60 || r.top > window.innerHeight - 40) { refs.wrap.style.left = ""; refs.wrap.style.top = ""; refs.wrap.style.right = "14px"; refs.wrap.style.bottom = "14px"; }
      });
      refs.stop.addEventListener("click", function () { stopFlag = true; status("중지 요청…", "bad"); });
      refs.outToggle.addEventListener("click", function () { refs.out.hidden = !refs.out.hidden; });

      refs.collect.addEventListener("click", function () {
        if (busy) return;
        stopFlag = false; setBusy(true); status("수집 시작…", "busy");
        collectPage(function (m) { status(m, "busy"); }).then(function (res) {
          setBusy(false);
          status("수집 완료 · 카드 " + res.stats.cards + " · 이미지 " + res.stats.images + " · 링크 " + res.stats.links + " · 다운로드 " + res.stats.downloads, "ok");
          showOut("[" + res.site.label + "] 수집 결과 요약\n" +
            "제목: " + (res.page.title || "-") + "\n" +
            "이미지 " + res.stats.images + " · 링크 " + res.stats.links + " · 카드 " + res.stats.cards + (res.stats.cardsByRule ? " (사이트 규칙)" : " (자동 감지)") + " · 다운로드 " + res.stats.downloads + " · 본문 " + res.stats.textLength + "자\n" +
            "본문 셀렉터: " + (res.body.selector || "-") + "\n" +
            "내장 스킬: " + res.skillsApplied.map(function (s) { return s.id; }).join(", ") + "\n\n" +
            "📋 JSON · 📄 MD · ⤓ JSON · ⤓ MD 버튼으로 복사하거나 저장하세요.");
          toast("수집 완료 · 카드 " + res.stats.cards + " · 이미지 " + res.stats.images);
        }).catch(function (err) {
          setBusy(false); status("수집 실패: " + (err && err.message ? err.message : err), "bad");
        });
      });

      function runDiagnosis(saveScript) {
        if (busy) return;
        stopFlag = false; setBusy(true); status("페이지 전체 진단 중…", "busy");
        setTimeout(function () {
          try {
            var diag = diagnosePage();
            lastDiag = diag;
            var warns = diag.issues.filter(function (x) { return x.level === "warn"; }).length;
            var file = "";
            if (saveScript) {
              var code = buildRevisedScript(diag);
              file = diagFileName(diag);
              var ok = saveFile(file, code, "text/javascript;charset=utf-8");
              diag.saved = file;
              diag.textReport += "\n\n[맞춤 .user.js] " + (ok ? "저장 : " + file + " (" + code.split("\n").length + "줄 · " + Math.round(code.length / 1024) + "KB)" : "저장 실패 — 다시 눌러 주세요");
              showOut(diag.textReport);
              status(ok ? "진단 완료 · 이슈 " + diag.issues.length + "건(주의 " + warns + ") · " + file + " 저장" : "진단 완료 · 저장 실패", ok ? "ok" : "bad");
              toast(ok ? "진단 완료 · 맞춤 .user.js 저장됨" : "진단 완료 · 저장 실패");
            } else {
              showOut(diag.textReport);
              status("진단 완료 · 이슈 " + diag.issues.length + "건(주의 " + warns + ") · ⤓ 진단 .user.js 저장으로 저장", "ok");
              toast("진단 완료 · 이슈 " + diag.issues.length + "건");
            }
          } catch (err) {
            status("진단 실패: " + (err && err.message ? err.message : err), "bad");
          }
          setBusy(false);
        }, 30);
      }
      refs.diag.addEventListener("click", function () { runDiagnosis(true); });
      refs.diagSave.addEventListener("click", function () { runDiagnosis(true); });

      function ensureResult() { return lastResult || lastDiag; }
      refs.copyJson.addEventListener("click", function () {
        if (!lastResult) { status("먼저 이 페이지 수집을 눌러 주세요", "bad"); return; }
        copyText(JSON.stringify(lastResult, null, 2)).then(function (ok) { toast(ok ? "JSON을 복사했어요" : "복사가 막혔어요"); status(ok ? "수집 JSON 복사됨 · " + Math.round(JSON.stringify(lastResult).length / 1024) + "KB" : "복사 실패", ok ? "ok" : "bad"); });
      });
      refs.copyMd.addEventListener("click", function () {
        var md = lastDiag && !lastResult ? lastDiag.textReport : (lastResult ? buildMarkdown(lastResult) : (lastDiag ? lastDiag.textReport : ""));
        if (!md) { status("먼저 이 페이지 수집 또는 진단을 눌러 주세요", "bad"); return; }
        copyText(md).then(function (ok) { toast(ok ? "MD를 복사했어요" : "복사가 막혔어요"); status(ok ? "마크다운 복사됨" : "복사 실패", ok ? "ok" : "bad"); });
      });
      refs.saveJson.addEventListener("click", function () {
        if (!lastResult) { status("먼저 이 페이지 수집을 눌러 주세요", "bad"); return; }
        var f = "collect-" + hostName.replace(/[^a-z0-9.-]/gi, "_") + "-" + stamp() + ".json";
        var ok = saveFile(f, JSON.stringify(lastResult, null, 2), "application/json;charset=utf-8");
        status(ok ? "JSON 저장: " + f : "저장 실패", ok ? "ok" : "bad"); toast(ok ? "JSON 저장됨" : "저장 실패");
      });
      refs.saveMd.addEventListener("click", function () {
        var md = lastDiag && !lastResult ? lastDiag.textReport : (lastResult ? buildMarkdown(lastResult) : "");
        if (!md) { status("먼저 이 페이지 수집 또는 진단을 눌러 주세요", "bad"); return; }
        var f = (lastDiag && !lastResult ? "diagnosis-" : "collect-") + hostName.replace(/[^a-z0-9.-]/gi, "_") + "-" + stamp() + ".md";
        var ok = saveFile(f, md, "text/markdown;charset=utf-8");
        status(ok ? "MD 저장: " + f : "저장 실패", ok ? "ok" : "bad"); toast(ok ? "MD 저장됨" : "저장 실패");
      });
      var hooks = { collect: collectPage, diagnose: diagnosePage, buildRevisedScript: buildRevisedScript, rule: activeRule, version: VERSION, last: function () { return { result: lastResult, diag: lastDiag }; }, diagnoseAndSave: function () { var d = diagnosePage(); var c = buildRevisedScript(d); return { diag: d, code: c, file: diagFileName(d) }; } };
      window.__AI_COLLECTOR__ = hooks;
      try { if (typeof unsafeWindow !== "undefined" && unsafeWindow) unsafeWindow.__AI_COLLECTOR__ = hooks; } catch (e) {}
    }

    function boot() {
      if (document.getElementById(PANEL_ID)) return;
      try { mountPanel(); } catch (e) { console.warn("[AI Collector] 패널 생성 실패", e); }
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }

  function build(cfg) {
    return assemble(cfg);
  }

  global.AI_ATELIER_COLLECTOR = {
    version: COLLECTOR_VERSION,
    sites: COLLECTOR_SITES,
    coreSkillIds: CORE_SKILL_IDS,
    build: build,
    assemble: assemble,
    runtime: runtime
  };
})(typeof window !== "undefined" ? window : globalThis);
