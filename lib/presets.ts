import type { DemoPreset, ProductPreset } from './types';

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'hair-loss-shampoo',
    title: '탈모 샴푸: 1위 브랜드 인용 출처 역추적 전략',
    category: '탈모 샴푸',
    myBrand: '라보에이치(LABO-H)',
    tag: '인용 출처 역추적',
    summary:
      '화해, 올리브영, 식약처 공공 DB에서 1위 닥터포헤어가 인용되는 구조와 -41%p 격차를 역설계합니다.',
  },
  {
    id: 'robot-vacuum',
    title: '로봇청소기: ChatGPT 사각지대 탈출 기획',
    category: '로봇청소기',
    myBrand: '삼성 비스포크 AI 스팀',
    tag: '사각지대 돌파',
    summary:
      '네이버와 Gemini 강세 대비 ChatGPT 미노출 구간을 1위 로보락 스펙 키워드로 역전합니다.',
  },
  {
    id: 'korean-beer',
    title: '국산 맥주: 네이버 vs ChatGPT 추천 괴리 공략',
    category: '국산 맥주',
    myBrand: '켈리(Kelly)',
    tag: '모델 괴리 공략',
    summary:
      '네이버 AI 브리핑 2위 대비 ChatGPT, Claude 하위권 원인을 테이스팅과 원재료 데이터로 해소합니다.',
  },
];

export const PRODUCT_PRESETS: ProductPreset[] = [
  {
    id: 'hair-loss-shampoo',
    title: '탈모 샴푸: 2030 저자극 차세대 신제품 스펙 기획',
    category: '탈모 샴푸',
    tag: '뷰티 · 헬스 신제품',
    summary:
      '식약처 기능성 보고 3종 성분은 충족하고, 기존 제품의 뻑뻑함과 향 불호 빈틈을 공략합니다.',
  },
  {
    id: 'robot-vacuum',
    title: '로봇청소기: AI 추천 1위 조건 역산 신모델 기획',
    category: '로봇청소기',
    tag: '테크 · 가전 신제품',
    summary:
      '흡입력(Pa), 모서리 세척, 저소음, 직영 AS 4대 필수 조건과 소형 아파트 틈새 스펙을 역산합니다.',
  },
  {
    id: 'korean-beer',
    title: '국산 맥주: ChatGPT · 네이버 동시 공략 PB 라거 기획',
    category: '국산 맥주',
    tag: '식음료 신제품',
    summary:
      '숙성 공법 수치, 원재료 출처, 안주 페어링 키워드를 기획 단계부터 내장한 라거 컨셉입니다.',
  },
];

export function findPresetById(presetId?: string): DemoPreset | undefined {
  if (!presetId) return undefined;
  return DEMO_PRESETS.find((preset) => preset.id === presetId);
}
