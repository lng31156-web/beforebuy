# 결제 전야 (BeforeBuy)

**내일 큰 결제를 앞둔 전날 밤, 두 후보 중 무엇을 살지 한·미·일 실측 데이터에 내 기준 가중치를 더해 최종 판정을 받아 보는 소비자 매거진입니다.**

- **라이브 서비스:** https://beforebuy.cloud.run
- **저장소:** https://github.com/lng31156-web/beforebuy
- **데이터 출처:** [GenRank.com](https://www.genrank.com/ko-kr) 공개 API v2 (`출처: GenRank.com`)
- **기준 스냅샷:** 한국 주간 `2026-12-27` · 북미 월간 `2026-11-29` · 일본 월간 `2026-11-29` (측정 기준 `v7.3`)

![결제 전야 데스크톱 홈](docs/screenshots/desktop-home.png)

---

## 1. 핵심 기능: 내 기준 가중치 + Gemini 최종 판정

한국 AI가 추천한 1위가 북미·일본에서도 통하는지, 쇼핑몰·포털 글에 치우치지 않았는지 따지는 데서 멈추지 않고 **“그래서 나한테는 둘 중 무엇이 맞는지”** 결론을 냅니다.

1. **4가지 원클릭 기준 프리셋** — `균형 기준`, `해외 검증 최우선`, `광고·편향 회피`, `국내 대세·꾸준함`
2. **4개 세부 슬라이더 직접 조절** — `해외 검증`, `출처 신뢰`, `AI 합의`, `국내 꾸준함` 비중을 직접 조정하면 합산 100%로 정규화해 즉시 재계산
3. **실측 근거 기반 최종 판정 카드 (`POST /api/beforebuy/verdict`)** — 추천 결론, 핵심 근거 3가지, 상대 제품을 고를 때, 결제 전 주의할 점을 제공
4. **내 상황 한 줄 조건 반영** — 예: *"반려동물 털이 많고 AS가 중요해요"*처럼 조건을 입력하면 선택된 가중치와 함께 실시간 판정 (`x-gemini-key` 또는 서버 키가 없으면 실측 기반 요약으로 즉시 동작)

> **원본 순위 보호 원칙:** 모든 판정 화면은 GenRank.com 원본 순위를 함께 표시하며 *"GenRank.com 원본 순위를 변경하지 않으며, 실측 지표에 내 기준 가중치를 적용한 결제 전야 참고 판정입니다. · 출처: GenRank.com"* 문구를 명시합니다.

---

## 2. 실제 데이터에서 확인한 핵심 사실

대표 7개 품목을 한·미·일(`ko` / `en` / `ja`) GenRank 인덱스로 교차 대조한 결과입니다.

| 품목 | 한국 1위 | 북미 1위 | 일본 1위 | 한·미 겹침 | 한·일 겹침 | 상업·포털 인용 비중 |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| 선크림·선케어 | 라운드랩 자작나무 수분 선크림 | Elta MD UV Clear | キュレル 潤浸保湿 UVセラム | **0%** | **0%** | 38% |
| 매트리스 | 템퍼 | Helix Midnight Luxe | NELLマットレス | **0%** | **0%** | 39% |
| 유모차·카시트 | 조이 아이스핀 360 | Thule Urban Glide 3 Double | GRACO ジュニアプラス ネクスト | 10% | 10% | 42% |
| 청소기·로봇청소기 | 로보락 S10 MaxV Ultra | Dyson V15 Detect | Eufy C10 Auto-Empty | 20% | **0%** | 43% |
| 노트북·PC | LG 그램 | MacBook Air 13 (M5) | Lenovo | 60% | 50% | 40% |
| 이어폰·헤드폰 | Apple AirPods Pro 3 | Sony WF-1000XM6 | Sony WF-1000XM6 | 80% | 30% | 40% |
| 러닝화·장비 | 나이키 페가수스 41 | Adidas Adizero Evo SL | ASICS METASPEED SKY TOKYO | 90% | 80% | 36% |

> 러닝화(`나이키 페가수스 41` vs `아식스 노바블라스트5`)는 `해외 검증 최우선`에서는 아식스가, `국내 대세·꾸준함`에서는 나이키가 우세해지며 선택 기준에 따라 결론이 실제로 바뀝니다.

---

## 3. 호출하는 GenRank.com API v2 경로 (총 10개)

| 경로 | 메서드 | 사용 위치 | 용도 |
| :--- | :---: | :--- | :--- |
| `/runs?language={ko,en,ja}` | `GET` | `scripts/sync-beforebuy-snapshot.ts`, `app/api/beforebuy/freshness/route.ts` | 최신 완료 측정 주(`status=completed`) 확인 및 스냅샷 신선도 점검 |
| `/categories?language=ko&q={q}` | `GET` | `app/api/beforebuy/search/route.ts` | 사용자 검색어 기반 전체 카테고리 실시간 확장 검색 |
| `/categories/{key}/rankings?language={ko,en,ja}` | `GET` | `lib/beforebuy-api.ts` | 한·미·일 3개국 상위 10위 순위 수집 및 교차 겹침률 계산 |
| `/categories/{key}/matrix?language=ko` | `GET` | `lib/beforebuy-api.ts`, `lib/beforebuy-decision.ts` | 국내 AI 서비스별 언급률 및 AI 합의 점수 계산 |
| `/categories/{key}/citations?language=ko` | `GET` | `lib/beforebuy-api.ts`, `lib/beforebuy-decision.ts` | 도메인 유형별 인용 비중 및 출처 신뢰 점수 계산 |
| `/categories/{key}/questions?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/category/[key]` | 소비자 실제 질문과 검색량 시그널 |
| `/categories/{key}/history?language=ko` | `GET` | `lib/beforebuy-api.ts`, `lib/beforebuy-decision.ts` | 최근 12주 브랜드 순위 추이 및 꾸준함 점수 계산 |
| `/entities/search?language=ko&q={q}` | `GET` | `app/api/beforebuy/search/route.ts` | 브랜드·제품명 실시간 확장 검색 |
| `/entities/{id}/overview?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/brand/[slug]` | 브랜드 상세 정보, 개별 출처, 공식 웹사이트 AI 개방도 |
| `/questions/{slug}/results?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/question/[slug]` | 질문별 AI 실제 답변 발췌, 언급 순위, 인용 출처 링크 |

---

## 4. 내부 API 및 화면 구성

### 화면 구성 (불필요한 요소 제거 · 소비자 중심 3단계 동선)
- `/` — ① 미드나잇 에디토리얼 히어로 + **1:1 판정 시작 폼** ② **7개 품목 3개국 비교** (모바일은 세로 카드) ③ 단일 검색 카드
- `/vs/[key]/[slugA]/[slugB]` — ① 두 제품 원본 순위 헤더 ② **내 기준 가중치 & 최종 판정 패널** ③ 12주 추이·실가격 링크·3항목 체크리스트·한 줄 메모 ④ AI 서비스별 상세 표·출처(`<details>` 접기)
- `/category/[key]` — 한·미·일 상위 10위(모바일 세로 카드), 출처 비중 막대 및 상위 5개 도메인, 상세 언급률 표·질문 목록(`<details>` 접기)
- `/brand/[slug]` — 브랜드별 3개국 위치, AI 서비스별 언급 막대, 실가격 링크, 자주 참고된 출처, 공식 홈페이지 개방도(`<details>` 접기)
- `/question/[slug]` — 질문 검색량 시그널과 AI별 답변 발췌 및 인용 출처 링크
- `/robots.txt`, `/sitemap.xml`, `/*/opengraph-image` — SSR HTML, 자동 사이트맵, 동적 한국어 OG 카드(`1200×630`)

### 판정 API
- `POST /api/beforebuy/verdict` — `{ categoryKey, slugA, slugB, presetId, weights, userNeed }`
  1. 조건 입력이 없고 프리셋이 지정된 대표 1위 vs 2위 조합은 `data/beforebuy-verdicts.json`의 **사전 생성 Gemini 판정(28건)**을 즉시 반환
  2. 요청 헤더 `x-gemini-key` 또는 서버 키가 있으면 **실시간 Gemini 판정(`gemini-3.5-flash-lite`)** 실행
  3. 키가 없거나 API 호출이 실패하면 실측 수치 기반 **결정론적 요약 판정**으로 항상 안전하게 응답

| 모바일 홈 (`390×780`) | 내 기준 최종 판정 (`1440×900`) | 모바일 1:1 판정 (`390×780`) |
| :---: | :---: | :---: |
| ![모바일 홈](docs/screenshots/mobile-home.png) | ![데스크톱 최종 판정](docs/screenshots/desktop-vs.png) | ![모바일 최종 판정](docs/screenshots/mobile-vs.png) |

---

## 5. 로컬 실행 및 데이터 갱신

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (API 키 없이 스냅샷 + 28건 사전 생성 판정으로 즉시 동작)
npm run dev

# 3. 타입 검사 & 프로덕션 빌드
npx tsc --noEmit && npm run build
npm run start
```

- **스냅샷 갱신:** `GENRANK_API_KEY="grk_..." bun run --no-env-file scripts/sync-beforebuy-snapshot.ts`
- **Gemini 판정 28건 재생성:** `GEMINI_API_KEY="..." bun run --no-env-file scripts/generate-beforebuy-verdicts.ts`

배포 환경에는 API 키를 저장하지 않으며, 추가 검색이나 실시간 조건 판정이 필요한 사용자는 푸터의 **`추가 검색·판정 키 연결 (선택)`** 메뉴에서 본인 브라우저에만 저장해 사용할 수 있습니다.

---

## 6. 기술 스택

- **Framework:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4
- **LLM Verdict:** Google Gemini API (`gemini-3.5-flash-lite` + 사전 생성 28건 캐시 + 결정론적 폴백)
- **Typography:** Noto Serif KR (제목·에디토리얼 헤드라인), Noto Sans KR (본문·표·숫자)
- **Icons:** Lucide React
- **Dynamic OG:** `next/og` (`ImageResponse`) + Google Fonts `Noto Sans KR` 동적 서브셋
- **Deployment:** Google Cloud Run (`asia-south1`)
- **Attribution:** `출처: GenRank.com`
