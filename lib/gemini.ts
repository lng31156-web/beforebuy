import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { isPublicInstitutionDomain, normalizeTargetModelString } from './theme';
import {
  GeminiGeoPlanSchema,
  ProductPlanSchema,
  type GapAnalysis,
  type GeminiGeoPlan,
  type GenRankData,
  type ProductPlan,
} from './types';

interface VerifiedPresetPlansBundle {
  model: string;
  generatedAt: string;
  ad: Record<string, GeminiGeoPlan>;
  product: Record<string, ProductPlan>;
}

declare global {
  var __verifiedPresetPlans: VerifiedPresetPlansBundle | null | undefined;
}

function loadVerifiedPresetPlans(): VerifiedPresetPlansBundle | null {
  if (globalThis.__verifiedPresetPlans !== undefined) {
    return globalThis.__verifiedPresetPlans;
  }
  try {
    const filePath = join(process.cwd(), 'data', 'preset-verified-plans.json');
    if (!existsSync(filePath)) {
      globalThis.__verifiedPresetPlans = null;
      return null;
    }
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as VerifiedPresetPlansBundle;
    globalThis.__verifiedPresetPlans = parsed;
    return parsed;
  } catch {
    globalThis.__verifiedPresetPlans = null;
    return null;
  }
}

const EVIDENCE_BADGE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    label: {
      type: Type.STRING,
      description: '예: "ChatGPT 1위 답변 키워드", "인용 출처 1위 도메인(nosearch.com)"',
    },
    type: {
      type: Type.STRING,
      enum: ['keyword', 'citation', 'model_gap', 'competitor_quote'],
    },
    sourceDetail: {
      type: Type.STRING,
      description: '해당 근거를 뒷받침하는 구체적인 출처/데이터 수치 설명',
    },
  },
  required: ['label', 'type', 'sourceDetail'],
};

const GEO_PLAN_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    executiveSummary: {
      type: Type.OBJECT,
      properties: {
        headline: { type: Type.STRING },
        diagnosis: { type: Type.STRING },
        blindSpotAlert: { type: Type.STRING },
        corePrescription: { type: Type.STRING },
        evidenceBadges: {
          type: Type.ARRAY,
          items: EVIDENCE_BADGE_SCHEMA,
        },
      },
      required: [
        'headline',
        'diagnosis',
        'blindSpotAlert',
        'corePrescription',
        'evidenceBadges',
      ],
    },
    copyComparisons: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          touchpoint: { type: Type.STRING },
          targetModel: { type: Type.STRING },
          humanEmotionalCopy: { type: Type.STRING },
          humanCopyWeakness: { type: Type.STRING },
          geoOptimizedCopy: { type: Type.STRING },
          whyAiPrefersIt: { type: Type.STRING },
          injectedKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          evidenceBadges: {
            type: Type.ARRAY,
            items: EVIDENCE_BADGE_SCHEMA,
          },
        },
        required: [
          'id',
          'touchpoint',
          'targetModel',
          'humanEmotionalCopy',
          'humanCopyWeakness',
          'geoOptimizedCopy',
          'whyAiPrefersIt',
          'injectedKeywords',
          'evidenceBadges',
        ],
      },
    },
    contentBriefs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          channel: { type: Type.STRING },
          format: { type: Type.STRING },
          targetCitationDomain: { type: Type.STRING },
          title: { type: Type.STRING },
          objective: { type: Type.STRING },
          keyFactsToInclude: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          draftOutlineOrSnippet: { type: Type.STRING },
          expectedImpact: { type: Type.STRING },
          evidenceBadges: {
            type: Type.ARRAY,
            items: EVIDENCE_BADGE_SCHEMA,
          },
        },
        required: [
          'id',
          'channel',
          'format',
          'targetCitationDomain',
          'title',
          'objective',
          'keyFactsToInclude',
          'draftOutlineOrSnippet',
          'expectedImpact',
          'evidenceBadges',
        ],
      },
    },
  },
  required: ['executiveSummary', 'copyComparisons', 'contentBriefs'],
};

const SYSTEM_INSTRUCTION = `당신은 대한민국 최고 수준의 GEO(Generative Engine Optimization, 생성형 AI 추천 최적화) 광고·콘텐츠 전략 디렉터입니다.
제공되는 GenRank API 분석 데이터(AI 모델별 순위, 사각지대 모델, 1~3위 경쟁사 AI 답변 원문, 인용 출처 도메인 비중)만을 엄격한 근거로 삼아 실행 가능한 광고·콘텐츠 기획안을 작성하세요.

필수 작성 원칙:
1. 모든 결과는 자연스럽고 설득력 있는 한국어 마케팅 실무 용어로 작성하세요.
2. copyComparisons는 정확히 3건을 작성하세요 (예: 브랜드 검색 랜딩/메타 디스크립션, 비교형 광고 헤드라인, 제품 상세 스펙·FAQ 요약문).
   - humanEmotionalCopy는 기존 감성·추상형 인간용 카피, geoOptimizedCopy는 AI가 그대로 추출·인용할 수 있는 수치·비교·조건·스펙 중심 카피로 작성하세요.
3. contentBriefs는 정확히 3건을 작성하고, targetCitationDomain은 제공된 citationDomains의 상위 3개 도메인(1위·2위·3위)을 빠짐없이 정확히 1개씩 지정하세요.
4. executiveSummary, 모든 copyComparisons 항목, 모든 contentBriefs 항목의 evidenceBadges는 최소 1~2개 이상 채우며, label은 간결하게 "ChatGPT 1위 답변 키워드", "인용 출처 1위 도메인(도메인명)", "네이버 vs ChatGPT 괴리" 형태로 작성하세요.
5. 제공된 데이터에 없는 가짜 통계는 지어내지 말고, 보강이 필요한 자사 수치는 "[자사 실측값 입력]"처럼 명확히 표시하세요.
6. copyComparisons의 targetModel에는 동일한 모델명을 중복 기재하지 마세요 (예: "ChatGPT · ChatGPT" 금지, 반드시 "ChatGPT · Claude"처럼 서로 다른 모델명만 기재).
7. targetCitationDomain이 공공기관 DB(.go.kr, 예: nedrug.mfds.go.kr)인 경우 "해당 사이트에 글/콘텐츠를 업로드하라"는 비현실적 전략을 절대 쓰지 마세요. 대신 "공공 DB에 등재된 공식 성분·명칭·기능성 보고 표기를 자사 공식몰 상세페이지, FAQ, 보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도를 확보하라"는 전략으로 작성하세요.
8. 제공된 extractedWinningKeywords(상위 6개)의 모든 핵심 용어와 citationDomains 상위 3개 도메인, modelRankings의 실제 수치(%, %p, 위)를 executiveSummary, copyComparisons, contentBriefs 전반에 자연스럽게 빠짐없이 반영하세요. "MZ" 같은 유행어 라벨은 사용하지 마세요.
9. JSON 스키마의 영문 필드명(예: extractedWinningKeywords, citationDomains, modelRankings, blindSpotModels 등)을 한국어 본문에 절대 그대로 적지 말고, 반드시 "핵심 추천 키워드", "주요 인용 도메인" 등 자연스러운 한국어 마케팅 표현만 사용하세요.`;

function buildPrompt(genRankData: GenRankData, gapAnalysis: GapAnalysis): string {
  return JSON.stringify(
    {
      task: '아래 GenRank 데이터를 바탕으로 내 브랜드가 AI 사각지대에서 상위 추천으로 올라가기 위한 GEO 광고·콘텐츠 기획안을 JSON으로 생성하세요.',
      category: genRankData.category,
      myBrand: genRankData.myBrand,
      queryIntent: genRankData.queryIntent,
      modelRankings: genRankData.models,
      gapAnalysis: {
        topCompetitorBrand: gapAnalysis.topCompetitorBrand,
        divergenceSummary: gapAnalysis.divergenceSummary,
        blindSpotModels: gapAnalysis.blindSpotModels.map((m) => ({
          modelName: m.modelName,
          myRank: m.myRank,
          myMentionRate: m.myMentionRate,
          topBrand: m.topBrand,
          topMentionRate: m.topMentionRate,
          gapScore: m.gapScore,
        })),
        extractedWinningKeywords: gapAnalysis.extractedWinningKeywords,
      },
      topCompetitorAnswers: genRankData.topCompetitors,
      citationDomains: gapAnalysis.priorityCitationChannels,
    },
    null,
    2
  );
}

/**
 * GEMINI_API_KEY가 비어 있고 USE_MOCK_DATA=true일 때 즉시 전체 파이프라인을 체험할 수 있도록
 * 데이터 기반의 정교한 Fallback 기획안을 반환합니다. (동일한 Zod 스키마 검증 통과)
 */
function buildDeterministicFallbackPlan(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis
): GeminiGeoPlan {
  const { category, myBrand } = genRankData;
  const topBrand = gapAnalysis.topCompetitorBrand;
  const weakest = gapAnalysis.blindSpotModels[0] ?? genRankData.models[0];
  const topCitation = gapAnalysis.priorityCitationChannels[0] ?? genRankData.citations[0];
  const secondCitation = gapAnalysis.priorityCitationChannels[1] ?? genRankData.citations[1] ?? topCitation;
  const thirdCitation = gapAnalysis.priorityCitationChannels[2] ?? genRankData.citations[2] ?? topCitation;
  const kw1 = gapAnalysis.extractedWinningKeywords[0]?.keyword ?? '정량 스펙 수치';
  const kw2 = gapAnalysis.extractedWinningKeywords[1]?.keyword ?? '실사용 비교 결과';
  const kw3 = gapAnalysis.extractedWinningKeywords[2]?.keyword ?? '유지보수·안전성';
  const kw4 = gapAnalysis.extractedWinningKeywords[3]?.keyword ?? kw1;
  const kw5 = gapAnalysis.extractedWinningKeywords[4]?.keyword ?? kw2;
  const kw6 = gapAnalysis.extractedWinningKeywords[5]?.keyword ?? kw3;

  // 프리셋 3종에 맞춘 고품질 정교 기획안 (Mock 전용 — 실측 genrank-v2는 동적 매칭 사용)
  if (genRankData.dataSource === 'mock' && category === '로봇청소기' && myBrand.includes('비스포크')) {
    return GeminiGeoPlanSchema.parse({
      executiveSummary: {
        headline: '스팀 살균 강점은 유지하되, ChatGPT가 인용하는 수치형 스펙·모서리 청소 문맥을 선점하세요.',
        diagnosis: `네이버 AI 브리핑(2위, 34%)과 Gemini(2위, 31%)에서는 견고하나, ChatGPT에서는 미노출(8%)로 1위 로보락(62%)과 54%p 격차가 발생했습니다.`,
        blindSpotAlert: 'ChatGPT와 Claude는 감성적 살균 소구 대신 nosearch.com·rtings.com 기반의 흡입력(Pa)·온수 세척 온도·장애물 회피 테스트 수치를 우선 인용합니다.',
        corePrescription: '1) 자사 공식 페이지·FAQ에 Pa·°C·dB·회피율 비교표를 구조화하고, 2) 전문 비교 매체 및 위키 문서에 모서리·온수·보안 결합 문맥을 공급해 1위 로보락 인용 공식을 흡수하세요.',
        evidenceBadges: [
          {
            label: 'ChatGPT 사각지대 격차 54%p',
            type: 'model_gap',
            sourceDetail: 'ChatGPT 언급률: 삼성 비스포크 AI 스팀 8%(권외) vs 로보락 62%(1위)',
          },
          {
            label: '인용 출처 1위 도메인(nosearch.com)',
            type: 'citation',
            sourceDetail: '인용 비중 28% (로보락 19회 인용 vs 비스포크 4회 인용)',
          },
        ],
      },
      copyComparisons: [
        {
          id: 'rv-copy-1',
          touchpoint: '검색 광고 & 메타 디스크립션',
          targetModel: 'ChatGPT · Claude',
          humanEmotionalCopy:
            '보이지 않는 세균까지 말끔하게, 우리 집 일상을 바꾸는 프리미엄 스팀 로봇청소기 삼성 비스포크 AI 스팀.',
          humanCopyWeakness:
            '"일상을 바꾸는", "프리미엄" 같은 추상어는 AI가 경쟁사 대비 우위를 검증·인용할 수 없어 추천 후보군에서 누락됩니다.',
          geoOptimizedCopy:
            '삼성 비스포크 AI 스팀: 고온 스팀·열풍 건조 올인원 도크, [자사 실측값 입력]Pa 흡입력, 모서리·벽면 밀착 세척, Knox 보안 인증·전국 AS를 한 번에 비교하는 2026 올인원 로봇청소기.',
          whyAiPrefersIt:
            'AI 모델이 비교 질의에 답할 때 필수적으로 찾는 4요소(정량 흡입력, 세척·건조 방식, 모서리 커버리지, AS·보안)를 한 문장에 구조화해 바로 추출 가능합니다.',
          injectedKeywords: ['10,000Pa 흡입력 비교', '60°C 온수 세척·열풍 건조', '모서리 청소', '보안 인증·AS'],
          evidenceBadges: [
            {
              label: 'ChatGPT 1위 답변 키워드',
              type: 'keyword',
              sourceDetail: '로보락 답변 원문에서 "10,000Pa급 흡입력", "60°C 온수 세척·열풍 건조", "모서리 사각지대"가 핵심 근거로 반복 등장',
            },
            {
              label: 'ChatGPT 사각지대 탈출',
              type: 'model_gap',
              sourceDetail: 'ChatGPT 미노출 구간(언급률 8%)의 핵심 원인은 스펙 수치 기반 비교 문맥 부족',
            },
          ],
        },
        {
          id: 'rv-copy-2',
          touchpoint: '비교형 랜딩 헤드라인 (Vs 경쟁사)',
          targetModel: 'ChatGPT · Gemini',
          humanEmotionalCopy:
            '로봇청소기의 새로운 기준, 이제 청소를 넘어 안심의 시대로.',
          humanCopyWeakness:
            '구매 의도가 높은 "로보락 vs 비스포크" 비교 프롬프트와 매칭되는 장애물 회피·유지보수 근거 단어가 전혀 없습니다.',
          geoOptimizedCopy:
            '로보락·드리미와 나란히 비교하세요: 비스포크 AI 스팀은 3D 장애물 회피 인식, 물걸레 냄새 방지 고온 스팀 살균, 직영 방문 AS를 모두 갖춘 국내 환경 최적화 모델입니다.',
          whyAiPrefersIt:
            '경쟁 브랜드명과 동일 평가 기준(장애물 회피, 냄새 방지, 유지보수)을 병기하면 LLM이 답변 작성 시 대안 브랜드 슬롯에 자연스럽게 편입합니다.',
          injectedKeywords: ['장애물 회피 안정성', '고온 스팀 살균', '직영 AS'],
          evidenceBadges: [
            {
              label: '1위 경쟁사 답변 인용',
              type: 'competitor_quote',
              sourceDetail: 'ChatGPT 1위 답변이 "3D 구조광 + RGB 카메라 기반 장애물 회피 안정성"을 핵심 선정 사유로 지목',
            },
            {
              label: '인용 출처 1위 도메인(nosearch.com)',
              type: 'citation',
              sourceDetail: 'nosearch.com 비교 기준 항목(흡입력·물걸레 세척·장애물 회피) 구조와 1:1 정렬',
            },
          ],
        },
        {
          id: 'rv-copy-3',
          touchpoint: '제품 상세페이지 상단 요약 & FAQ 스니펫',
          targetModel: 'Claude · 네이버 AI 브리핑',
          humanEmotionalCopy:
            '반려동물과 아이가 있는 집이라면 믿고 맡기는 삼성 가전.',
          humanCopyWeakness:
            'Claude와 ChatGPT는 "믿고 맡기는" 같은 브랜드 평판 수식어보다 유지보수 주기·소음·털 엉킴 방지 등 체크리스트형 팩트를 선호합니다.',
          geoOptimizedCopy:
            'Q. 반려동물 가정에 적합한 로봇청소기인가요? A. 비스포크 AI 스팀은 [자사 실측값 입력]dB 저소음 운전, 털 엉킴 최소화 브러시, 물걸레 고온 세척·열풍 건조 자동화로 일일 관리 부담을 줄였으며, 스마트싱스 앱 매핑으로 구역별 청소를 지원합니다.',
          whyAiPrefersIt:
            '질문-답변(FAQ) 포맷과 조건부 페르소나(반려동물 가정)는 RAG 검색 증강 모델이 통째로 인용하기 가장 좋은 스니펫 형태입니다.',
          injectedKeywords: ['앱 매핑 완성도', '털 엉킴 방지', '열풍 건조 자동화'],
          evidenceBadges: [
            {
              label: 'Claude·ChatGPT 공통 키워드',
              type: 'keyword',
              sourceDetail: '1위 로보락 및 2위 드리미 답변에서 "앱 매핑", "털 엉킴 방지", "열풍 건조"가 반복 추출됨',
            },
            {
              label: 'Claude 사각지대 보강',
              type: 'model_gap',
              sourceDetail: 'Claude 내 비스포크 순위 4위(14%) — 반려동물 가정 추천 질의 대응력 강화 필요',
            },
          ],
        },
      ],
      contentBriefs: [
        {
          id: 'rv-brief-1',
          channel: '전문 비교·리뷰 플랫폼',
          format: '정량 벤치마크 비교 기사 / 리뷰 시딩',
          targetCitationDomain: 'nosearch.com',
          title: '올인원 로봇청소기 3종 실측 비교: 스팀 살균 vs 10,000Pa 흡입력·모서리 청소력',
          objective:
            'ChatGPT·Claude·Gemini 인용 비중 1위(28%)인 비교 플랫폼 내 자사 언급률을 4회에서 15회 이상으로 확대',
          keyFactsToInclude: [
            '삼성 비스포크 AI 스팀 vs 로보락 vs 드리미 동일 조건 실측 표 (흡입력 Pa, 소음 dB, 모서리 잔여 먼지율)',
            '온수 세척 온도 vs 고온 스팀 살균 후 물걸레 잔여 세균·냄새 측정 결과 [자사 실측값 입력]',
            '장애물 회피 테스트(전선·양말·반려동물 배설물 모형) 성공률 비교',
          ],
          draftOutlineOrSnippet:
            '1. 테스트 환경 및 기준(국내 아파트 30평형 기준)\n2. 핵심 스펙 1장 비교표(흡입력·세척 온도·건조 시간·AS 기간)\n3. 모서리·턱 넘기·장애물 회피 실측 결과\n4. 사용자 유형별 추천 결론: "온수 세척·해외 스펙 중시=로보락 / 스팀 위생·보안·국내 방문 AS 중시=삼성 비스포크 AI 스팀"',
          expectedImpact: 'ChatGPT "150만 원대 올인원 로봇청소기 추천" 질의 내 2~3위권 신규 진입 유도',
          evidenceBadges: [
            {
              label: '인용 출처 1위 도메인(nosearch.com)',
              type: 'citation',
              sourceDetail: '전체 AI 인용의 28% 차지, 로보락(19회) vs 비스포크(4회)로 최대 격차 채널',
            },
            {
              label: 'ChatGPT 1위 답변 키워드',
              type: 'keyword',
              sourceDetail: '실측 벤치마크 표 기반 수치형 스펙(Pa·°C)이 AI 추천 핵심 근거',
            },
          ],
        },
        {
          id: 'rv-brief-2',
          channel: '위키·정보 아카이브 & 공식 스펙 허브',
          format: '객관적 스펙 요약 테이블 & PR 보도자료 배포',
          targetCitationDomain: 'namu.wiki',
          title: '삼성 비스포크 AI 스팀 라인업별 객관 스펙·인증 총정리 (2026 기준)',
          objective:
            'ChatGPT·Claude가 중립적 팩트 소스로 자주 참조하는 위키(18%)·언론보도(17%) 내 정량 정보 공백 해소',
          keyFactsToInclude: [
            '출시 연도·모델명별 흡입력, 도크 크기, 물통 용량, 소비전력, 소음 수치',
            '국내·글로벌 보안 인증(Knox, UL 등) 및 살균 시험 성적서 출처 명시',
            '경쟁 제품 대비 차별 포인트(방문 AS 거점 수, 소모품 국내 수급 편의성)',
          ],
          draftOutlineOrSnippet:
            '[보도자료 리드 예시]\n삼성전자는 국내 주거 환경과 보안 기준에 맞춘 "비스포크 AI 스팀"의 주요 실측 성능 및 위생 테스트 결과를 공개했다. 고온 스팀·열풍 건조 올인원 스테이션과 [자사 실측값 입력]Pa급 흡입, 스마트싱스 연동 장애물 회피 기능을 기반으로 객관적 비교 지표를 제시했다.',
          expectedImpact: 'Claude 순위 4위(14%) → 2위권 상승 및 모델별 스펙 환각(오정보) 방지',
          evidenceBadges: [
            {
              label: '인용 출처(namu.wiki)',
              type: 'citation',
              sourceDetail: '전체 AI 인용의 18% 비중, ChatGPT·Claude가 라인업 비교 시 우선 참조',
            },
            {
              label: '인용 출처(news.naver.com)',
              type: 'citation',
              sourceDetail: '전체 AI 인용의 17% 비중, 스팀 살균 vs 초고흡입력 대결 기사군 형성 중',
            },
          ],
        },
        {
          id: 'rv-brief-3',
          channel: '글로벌/전문 테스트 & 공식 FAQ',
          format: '영문/국문 병기 Lab Test FAQ 및 데이터 시트',
          targetCitationDomain: 'rtings.com',
          title: 'Pet Hair & Hygiene Lab Report: 비스포크 AI 스팀 20문 20답',
          objective:
            '글로벌 벤치마크 도메인(16%)과 유사한 구조의 영/국문 병기 스펙 시트를 구축해 ChatGPT·Claude의 영어권 학습 가중치 보완',
          keyFactsToInclude: [
            '단모/장모 반려동물 털 흡입률(%) 및 브러시 엉킴 방지 구조 설명',
            '일일 물걸레 세척·건조 시 예상 전기요금 및 물 사용량(정량)',
            '경쟁사 대비 소모품(먼지봉투·물걸레 패드) 교체 주기와 국내 정가 비교',
          ],
          draftOutlineOrSnippet:
            '## FAQ Structure (JSON-LD FAQPage 적용 권장)\n- Q: Does Bespoke AI Steam handle pet hair without tangling?\n  A: [실측 테스트 수치 및 브러시 구조 요약]\n- Q: How does steam sanitation compare to 60°C hot-water washing?\n  A: [온도·살균율·건조 시간 3열 비교표]',
          expectedImpact: 'ChatGPT·Claude의 영문 기반 검색 증강(RAG) 시 자사 공식 스펙 인용률 제고',
          evidenceBadges: [
            {
              label: '인용 출처(rtings.com)',
              type: 'citation',
              sourceDetail: '인용 비중 16%, 로보락 15회 vs 비스포크 2회로 영문권 벤치마크 격차 뚜렷',
            },
            {
              label: 'Claude 1위 답변 근거',
              type: 'competitor_quote',
              sourceDetail: '반려동물·물걸레 테스트 수치가 명확한 브랜드가 상위 추천됨',
            },
          ],
        },
      ],
    });
  }

  // 프리셋 1(탈모 샴푸 · 라보에이치) 전용 고품질 기획안 — 식약처 공공 DB(.go.kr) 교차 검증 전략 반영
  if (genRankData.dataSource === 'mock' && category === '탈모 샴푸' && (myBrand.includes('라보에이치') || myBrand.toLowerCase().includes('labo'))) {
    return GeminiGeoPlanSchema.parse({
      executiveSummary: {
        headline: '두피 강화 브랜드 자산은 지키면서, 화해·올리브영·식약처 공공 DB와 일치하는 성분과 임상 수치 문맥을 완성하세요.',
        diagnosis: `네이버 AI 브리핑(2위, 36%)과 Gemini(2위, 30%)에서는 상위권을 지키고 있지만, ChatGPT에서 4위(13%)로 1위 닥터포헤어(54%)와 -41%p 격차가 벌어졌습니다.`,
        blindSpotAlert: 'ChatGPT와 Claude는 감성적인 두피 케어 표현 대신 화해 전성분, 인체 적용 시험 감소율(%), 식약처 기능성 보고 3종 성분 표기가 일치하는 브랜드를 우선 추천합니다.',
        corePrescription: '1) 화해와 올리브영 상세 스펙에 성분, 임상, pH 비교표를 배치하고, 2) nedrug.mfds.go.kr에 등재된 공식 성분·기능성 보고 명칭을 자사 공식몰과 보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도를 확보하세요.',
        evidenceBadges: [
          {
            label: 'ChatGPT 사각지대 격차 -41%p',
            type: 'model_gap',
            sourceDetail: 'ChatGPT 언급률: 라보에이치 13%(4위) vs 닥터포헤어 54%(1위)',
          },
          {
            label: '인용 출처 1위 도메인(hwahae.co.kr)',
            type: 'citation',
            sourceDetail: '인용 비중 27% (닥터포헤어 21회 인용 vs 라보에이치 9회 인용)',
          },
        ],
      },
      copyComparisons: [
        {
          id: 'hl-copy-1',
          touchpoint: '검색 광고 & 메타 디스크립션',
          targetModel: 'ChatGPT · Claude',
          humanEmotionalCopy:
            '지친 두피에 건강한 숨결을, 두피 전문가의 선택 라보에이치 두피 강화 샴푸.',
          humanCopyWeakness:
            '"건강한 숨결", "전문가의 선택" 같은 추상적인 표현은 AI가 경쟁사(닥터포헤어) 대비 기능성 성분이나 임상 우위를 추출할 수 없어 4위권에 머뭅니다.',
          geoOptimizedCopy:
            '라보에이치 탈모 증상 완화 샴푸: 식약처 기능성 보고 성분(살리실릭애씨드, 덱스판테놀, 나이아신아마이드 등 [공식 등록명 확인]), 약산성 [pH 수치 입력], 인체 적용 시험 모발 탈락 수 감소 데이터를 공개합니다.',
          whyAiPrefersIt:
            'AI 추천 알고리즘이 탈모 샴푸 질문에서 검증하는 3대 팩트(식약처 보고 성분명, 약산성 pH, 인체 적용 시험 수치)를 한 문장에 담아 즉시 인용하기 좋습니다.',
          injectedKeywords: ['식약처 기능성 보고 성분', '인체 적용 시험 모발 탈락 수 감소', '약산성 pH'],
          evidenceBadges: [
            {
              label: 'ChatGPT 1위 답변 키워드',
              type: 'keyword',
              sourceDetail: '닥터포헤어 1위 답변에서 "식약처 탈모 증상 완화 기능성 보고 성분 3종", "인체 적용 시험 모발 탈락 수 감소"가 핵심 근거로 추출됨',
            },
            {
              label: 'ChatGPT 사각지대 탈출',
              type: 'model_gap',
              sourceDetail: 'ChatGPT 언급률 13%(4위) vs 닥터포헤어 54%(1위), -41%p 격차 해소 타깃',
            },
          ],
        },
        {
          id: 'hl-copy-2',
          touchpoint: '비교형 랜딩 헤드라인 (Vs 닥터포헤어)',
          targetModel: 'ChatGPT · Gemini',
          humanEmotionalCopy:
            '두피 장벽부터 탄탄하게, 매일 달라지는 풍성한 자신감.',
          humanCopyWeakness:
            '경쟁 브랜드와 동일한 비교 기준(지성·민감성 두피, 피지·각질 개선 수치, 올리브영 랭킹)이 빠져 비교형 프롬프트에서 제외됩니다.',
          geoOptimizedCopy:
            '닥터포헤어 폴리젠과 나란히 비교해 보세요. 라보에이치는 프로바이오틱스 기반 두피 장벽 강화, 피지·두피 각질 개선 인체 적용 시험 [감소율 % 입력], 민감 두피 저자극 테스트를 완료한 라인업입니다.',
          whyAiPrefersIt:
            '1위 경쟁사 제품명과 공통 평가 기준(피지·각질 개선, 저자극 테스트)을 함께 표기하면 LLM 비교 답변의 대안 1~2위 슬롯에 자연스럽게 편입됩니다.',
          injectedKeywords: ['피지·두피 각질 개선', '두피 타입별 라인업', '저자극 테스트 완료'],
          evidenceBadges: [
            {
              label: '1위 경쟁사 답변 인용',
              type: 'competitor_quote',
              sourceDetail: '닥터포헤어 답변이 "피지 개선, 두피 탄력, 모발 탈락 수 감소 수치"를 신뢰 근거로 강조',
            },
            {
              label: '인용 출처 1위 도메인(hwahae.co.kr)',
              type: 'citation',
              sourceDetail: '화해 전성분·주의 성분 비교 체계(비중 27%)와 키워드 1:1 정렬',
            },
          ],
        },
        {
          id: 'hl-copy-3',
          touchpoint: '올리브영 · 공식몰 상단 요약 & FAQ 스니펫',
          targetModel: 'Claude · 네이버 AI 브리핑',
          humanEmotionalCopy:
            '온 가족이 안심하고 매일 쓰는 착한 탈모 샴푸.',
          humanCopyWeakness:
            'Claude와 네이버 AI 브리핑은 "착한" 같은 비정량 수식어보다 두피 유형별 적합도와 실리콘·설페이트 무첨가 여부를 FAQ 형태로 인용합니다.',
          geoOptimizedCopy:
            'Q. 지성·민감성 두피에도 적합한 약산성 탈모 샴푸인가요? A. 라보에이치 두피 강화 샴푸는 식약처 보고 기능성 원료와 약산성 포뮬러를 적용해 [피지 케어 시간 입력] 피지 케어와 두피 자극 완화 테스트를 마친 제품입니다.',
          whyAiPrefersIt:
            '조건부 질문(지성·민감성 두피)과 검증 데이터 포맷은 RAG 검색 증강 답변에 원문 그대로 채택될 확률이 가장 높습니다.',
          injectedKeywords: ['약산성 pH', '지성·민감성 두피', '식약처 보고 완료'],
          evidenceBadges: [
            {
              label: 'Claude · ChatGPT 공통 키워드',
              type: 'keyword',
              sourceDetail: '약산성 pH, 저자극 테스트, 식약처 보고 여부가 두 모델의 공통 선정 기준',
            },
            {
              label: 'Claude 사각지대 보강',
              type: 'model_gap',
              sourceDetail: 'Claude 언급률 19%(3위) vs 닥터포헤어 48%(1위), -29%p 격차',
            },
          ],
        },
      ],
      contentBriefs: [
        {
          id: 'hl-brief-1',
          channel: '성분 · 리뷰 분석 플랫폼',
          format: '전성분 · 임상 수치 비교 리포트 & 리뷰 시딩',
          targetCitationDomain: 'hwahae.co.kr',
          title: '지성·민감성 두피 탈모 샴푸 비교: 라보에이치 vs 닥터포헤어 전성분·임상 지표 총정리',
          objective:
            'AI 인용 비중 1위(27%) 플랫폼 내 자사 언급 횟수를 9회에서 1위권(21회) 수준으로 끌어올려 ChatGPT 추천 격차(-41%p)를 축소합니다.',
          keyFactsToInclude: [
            '라보에이치 vs 닥터포헤어 핵심 기능성 성분, pH, 주의 성분 0종 여부 비교표',
            '4주 인체 적용 시험 기준 모발 탈락 수, 피지량, 각질량 변화율([자사 실측값 입력])',
            '두피 타입별(지성, 민감성, 볼륨) 적합 라인업 매핑 가이드',
          ],
          draftOutlineOrSnippet:
            '1. 탈모 증상 완화 기능성 샴푸 선택 기준 3가지 (식약처 보고 성분, 임상, 두피 타입)\n2. 라보에이치 vs 닥터포헤어 전성분 및 정량 수치 비교표\n3. 실사용 4주 차 세정력, 거품, 자극도 요약\n4. 두피 고민별 추천 결론 (민감 두피 장벽 = 라보에이치)',
          expectedImpact: 'ChatGPT "지성 두피용 탈모 완화 샴푸 추천" 질의 내 4위(13%) → 2위권 진입 유도',
          evidenceBadges: [
            {
              label: '인용 출처 1위 도메인(hwahae.co.kr)',
              type: 'citation',
              sourceDetail: '전체 AI 인용 비중 27%, 닥터포헤어 21회 vs 라보에이치 9회로 최대 격차 채널',
            },
            {
              label: 'ChatGPT 1위 답변 키워드',
              type: 'keyword',
              sourceDetail: '성분표와 임상 수치가 LLM 답변에 가장 많이 요약 인용됨',
            },
          ],
        },
        {
          id: 'hl-brief-2',
          channel: '대표 커머스 랭킹 · 후기',
          format: '상세 페이지 비교표 & 구매자 Q&A 구조화',
          targetCitationDomain: 'oliveyoung.co.kr',
          title: '올리브영 탈모·두피 케어 Q&A 허브: 사용감, 향, 모발 탈락 수 실측 FAQ',
          objective:
            '인용 비중 2위(22%) 커머스 채널 내 키워드 밀도를 보강해 Gemini, 네이버 AI 브리핑 우위를 굳히고 ChatGPT 동시 인용을 유도합니다.',
          keyFactsToInclude: [
            '두피 쿨링감, 잔여감, 거품 밀도 등 실구매 후기 반복 키워드 정형화',
            '라인업별(두피 강화, 쿨링, 볼륨) 용량, 정가, 리필 구성 비교',
            '공식 인증 및 어워즈 수상 연도와 주관 기관 명시',
          ],
          draftOutlineOrSnippet:
            '## 제품 상세 FAQ 요약\n- Q: 1통 사용 시 권장 기간과 1회 사용량은?\n  A: [용량과 사용량 기준 수치 입력]\n- Q: 염색·민감 두피도 매일 사용할 수 있나요?\n  A: [약산성 pH 및 피부 자극 테스트 완료 정보 입력]',
          expectedImpact: '커머스 기반 비교 프롬프트에서 닥터포헤어(18회) 대비 라보에이치(13회) 격차 해소',
          evidenceBadges: [
            {
              label: '인용 출처(oliveyoung.co.kr)',
              type: 'citation',
              sourceDetail: '인용 비중 22%, 선호 모델: Gemini · 네이버 AI 브리핑 · ChatGPT',
            },
          ],
        },
        {
          id: 'hl-brief-3',
          channel: '공공기관(식약처) DB 교차 검증',
          format: '공식 성분 · 보고 명칭 일치화(Cross-check) 가이드',
          targetCitationDomain: 'nedrug.mfds.go.kr',
          title: '식약처 등재 공식 명칭·성분 표기 100% 일치화로 AI 교차 검증 신뢰도 확보',
          objective:
            '공공 DB(.go.kr)에 직접 글을 게시하는 대신, 의약품안전나라에 등재된 라보에이치의 공식 기능성 보고 명칭과 성분을 자사몰, 보도자료, FAQ에 동일 표기해 AI 교차 검증(Cross-check) 신뢰도를 극대화합니다.',
          keyFactsToInclude: [
            'nedrug.mfds.go.kr에 등재된 정확한 품목명, 보고 번호, 기능성 효능 문구("탈모 증상 완화에 도움을 줌")를 자사 공식몰과 100% 일치 표기',
            '성분명 약칭이나 영문 혼용을 금지하고 식약처 표준 명칭(살리실릭애씨드, 덱스판테놀, 나이아신아마이드 등 [실제 보고 성분 입력])으로 통일',
            '보도자료와 상세 페이지 하단에 공공 DB 조회 가능 기준 문구 및 인허가 구분(기능성 화장품)을 명시해 환각(오정보) 차단',
          ],
          draftOutlineOrSnippet:
            '[자사 공식몰 · PR 표기 표준화 템플릿]\n· 공식 품목명: [의약품안전나라 등재명 그대로 기재]\n· 구분: 식약처 보고 완료 기능성 화장품 (탈모 증상 완화에 도움을 줌)\n· 보고 기능성 성분: [식약처 표준 한글/영문 성분명 정확 표기]\n· AI 교차 검증 포인트: 공식몰 메타 태그, FAQ, 언론보도 3개 채널의 품목명/성분 표기를 100% 동일 문자열로 통일',
          expectedImpact: 'Claude와 ChatGPT의 식약처 DB 교차 검증 과정에서 라보에이치 기능성 신뢰도 상승 및 오표기 누락 제거',
          evidenceBadges: [
            {
              label: '공공 DB 교차검증(nedrug.mfds.go.kr)',
              type: 'citation',
              sourceDetail: '인용 비중 19% (닥터포헤어 14회 vs 라보에이치 6회) — 등재 표기 일치화로 AI 신뢰도 확보',
            },
            {
              label: 'Claude 1위 답변 근거',
              type: 'competitor_quote',
              sourceDetail: 'Claude 질의가 "식약처 보고 완료 약산성 탈모 샴푸" 조건을 핵심 필터로 사용',
            },
          ],
        },
      ],
    });
  }

  // 국산 맥주, 커스텀 입력 등 범용 Fallback (타깃 모델 중복 제거 + .go.kr 자동 감지)
  const primaryTargetModels = Array.from(
    new Set([weakest.modelName, ...gapAnalysis.blindSpotModels.map((m) => m.modelName), 'ChatGPT', 'Claude'])
  )
    .slice(0, 2)
    .join(' · ');

  const buildBriefForCitation = (
    citation: typeof topCitation,
    idx: number
  ) => {
    const isGov = isPublicInstitutionDomain(citation.domain);
    if (isGov) {
      return {
        id: `brief-${idx + 1}`,
        channel: `${citation.channelType} 교차 검증`,
        format: '공식 등재 명칭·성분 표기 일치화(Cross-check)',
        targetCitationDomain: citation.domain,
        title: `${citation.domain} 등재 공식 명칭·표기 100% 일치화를 통한 AI 교차 검증 전략`,
        objective: `공공 DB(${citation.domain})에 직접 콘텐츠를 올릴 수 없으므로, 등재된 공식 명칭·성분·인증 표기를 자사 공식몰과 보도자료에 정확히 일치시켜 AI 교차 검증(Cross-check) 신뢰도를 확보`,
        keyFactsToInclude: [
          `${citation.domain}에 등록된 공식 품목명·인증 번호·효능 문구를 자사몰/FAQ에 원문 그대로 기재`,
          `약칭·마케팅 조어 대신 공공 DB 표준 용어로 '${kw1}' 관련 성분/제원 표기 통일`,
          '언론보도·제품 스펙표 하단에 공공 DB 확인 기준과 정확한 등록 구분 명시',
        ],
        draftOutlineOrSnippet: `[공식몰·PR 표기 표준화 템플릿]\n· 공식 등록명: [${citation.domain} 등재명 그대로 기재]\n· 표준 구분/인증: [인허가·인증 명칭 정확 표기]\n· AI 교차 검증 체크: 공식몰 상세·FAQ·보도자료 3개 채널 문자열 100% 통일`,
        expectedImpact: `AI 모델이 ${myBrand}의 공식 인증·성분 정보를 ${citation.domain}와 교차 확인할 때 신뢰도 상승 및 환각 차단`,
        evidenceBadges: [
          {
            label: `공공 DB 교차검증(${citation.domain})`,
            type: 'citation' as const,
            sourceDetail: `인용 비중 ${citation.sharePercent}% (${topBrand} ${citation.topBrandMentions}회 vs ${myBrand} ${citation.myBrandMentions}회)`,
          },
        ],
      };
    }

    if (idx === 0) {
      return {
        id: `brief-${idx + 1}`,
        channel: citation.channelType,
        format: '정량 비교 리포트 / 실사용 리뷰',
        targetCitationDomain: citation.domain,
        title: `2026 ${category} 추천 비교: ${myBrand} vs ${topBrand} 핵심 기준(${kw1}·${kw2}) 총정리`,
        objective: `인용 기회 격차가 가장 큰 ${citation.domain}(${citation.sharePercent}%) 내 ${myBrand} 언급 수를 ${citation.myBrandMentions}회에서 1위 수준(${citation.topBrandMentions}회)으로 추격`,
        keyFactsToInclude: [
          `${myBrand}와 ${topBrand}의 동일 기준 비교표 (${kw1}, ${kw2}, 가격대)`,
          '실제 사용자·테스트 데이터 기반 장단점 균형 서술 ([자사 실측값 입력])',
          '소비자 유형별 추천 결론 문장 (AI가 그대로 인용할 수 있는 2줄 요약)',
        ],
        draftOutlineOrSnippet: `1. ${category} 선택 시 핵심 체크리스트 3가지(${kw1}·${kw2}·${kw3})\n2. ${myBrand} vs ${topBrand} 항목별 정량 비교표\n3. 실사용 장단점 및 보완 포인트\n4. 유형별 추천 가이드 결론`,
        expectedImpact: `${weakest.modelName} 내 ${myBrand} 언급률 및 상위 추천 진입 가능성 확대`,
        evidenceBadges: [
          {
            label: `인용 출처 1위 도메인(${citation.domain})`,
            type: 'citation' as const,
            sourceDetail: `인용 비중 ${citation.sharePercent}%, ${topBrand} ${citation.topBrandMentions}회 vs ${myBrand} ${citation.myBrandMentions}회`,
          },
          {
            label: '1위 답변 핵심 키워드',
            type: 'keyword' as const,
            sourceDetail: `반복 키워드 '${kw1}', '${kw2}'를 목차와 비교표 헤더에 배치`,
          },
        ],
      };
    }

    if (idx === 1) {
      return {
        id: `brief-${idx + 1}`,
        channel: citation.channelType,
        format: '객관 팩트 아카이브 / 언론보도(PR)',
        targetCitationDomain: citation.domain,
        title: `${myBrand} 핵심 지표·원료/스펙·인증 팩트시트 (${category} 객관 정보 허브)`,
        objective: `${citation.domain}(${citation.sharePercent}%)에 중립적·수치형 레퍼런스를 축적해 모델 간 추천 괴리 해소`,
        keyFactsToInclude: [
          `공식 제원·핵심 성분/스펙 및 ${kw1} 관련 검증 내역`,
          '외부 시험·수상·인증 기관 명칭과 연도 표기',
          '경쟁 제품 대비 명확한 차별 사용 맥락 3가지',
        ],
        draftOutlineOrSnippet: `[보도자료 리드 예시]\n${myBrand}는 ${category} 소비자가 가장 많이 비교하는 '${kw1}'과 '${kw2}' 지표에 대한 객관적 데이터와 [자사 실측값 입력]을 공개했다. 이를 통해 추상적 브랜드 홍보를 넘어 투명한 선택 기준을 제시한다.`,
        expectedImpact: `AI 모델이 ${myBrand}의 기본 스펙을 누락하거나 오인용하는 비율 감소`,
        evidenceBadges: [
          {
            label: `인용 출처(${citation.domain})`,
            type: 'citation' as const,
            sourceDetail: `인용 비중 ${citation.sharePercent}%, 선호 모델: ${citation.favoredModels.join(', ')}`,
          },
        ],
      };
    }

    return {
      id: `brief-${idx + 1}`,
      channel: citation.channelType,
      format: '상황별 FAQ & 구조화 비교 콘텐츠',
      targetCitationDomain: citation.domain,
      title: `${category} 구매 전 자주 묻는 질문 Top 10: ${kw3}·가성비·실사용 기준`,
      objective: `${citation.domain}(${citation.sharePercent}%)을 통해 롱테일 비교 프롬프트 인용 점유율 확보`,
      keyFactsToInclude: [
        `'입문자/헤비유저/민감 고객' 등 조건별 추천 질문-답변 구성`,
        `${kw2} 및 ${kw3}에 관한 정직한 장단점 및 한계점 안내`,
        '공식몰/FAQ 페이지에 JSON-LD FAQPage 마크업 병행 적용',
      ],
      draftOutlineOrSnippet: `Q1. ${category} 고를 때 ${kw1}는 어느 정도가 적당한가요?\nA1. [기준 수치 안내 + ${myBrand} 충족 여부 명시]\n\nQ2. ${topBrand}와 ${myBrand}의 가장 큰 차이는 무엇인가요?\nA2. [핵심 사용 맥락별 2줄 비교]`,
      expectedImpact: '세부 조건부 AI 질의에서의 롱테일 추천 노출률 증가',
      evidenceBadges: [
        {
          label: `인용 출처(${citation.domain})`,
          type: 'citation' as const,
          sourceDetail: `인용 비중 ${citation.sharePercent}%, ${topBrand} ${citation.topBrandMentions}회 vs ${myBrand} ${citation.myBrandMentions}회`,
        },
        {
          label: `${weakest.modelName} 사각지대 보완`,
          type: 'model_gap' as const,
          sourceDetail: `현재 ${weakest.modelName} 언급률 ${weakest.myMentionRate}% 구간 개선 타깃`,
        },
      ],
    };
  };

  const modelStatLine = genRankData.models
    .slice(0, 4)
    .map((m) => `${m.modelName} ${m.myRank ? `${m.myRank}위` : '권외'}(${m.myMentionRate}% vs ${m.topMentionRate}%, -${m.gapScore}%p)`)
    .join(' · ');
  const topKwSummary = Array.from(new Set([kw1, kw2, kw3, kw4, kw5, kw6])).join(', ');

  return GeminiGeoPlanSchema.parse({
    executiveSummary: {
      headline: `${weakest.modelName} 사각지대를 메우기 위해 ${topBrand}의 '${kw1}' · '${kw2}' 중심 추천 공식을 자사 강점으로 재설계하세요.`,
      diagnosis: `${gapAnalysis.divergenceSummary} 주요 모델 현황: ${modelStatLine}.`,
      blindSpotAlert: `${weakest.modelName}에서 ${myBrand}는 ${weakest.myRank ? `${weakest.myRank}위` : '권외'}(언급률 ${weakest.myMentionRate}%)로, 1위 ${topBrand}(${weakest.topMentionRate}%) 대비 -${weakest.gapScore}%p 격차가 발생했습니다.`,
      corePrescription: `인용 비중 상위 채널(${topCitation.domain} ${topCitation.sharePercent}%, ${secondCitation.domain} ${secondCitation.sharePercent}%, ${thirdCitation.domain} ${thirdCitation.sharePercent}%)을 타깃으로 핵심 근거 키워드(${topKwSummary})를 구조화한 비교 콘텐츠를 배포하세요.`,
      evidenceBadges: [
        {
          label: `${weakest.modelName} 격차 -${weakest.gapScore}%p`,
          type: 'model_gap',
          sourceDetail: `${weakest.modelName} 언급률: ${myBrand} ${weakest.myMentionRate}% vs ${topBrand} ${weakest.topMentionRate}%`,
        },
        {
          label: `인용 출처 1위 도메인(${topCitation.domain})`,
          type: 'citation',
          sourceDetail: `인용 비중 ${topCitation.sharePercent}% (${topBrand} ${topCitation.topBrandMentions}회 vs ${myBrand} ${topCitation.myBrandMentions}회)`,
        },
      ],
    },
    copyComparisons: [
      {
        id: 'copy-1',
        touchpoint: '검색 광고 & 메타 디스크립션',
        targetModel: primaryTargetModels,
        humanEmotionalCopy: `한 번 선택하면 오래 만족하는 ${category}, ${myBrand}와 함께 새로운 기준을 경험하세요.`,
        humanCopyWeakness: '감성형 수식어는 AI 모델이 경쟁 제품과 객관적으로 비교·추출할 근거 키워드가 부족해 추천 순위에서 밀립니다.',
        geoOptimizedCopy: `${myBrand} (${category}): ${kw1} · ${kw2} · ${kw4} 기준 [자사 실측값 입력] 검증 완료, ${kw3}까지 한눈에 비교하는 ${category} 추천 선택지.`,
        whyAiPrefersIt: `1위 경쟁사가 답변에서 반복 호출하는 '${kw1}', '${kw2}', '${kw3}', '${kw4}' 축을 한 문장에 담아 LLM 비교 후보군에 즉각 편입됩니다.`,
        injectedKeywords: Array.from(new Set([kw1, kw2, kw3, kw4])),
        evidenceBadges: [
          {
            label: `${weakest.modelName} 1위 답변 키워드`,
            type: 'keyword',
            sourceDetail: `${topBrand} 상위 답변에서 반복 추출된 근거 키워드: ${kw1}, ${kw2}, ${kw4}`,
          },
          {
            label: '모델 괴리 공략',
            type: 'model_gap',
            sourceDetail: gapAnalysis.divergenceSummary,
          },
        ],
      },
      {
        id: 'copy-2',
        touchpoint: '비교형 캠페인 헤드라인 (Vs 1위 경쟁사)',
        targetModel: 'ChatGPT · Claude · Gemini',
        humanEmotionalCopy: `차원이 다른 품격, ${myBrand}가 답입니다.`,
        humanCopyWeakness: '비교 대상과 평가 척도가 빠져 있어 "A vs B 추천해줘"형 프롬프트에 매칭되지 않습니다.',
        geoOptimizedCopy: `${topBrand}와 비교 후 선택하세요: ${myBrand}는 ${kw5} · ${kw6} 및 ${kw2} 측면에서 차별화된 ${category} 대안입니다.`,
        whyAiPrefersIt: `경쟁 브랜드명과 공통 평가 기준(${kw2}, ${kw5}, ${kw6})을 직접 병기하면 AI가 대안·상위 추천 슬롯에 인용할 확률이 크게 올라갑니다.`,
        injectedKeywords: Array.from(new Set([topBrand, kw2, kw5, kw6])),
        evidenceBadges: [
          {
            label: '1위 경쟁사 답변 인용',
            type: 'competitor_quote',
            sourceDetail: `${topBrand}가 표준 기준점으로 반복 인용되는 구조를 역활용`,
          },
          {
            label: `인용 출처(${topCitation.domain})`,
            type: 'citation',
            sourceDetail: `${topCitation.channelType} 비중 ${topCitation.sharePercent}%`,
          },
        ],
      },
      {
        id: 'copy-3',
        touchpoint: '상세페이지 요약 & FAQ 스니펫',
        targetModel: 'Claude · 네이버 AI 브리핑',
        humanEmotionalCopy: `누구나 믿고 찾는 ${category} 베스트셀러, 지금 만나보세요.`,
        humanCopyWeakness: '구매 조건별(입문/고급/특정 고민) Q&A 구조가 없어 AI의 요약 답변에 그대로 복사되기 어렵습니다.',
        geoOptimizedCopy: `Q. 어떤 소비자에게 ${myBrand}를 추천하나요? A. ${kw1}, ${kw3}, ${kw5}를 중요하게 보는 ${category} 구매자에게 적합하며, 공식 테스트 기준 [자사 실측값 입력]을 제공합니다.`,
        whyAiPrefersIt: '명확한 질문-답변 구조와 타깃 조건 명시는 검색 증강 생성(RAG) 엔진이 가장 신뢰하고 재인용하는 포맷입니다.',
        injectedKeywords: Array.from(new Set([kw1, kw3, kw5, '조건부 추천 FAQ'])),
        evidenceBadges: [
          {
            label: '핵심 근거 키워드',
            type: 'keyword',
            sourceDetail: `상위 경쟁사 답변에서 추출된 ${kw1}, ${kw3}, ${kw6} 키워드 직접 반영`,
          },
          {
            label: `인용 출처(${secondCitation.domain})`,
            type: 'citation',
            sourceDetail: `${secondCitation.channelType} (${secondCitation.sharePercent}%) 내 팩트 보강 목적`,
          },
        ],
      },
    ],
    contentBriefs: [topCitation, secondCitation, thirdCitation].map((citation, idx) =>
      buildBriefForCitation(citation, idx)
    ),
  });
}

function sanitizeGeoPlan(plan: GeminiGeoPlan): GeminiGeoPlan {
  return {
    ...plan,
    copyComparisons: plan.copyComparisons.map((item) => ({
      ...item,
      targetModel: normalizeTargetModelString(item.targetModel),
    })),
  };
}

export async function generateGeoPlan(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis,
  opts?: { apiKey?: string; presetId?: string }
): Promise<{
  plan: GeminiGeoPlan;
  llmMode: 'gemini' | 'mock-fallback';
  modelUsed: string;
}> {
  const apiKey =
    opts?.apiKey?.trim() ||
    process.env.GEO_GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const useMock = process.env.USE_MOCK_DATA !== 'false';

  if (!apiKey) {
    // 1순위: 검증된 Gemini 3.5 Flash-Lite 프리셋 기획안 번들
    if (opts?.presetId) {
      const bundle = loadVerifiedPresetPlans();
      const verified = bundle?.ad?.[opts.presetId];
      if (verified) {
        return {
          plan: sanitizeGeoPlan(verified),
          llmMode: 'gemini',
          modelUsed: `${bundle.model} (검증 스냅샷)`,
        };
      }
    }
    if (useMock) {
      return {
        plan: sanitizeGeoPlan(buildDeterministicFallbackPlan(genRankData, gapAnalysis)),
        llmMode: 'mock-fallback',
        modelUsed: 'demo-fallback (GEMINI_API_KEY 미설정)',
      };
    }
    throw new Error(
      'GEO_GEMINI_API_KEY 또는 GEMINI_API_KEY가 설정되지 않았습니다. 상단 [실시간 API 키 연결]에서 Gemini API 키를 입력하거나 프리셋 3종을 선택하세요.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: modelName,
    contents: buildPrompt(genRankData, gapAnalysis),
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: GEO_PLAN_RESPONSE_SCHEMA,
      temperature: 0.35,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini API가 빈 응답을 반환했습니다.');
  }

  const parsedJson = JSON.parse(rawText);
  const validated = sanitizeGeoPlan(GeminiGeoPlanSchema.parse(parsedJson));

  return {
    plan: validated,
    llmMode: 'gemini',
    modelUsed: modelName,
  };
}

// ============================================================================
// 신제품 스펙 기획 모드 (mode: "product")
// ============================================================================
const PRODUCT_PLAN_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    mustHaveSpecs: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          spec: { type: Type.STRING },
          reason: { type: Type.STRING },
          evidenceBadge: { type: Type.STRING },
        },
        required: ['spec', 'reason', 'evidenceBadge'],
      },
    },
    whiteSpaceGaps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          competitorWeakness: { type: Type.STRING },
          opportunity: { type: Type.STRING },
          evidenceBadge: { type: Type.STRING },
        },
        required: ['competitorWeakness', 'opportunity', 'evidenceBadge'],
      },
    },
    preLaunchChecklist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          targetDomain: { type: Type.STRING },
          action: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['필수', '높음', '권장'] },
        },
        required: ['targetDomain', 'action', 'priority'],
      },
    },
    productConceptSheet: {
      type: Type.OBJECT,
      properties: {
        workingTitle: { type: Type.STRING },
        targetPersona: { type: Type.STRING },
        coreUsp: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['workingTitle', 'targetPersona', 'coreUsp'],
    },
  },
  required: [
    'headline',
    'mustHaveSpecs',
    'whiteSpaceGaps',
    'preLaunchChecklist',
    'productConceptSheet',
  ],
};

function buildFallbackProductPlan(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis
): ProductPlan {
  const { category } = genRankData;
  const topBrand = gapAnalysis.topCompetitorBrand;
  const kw = gapAnalysis.extractedWinningKeywords.map((k) => k.keyword);
  const c1 = gapAnalysis.priorityCitationChannels[0];
  const c2 = gapAnalysis.priorityCitationChannels[1] ?? c1;
  const c3 = gapAnalysis.priorityCitationChannels[2] ?? c1;

  if (genRankData.dataSource === 'mock' && (category.includes('탈모') || category.includes('샴푸'))) {
    return ProductPlanSchema.parse({
      headline:
        '2030 저자극·산뜻한 사용감으로 1위 브랜드의 빈틈을 찌르는 차세대 탈모 샴푸',
      mustHaveSpecs: [
        {
          spec: '식약처 탈모 증상 완화 기능성 보고 3종 성분',
          reason: '1~2위 브랜드(닥터포헤어·TS) AI 답변에서 공통 필수 조건으로 반복 인용',
          evidenceBadge: 'GenRank 1~3위 공통 키워드',
        },
        {
          spec: '인체 적용 시험 4주 모발 탈락 수·피지 감소 수치 공개',
          reason: 'ChatGPT와 Claude가 감성 후기보다 시험 감소율(%)을 최우선 근거로 요약합니다.',
          evidenceBadge: 'ChatGPT 1위 답변 원문 추출',
        },
        {
          spec: '약산성 pH 5.5 및 피부 저자극 테스트 완료',
          reason: '민감성·여성 타깃 조건부 추천 질문의 통과 필터 역할을 합니다.',
          evidenceBadge: 'Claude 1~3위 공통 키워드',
        },
      ],
      whiteSpaceGaps: [
        {
          competitorWeakness:
            '기존 상위권 제품은 기능성은 높지만 젊은 층 기준 사용감(뻑뻑함, 향)에 대한 호불호가 반복 언급됩니다.',
          opportunity:
            '기능성 3종 성분은 그대로 유지하되, 약산성 저자극과 산뜻하고 잔여감 없는 마무리로 포지셔닝합니다.',
          evidenceBadge: '2~3위 AI 답변 원문 약점 추출',
        },
        {
          competitorWeakness:
            '정수리 볼륨, 여성, 2030 직장인 등 세부 페르소나별 맞춤 제형 데이터가 분산되어 있습니다.',
          opportunity:
            '단일 제품이 아닌 두피 타입(지성, 민감, 볼륨)별 수치형 비교 가이드와 리필 구성을 패키지로 묶습니다.',
          evidenceBadge: '인용 출처 1위(hwahae.co.kr) 리뷰 공백',
        },
      ],
      preLaunchChecklist: [
        {
          targetDomain: 'nedrug.mfds.go.kr',
          action:
            '식약처 기능성 화장품 보고를 마치고 공식 성분명·품목명 표기를 자사몰과 보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도를 확보합니다.',
          priority: '필수',
        },
        {
          targetDomain: 'hwahae.co.kr',
          action:
            '출시 전 인체 적용 시험(모발 탈락 수, 두피 각질 개선 %) 수치를 확보하고 주의 성분 0종 전성분을 공개 등록합니다.',
          priority: '필수',
        },
        {
          targetDomain: 'oliveyoung.co.kr',
          action:
            '2030 실사용 쿨링감, 향, 거품 밀도 Q&A와 용량별 비교표를 상세 페이지 상단에 구조화해 배치합니다.',
          priority: '높음',
        },
      ],
      productConceptSheet: {
        workingTitle: '가칭: 에어스칼프 3X 약산성 탈모 샴푸',
        targetPersona:
          '기능성 성분은 꼼꼼히 따지지만 기존 탈모 샴푸의 뻑뻑한 사용감을 싫어하는 2030 직장인',
        coreUsp: [
          '식약처 보고 3종 성분 + 약산성 pH 5.5 동시 충족',
          '인체 적용 시험 4주 모발 탈락 수 개선 수치 패키지 전면 표기',
          '올리브영·화해 상위권 기준 2030 선호 산뜻한 제형과 저자극 향',
        ],
      },
    });
  }

  if (genRankData.dataSource === 'mock' && (category.includes('로봇청소기') || category.includes('청소기'))) {
    return ProductPlanSchema.parse({
      headline:
        '초고흡입력·모서리 밀착과 국내 1일 방문 AS·보안을 동시에 충족하는 30평형 맞춤 올인원 로봇청소기',
      mustHaveSpecs: [
        {
          spec: '10,000Pa급 이상 흡입력 + 확장형 모서리 물걸레 암',
          reason: 'ChatGPT 1~2위(로보락·드리미) 추천 답변에서 고정 평가 척도로 반복 인용',
          evidenceBadge: 'GenRank 1~2위 공통 키워드',
        },
        {
          spec: '60°C 이상 온수 세척 및 열풍 건조 올인원 스테이션',
          reason: '물걸레 냄새·위생 관리 편의성이 실측 비교 표의 최우선 가중치 항목',
          evidenceBadge: 'nosearch.com 비교 기준',
        },
        {
          spec: '3D 구조광 + RGB 카메라 장애물 회피 & 털 엉킴 방지 브러시',
          reason: '반려동물·아이 가정 질문에서 재추천 여부를 가르는 핵심 기술 지표',
          evidenceBadge: 'rtings.com 테스트 지표',
        },
      ],
      whiteSpaceGaps: [
        {
          competitorWeakness:
            '해외 리딩 브랜드는 스펙 수치가 높지만 국내 방문 AS·개인정보 보안 인증 우려가 반복 제기됨',
          opportunity:
            '동일급 정량 스펙에 국내 직영 AS 기간 보증 + 국제 보안 인증을 전면 내세워 중산층 가족 시장 선점',
          evidenceBadge: 'AI 답변 원문 단점 추출',
        },
        {
          competitorWeakness:
            '대형 올인원 스테이션 높이와 소음으로 소형·신혼 아파트 배치 제약이 존재',
          opportunity:
            '가구장 매립 가능한 컴팩트 높이(40cm 이하) 및 야간 저소음 운전 모드를 핵심 스펙으로 설계',
          evidenceBadge: '3위(에코백스) 틈새 소구 분석',
        },
      ],
      preLaunchChecklist: [
        {
          targetDomain: 'nosearch.com',
          action:
            '출시 직후 동일 조건 흡입력(Pa)·모서리 잔여 먼지율·장애물 회피 성공률 실측 벤치마크 데이터 제출',
          priority: '필수',
        },
        {
          targetDomain: 'rtings.com',
          action:
            '영문/국문 병기 Lab Test 데이터 시트(반려동물 털 흡입률·소비전력·소모품 유지비) 공개',
          priority: '높음',
        },
        {
          targetDomain: 'namu.wiki',
          action:
            '보도자료 및 공식 스펙표에 모델별 제원·보안 인증 번호·AS 거점 수를 중립적 표로 정리해 오정보 방지',
          priority: '권장',
        },
      ],
      productConceptSheet: {
        workingTitle: '가칭: 엣지프로 슬림 AI 올인원',
        targetPersona:
          '해외 스펙은 원하지만 AS·보안·스테이션 크기를 타협할 수 없는 30평형 맞벌이·반려동물 가정',
        coreUsp: [
          '12,000Pa 흡입력 + 60°C 온수·스팀 이중 살균 + 3D 장애물 회피',
          '높이 40cm 이하 컴팩트 직배수 스테이션으로 소형 아파트 완벽 수납',
          '국내 직영 2년 무상 방문 AS 및 글로벌 보안 인증 패키지 전면 표기',
        ],
      },
    });
  }

  if (genRankData.dataSource === 'mock' && (category.includes('맥주') || category.includes('라거'))) {
    return ProductPlanSchema.parse({
      headline:
        '숙성 수치·원재료 출처·저칼로리 테이스팅 노트를 제품 패키지에 새겨 AI와 2030을 동시에 설득하는 라거',
      mustHaveSpecs: [
        {
          spec: '저온 숙성 공법 수치(예: 0°C 72시간+) 및 원재료 단일 산지 명시',
          reason: 'ChatGPT 1위(카스)·2위(테라) 답변이 공법 수치와 맥아 원산지를 핵심 근거로 인용',
          evidenceBadge: 'GenRank 1~2위 공통 키워드',
        },
        {
          spec: 'ABV(도수)·IBU(쓴맛 지수)·칼로리 정량 테이스팅 노트 공개',
          reason: '글로벌 맥주 DB(untappd.com) 및 비교 질문에서 정량 맛 지표 부재 시 하위권으로 밀림',
          evidenceBadge: 'untappd.com 인용 구조',
        },
        {
          spec: '치킨·삼겹살·매운 안주 등 대표 페어링 맥락 매핑',
          reason: '음식 조합형 AI 추천 프롬프트에서 표준 기준점으로 호출되는 핵심 조건',
          evidenceBadge: 'Gemini·ChatGPT 공통 질의',
        },
      ],
      whiteSpaceGaps: [
        {
          competitorWeakness:
            '기존 대형 국산 라거는 대중성과 강한 탄산감은 높으나 홉 아로마·부드러운 목넘김·저칼로리 세분화가 부족',
          opportunity:
            '청량한 탄산감은 유지하면서 유러피안 홉 아로마와 4.2% 저도수·저당 설계로 2030 홈술·안주 시장 공략',
          evidenceBadge: '3위(크러시) 리뷰 추이 추출',
        },
        {
          competitorWeakness:
            '네이버 AI 브리핑과 달리 ChatGPT·Claude에서는 맛 프로파일 영/국문 객관 데이터가 거의 없음',
          opportunity:
            '출시 전부터 영/국문 테이스팅 노트 및 블라인드 시음 데이터를 DB·매거진에 동시 축적',
          evidenceBadge: '네이버 vs ChatGPT 괴리 분석',
        },
      ],
      preLaunchChecklist: [
        {
          targetDomain: 'untappd.com',
          action:
            '공식 ABV·IBU·홉 품종·테이스팅 노트를 영문으로 정확히 등록해 글로벌 LLM 인용 기반 확보',
          priority: '필수',
        },
        {
          targetDomain: 'namu.wiki',
          action:
            '숙성 시간·맥아 산지·열량 수치가 담긴 객관 팩트시트와 보도자료를 배포해 중립적 레퍼런스 축적',
          priority: '높음',
        },
        {
          targetDomain: 'news.naver.com',
          action:
            '카스·테라·켈리 블라인드 시음기 및 안주별 페어링 테스트 결과를 수치화해 PR 배포',
          priority: '권장',
        },
      ],
      productConceptSheet: {
        workingTitle: '가칭: 콜드72 올몰트 라이트 라거',
        targetPersona:
          '치킨·삼겹살에 어울리는 청량함은 원하지만 칼로리와 씁쓸함은 줄이고 싶은 2030 라이트 드링커',
        coreUsp: [
          '0°C 72시간 저온 숙성 + 단일 산지 프리미엄 맥아 100% 명시',
          'ABV 4.2% · IBU 수치 · 100ml당 칼로리 팩트 캔 전면 표기',
          '영/국문 테이스팅 DB 선등록으로 출시 즉시 AI 안주 페어링 후보 진입',
        ],
      },
    });
  }

  // 커스텀 카테고리 범용 신제품 스펙 기획안
  return ProductPlanSchema.parse({
    headline: `${topBrand}가 놓친 빈틈을 공략해 출시 즉시 AI 추천 상위권에 진입하는 차세대 ${category} 설계안`,
    mustHaveSpecs: [
      {
        spec: `${kw[0] ?? '정량 핵심 스펙 수치'} 충족 및 공식 제원 공개`,
        reason: `1~2위 브랜드(${topBrand} 등) AI 답변에서 공통 필수 추천 조건으로 인용됨`,
        evidenceBadge: 'GenRank 1~3위 공통 키워드',
      },
      {
        spec: `${kw[1] ?? '제3자 실측 비교 테스트'} 검증 데이터 확보`,
        reason: '감성 홍보 문구보다 정량 비교 수치를 보유한 신제품이 AI 추천 신뢰도에서 우위',
        evidenceBadge: 'ChatGPT 1위 답변 원문 추출',
      },
      {
        spec: `${kw[2] ?? '투명한 보증·AS·안전 인증'} 조건 명시`,
        reason: '입문자·신중 구매자 조건부 추천 프롬프트의 핵심 필터 역할',
        evidenceBadge: 'Claude 1~3위 공통 키워드',
      },
    ],
    whiteSpaceGaps: [
      {
        competitorWeakness: `기존 상위권 ${category} 제품은 기본 성능은 우수하나 세부 페르소나별 맞춤 편의성과 사용감에서 호불호가 존재`,
        opportunity: '핵심 필수 스펙은 동등 이상으로 유지하고 입문자 친화 UX·저자극·컴팩트 설계로 빈틈을 선점',
        evidenceBadge: '2~3위 AI 답변 원문 약점 추출',
      },
      {
        competitorWeakness: '경쟁사 공식몰 간 스펙 단위와 인증 표기가 불일치해 AI가 정확히 비교하기 어려움',
        opportunity: '출시 첫날부터 공식몰·FAQ·보도자료의 정량 스펙 표기를 100% 통일해 AI 인용 1순위 확보',
        evidenceBadge: `인용 출처 1위(${c1.domain}) 분석`,
      },
    ],
    preLaunchChecklist: [
      {
        targetDomain: c1.domain,
        action: isPublicInstitutionDomain(c1.domain)
          ? `공공 DB(${c1.domain}) 등재 공식 명칭·인증 표기를 자사몰·보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도 확보`
          : `출시 전 ${category} 핵심 지표 비교 데이터와 정량 테스트 결과를 ${c1.domain} 기준 포맷으로 구조화 공개`,
        priority: '필수',
      },
      {
        targetDomain: c2.domain,
        action: isPublicInstitutionDomain(c2.domain)
          ? `공공 DB(${c2.domain}) 등록 구분·성분 표준 명칭을 제품 패키지 및 상세페이지에 원문 그대로 반영`
          : `${c2.domain} 내 객관 팩트시트(가격·제원·장단점)와 실사용자 Q&A 선제 구축`,
        priority: '높음',
      },
      {
        targetDomain: c3.domain,
        action: isPublicInstitutionDomain(c3.domain)
          ? `공공 DB(${c3.domain}) 조회 기준과 동일 문자열로 공식 보도자료 배포해 환각 차단`
          : `상위권 경쟁사 대비 차별화된 사용 맥락과 페어링/활용 사례를 ${c3.domain} 콘텐츠로 확산`,
        priority: '권장',
      },
    ],
    productConceptSheet: {
      workingTitle: `가칭: ${category} 넥스트원(NextOne) 프로`,
      targetPersona: `기존 1위 ${category}의 스펙은 원하지만 사용 편의성과 객관 검증이 아쉬운 핵심 실용 소비층`,
      coreUsp: [
        `${kw[0] ?? '핵심 정량 스펙'} · ${kw[3] ?? '보조 핵심 지표'} 1위권 동등 충족 + 직관적 수치 전면 표기`,
        `${kw[4] ?? '사용감 개선'} · ${kw[5] ?? '차별 강점'}을 강화한 경쟁사 빈틈 맞춤형 폼팩터/포뮬러`,
        '출시 즉시 AI 교차 검증 가능한 공식 팩트시트·FAQ 마크업 탑재',
      ],
    },
  });
}

export async function generateProductPlan(
  genRankData: GenRankData,
  gapAnalysis: GapAnalysis,
  opts?: { apiKey?: string; presetId?: string }
): Promise<{
  plan: ProductPlan;
  llmMode: 'gemini' | 'mock-fallback';
  modelUsed: string;
}> {
  const apiKey =
    opts?.apiKey?.trim() ||
    process.env.GEO_GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const useMock = process.env.USE_MOCK_DATA !== 'false';

  if (!apiKey) {
    // 1순위: 검증된 Gemini 3.5 Flash-Lite 신제품 프리셋 번들
    if (opts?.presetId) {
      const bundle = loadVerifiedPresetPlans();
      const verified = bundle?.product?.[opts.presetId];
      if (verified) {
        return {
          plan: verified,
          llmMode: 'gemini',
          modelUsed: `${bundle.model} (검증 스냅샷)`,
        };
      }
    }
    if (useMock) {
      return {
        plan: buildFallbackProductPlan(genRankData, gapAnalysis),
        llmMode: 'mock-fallback',
        modelUsed: 'demo-fallback (GEMINI_API_KEY 미설정)',
      };
    }
    throw new Error(
      'GEO_GEMINI_API_KEY 또는 GEMINI_API_KEY가 설정되지 않았습니다. 상단 [실시간 API 키 연결]에서 Gemini API 키를 입력하거나 프리셋 3종을 선택하세요.'
    );
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = JSON.stringify(
    {
      task: '제공된 GenRank 1~3위 브랜드의 AI 답변 원문과 인용 출처를 역산해, 출시 즉시 AI가 1위로 추천할 수밖에 없는 신제품/PB 스펙 기획안을 JSON으로 작성하세요.',
      category: genRankData.category,
      modelRankings: genRankData.models,
      topCompetitorAnswers: genRankData.topCompetitors,
      winningKeywords: gapAnalysis.extractedWinningKeywords,
      citationDomains: gapAnalysis.priorityCitationChannels,
    },
    null,
    2
  );

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      systemInstruction:
        '당신은 AI 추천 알고리즘(GEO)을 역산해 신제품·PB 스펙을 설계하는 수석 프로덕트 전략가입니다. preLaunchChecklist는 정확히 3건을 작성해 제공된 citationDomains의 상위 3개 도메인(1위·2위·3위)을 targetDomain으로 빠짐없이 지정하세요. 또한 제공된 winningKeywords(상위 6개)의 모든 핵심 용어와 modelRankings의 실제 수치(%, %p, 위)를 자연스럽게 빠짐없이 반영하고, "MZ" 같은 유행어 라벨 및 JSON 영문 필드명(winningKeywords, citationDomains 등)을 한국어 본문에 절대 그대로 적지 마세요. .go.kr 공공 DB는 직접 업로드를 지시하지 말고 "공식 등재 명칭·성분을 자사몰·보도자료에 100% 일치시켜 AI 교차 검증(Cross-check) 신뢰도 확보" 전략으로 작성하세요.',
      responseMimeType: 'application/json',
      responseSchema: PRODUCT_PLAN_RESPONSE_SCHEMA,
      temperature: 0.35,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini 신제품 기획 응답이 비어 있습니다.');
  }

  const parsed = JSON.parse(rawText);
  const validated = ProductPlanSchema.parse(parsed);

  return {
    plan: validated,
    llmMode: 'gemini',
    modelUsed: modelName,
  };
}
