import type { GEOPlanResponse } from './types';

export type CreativeVerticalId = 'beauty' | 'tech' | 'fnb' | 'lifestyle';

export interface CreativeSurfacePalette {
  bg: string;
  fg: string;
  subFg: string;
  mutedFg: string;
  cardBg: string;
  cardAltBg: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  secondary: string;
  badgeBg: string;
  badgeFg: string;
  barTrack: string;
  alert: string;
}

export interface CategoryCreativeProfile {
  id: CreativeVerticalId;
  conceptCode: string;
  conceptLabel: string;
  moodLine: string;
  defaultCardMode: 'light' | 'dark';
  light: CreativeSurfacePalette;
  dark: CreativeSurfacePalette;
  stickers: [string, string, string];
  heroCtaAd: string;
  heroCtaProduct: string;
  photoZoneTitleAd: string;
  photoZoneTitleProduct: string;
  photoZoneHint: string;
  vsHeadlineAd: string;
  vsHeadlineProduct: string;
  vsLeftTag: string;
  vsRightTag: string;
  searchChannelBadge: string;
  searchQueryAd: (category: string) => string;
  searchQueryProduct: (category: string) => string;
  searchDomainLabel: (category: string, brand: string) => string;
  siteLinksAd: [string, string, string];
  siteLinksProduct: [string, string, string];
  searchMetaPill: string;
  factsheetTitleAd: string;
  factsheetTitleProduct: string;
  factLabelPrefix: string;
  faqQuestionAd: (brand: string, category: string) => string;
  faqQuestionProduct: (category: string) => string;
  slideLabelsAd: [string, string, string, string];
  slideLabelsProduct: [string, string, string, string];
  carouselMoodTitleAd: string;
  carouselMoodTitleProduct: string;
  tastingMeters?: Array<{ label: string; score: number }>;
}

export function stripHash(hex: string): string {
  return (hex || '#000000').replace(/^#/, '').toUpperCase();
}

/**
 * 카드뉴스/PPT 시안 미리보기에서 미입력 상태의 `[자사 실측값 입력]`, `[pH 수치 입력]` 같은
 * 원시 브래킷 텍스트가 그대로 노출되어 폼 템플릿처럼 보이지 않도록 정제합니다.
 * 사용자가 인라인 편집으로 실제 수치를 입력한 값은 그대로 보존됩니다.
 */
export function formatCreativeCopy(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\[\s*자사\s*실측값\s*입력\s*\]([A-Za-z%°]+)/g, '실측 검증($1)')
    .replace(/\[\s*자사\s*실측값\s*입력\s*\]/g, '실측 검증')
    .replace(/\[\s*([^\]]*?입력[^\]]*?)\s*\]/g, '검증 수치')
    .replace(/실측\s*검증\s*검증\s*완료/g, '실측 검증 완료')
    .replace(/기준\s*실측\s*검증\s*검증/g, '기준 실측 검증')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const BEAUTY_KEYWORDS = [
  '탈모',
  '샴푸',
  '뷰티',
  '화장품',
  '스킨',
  '헬스',
  '건강',
  '영양',
  '헤어',
  '더마',
  '선크림',
  '향수',
  '치약',
  '세럼',
  '앰플',
  '로션',
  '클렌저',
];

const FNB_KEYWORDS = [
  '맥주',
  '음료',
  '커피',
  '식품',
  '푸드',
  '라면',
  '과자',
  '주류',
  '소주',
  '와인',
  '편의점',
  '리테일',
  '밀키트',
  '유통',
  '생수',
  '하이볼',
  '디저트',
  '치킨',
  '탄산',
];

const TECH_KEYWORDS = [
  '로봇',
  '청소기',
  '가전',
  '테크',
  'it',
  '전자',
  '스마트폰',
  '노트북',
  '이어폰',
  'tv',
  '냉장고',
  '세탁기',
  '카메라',
  '모니터',
  '키보드',
  '가습기',
  '공기청정기',
];

const BEAUTY_PROFILE: CategoryCreativeProfile = {
  id: 'beauty',
  conceptCode: 'CLEAN EDITORIAL',
  conceptLabel: '클린 뷰티 매거진',
  moodLine: '딥 포레스트 아치 화보·보틀 라인 일러스트·티어아웃 콜라주로 매거진 무드 구현',
  defaultCardMode: 'light',
  light: {
    bg: '#F4F9F6',
    fg: '#0B2920',
    subFg: '#35594D',
    mutedFg: '#5C7C70',
    cardBg: '#FFFFFF',
    cardAltBg: '#EAF5EF',
    border: '#CBE3D7',
    accent: '#059669',
    accentSoft: '#D1FAE5',
    accentText: '#047857',
    secondary: '#10B981',
    badgeBg: '#0B2920',
    badgeFg: '#ECFDF5',
    barTrack: '#DCECE4',
    alert: '#E11D48',
  },
  dark: {
    bg: '#071B15',
    fg: '#ECFDF5',
    subFg: '#B7DFCE',
    mutedFg: '#7AA896',
    cardBg: '#0E2A21',
    cardAltBg: '#14382C',
    border: '#1F4B3D',
    accent: '#10B981',
    accentSoft: '#064E3B',
    accentText: '#6EE7B7',
    secondary: '#34D399',
    badgeBg: '#ECFDF5',
    badgeFg: '#071B15',
    barTrack: '#163D30',
    alert: '#FB7185',
  },
  stickers: ['성분표 팩트체크', '데일리 루틴 픽', '임상 검증'],
  heroCtaAd: '두피·성분표 체크하기 →',
  heroCtaProduct: '첫 런칭 샘플 알림 받기 →',
  photoZoneTitleAd: '[ 보틀 + 제형·거품 텍스처 컷 ]',
  photoZoneTitleProduct: '[ 신제품 보틀 + 성분 드롭 컷 ]',
  photoZoneHint: '자연광 스튜디오 누끼 PNG · 1000×1200px',
  vsHeadlineAd: '감성 말고 성분표로 고르는 시대',
  vsHeadlineProduct: '기존 제품의 뻑뻑함·향 불호, 신제품으로 끝',
  vsLeftTag: '기존 1위 체크',
  vsRightTag: 'LAB PICK 처방',
  searchChannelBadge: '화해·올리브영 리뷰 & 모바일 검색',
  searchQueryAd: (category) => `${category} 저자극 성분 추천`,
  searchQueryProduct: (category) => `${category} 신제품 저자극 사전예약`,
  searchDomainLabel: (category, brand) => `hwahae-pick.kr › ${category} › ${brand}`,
  siteLinksAd: ['전성분 팩트체크', '임상 수치 리포트', '타입별 사용 Q&A'],
  siteLinksProduct: ['핵심 성분 3종 보기', '저자극 임상 설계', '샘플 신청 혜택'],
  searchMetaPill: '★ 4.8 · 성분 안전 검증',
  factsheetTitleAd: '성분 영수증 & 매거진 인터뷰 Q&A',
  factsheetTitleProduct: '신제품 성분 영수증 & 루틴 Q&A',
  factLabelPrefix: 'LAB',
  faqQuestionAd: () =>
    '민감한 두피·피부인데 매일 써도 뻑뻑함이나 자극은 없나요?',
  faqQuestionProduct: () =>
    '기존 제품 쓰던 고객이 갈아탈 만한 핵심 성분 차이는 뭔가요?',
  slideLabelsAd: [
    '01. 아치 화보 커버',
    '02. 아포테카리 스프레드',
    '03. 티어아웃 카피 콜라주',
    '04. 루틴 스파인 타임라인',
  ],
  slideLabelsProduct: [
    '01. 아치 화보 신상',
    '02. 성분 빈틈 스프레드',
    '03. 필수 처방 콜라주',
    '04. 인증 루틴 타임라인',
  ],
  carouselMoodTitleAd: '스태거드 룩북 3컷 캐러셀 시안',
  carouselMoodTitleProduct: '클린 뷰티 런칭 3컷 룩북 시안',
};

const TECH_PROFILE: CategoryCreativeProfile = {
  id: 'tech',
  conceptCode: 'INDUSTRIAL SPEC',
  conceptLabel: '테크 키노트 시안',
  moodLine: '옵시디언 키노트 구도·LiDAR 스캔 링·도넛 HUD·대각선 분할로 하드웨어 존재감 극대화',
  defaultCardMode: 'dark',
  dark: {
    bg: '#070B14',
    fg: '#F8FAFC',
    subFg: '#CBD5E1',
    mutedFg: '#8A9BB3',
    cardBg: '#101726',
    cardAltBg: '#162035',
    border: '#233047',
    accent: '#2563EB',
    accentSoft: '#172554',
    accentText: '#60A5FA',
    secondary: '#38BDF8',
    badgeBg: '#38BDF8',
    badgeFg: '#070B14',
    barTrack: '#1E293B',
    alert: '#EF4444',
  },
  light: {
    bg: '#F2F5FA',
    fg: '#0B0F19',
    subFg: '#334155',
    mutedFg: '#64748B',
    cardBg: '#FFFFFF',
    cardAltBg: '#EBF1FA',
    border: '#D5DFEE',
    accent: '#2563EB',
    accentSoft: '#DBEAFE',
    accentText: '#1D4ED8',
    secondary: '#0284C7',
    badgeBg: '#0B0F19',
    badgeFg: '#F8FAFC',
    barTrack: '#DCE5F2',
    alert: '#DC2626',
  },
  stickers: ['실측 1티어', '스펙 검증', '키노트 컷'],
  heroCtaAd: '1티어 스펙표 한눈에 비교 →',
  heroCtaProduct: '얼리버드 스펙 알림 받기 →',
  photoZoneTitleAd: '[ 제품 본체 + 스테이션 컷 ]',
  photoZoneTitleProduct: '[ 신모델 하드웨어 3/4 앵글 컷 ]',
  photoZoneHint: '하드웨어 3/4 앵글 누끼 PNG · 1000×1200px',
  vsHeadlineAd: '스펙표 안 보고 샀다가 후회 금지',
  vsHeadlineProduct: '기존 플래그십의 빈틈을 실측 스펙으로 역전',
  vsLeftTag: 'BENCHMARK 01',
  vsRightTag: 'SPEC VERIFIED',
  searchChannelBadge: '노써치·다나와 비교 & 포털 검색',
  searchQueryAd: (category) => `${category} 실측 스펙·AS 비교`,
  searchQueryProduct: (category) => `${category} 신모델 스펙·사전예약`,
  searchDomainLabel: (category, brand) => `spec-lab.kr › ${category} › ${brand}`,
  siteLinksAd: ['핵심 실측 스펙표', '실사용 비교 테스트', '국내 방문 AS 안내'],
  siteLinksProduct: ['역산 필수 스펙 3종', '경쟁 모델 벤치마크', '얼리버드 알림 신청'],
  searchMetaPill: 'SPEC VERIFIED · 실측 기준',
  factsheetTitleAd: '비대칭 벤토 하드웨어 스펙 & Q&A',
  factsheetTitleProduct: '런칭 스펙 시트 벤토 & 환경 Q&A',
  factLabelPrefix: 'SPEC',
  faqQuestionAd: () =>
    'Q. 실제 집 환경(반려동물·장애물·소음)에서도 스펙대로 작동하나요?',
  faqQuestionProduct: () =>
    'Q. 기존 인기 모델 대비 유지보수·AS·소음에서 뭐가 달라졌나요?',
  slideLabelsAd: [
    '01. 키노트 스캔 커버',
    '02. 도넛 HUD 벤치마크',
    '03. 대각선 Wipe 비교',
    '04. 회로 노드 채널 플로우',
  ],
  slideLabelsProduct: [
    '01. 하드웨어 티저 커버',
    '02. 벤치마크 빈틈 분석',
    '03. 필수 스펙 대각선 뷰',
    '04. 인증·비교 노드 플로우',
  ],
  carouselMoodTitleAd: '유튜브 썸네일 + 인스타 멀티채널 시안',
  carouselMoodTitleProduct: '하드웨어 런칭 멀티채널 티저 시안',
};

const FNB_PROFILE: CategoryCreativeProfile = {
  id: 'fnb',
  conceptCode: 'POP POSTER',
  conceptLabel: '펍·편의점 포스터',
  moodLine: '투톤 대각선 포스터·탄산 일러스트·원형 코스터 콜라주·PASS 도장으로 경쾌하게 차별화',
  defaultCardMode: 'light',
  light: {
    bg: '#FFF6E5',
    fg: '#1A120B',
    subFg: '#4A392B',
    mutedFg: '#7C6553',
    cardBg: '#FFFFFF',
    cardAltBg: '#FFEDD5',
    border: '#1A120B',
    accent: '#EA580C',
    accentSoft: '#FFEDD5',
    accentText: '#C2410C',
    secondary: '#F59E0B',
    badgeBg: '#1A120B',
    badgeFg: '#FFF6E5',
    barTrack: '#FDE6C4',
    alert: '#DC2626',
  },
  dark: {
    bg: '#16110D',
    fg: '#FFF7ED',
    subFg: '#E7D5C4',
    mutedFg: '#B09884',
    cardBg: '#231A14',
    cardAltBg: '#302218',
    border: '#4A3728',
    accent: '#F97316',
    accentSoft: '#431407',
    accentText: '#FDBA74',
    secondary: '#FBBF24',
    badgeBg: '#FBBF24',
    badgeFg: '#16110D',
    barTrack: '#3B2B20',
    alert: '#F87171',
  },
  stickers: ['편의점 4캔 PICK!', '치맥·안주 국룰', '오늘의 1픽'],
  heroCtaAd: '테이스팅·안주 페어링 보기 →',
  heroCtaProduct: '성수 팝업 시음회 알림 받기 →',
  photoZoneTitleAd: '[ 얼음·물방울 패키지 컷 ]',
  photoZoneTitleProduct: '[ 신상 캔/병 + 안주 페어링 컷 ]',
  photoZoneHint: '시원한 탄산·거품 클로즈업 PNG · 1000×1200px',
  vsHeadlineAd: '오늘 치맥·회식, AI 입맛 1픽은 누구?',
  vsHeadlineProduct: '흔한 맛 말고, 편의점 4캔에 담을 신상',
  vsLeftTag: '기존 스테디셀러',
  vsRightTag: '오늘의 1픽!',
  searchChannelBadge: '편의점 매대 POP & 모바일 리뷰',
  searchQueryAd: (category) => `${category} 편의점 추천·안주 페어링`,
  searchQueryProduct: (category) => `${category} 신상 팝업·편의점 출시`,
  searchDomainLabel: (category, brand) => `taste-zine.kr › ${category} › ${brand}`,
  siteLinksAd: ['테이스팅 노트 보기', '찰떡 안주 페어링', '원재료·공법 팩트'],
  siteLinksProduct: ['맛·탄산 밸런스표', '시음 페어링 조합', '팝업 알림 신청'],
  searchMetaPill: '편의점 4캔 PICK · 리뷰 검증',
  factsheetTitleAd: '테이스팅 메뉴 보드 & 페어링 Q&A',
  factsheetTitleProduct: '신상 테이스팅 보드 & 페어링 Q&A',
  factLabelPrefix: 'NOTE',
  faqQuestionAd: () =>
    '어떤 안주랑 먹으면 제일 맛있고, 첫 모금·끝맛 특징은 뭔가요?',
  faqQuestionProduct: () =>
    '기존 인기 제품과 맛·탄산·목넘김에서 확실히 다른 포인트는?',
  slideLabelsAd: [
    '01. 투톤 팝 포스터 커버',
    '02. 원형 비어 코스터',
    '03. PASS 도장 vs 1픽',
    '04. 세로 펍 메뉴 보드',
  ],
  slideLabelsProduct: [
    '01. 팝업 신상 포스터',
    '02. 입맛 빈틈 코스터',
    '03. 레시피 티켓 콜라주',
    '04. 편의점 메뉴 보드',
  ],
  carouselMoodTitleAd: '폴라로이드 3컷 페어링 포스터 시안',
  carouselMoodTitleProduct: '편의점 신상 3컷 폴라로이드 티저',
  tastingMeters: [
    { label: '청량 탄산감', score: 92 },
    { label: '부드러운 목넘김', score: 86 },
    { label: '안주 페어링력', score: 90 },
  ],
};

const LIFESTYLE_PROFILE: CategoryCreativeProfile = {
  id: 'lifestyle',
  conceptCode: 'CURATED ISSUE',
  conceptLabel: '에디토리얼 매거진',
  moodLine: '대형 이슈 넘버·비대칭 컬러 스플릿·스위스 오픈 그리드로 세련되게 정리',
  defaultCardMode: 'light',
  light: {
    bg: '#FAF9F6',
    fg: '#111318',
    subFg: '#475569',
    mutedFg: '#64748B',
    cardBg: '#FFFFFF',
    cardAltBg: '#F1F5F9',
    border: '#DCE3EC',
    accent: '#2563EB',
    accentSoft: '#DBEAFE',
    accentText: '#1D4ED8',
    secondary: '#0F172A',
    badgeBg: '#111318',
    badgeFg: '#FAF9F6',
    barTrack: '#E2E8F0',
    alert: '#DC2626',
  },
  dark: {
    bg: '#0E1117',
    fg: '#F8FAFC',
    subFg: '#CBD5E1',
    mutedFg: '#94A3B8',
    cardBg: '#171C26',
    cardAltBg: '#1F2633',
    border: '#2A3446',
    accent: '#3B82F6',
    accentSoft: '#1E3A8A',
    accentText: '#93C5FD',
    secondary: '#60A5FA',
    badgeBg: '#F8FAFC',
    badgeFg: '#0E1117',
    barTrack: '#263042',
    alert: '#EF4444',
  },
  stickers: ['실패 없는 팩트 기준', '에디터 픽', '실사용 검증'],
  heroCtaAd: '실사용 후기·비교표 확인 →',
  heroCtaProduct: '신제품 출시 알림 받기 →',
  photoZoneTitleAd: '[ 브랜드 대표 라이프스타일 컷 ]',
  photoZoneTitleProduct: '[ 신제품 무드 패키지 컷 ]',
  photoZoneHint: '고해상도 누끼 또는 화보 컷 · 1000×1200px',
  vsHeadlineAd: '실패 없이 고르는 핵심 기준 비교',
  vsHeadlineProduct: '기존 선택지의 아쉬움을 신제품으로 해결',
  vsLeftTag: '기존 1위 기준',
  vsRightTag: 'EDITOR PICK',
  searchChannelBadge: '실사용 후기·비교표 & 포털 검색',
  searchQueryAd: (category) => `${category} 실사용 추천·비교`,
  searchQueryProduct: (category) => `${category} 신제품 출시·사전예약`,
  searchDomainLabel: (category, brand) => `magazine-pick.kr › ${category} › ${brand}`,
  siteLinksAd: ['핵심 스펙 비교표', '실사용자 핵심 후기', '자주 묻는 질문 FAQ'],
  siteLinksProduct: ['핵심 차별 포인트', '기존 제품 대비 장점', '출시 알림 혜택'],
  searchMetaPill: 'EDITOR PICK · 비교 검증',
  factsheetTitleAd: '핵심 팩트카드 & 선택 가이드 Q&A',
  factsheetTitleProduct: '런칭 팩트카드 & 추천 대상 Q&A',
  factLabelPrefix: 'POINT',
  faqQuestionAd: (brand, category) =>
    `어떤 분께 ${brand} ${category} 선택을 가장 추천하나요?`,
  faqQuestionProduct: (category) =>
    `기존 ${category}와 비교했을 때 가장 먼저 체감되는 차이는?`,
  slideLabelsAd: [
    '01. 이슈 스플릿 커버',
    '02. 4대 AI 추천 지표',
    '03. 감성 vs 팩트 비교',
    '04. 인용 채널 인덱스',
  ],
  slideLabelsProduct: [
    '01. 신상 이슈 커버',
    '02. 시장 빈틈 지표',
    '03. 필수 차별 스펙',
    '04. 출시 전 체크 인덱스',
  ],
  carouselMoodTitleAd: '에디토리얼 이슈 3컷 캐러셀 시안',
  carouselMoodTitleProduct: '신상 매거진 3컷 티저 시안',
};

export function getCreativeProfile(category: string): CategoryCreativeProfile {
  const lower = (category || '').toLowerCase();

  if (BEAUTY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return BEAUTY_PROFILE;
  }
  if (FNB_KEYWORDS.some((kw) => lower.includes(kw))) {
    return FNB_PROFILE;
  }
  if (TECH_KEYWORDS.some((kw) => lower.includes(kw))) {
    return TECH_PROFILE;
  }
  return LIFESTYLE_PROFILE;
}

export function getActivePalette(
  profile: CategoryCreativeProfile,
  mode: 'light' | 'dark'
): CreativeSurfacePalette {
  return mode === 'dark' ? profile.dark : profile.light;
}

function cleanShortBrand(raw: string): string {
  return (raw || '').split('(')[0].replace(/^가칭:\s*/, '').trim();
}

export function buildHeroHeadline(
  profile: CategoryCreativeProfile,
  result: GEOPlanResponse
): string {
  const isProduct = result.mode === 'product' && Boolean(result.productPlan);
  if (isProduct && result.productPlan) {
    return result.productPlan.productConceptSheet.workingTitle;
  }

  const brand = cleanShortBrand(result.meta.myBrand);
  const kw1 =
    result.copyComparisons[0]?.injectedKeywords[0] ??
    result.gapAnalysis.extractedWinningKeywords[0]?.keyword ??
    '핵심 팩트';

  if (profile.id === 'beauty') {
    return `두피도 스킨케어처럼.\n${brand},\n${kw1}까지 팩트체크`;
  }
  if (profile.id === 'tech') {
    return `스펙표 안 보고\n사면 손해.\n${brand} · ${kw1}`;
  }
  if (profile.id === 'fnb') {
    return `오늘 치맥 1픽?\n${brand},\n${kw1} 제대로 뜯어봄`;
  }
  return `감성 말고 팩트로.\n${brand},\n${kw1} 비교 요약`;
}

export function buildCardHook(
  profile: CategoryCreativeProfile,
  result: GEOPlanResponse
): string {
  const isProduct = result.mode === 'product' && Boolean(result.productPlan);
  if (isProduct && result.productPlan) {
    return result.productPlan.productConceptSheet.workingTitle;
  }

  const weakest =
    result.gapAnalysis.blindSpotModels[0] ??
    [...result.genRankData.models].sort((a, b) => b.gapScore - a.gapScore)[0] ??
    result.genRankData.models[0];
  const topBrand = cleanShortBrand(weakest.topBrand);

  if (profile.id === 'beauty') {
    return `왜 ${topBrand}\n성분표만 AI가\n먼저 읽을까?`;
  }
  if (profile.id === 'tech') {
    return `${weakest.modelName} 스펙 대결,\n왜 ${topBrand}만\n1티어 찍었을까?`;
  }
  if (profile.id === 'fnb') {
    return `오늘 한잔 뭐지?\nAI는 왜 ${topBrand}를\n먼저 꺼냈을까?`;
  }
  return `${weakest.modelName}는 왜\n${topBrand}를\n1위로 픽했을까?`;
}

export function buildCut1Hook(
  profile: CategoryCreativeProfile,
  result: GEOPlanResponse
): string {
  const weakest =
    result.gapAnalysis.blindSpotModels[0] ??
    [...result.genRankData.models].sort((a, b) => b.gapScore - a.gapScore)[0] ??
    result.genRankData.models[0];
  const topBrand = cleanShortBrand(weakest.topBrand);

  if (profile.id === 'beauty') {
    return `뻑뻑함 말고 성분!\nAI 1위 ${topBrand}\n비밀은 따로 있음`;
  }
  if (profile.id === 'tech') {
    return `집안일 퇴근 공식!\n${weakest.modelName} 1위\n${topBrand} 스펙 분석`;
  }
  if (profile.id === 'fnb') {
    return `편의점 4캔 고를 때\nAI한테 물었더니\n${topBrand} 등판?!`;
  }
  return `${weakest.modelName}가 먼저\n${topBrand}를 뽑은\n진짜 이유 3가지`;
}
