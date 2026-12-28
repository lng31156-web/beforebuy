# 결제 전야 (BeforeBuy)

**내일 큰 결제를 앞둔 전날 밤, 한국 AI 추천 1위가 북미·일본 AI에서도 통하는지 인용 출처까지 대조하고 두 제품을 견주는 소비자 팩트체크 서비스입니다.**

- **라이브 서비스:** https://geo-ad-planner-ebhfprakvq-el.a.run.app
- **데이터 출처:** [GenRank.com](https://www.genrank.com/ko-kr) 공개 API v2 (`출처: GenRank.com`)
- **기준 스냅샷:** 한국 주간 `2026-12-27` · 북미 월간 `2026-11-29` · 일본 월간 `2026-11-29` (측정 기준 `v7.3`)

![결제 전야 데스크톱 홈](docs/screenshots/desktop-home.png)

---

## 1. 누가, 언제 여는가?

- **사용자:** 유모차·카시트, 로봇청소기, 매트리스, 선크림, 노트북, 무선 이어폰, 러닝화처럼 실패 비용이 큰 소비재를 사려는 소비자
- **여는 순간:** 결제 전날 밤, 한국 AI가 추천한 1위 제품이 진짜 글로벌 검증 제품인지 아니면 국내 쇼핑몰·포털 후기에 쏠린 결과인지 30초 안에 대조하고 두 후보 중 하나를 결정할 때
- **다시 오는 이유:**
  - **비교함·관심 제품 저장 (`localStorage`):** 최대 3개 제품을 담아두면 다음 측정 주에 재방문했을 때 저장 시점 대비 순위 변동을 표시합니다.
  - **체크리스트 & 한 줄 결정 메모:** `/vs/[key]/[slugA]/[slugB]` 비교 페이지에 적은 체크 상태와 메모가 브라우저에 남습니다.
  - **공유 가능한 고유 비교 링크:** 배우자·친구·동료와 비교표 URL을 바로 공유하며 동적 OG 카드 이미지로 핵심 순위를 미리 볼 수 있습니다.

## 2. 실제 데이터에서 확인한 핵심 사실

대표 7개 품목을 한·미·일(`ko` / `en` / `ja`) GenRank 인덱스로 교차 대조한 결과, 품목마다 전혀 다른 시장 구조가 드러났습니다.

| 품목 | 한국 1위 | 북미 1위 | 일본 1위 | 한·미 겹침 | 한·일 겹침 | 상업·포털 인용 비중 |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| 선크림·선케어 | 라운드랩 자작나무 수분 선크림 | Elta MD UV Clear | キュレル 潤浸保湿 UVセラム | **0%** | **0%** | 38% |
| 매트리스 | 템퍼 | Helix Midnight Luxe | NELLマットレス | **0%** | **0%** | 39% |
| 유모차·카시트 | 조이 아이스핀 360 | Thule Urban Glide 3 Double | GRACO ジュニアプラス ネクスト | 10% | 10% | 42% |
| 청소기·로봇청소기 | 로보락 S10 MaxV Ultra | Dyson V15 Detect | Eufy C10 Auto-Empty | 20% | **0%** | 43% |
| 노트북·PC | LG 그램 | MacBook Air 13 (M5) | Lenovo | 60% | 50% | 40% |
| 이어폰·헤드폰 | Apple AirPods Pro 3 | Sony WF-1000XM6 | Sony WF-1000XM6 | 80% | 30% | 40% |
| 러닝화·장비 | 나이키 페가수스 41 | Adidas Adizero Evo SL | ASICS METASPEED SKY TOKYO | 90% | 80% | 36% |

> 모든 수치는 `data/beforebuy-snapshot.json`에 저장된 GenRank API v2 실측 응답에서 직접 계산됩니다.

## 3. 호출하는 GenRank.com API v2 경로 (총 10개)

| 경로 | 메서드 | 사용 위치 | 용도 |
| :--- | :---: | :--- | :--- |
| `/runs?language={ko,en,ja}` | `GET` | `scripts/sync-beforebuy-snapshot.ts`, `app/api/beforebuy/freshness/route.ts` | 최신 완료 측정 주(`status=completed`) 확인 및 스냅샷 신선도 점검 |
| `/categories?language=ko&q={q}` | `GET` | `app/api/beforebuy/search/route.ts` | 사용자 검색어 기반 전체 카테고리 실시간 확장 검색 |
| `/categories/{key}/rankings?language={ko,en,ja}` | `GET` | `lib/beforebuy-api.ts` | 한·미·일 3개국 상위 10위 순위 수집 및 교차 겹침률 계산 |
| `/categories/{key}/matrix?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/category/[key]`, `/vs/...` | 국내 AI 서비스별 언급률 매트릭스 |
| `/categories/{key}/citations?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/category/[key]` | 도메인 유형별 인용 비중(쇼핑·포털·커뮤니티 vs 언론·백과·공공) 및 최다 인용 URL |
| `/categories/{key}/questions?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/category/[key]` | 소비자 실제 질문과 네이버 PC/모바일·구글 검색량 시그널 |
| `/categories/{key}/history?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/vs/...` | 최근 12주 브랜드 순위 추이 SVG 차트 |
| `/entities/search?language=ko&q={q}` | `GET` | `app/api/beforebuy/search/route.ts` | 브랜드·제품명 실시간 확장 검색 |
| `/entities/{id}/overview?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/brand/[slug]` | 브랜드 상세 정보, 인용 출처, 공식 웹사이트 크롤러 공개 여부(`entity.site`) |
| `/questions/{slug}/results?language=ko` | `GET` | `lib/beforebuy-api.ts`, `/question/[slug]` | 질문별 AI 실제 답변 발췌, 언급 순위, 인용 출처 링크 |

## 4. 화면 구성 및 검색·공유 구조

- `/` — 한·미·일 겹침 0% 품목 하이라이트, 품목·브랜드 검색, 1:1 즉시 대조기, 7개 품목 비교표
- `/category/[key]` — 한·미·일 상위 10위 나란히 보기, 출처 편향 막대, 인용 도메인(파비콘+대표 URL), AI 서비스별 매트릭스, 실제 질문 목록
- `/vs/[key]/[slugA]/[slugB]` — 두 제품 1:1 대조표, AI 서비스별 격차, 12주 순위 추이, 실가격 바로가기(네이버 쇼핑·다나와·쿠팡·Amazon US/JP), 체크리스트·메모
- `/brand/[slug]` — 브랜드별 3개국 위치, AI 서비스별 언급 막대, 공식 웹사이트 `robots.txt`/`sitemap`/`llms.txt` 공개 현황
- `/question/[slug]` — 실제 질문 검색량 시그널과 AI별 답변 발췌 및 인용 출처 링크
- `/robots.txt`, `/sitemap.xml` — 전 경로 SSR HTML 제공 및 자동 사이트맵 생성
- `/*/opengraph-image` — 홈·품목·비교·브랜드·질문별 동적 한국어 OG 카드 이미지(`1200×630`)

| 모바일 홈 (`390×844`) | 두 제품 1:1 대조표 (`1440×900`) | 모바일 품목 상세 (`390×844`) |
| :---: | :---: | :---: |
| ![모바일 홈](docs/screenshots/mobile-home.png) | ![데스크톱 1:1 비교](docs/screenshots/desktop-vs.png) | ![모바일 품목 상세](docs/screenshots/mobile-category.png) |

## 5. 로컬 실행 방법

```bash
# 1. 의존성 설치
npm install

# 2. 개발 서버 실행 (API 키 없이 검증 스냅샷 data/beforebuy-snapshot.json으로 즉시 동작)
npm run dev

# 3. 타입 검사 & 프로덕션 빌드
npx tsc --noEmit && npm run build
npm run start
```

### 스냅샷 갱신 (GenRank API 키 필요)

한국 인덱스는 매주 일요일(KST) 갱신됩니다. 새 측정 주가 `completed`로 전환되면 아래 스크립트로 스냅샷을 갱신할 수 있습니다. 요청 간 2.2초 간격 제한과 `429 Retry-After` 자동 재시도가 내장되어 있습니다.

```bash
GENRANK_API_KEY="grk_..." bun run scripts/sync-beforebuy-snapshot.ts
```

배포 환경에서도 API 키를 서버 환경변수나 클라이언트에 하드코딩하지 않습니다. 추가 카테고리·브랜드를 실시간 검색하고 싶은 사용자는 화면 상단 **`실시간 조회 키`** 버튼으로 본인 키(`grk_...`)를 브라우저에만 저장해 서버 프록시를 통해 조회할 수 있습니다.

## 6. 캐싱 및 예외 처리 원칙

- **정적 스냅샷 + 인메모리 TTL 캐시:** 기본 7개 대표 품목은 `data/beforebuy-snapshot.json`에서 즉시 렌더링해 GenRank API 호출량과 응답 지연을 줄입니다. 실시간 확장 조회는 10분 TTL, `/runs` 신선도 확인은 5분 TTL로 캐싱합니다.
- **빈 결과·지연·오류 대응:** 검색 결과가 없을 때 안내와 실시간 키 연결 동선을 제공하고, 응답이 2.5초를 넘기면 지연 안내 문구를 띄우며, `429`/`401`/네트워크 오류 시 재시도 버튼을 포함한 경고 배너를 표시합니다.
- **출처 및 기준 시점 명시:** 모든 품목·비교·브랜드·질문 화면에 `GenRank.com` 해당 페이지 링크와 `week_start` 측정 주를 함께 표기합니다.

## 7. 기술 스택

- **Framework:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4
- **Typography:** Noto Serif KR (제목·에디토리얼 헤드라인), Noto Sans KR (본문·표·숫자)
- **Icons:** Lucide React
- **Dynamic OG:** `next/og` (`ImageResponse`) + Google Fonts `Noto Sans KR` 동적 서브셋
- **Deployment:** Google Cloud Run (`asia-south1`)
- **Attribution:** `출처: GenRank.com`
