import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type { AbPersonaResult, AbTestResponse } from './types';

const PERSONAS = [
  {
    persona: '성분·스펙 꼼꼼형',
    profile: '수치·인증·정량 근거를 교차 확인한 뒤 구매',
  },
  {
    persona: '가성비 중시형',
    profile: '비교 대상과 핵심 효용 대비 가격 효율을 따짐',
  },
  {
    persona: '카테고리 입문자',
    profile: '무엇이 좋은지 몰라 AI의 명확한 선택 기준과 Q&A를 신뢰',
  },
  {
    persona: '브랜드 신뢰 중시형',
    profile: '익숙한 브랜드 톤앤매너와 부담 없는 대중적 인상을 중시',
  },
  {
    persona: '문제 해결 급박형',
    profile: '당장 내 고민(지성, 반려동물, 회식 등)을 해결할 구체 조건을 탐색',
  },
] as const;

const AB_TEST_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    choices: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          persona: { type: Type.STRING },
          selected: { type: Type.STRING, enum: ['A', 'B'] },
          reason: { type: Type.STRING },
        },
        required: ['persona', 'selected', 'reason'],
      },
    },
  },
  required: ['choices'],
};

function scoreCopyObjectively(copy: string, winningKeywords: string[]): number {
  let score = 0;
  const lower = copy.toLowerCase();
  if (/\d+%|\d+pa|\d+°c|\d+db|ph\s*\d|3종|4주|2026/i.test(copy)) score += 3;
  if (/비교|식약처|인증|임상|테스트|인체\s*적용|공식|보고|as|보안|원재료/i.test(copy)) score += 3;
  if (/q\.|a\.|추천하나요|적합/i.test(copy)) score += 2;
  for (const kw of winningKeywords.slice(0, 6)) {
    const firstTok = kw.toLowerCase().split(/[\s·,/]+/)[0];
    if (firstTok && firstTok.length >= 2 && lower.includes(firstTok)) {
      score += 1;
    }
  }
  return score;
}

function buildDeterministicAbTest(params: {
  category: string;
  humanCopy: string;
  geoCopy: string;
  winningKeywords: string[];
  geoIsOptionA: boolean;
}): AbTestResponse {
  const geoScore = scoreCopyObjectively(params.geoCopy, params.winningKeywords);
  const humanScore = scoreCopyObjectively(params.humanCopy, params.winningKeywords);
  const geoClearlyStronger = geoScore >= humanScore + 2;

  const personas: AbPersonaResult[] = PERSONAS.map((p, idx) => {
    const humanWins = idx === 3 && !/자사\s*실측/.test(params.geoCopy) ? true : idx === 3;
    const winner: 'geo' | 'human' =
      geoClearlyStronger && !humanWins
        ? 'geo'
        : idx === 3
          ? 'human'
          : 'geo';

    const reasonsByPersona: Record<string, { geo: string; human: string }> = {
      '성분·스펙 꼼꼼형': {
        geo: '성분과 수치, 검증 기준이 명확히 적혀 있어 AI 비교 답변에서 객관적인 우위를 바로 확인할 수 있습니다.',
        human: '친근한 설명은 좋지만 구체적인 스펙 근거가 부족해 비교 판단이 보류됩니다.',
      },
      '가성비 중시형': {
        geo: '1위 경쟁사와 같은 평가 기준을 한눈에 대조할 수 있어 의사 결정에 드는 탐색 시간이 줄어듭니다.',
        human: '분위기 위주 문구라 경쟁 제품 대비 실질적인 이득이 모호합니다.',
      },
      '카테고리 입문자': {
        geo: '어떤 기준으로 골라야 하는지 핵심 키워드와 조건이 정리되어 있어 처음 구매할 때도 이해하기 쉽습니다.',
        human: '추상적인 수식어가 많아 입문자 입장에서 선택 근거를 찾기 어렵습니다.',
      },
      '브랜드 신뢰 중시형': {
        geo: '객관 지표는 꼼꼼하지만 딱딱한 스펙 나열보다 익숙한 브랜드 톤이 더 친근하게 다가옵니다.',
        human: '부드럽고 익숙한 대중적 브랜드 이미지 톤이 심리적 거부감을 낮춰 줍니다.',
      },
      '문제 해결 급박형': {
        geo: '고민 조건과 검증 포인트를 바로 연결해 AI가 즉시 추천 후보 1순위로 꼽기 유리합니다.',
        human: '내 상황에 맞는 해결책인지 한눈에 드러나지 않아 이탈할 가능성이 높습니다.',
      },
    };

    return {
      persona: p.persona,
      profile: p.profile,
      winner,
      reason: reasonsByPersona[p.persona]?.[winner] ?? 'AI 추천 근거 명확성 기준 평가',
    };
  });

  const geoWins = personas.filter((p) => p.winner === 'geo').length;
  const geoAdoptionRate = Math.round((geoWins / personas.length) * 100);
  const humanAdoptionRate = 100 - geoAdoptionRate;

  return {
    personas,
    humanAdoptionRate,
    geoAdoptionRate,
    liftPoints: geoAdoptionRate - humanAdoptionRate,
    blindMapping: {
      optionA: params.geoIsOptionA ? 'geo' : 'human',
      optionB: params.geoIsOptionA ? 'human' : 'geo',
    },
    llmMode: 'mock-fallback',
    modelUsed: 'persona-blind-evaluator (GEMINI_API_KEY 미설정)',
  };
}

export async function runAbBlindTest(params: {
  category: string;
  myBrand: string;
  humanCopy: string;
  geoCopy: string;
  winningKeywords: string[];
  topCompetitorBrand?: string;
  apiKeyOverride?: string;
}): Promise<AbTestResponse> {
  const geoIsOptionA = Math.random() < 0.5;
  const optionA = geoIsOptionA ? params.geoCopy : params.humanCopy;
  const optionB = geoIsOptionA ? params.humanCopy : params.geoCopy;

  const apiKey =
    params.apiKeyOverride?.trim() ||
    process.env.GEO_GEMINI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const useMock = process.env.USE_MOCK_DATA !== 'false';

  if (!apiKey) {
    if (useMock) {
      return buildDeterministicAbTest({
        category: params.category,
        humanCopy: params.humanCopy,
        geoCopy: params.geoCopy,
        winningKeywords: params.winningKeywords,
        geoIsOptionA,
      });
    }
    throw new Error('GEO_GEMINI_API_KEY 또는 GEMINI_API_KEY가 설정되지 않아 A/B 블라인드 테스트를 실행할 수 없습니다.');
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = JSON.stringify(
    {
      task: `사용자가 AI에게 "${params.category} 추천해줘"라고 질문했을 때, 아래 5가지 소비자 페르소나 관점에서 Option A와 Option B 중 AI가 1순위로 채택·인용하기 더 적합한 카피 하나만 블라인드로 선택하세요. 각 페르소나마다 1줄 한국어 사유를 작성하세요.`,
      optionA,
      optionB,
      personas: PERSONAS.map((p) => ({ name: p.persona, trait: p.profile })),
      referenceKeywords: params.winningKeywords.slice(0, 5),
      competitorContext: params.topCompetitorBrand ?? '시장 1위 경쟁사',
    },
    null,
    2
  );

  const response = await ai.models.generateContent({
    model: modelName,
    contents: prompt,
    config: {
      systemInstruction:
        '당신은 공정한 소비자 페르소나 블라인드 평가기입니다. Option A와 Option B 중 어떤 것이 더 우수할지 편견 없이 각 페르소나 특성대로 A 또는 B를 선택하고 JSON으로만 응답하세요.',
      responseMimeType: 'application/json',
      responseSchema: AB_TEST_SCHEMA,
      temperature: 0.4,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini A/B 테스트 응답이 비어 있습니다.');
  }

  const parsed = JSON.parse(rawText) as {
    choices: Array<{ persona: string; selected: 'A' | 'B'; reason: string }>;
  };

  const personas: AbPersonaResult[] = PERSONAS.map((p, idx) => {
    const match =
      parsed.choices.find((c) => c.persona.includes(p.persona.slice(0, 4))) ??
      parsed.choices[idx];
    const selected = match?.selected === 'B' ? 'B' : 'A';
    const winner: 'geo' | 'human' =
      (selected === 'A' && geoIsOptionA) || (selected === 'B' && !geoIsOptionA)
        ? 'geo'
        : 'human';
    return {
      persona: p.persona,
      profile: p.profile,
      winner,
      reason: match?.reason || '추천 질문 적합도 기준 평가',
    };
  });

  const geoWins = personas.filter((p) => p.winner === 'geo').length;
  const geoAdoptionRate = Math.round((geoWins / personas.length) * 100);
  const humanAdoptionRate = 100 - geoAdoptionRate;

  return {
    personas,
    humanAdoptionRate,
    geoAdoptionRate,
    liftPoints: geoAdoptionRate - humanAdoptionRate,
    blindMapping: {
      optionA: geoIsOptionA ? 'geo' : 'human',
      optionB: geoIsOptionA ? 'human' : 'geo',
    },
    llmMode: 'gemini',
    modelUsed: modelName,
  };
}
