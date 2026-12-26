# GEO-Ad Planner v2 (통합 고도화 개정판)

GenRank API(v2)의 AI 브랜드 추천 데이터를 분석하여, 기존 브랜드의 **광고·GEO 처방**과 브랜드 없는 상태의 **신제품·PB 스펙 기획**을 동시에 지원하고, 편집 가능한 **실전 광고 시안 팩(`.pptx`)**과 **1080×1080 카드뉴스(`.png`)**까지 원클릭으로 생성하는 웹 서비스입니다.

## 핵심 기능 (v2 마스터)

### 1. 듀얼 모드 스위처 (2단 탭)
- **광고·GEO 처방 모드 (`mode: "ad"`):** 카테고리 + 내 브랜드명 입력 / 프리셋 3종
- **신제품 스펙 기획 모드 (`mode: "product"`):** 브랜드명 없이 카테고리만 선택 / 프리셋 3종 — ① AI 진입 필수 스펙, ② 경쟁사 빈틈 공략(White Space), ③ 출시 전 R&D·인증 로드맵, ④ 1-Page 신제품 컨셉 시트

### 2. Proof of Data (코드 기반 결정론적 정량 비교)
- LLM 자가 채점 없이 `lib/metrics.ts`가 원본 GenRank JSON과 생성 결과를 직접 대조하여 산출
- `keywordCoverage` (1위 핵심 키워드 반영률), `citationHitRate` (상위 인용 도메인 적중률), `verifiedDataPoints` (원본 실측 수치 인용 건수), `geoReadinessScore` (`0~100점`)

### 3. 효과 즉시 검증 & 집행 후 4주 추적 KPI
- **온디맨드 5페르소나 A/B 블라인드 테스트 (`POST /api/ab-test`):** 기존 감성 카피와 GEO 최적화 카피의 순서를 랜덤 셔플해 5개 페르소나가 블라인드 채택 (`%p` 상승폭 출력)
- **집행 후 4주 추적 KPI:** 언급률 상승 목표, 사각지대 모델 순위 변동, 타깃 도메인 인용 점유율 목표 및 GA4 AI 레퍼럴(`chatgpt.com`, `perplexity.ai`, `gemini.google.com`) 전환 체크리스트

### 4. 원클릭 광고 에셋 스튜디오 (결과 상단 고정 바)
1. **광고 시안 PPT 다운로드 (`.pptx`):** 보고서 글줄이 아닌 **편집 가능한 실전 광고 크리에이티브 시안 5종(16:9 와이드)** — GDN/GFA 히어로 배너, 1:1 스펙 비교 광고, 검색광고(SA) 노출 목업, 상세페이지 팩트시트 & FAQ 배너, SNS 3컷 카드뉴스 스토리보드 (`ad`/`product` 모드 자동 분기)
2. **비교 카드뉴스 저장 (`.png`):** `html-to-image` 기반 **1080×1080 카드뉴스 4장** (다크/라이트 테마 토글, 동일 출처 CORS 안전 파비콘 프록시 `/api/favicon`, `Data by GenRank` 워터마크)
3. **전체 전략 & 카피 복사 (Markdown):** 노션/문서 붙여넣기용 전체 마크다운 복사
4. **15초 숏폼 영상 생성 (`PRO`):** 유료 로드맵 안내 모달

### 5. 버그 수정 및 편의성 고도화
- **타깃 모델명 중복 제거:** `Array.from(new Set(targets))` 적용
- **공공기관 도메인(`.go.kr`) 현실화:** 글 업로드 지시 대신 *"공식 등재 명칭·성분을 자사몰·보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도 확보"* 전략으로 생성
- **실데이터 뱃지 자동 전환:** `USE_MOCK_DATA=false` 시 `Live GenRank API v2 · {editionDate}` 자동 표시
- **인라인 수치 편집:** `[자사 실측값 입력]` 플레이스홀더를 클릭해 즉시 치환하면 복사·A/B 테스트·PPT·카드뉴스에 실시간 반영

## Business Model & Roadmap

> **Pro (유료 기능 · Coming Soon): 15초 숏폼 광고 영상 자동 생성**
>
> GEO 최적화 카피와 스펙 비교 광고 시안을 15초 릴스·쇼츠 모션 영상으로 자동 렌더링하는 기능은 Pro(유료 플랜) 기능으로 차후 업데이트 예정입니다.
> - Scene 1 (0~3초): AI 격차 수치 키네틱 타이포 훅
> - Scene 2 (3~9초): AI 6곳(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭) 언급률 대비 바 애니메이션 + 인용 도메인 로고
> - Scene 3 (9~15초): 인라인 편집 반영 GEO 카피 자막·보이스오버 & CTA 슬레이트

## 라이브 데모 & 실 API 검증 결과

- **Cloud Run 배포 URL:** https://geo-ad-planner-ebhfprakvq-el.a.run.app (`geo-ad-planner-00012-ss6`, 검증 스냅샷 기반)
- **데이터 출처:** 출처: GenRank.com (`GenRank.com API v2 · v2.13.1`, 한국 인덱스 `2026.12.20 v7.2`)
- **LLM 엔진:** `Gemini 3.5 Flash-Lite` (구조화 JSON 응답 및 5인 블라인드 A/B 테스트)

| 테스트 항목 | 일반 AI → GEO | 주요 지표 |
| :--- | :---: | :--- |
| 탈모 샴푸 · 라보에이치 (#7) | `0 → 100점` | `9.0s` · AI 6곳 · 키워드 100% · 인용 100% |
| 로봇청소기 · 비스포크 AI 스팀 울트라 (#6) | `0 → 100점` | `9.2s` · AI 6곳 · 키워드 100% · 인용 100% |
| 로봇청소기 · 신제품 스펙 모드 | `0 → 100점` | `6.4s` · AI 6곳 · 키워드 100% · 인용 100% |
| 국산 맥주 · 켈리 (#23) | `0 → 100점` | `9.7s` · AI 6곳 · 키워드 100% · 인용 100% |
| 은행 · 토스뱅크 (임의 신규 검색) | `0 → 93점` | `10.1s` · 실시간 조회 · 인용 100% |
| 5인 블라인드 A/B (`Gemini 3.5 Flash-Lite`) | `0% → 100% (+100%p)` | `2.2s` · 라보에이치 실생성 카피 대조 |

## 환경변수 설정 (`.env.local`)

```env
# GenRank.com API v2 설정
GENRANK_API_KEY=grk_your_genrank_api_key_here
GENRANK_BASE_URL=https://www.genrank.com/api/v2

# Google Gemini API 설정 (GEO_GEMINI_API_KEY 우선, 없으면 GEMINI_API_KEY 사용)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite

# true일 경우 검증 스냅샷/로컬 데이터로 실행, false일 경우 GenRank.com API v2 및 Gemini 실시간 호출
USE_MOCK_DATA=true
```

