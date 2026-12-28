import {
  type BrandResearchProfile,
  mixHex,
} from './brand-deck-types';
import {
  type CreativeVerticalId,
  formatCreativeCopy,
  getCreativeProfile,
} from './creative-presets';
import type { GEOPlanResponse } from './types';

export interface BrandIdentity {
  brandKey: 'laboh' | 'bespoke' | 'kelly' | 'custom';
  verticalId: CreativeVerticalId;
  displayBrand: string;
  wordmark: string;
  parentLockup: string;
  monogram: string;
  logoDataUri?: string;
  philosophyKo: string;
  philosophyEn: string;
  heritageBadge: string;
  brandPrimary: string;
  brandDeep: string;
  brandSurface: string;
  brandAccent: string;
  brandTint: string;
  adHeroHeadline: string;
  adHeroSub: string;
  adHeroChips: [string, string, string];
  adProofTitle: string;
  adProofBadge: string;
  adProofMetrics: Array<{ label: string; value: string; note: string }>;
  adStoryTitle: string;
  adStorySubtitle: string;
  adStoryPoints: Array<{ title: string; body: string }>;
  adRoutineTitle: string;
  adRoutineSteps: Array<{ step: string; title: string; detail: string }>;
  adCtaLabel: string;
  adChannelName: string;
  consumerCompareTitle: string;
  consumerPainPoints: [string, string, string];
  consumerSolutions: [string, string, string];
  consumerFaqQ: string;
  consumerFaqA: string;
  consumerSearchQuery: string;
  consumerSearchDomain: string;
  consumerSearchMeta: string;
  consumerSiteLinks: [string, string, string];
  slideLabelsAd: [string, string, string, string];
  slideLabelsProduct: [string, string, string, string];
  carouselTitle: string;
}

function cleanShortBrand(raw: string): string {
  return (raw || '')
    .split('(')[0]
    .replace(/^가칭:\s*/, '')
    .trim();
}

function deriveMonogram(brand: string): string {
  const ascii = brand.replace(/[^A-Za-z0-9]/g, '');
  if (ascii.length >= 2) return ascii.slice(0, 2).toUpperCase();
  if (ascii.length === 1) return ascii.toUpperCase();
  const compact = brand.replace(/\s+/g, '');
  return compact.slice(0, 2) || 'BR';
}

function ensureTuple3(items: string[], fallback: [string, string, string]): [string, string, string] {
  return [
    formatCreativeCopy(items[0] || fallback[0]),
    formatCreativeCopy(items[1] || fallback[1]),
    formatCreativeCopy(items[2] || fallback[2]),
  ];
}

export function resolveBrandIdentity(
  result: GEOPlanResponse,
  brandProfile?: BrandResearchProfile
): BrandIdentity {
  const isProduct = result.mode === 'product' && Boolean(result.productPlan);
  const productPlan = result.productPlan;
  const profile = getCreativeProfile(result.meta.category);
  const rawBrand = `${result.meta.myBrand || ''} ${result.meta.category || ''}`.toLowerCase();
  const shortBrand = cleanShortBrand(
    isProduct && productPlan ? productPlan.productConceptSheet.workingTitle : result.meta.myBrand
  );
  const primaryCopy = result.copyComparisons[0];
  const injected = (primaryCopy?.injectedKeywords ?? []).filter(Boolean);
  const winning = result.gapAnalysis.extractedWinningKeywords.map((k) => k.keyword).filter(Boolean);
  const baseChips = ensureTuple3(
    isProduct && productPlan
      ? productPlan.mustHaveSpecs.map((s) => s.spec)
      : injected.length >= 3
        ? injected
        : [...injected, ...winning],
    ['핵심 성분·스펙', '실측 검증 완료', '실사용 최적화']
  );

  // 1. LABO·H (탈모 샴푸)
  if (!isProduct && (rawBrand.includes('라보에이치') || rawBrand.includes('labo-h') || rawBrand.includes('laboh'))) {
    const editedCopy = primaryCopy?.geoOptimizedCopy ? formatCreativeCopy(primaryCopy.geoOptimizedCopy) : '';
    return {
      brandKey: 'laboh',
      verticalId: 'beauty',
      displayBrand: '라보에이치',
      wordmark: 'LABO·H',
      parentLockup: 'AMOREPACIFIC SCALP LAB',
      monogram: 'LH',
      philosophyKo: '두피도 피부니까, 스킨케어처럼',
      philosophyEn: 'SCALP SKINIFICATION',
      heritageBadge: '프로바이오틱스 두피 장벽 케어',
      brandPrimary: '#0F5132',
      brandDeep: '#082E1E',
      brandSurface: '#F3F9F5',
      brandAccent: '#198754',
      brandTint: '#D1FAE5',
      adHeroHeadline: '두피도 피부니까,\n스킨케어처럼.',
      adHeroSub:
        editedCopy && !editedCopy.includes('공식 등록명 확인')
          ? editedCopy
          : '식약처 보고 기능성 3종 성분과 pH 5.5 약산성 처방으로 민감한 두피 장벽까지 매일 부드럽게 케어하세요.',
      adHeroChips: ['식약처 보고 3종 성분', 'pH 5.5 약산성 처방', '임상 검증 완료'],
      adProofTitle: '임상과 전성분으로 증명하는\n두피 장벽 케어 기준',
      adProofBadge: 'SCALP LAB DATA',
      adProofMetrics: [
        { label: '기능성 보고', value: '3종 성분', note: '살리실릭애씨드·덱스판테놀·나이아신아마이드' },
        { label: '두피 밸런스', value: 'pH 5.5', note: '매일 감아도 편안한 약산성 저자극' },
        { label: '인체적용시험', value: '탈락 수 개선', note: '실측 검증된 모발 빠짐 완화 설계' },
        { label: '피지·각질 케어', value: '유분 밸런스', note: '지성·민감성 두피 맞춤 세정력' },
      ],
      adStoryTitle: '뻑뻑함은 덜어내고,\n두피 본연의 힘을 채우다',
      adStorySubtitle: '아모레퍼시픽 두피 연구소의 프로바이오틱스 철학',
      adStoryPoints: [
        { title: '흔한 탈모 샴푸의 아쉬움', body: '강한 세정력 때문에 감은 뒤 뻣뻣하거나 예민한 두피가 따가웠던 경험, 이제 바꿀 때입니다.' },
        { title: '두피 장벽 강화 포뮬러', body: '녹차 유래 프로바이오틱스와 식약처 보고 3종 성분을 담아 모근부터 건강하게 세워줍니다.' },
        { title: '산뜻하게 마무리되는 사용감', body: '풍성하고 조밀한 약산성 거품으로 잔여감 없이 개운하고 정수리 볼륨까지 자연스럽게 살립니다.' },
      ],
      adRoutineTitle: '매일 샤워할 때 달라지는\n3-Step 두피 스킨케어 루틴',
      adRoutineSteps: [
        { step: 'STEP 01', title: '미온수로 두피 충분히 적시기', detail: '노폐물을 부드럽게 불려 약산성 거품이 모공 사이까지 닿도록 준비합니다.' },
        { step: 'STEP 02', title: '지문으로 1분 두피 마사지', detail: '식약처 보고 3종 성분이 흡수되도록 정수리·헤어라인을 가볍게 롤링합니다.' },
        { step: 'STEP 03', title: '깨끗하게 헹구고 찬바람 건조', detail: '피지·각질은 비우고 두피 장벽은 편안하게 지키는 데일리 케어를 완성하세요.' },
      ],
      adCtaLabel: '올리브영·공식몰에서 성분 확인하기 →',
      adChannelName: '올리브영 · 화해 · 공식 스토어',
      consumerCompareTitle: '매일 쓰는 탈모 샴푸, 이제 3가지로 고르세요',
      consumerPainPoints: [
        '세정 후 모발이 뻑뻑하고 엉켜 손질이 불편함',
        '강한 멘톨·향료로 민감한 두피에 자극이 느껴짐',
        '근거 수치 없이 막연한 풍성함만 강조하는 제품',
      ],
      consumerSolutions: [
        'pH 5.5 약산성 처방으로 매일 써도 산뜻하고 부드러운 마무리',
        '식약처 기능성 보고 3종 성분 공식 표기 투명 공개',
        '인체적용시험 기반 모발 탈락 수·피지·각질 개선 확인',
      ],
      consumerFaqQ: '민감하거나 지성인 두피에도 매일 사용할 수 있나요?',
      consumerFaqA:
        '네. pH 5.5 약산성 저자극 처방과 식약처 탈모 증상 완화 기능성 보고 3종 성분(살리실릭애씨드·덱스판테놀·나이아신아마이드)을 담아 매일 부담 없이 두피 장벽과 피지·각질을 함께 관리할 수 있습니다.',
      consumerSearchQuery: '라보에이치 두피강화 탈모샴푸 전성분',
      consumerSearchDomain: 'laboh.co.kr › scalp-care › probiotics',
      consumerSearchMeta: '★ 4.8 · 화해·올리브영 리뷰 상위',
      consumerSiteLinks: ['전성분 투명 공개', '인체적용시험 리포트', '두피 타입별 루틴'],
      slideLabelsAd: [
        '01. 브랜드 철학 커버',
        '02. 임상·성분 증명',
        '03. 두피 장벽 스토리',
        '04. 데일리 루틴 & CTA',
      ],
      slideLabelsProduct: [
        '01. 런칭 티저 커버',
        '02. 기존 불편 해결',
        '03. 핵심 성분 3종',
        '04. 사전예약 & 혜택',
      ],
      carouselTitle: '라보에이치 두피 스킨케어 3컷 캠페인 시안',
    };
  }

  // 2. SAMSUNG BESPOKE AI (로봇청소기)
  if (!isProduct && (rawBrand.includes('비스포크') || rawBrand.includes('삼성') || rawBrand.includes('bespoke'))) {
    return {
      brandKey: 'bespoke',
      verticalId: 'tech',
      displayBrand: '삼성 비스포크 AI 스팀',
      wordmark: 'BESPOKE AI',
      parentLockup: 'SAMSUNG',
      monogram: 'AI',
      philosophyKo: '청소를 넘어, 집의 위생을 설계하다',
      philosophyEn: 'CARE FOR YOUR HOME',
      heritageBadge: '고온 스팀 살균 × Samsung Knox',
      brandPrimary: '#1428A0',
      brandDeep: '#080D1A',
      brandSurface: '#F2F5FA',
      brandAccent: '#2563EB',
      brandTint: '#DBEAFE',
      adHeroHeadline: '물걸레 냄새까지,\n고온 스팀으로 끝.',
      adHeroSub:
        '먼지 흡입부터 100°C 스팀 살균·열풍 건조, AI 3D 장애물 회피, Samsung Knox 보안과 전국 방문 AS까지 한 대에 담았습니다.',
      adHeroChips: ['고온 스팀·열풍 건조', 'AI 3D 장애물 회피', 'Knox 보안 · 직영 AS'],
      adProofTitle: '한국 집 환경에서 검증된\n올인원 위생 스펙 4가지',
      adProofBadge: 'BESPOKE ENGINEERING',
      adProofMetrics: [
        { label: '스팀 위생 케어', value: '99.9% 살균', note: '물걸레 냄새 걱정 없는 고온 스팀 세척' },
        { label: '올인원 건조 도크', value: '열풍 건조', note: '세척 후 눅눅함·곰팡이 원천 차단' },
        { label: 'AI 공간 인식', value: '3D 회피', note: '전선·반려동물 배설물·문턱 스마트 인식' },
        { label: '보안 & 사후관리', value: 'Knox · 방문AS', note: '카메라 보안 인증 및 전국 직영 서비스' },
      ],
      adStoryTitle: '집안일 퇴근,\n안심할 수 있는 기술의 차이',
      adStorySubtitle: '하드웨어 성능부터 보안·AS까지 삼성의 기준',
      adStoryPoints: [
        { title: '돌려도 남던 물걸레 냄새 해결', body: '물기만 짜던 방식이 아니라 고온 스팀으로 살균하고 열풍으로 바싹 말려 쾌적함을 유지합니다.' },
        { title: '작은 장애물까지 스스로 인식', body: 'AI 사물 인식 센서로 케이블·양말·반려동물 흔적까지 피해 멈춤 없는 청소를 완성합니다.' },
        { title: '집 안 카메라도 철저한 보안', body: 'Samsung Knox 보안 인증으로 프라이버시를 지키고, 문제 발생 시 전국 직영 AS로 빠르게 케어합니다.' },
      ],
      adRoutineTitle: '버튼 하나로 끝나는\n3단계 올인원 자동 케어',
      adRoutineSteps: [
        { step: 'STEP 01', title: 'AI 맵핑 & 모서리 밀착 흡입', detail: '가구 배치와 바닥 재질을 자동 파악해 벽면·모서리 먼지까지 꼼꼼하게 흡입합니다.' },
        { step: 'STEP 02', title: '고온 물걸레 & 스팀 살균', detail: '찌든 오염은 닦아내고 청소가 끝나면 스테이션에서 물걸레를 고온 스팀으로 살균합니다.' },
        { step: 'STEP 03', title: '열풍 건조 & 자동 먼지 비움', detail: '손 대지 않고 냄새 걱정 없이 다음 청소까지 항상 보송하고 위생적인 상태를 유지합니다.' },
      ],
      adCtaLabel: '삼성닷컴에서 올인원 스펙 보기 →',
      adChannelName: '삼성닷컴 · 노써치 · 다나와',
      consumerCompareTitle: '올인원 로봇청소기, 이제 3가지로 고르세요',
      consumerPainPoints: [
        '청소 후 물걸레에서 올라오는 꿉꿉한 냄새와 세균 걱정',
        '전선·양말·반려동물 흔적에 걸려 자주 멈추는 불편함',
        '홈 카메라 보안 불안과 해외 직구 제품의 긴 AS 대기',
      ],
      consumerSolutions: [
        '고온 스팀 살균 + 열풍 건조 올인원 도크로 매일 새 걸레처럼 관리',
        'AI 3D 장애물 인식과 모서리 밀착 주행으로 손이 안 가는 자동화',
        'Samsung Knox 보안 인증 & 전국 삼성 직영 방문 AS 안심 케어',
      ],
      consumerFaqQ: '반려동물이나 아이가 있는 집에서도 위생적이고 안전하게 쓸 수 있나요?',
      consumerFaqA:
        '네. 고온 스팀 살균과 열풍 건조로 물걸레 냄새와 세균을 관리하고, AI 장애물 회피 센서와 Samsung Knox 보안 인증, 전국 직영 방문 AS까지 갖춰 가족 모두가 안심하고 사용할 수 있습니다.',
      consumerSearchQuery: '삼성 비스포크 AI 스팀 로봇청소기 스펙',
      consumerSearchDomain: 'samsung.com/sec › bespoke-ai-steam',
      consumerSearchMeta: 'SPEC VERIFIED · Knox 보안 인증',
      consumerSiteLinks: ['올인원 스펙 상세', '스팀 살균·건조 원리', '직영 방문 AS 안내'],
      slideLabelsAd: [
        '01. 브랜드 철학 커버',
        '02. 올인원 스펙 HUD',
        '03. 위생·보안 솔루션',
        '04. 자동 케어 플로우',
      ],
      slideLabelsProduct: [
        '01. 런칭 티저 커버',
        '02. 핵심 스펙 공개',
        '03. 기존 불편 해결',
        '04. 사전예약 & 혜택',
      ],
      carouselTitle: '삼성 비스포크 AI 스팀 멀티채널 캠페인 시안',
    };
  }

  // 3. Kelly (국산 맥주)
  if (!isProduct && (rawBrand.includes('켈리') || rawBrand.includes('kelly'))) {
    return {
      brandKey: 'kelly',
      verticalId: 'fnb',
      displayBrand: '켈리(Kelly)',
      wordmark: 'Kelly',
      parentLockup: 'DOUBLE IMPACT LAGER · 100% DENMARK MALT',
      monogram: 'K',
      philosophyKo: '입에 닿을 땐 부드럽게, 목을 넘길 땐 강렬하게',
      philosophyEn: 'DOUBLE IMPACT',
      heritageBadge: '100% 덴마크 프리미엄 맥아',
      brandPrimary: '#D97706',
      brandDeep: '#1A120B',
      brandSurface: '#FFF7E6',
      brandAccent: '#EA580C',
      brandTint: '#FFEDD5',
      adHeroHeadline: '첫 모금은 부드럽게,\n끝맛은 강렬하게.',
      adHeroSub:
        '덴마크 프리미엄 맥아 100%와 7°C → -1.5°C 더블 숙성 공법이 만든 반전 라거. 오늘 치킨·삼겹살 옆에 켈리 한 잔.',
      adHeroChips: ['덴마크 맥아 100%', '더블 숙성 공법', '치킨·삼겹살 페어링'],
      adProofTitle: '반전 라거 Kelly를 완성하는\n4가지 테이스팅 포인트',
      adProofBadge: 'DOUBLE IMPACT',
      adProofMetrics: [
        { label: '원재료', value: '덴마크 100%', note: '북유럽 해풍 맞고 자란 프리미엄 맥아' },
        { label: '더블 숙성', value: '7°C → -1.5°C', note: '부드러운 첫맛과 강렬한 탄산의 공법' },
        { label: '목넘김', value: '반전 밸런스', note: '입에선 크리미하게, 끝은 깔끔하게' },
        { label: '베스트 페어링', value: '치맥·삼겹살', note: '기름진 안주와 찰떡인 시원한 피니시' },
      ],
      adStoryTitle: '한 병에 담긴 두 가지 매력,\n반전 라거의 공식',
      adStorySubtitle: '덴마크 맥아의 고소함과 -1.5°C의 짜릿한 탄산감',
      adStoryPoints: [
        { title: '첫 모금의 부드러움', body: '100% 덴마크 프리미엄 맥아를 7°C에서 1차 숙성해 목에 걸림 없이 부드럽게 감깁니다.' },
        { title: '넘길 때 터지는 강렬함', body: '-1.5°C 저온 2차 숙성으로 짜릿한 탄산감과 깔끔하게 끊어지는 피니시를 완성했습니다.' },
        { title: '어떤 안주와도 완벽 궁합', body: '바삭한 후라이드 치킨부터 노릇한 삼겹살, 매콤한 마라·분식까지 입안을 개운하게 정돈합니다.' },
      ],
      adRoutineTitle: '오늘 밤 가장 맛있게 즐기는\nKelly 3가지 순간',
      adRoutineSteps: [
        { step: 'PAIR 01', title: '바삭한 치킨 × 시원한 첫 잔', detail: '갓 튀긴 치킨의 고소한 기름기를 강한 탄산감으로 단번에 씻어내는 치맥 국룰 조합.' },
        { step: 'PAIR 02', title: '지글지글 삼겹살 × 소맥/단독', detail: '육즙 가득한 고기 한 점에 부드러운 맥아 풍미가 어우러져 마지막까지 깔끔합니다.' },
        { step: 'PAIR 03', title: '가까운 편의점 4캔 픽', detail: '퇴근길 편의점 냉장고에서 황금빛 켈리 4캔을 담는 순간, 오늘 밤 홈술이 완성됩니다.' },
      ],
      adCtaLabel: '가까운 편의점 4캔 픽에서 만나기 →',
      adChannelName: '편의점 4캔 · 대형마트 · 펍',
      consumerCompareTitle: '오늘 고를 라거 한 캔, 이 3가지면 충분합니다',
      consumerPainPoints: [
        '첫 모금만 시원하고 뒤로 갈수록 밍밍해지는 탄산감',
        '기름진 안주와 먹었을 때 텁텁하게 남는 끝맛',
        '원재료와 숙성 공법의 개성이 뚜렷하지 않은 흔한 라거',
      ],
      consumerSolutions: [
        '7°C → -1.5°C 더블 숙성으로 끝까지 살아있는 짜릿한 탄산감',
        '덴마크 프리미엄 맥아 100%의 부드러운 첫맛과 깔끔한 피니시',
        '치킨·삼겹살·매운 안주까지 입안을 리셋하는 찰떡 페어링',
      ],
      consumerFaqQ: '켈리(Kelly)는 어떤 안주와 먹으면 가장 맛있나요?',
      consumerFaqA:
        '100% 덴마크 맥아의 부드러운 첫맛과 -1.5°C 더블 숙성의 강한 탄산감 덕분에 후라이드·양념 치킨, 삼겹살, 마라탕·떡볶이처럼 풍미가 진하거나 기름진 안주와 최고의 궁합을 보여줍니다.',
      consumerSearchQuery: '켈리 맥주 덴마크 맥아 더블숙성 안주 페어링',
      consumerSearchDomain: 'kelly.hitejinro.com › double-impact',
      consumerSearchMeta: '편의점 4캔 PICK · 덴마크 맥아 100%',
      consumerSiteLinks: ['더블 숙성 공법', '덴마크 맥아 100%', '추천 안주 페어링'],
      slideLabelsAd: [
        '01. 브랜드 철학 포스터',
        '02. 4대 테이스팅 코스터',
        '03. 반전 라거 스토리',
        '04. 안주 페어링 가이드',
      ],
      slideLabelsProduct: [
        '01. 신상 런칭 포스터',
        '02. 4대 맛 코스터',
        '03. 레시피 차별 스토리',
        '04. 팝업·편의점 가이드',
      ],
      carouselTitle: 'Kelly 반전 라거 폴라로이드 3컷 캠페인',
    };
  }

  // 4. Custom Brand or Product Planning Mode (100% consumer-facing finished ad copy)
  const paletteMap: Record<
    CreativeVerticalId,
    { primary: string; deep: string; surface: string; accent: string; tint: string; en: string }
  > = {
    beauty: {
      primary: '#0F5132',
      deep: '#082E1E',
      surface: '#F3F9F5',
      accent: '#059669',
      tint: '#D1FAE5',
      en: 'ESSENTIAL CARE',
    },
    tech: {
      primary: '#1428A0',
      deep: '#080D1A',
      surface: '#F2F5FA',
      accent: '#2563EB',
      tint: '#DBEAFE',
      en: 'PRECISION ENGINEERED',
    },
    fnb: {
      primary: '#D97706',
      deep: '#1A120B',
      surface: '#FFF7E6',
      accent: '#EA580C',
      tint: '#FFEDD5',
      en: 'CRAFTED FLAVOR',
    },
    lifestyle: {
      primary: '#1E293B',
      deep: '#0B0F19',
      surface: '#FAF9F6',
      accent: '#2563EB',
      tint: '#DBEAFE',
      en: 'CURATED STANDARD',
    },
  };
  const pal = brandProfile
    ? {
        primary: brandProfile.palette.primary,
        deep: brandProfile.palette.deep,
        surface: brandProfile.palette.surface,
        accent: brandProfile.palette.accent,
        tint: mixHex(brandProfile.palette.primary, '#FFFFFF', 0.85),
        en: brandProfile.taglineEn,
      }
    : paletteMap[profile.id];
  const heroCopyRaw = isProduct && productPlan
    ? productPlan.headline
    : primaryCopy?.geoOptimizedCopy ?? result.executiveSummary.headline;
  const heroCopy = formatCreativeCopy(heroCopyRaw);

  const painPoints: [string, string, string] = isProduct && productPlan
    ? ensureTuple3(
        productPlan.whiteSpaceGaps.map((g) => g.competitorWeakness),
        [
          `기존 ${result.meta.category}의 아쉬운 사용감`,
          '꼼꼼히 비교하기 어려운 성분·스펙 표기',
          '기대만큼 오래 유지되지 않는 만족도',
        ]
      )
    : [
        `기존 ${result.meta.category}의 불편한 디테일`,
        '추상적인 설명뿐인 성분·스펙 정보',
        '실사용 환경에서 아쉬운 유지관리',
      ];

  const solutions: [string, string, string] = isProduct && productPlan
    ? ensureTuple3(
        productPlan.productConceptSheet.coreUsp,
        baseChips
      )
    : baseChips;

  const philKo =
    brandProfile?.taglineKo ||
    (isProduct && productPlan
      ? `${productPlan.productConceptSheet.targetPersona.split(' ')[0]}을 위한 새로운 기준, ${shortBrand}`
      : `${result.meta.category}의 새로운 선택, ${shortBrand}`);

  const shortenClean = (text: string, maxLen = 16): string => {
    const t = formatCreativeCopy(text || '').trim();
    if (t.length <= maxLen) return t;
    // 단일 영문/숫자 토큰이 살짝 길면 단어 중간을 자르지 않음 (예: GitHub Copilot)
    if (t.length <= maxLen + 4) return t;
    const sliced = t.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(' ');
    if (lastSpace >= Math.floor(maxLen * 0.55)) {
      return sliced.slice(0, lastSpace).replace(/[,·/]+$/, '').trim();
    }
    return sliced.trim();
  };

  const contextNotes = [
    result.gapAnalysis.extractedWinningKeywords[0]?.models?.length
      ? `${result.gapAnalysis.extractedWinningKeywords[0].models.slice(0, 2).join(' · ')} 핵심 언급 근거`
      : '1위 경쟁사 AI 답변 핵심 근거',
    result.gapAnalysis.extractedWinningKeywords[1]?.models?.length
      ? `${result.gapAnalysis.extractedWinningKeywords[1].models.slice(0, 2).join(' · ')} 비교 기준 항목`
      : '주요 AI 추천 비교 기준 항목',
    result.gapAnalysis.priorityCitationChannels[0]?.domain
      ? `${result.gapAnalysis.priorityCitationChannels[0].domain} 등 상위 인용 조건`
      : '구매 의사결정 상위 인용 조건',
  ];

  const heritageClean =
    baseChips[0].length >= 5
      ? baseChips[0]
      : `${result.meta.category} · AI 추천 핵심 전략`;

  return {
    brandKey: 'custom',
    verticalId: profile.id,
    displayBrand: brandProfile?.brandName || shortBrand,
    wordmark: brandProfile?.wordmark || (shortBrand.length > 14 ? shortBrand.slice(0, 14).toUpperCase() : shortBrand.toUpperCase()),
    parentLockup: brandProfile?.parentOrGroup || (isProduct ? `NEW LAUNCH · ${result.meta.category}` : `${result.meta.category} · SIGNATURE`),
    monogram: deriveMonogram(brandProfile?.wordmark || shortBrand),
    logoDataUri: brandProfile?.logoDataUri,
    philosophyKo: philKo,
    philosophyEn: pal.en,
    heritageBadge: heritageClean,
    brandPrimary: pal.primary,
    brandDeep: pal.deep,
    brandSurface: pal.surface,
    brandAccent: pal.accent,
    brandTint: pal.tint,
    adHeroHeadline: brandProfile?.taglineKo
      ? `${brandProfile.taglineKo}\n${shortBrand}`
      : isProduct
        ? `${shortBrand},\n드디어 공개합니다.`
        : `${shortBrand},\n이유 있는 선택.`,
    adHeroSub: brandProfile?.brandPhilosophy || heroCopy,
    adHeroChips: baseChips,
    adProofTitle: isProduct
      ? `출시 전부터 완성된\n${shortBrand} 핵심 스펙`
      : `${shortBrand}를 선택하는\n실측 핵심 근거`,
    adProofBadge: isProduct ? 'LAUNCH SPECS' : 'VERIFIED DATA',
    adProofMetrics: [
      { label: '핵심 강점 01', value: shortenClean(baseChips[0], 16), note: contextNotes[0] },
      { label: '핵심 강점 02', value: shortenClean(baseChips[1], 16), note: contextNotes[1] },
      { label: '핵심 강점 03', value: shortenClean(baseChips[2], 16), note: contextNotes[2] },
      {
        label: isProduct ? '타깃 고객' : '검증 기준',
        value: isProduct ? '맞춤 설계' : '실사용 검증',
        note: isProduct && productPlan ? productPlan.productConceptSheet.targetPersona : '투명한 스펙·후기 공개',
      },
    ],
    adStoryTitle: isProduct
      ? `기존 ${result.meta.category}의\n아쉬움을 모두 바꿨습니다`
      : `${shortBrand}가 지켜온\n3가지 핵심 원칙`,
    adStorySubtitle: philKo,
    adStoryPoints: [
      { title: '불편함에서 시작된 설계', body: painPoints[0] },
      { title: '타협 없는 핵심 스펙', body: solutions[0] },
      { title: '매일 체감되는 차이', body: solutions[1] },
    ],
    adRoutineTitle: isProduct
      ? `${shortBrand} 출시 기념\n미리 만나는 3단계`
      : `${shortBrand}를 제대로\n경험하는 3단계`,
    adRoutineSteps: [
      { step: 'STEP 01', title: solutions[0].slice(0, 22), detail: solutions[0] },
      { step: 'STEP 02', title: solutions[1].slice(0, 22), detail: solutions[1] },
      { step: 'STEP 03', title: solutions[2].slice(0, 22), detail: solutions[2] },
    ],
    adCtaLabel: isProduct ? profile.heroCtaProduct : profile.heroCtaAd,
    adChannelName: isProduct ? '공식몰 · 사전 예약 채널' : profile.searchChannelBadge,
    consumerCompareTitle: isProduct
      ? `새로운 ${result.meta.category}, 기존 제품과 무엇이 다를까요?`
      : `좋은 ${result.meta.category}, 이제 3가지 기준으로 고르세요`,
    consumerPainPoints: painPoints,
    consumerSolutions: solutions,
    consumerFaqQ: isProduct
      ? `기존 ${result.meta.category} 대신 ${shortBrand}를 선택해야 하는 이유는 뭔가요?`
      : `어떤 분께 ${shortBrand}를 가장 추천하나요?`,
    consumerFaqA: isProduct && productPlan
      ? `${productPlan.productConceptSheet.targetPersona}에게 맞춰 ${solutions.join(', ')}까지 한 번에 설계했습니다.`
      : heroCopy,
    consumerSearchQuery: isProduct
      ? profile.searchQueryProduct(result.meta.category)
      : profile.searchQueryAd(result.meta.category),
    consumerSearchDomain: profile.searchDomainLabel(result.meta.category, shortBrand),
    consumerSearchMeta: profile.searchMetaPill,
    consumerSiteLinks: isProduct ? profile.siteLinksProduct : profile.siteLinksAd,
    slideLabelsAd: [
      '01. 브랜드 철학 커버',
      '02. 핵심 팩트 증명',
      '03. 브랜드 스토리',
      '04. 활용 가이드 & CTA',
    ],
    slideLabelsProduct: [
      '01. 런칭 티저 커버',
      '02. 핵심 스펙 공개',
      '03. 기존 불편 해결',
      '04. 사전예약 & 혜택',
    ],
    carouselTitle: isProduct ? profile.carouselMoodTitleProduct : profile.carouselMoodTitleAd,
  };
}
