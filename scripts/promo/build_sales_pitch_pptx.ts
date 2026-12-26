import fs from 'node:fs';
import path from 'node:path';
import PptxGenJS from 'pptxgenjs';

const ASSETS = '/home/antigravity/deliverables/assets';
const OUT_PPTX = '/home/antigravity/deliverables/GEO-Ad_Planner_Sales_Pitch.pptx';

const FONT = '맑은 고딕';
const BG_DARK = '070B14';
const CARD_DARK = '0F172A';
const CARD_DARK_ALT = '162035';
const BORDER_DARK = '233047';
const BG_LIGHT = 'F6F8FB';
const WHITE = 'FFFFFF';
const TEXT_DARK = '0B0F19';
const TEXT_SUB = '334155';
const TEXT_MUTED = '64748B';
const TEXT_LIGHT_MUTED = '94A3B8';
const BLUE = '2563EB';
const CYAN = '38BDF8';
const EMERALD = '059669';
const MINT = '6EE7B7';
const ORANGE = 'EA580C';
const AMBER = 'FBBF24';
const CRIMSON = 'DC2626';

function img(name: string): string {
  const full = path.join(ASSETS, name);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing screenshot asset: ${full}`);
  }
  return full;
}

function addFooter(slide: PptxGenJS.Slide, pageNo: number, dark = false) {
  const col = dark ? TEXT_LIGHT_MUTED : TEXT_MUTED;
  const lineCol = dark ? '1E293B' : 'DCE3EC';
  slide.addShape('rect' as PptxGenJS.ShapeType, {
    x: 0.6,
    y: 6.96,
    w: 12.13,
    h: 0.015,
    fill: { color: lineCol },
    line: { color: lineCol },
  });
  slide.addText('출처: GenRank.com  ·  GEO-Ad Planner v2 (GenRank.com API v2 · 2026.12.20 v7.2 실측 연동 검증)', {
    x: 0.6,
    y: 7.02,
    w: 9.8,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9,
    bold: true,
    color: col,
  });
  slide.addText(`${String(pageNo).padStart(2, '0')} / 10`, {
    x: 11.4,
    y: 7.02,
    w: 1.33,
    h: 0.3,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color: dark ? CYAN : BLUE,
    align: 'right',
  });
}

function addKicker(slide: PptxGenJS.Slide, text: string, color: string, x = 0.6, y = 0.36) {
  slide.addText(text, {
    x,
    y,
    w: 9.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9.5,
    bold: true,
    color,
    charSpacing: 1.6,
  });
}

async function main() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = 'GEO-Ad Planner v2';
  pptx.title = 'GEO-Ad Planner v2 — 세일즈 & GenRank.com 공모전 피치덱';

  // =========================================================================
  // SLIDE 1: Cover — Obsidian Keynote Hero + Live Landing Screenshot
  // =========================================================================
  const s1 = pptx.addSlide();
  s1.background = { color: BG_DARK };
  // Diagonal cobalt accent panel on right
  s1.addShape(pptx.ShapeType.parallelogram, {
    x: 6.95,
    y: -0.4,
    w: 7.1,
    h: 8.2,
    fill: { color: '0D1A33' },
    line: { color: '1E3A8A', width: 1 },
  });
  // Corner HUD ticks
  s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.1, fill: { color: BLUE }, line: { color: BLUE } });
  s1.addShape(pptx.ShapeType.snip1Rect, {
    x: 0.68,
    y: 0.92,
    w: 3.35,
    h: 0.42,
    fill: { color: BLUE },
    line: { color: CYAN, width: 1 },
  });
  s1.addText('GEO-AD PLANNER v2  ·  LIVE', {
    x: 0.68,
    y: 0.92,
    w: 3.35,
    h: 0.42,
    fontFace: FONT,
    fontSize: 10.5,
    bold: true,
    color: WHITE,
    align: 'center',
    valign: 'middle',
  });
  s1.addText('AI가 1위로 추천하는 공식,\n이제 5초 만에\n광고 시안으로.', {
    x: 0.68,
    y: 1.62,
    w: 5.95,
    h: 2.55,
    fontFace: FONT,
    fontSize: 38,
    bold: true,
    color: WHITE,
    lineSpacingMultiple: 1.2,
    valign: 'middle',
  });
  s1.addText('GenRank.com 추천·인용 데이터를 역설계해\n진단 → Proof of Data → A/B 검증 → 편집 가능 PPT·카드뉴스까지\n원클릭으로 뽑는 AI 추천 최적화 광고 스튜디오', {
    x: 0.68,
    y: 4.35,
    w: 5.75,
    h: 1.15,
    fontFace: FONT,
    fontSize: 13.5,
    color: 'CBD5E1',
    lineSpacingMultiple: 1.48,
  });
  // Metric pills
  [
    { k: 'AI 서비스', v: '6곳' },
    { k: '질문 데이터', v: '6,549개' },
    { k: '카테고리', v: '561개' },
  ].forEach((m, i) => {
    const mx = 0.68 + i * 1.92;
    s1.addShape(pptx.ShapeType.snip1Rect, {
      x: mx,
      y: 5.72,
      w: 1.78,
      h: 0.9,
      fill: { color: CARD_DARK },
      line: { color: BORDER_DARK, width: 1 },
    });
    s1.addText(m.k, { x: mx + 0.14, y: 5.84, w: 1.5, h: 0.24, fontFace: FONT, fontSize: 9, bold: true, color: CYAN });
    s1.addText(m.v, { x: mx + 0.14, y: 6.1, w: 1.5, h: 0.4, fontFace: FONT, fontSize: 17, bold: true, color: WHITE });
  });
  // Right device mockup with real landing screenshot
  s1.addShape(pptx.ShapeType.roundRect, {
    x: 6.82,
    y: 1.22,
    w: 5.95,
    h: 4.18,
    rectRadius: 0.12,
    fill: { color: CARD_DARK_ALT },
    line: { color: CYAN, width: 1.6 },
  });
  s1.addText('● ● ●   geo-ad-planner-ebhfprakvq-el.a.run.app', {
    x: 7.04,
    y: 1.32,
    w: 5.5,
    h: 0.28,
    fontFace: FONT,
    fontSize: 9,
    color: TEXT_LIGHT_MUTED,
  });
  s1.addImage({ path: img('01_landing.png'), x: 6.94, y: 1.68, w: 5.71, h: 3.57 });
  // Floating badge
  s1.addShape(pptx.ShapeType.roundRect, {
    x: 9.25,
    y: 5.58,
    w: 3.52,
    h: 0.56,
    rectRadius: 0.26,
    fill: { color: EMERALD },
    line: { color: WHITE, width: 1.5 },
  });
  s1.addText('✓  로그인 없이 5초 원클릭 체험', {
    x: 9.25,
    y: 5.58,
    w: 3.52,
    h: 0.56,
    fontFace: FONT,
    fontSize: 11.5,
    bold: true,
    color: WHITE,
    align: 'center',
    valign: 'middle',
  });
  addFooter(s1, 1, true);

  // =========================================================================
  // SLIDE 2: Meta Problem & Market Gap (문제와 사용자)
  // =========================================================================
  const s2 = pptx.addSlide();
  s2.background = { color: BG_LIGHT };
  s2.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: BG_DARK }, line: { color: BG_DARK } });
  addKicker(s2, '02 · PROBLEM & MARKET GAP (AI 추천 시대의 새로운 문제)', BLUE);
  s2.addText('우리가 만든 이 툴도,\n똑같은 GEO 사각지대 프레임으로 진단해봤습니다', {
    x: 0.6,
    y: 0.7,
    w: 12.1,
    h: 1.05,
    fontFace: FONT,
    fontSize: 28,
    bold: true,
    color: TEXT_DARK,
    lineSpacingMultiple: 1.22,
  });

  // Left card: Existing monitoring dashboards (muted)
  s2.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 2.02,
    w: 5.75,
    h: 4.55,
    rectRadius: 0.12,
    fill: { color: WHITE },
    line: { color: 'CBD5E1', width: 1.5 },
  });
  s2.addShape(pptx.ShapeType.rect, { x: 0.6, y: 2.02, w: 5.75, h: 0.56, fill: { color: 'E2E8F0' }, line: { color: 'E2E8F0' } });
  s2.addText('기존 순위 조회 · 일반 AI 툴의 한계', {
    x: 0.9, y: 2.02, w: 5.15, h: 0.56, fontFace: FONT, fontSize: 14, bold: true, color: '475569', valign: 'middle',
  });
  [
    { t: '단순 순위표만 제공', d: '"4위네요"에서 멈추고 왜 밀렸는지 처방 부재' },
    { t: '감성·추상형 카피 남발', d: '"혁신적인", "프리미엄" — AI 인용률 0%' },
    { t: '실행 에셋 제작 단절', d: '전략 문서를 디자이너가 다시 PPT·카드뉴스로 재작업' },
    { t: '효과 검증 근거 없음', d: '일반 LLM에 물으면 근거 도메인·수치가 할루시네이션' },
  ].forEach((row, i) => {
    const ry = 2.86 + i * 0.88;
    s2.addText(`✕  ${row.t}`, { x: 0.92, y: ry, w: 5.1, h: 0.32, fontFace: FONT, fontSize: 14, bold: true, color: CRIMSON });
    s2.addText(row.d, { x: 1.24, y: ry + 0.32, w: 4.78, h: 0.36, fontFace: FONT, fontSize: 11.5, color: TEXT_MUTED });
  });

  // Right card: GEO-Ad Planner v2 (Dark Hero)
  s2.addShape(pptx.ShapeType.roundRect, {
    x: 6.98,
    y: 2.02,
    w: 5.75,
    h: 4.55,
    rectRadius: 0.12,
    fill: { color: BG_DARK },
    line: { color: BLUE, width: 2.2 },
  });
  s2.addShape(pptx.ShapeType.rect, { x: 6.98, y: 2.02, w: 5.75, h: 0.56, fill: { color: BLUE }, line: { color: BLUE } });
  s2.addText('GEO-Ad Planner v2 의 돌파 공식', {
    x: 7.28, y: 2.02, w: 5.15, h: 0.56, fontFace: FONT, fontSize: 14, bold: true, color: WHITE, valign: 'middle',
  });
  [
    { t: 'AI 6곳 답변 원문 & 인용 역설계', d: '실측 사각지대(예: -29~-34%p)와 핵심 근거 키워드 자동 추출' },
    { t: '코드 기반 Proof of Data', d: 'LLM 자가 채점 금지 — 실측 매칭으로 0점 → 93~100점 증명' },
    { t: '브랜드 로고·철학 반영 완성 광고', d: 'LABO·H·BESPOKE AI·Kelly 완성 PPT 5종 + PNG 4장' },
    { t: 'Gemini 3.5 Flash-Lite 5인 A/B', d: '집행 전 채택률 상승폭(0% → 100%, +100%p) 실시간 검증' },
  ].forEach((row, i) => {
    const ry = 2.86 + i * 0.88;
    s2.addText(`✓  ${row.t}`, { x: 7.3, y: ry, w: 5.1, h: 0.32, fontFace: FONT, fontSize: 14, bold: true, color: CYAN });
    s2.addText(row.d, { x: 7.62, y: ry + 0.32, w: 4.78, h: 0.36, fontFace: FONT, fontSize: 11.5, color: 'CBD5E1' });
  });

  // Center VS badge
  s2.addShape(pptx.ShapeType.star12, { x: 6.26, y: 3.9, w: 0.82, h: 0.82, fill: { color: ORANGE }, line: { color: WHITE, width: 2 } });
  s2.addText('VS', { x: 6.26, y: 3.9, w: 0.82, h: 0.82, fontFace: FONT, fontSize: 13, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  addFooter(s2, 2, false);

  // =========================================================================
  // SLIDE 3: Why GenRank.com (실측 API v2 데이터 엔진)
  // =========================================================================
  const s3 = pptx.addSlide();
  s3.background = { color: BG_DARK };
  s3.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: CYAN }, line: { color: CYAN } });
  addKicker(s3, '03 · WHY GENRANK.COM (API v2 · 2026.12.20 v7.2 실측 엔진)', CYAN);
  s3.addText('GenRank.com 데이터가 없으면\n이 서비스는 성립하지 않습니다', {
    x: 0.6, y: 0.72, w: 6.4, h: 1.15, fontFace: FONT, fontSize: 30, bold: true, color: WHITE, lineSpacingMultiple: 1.2,
  });
  [
    {
      step: 'DATA 01',
      title: '한국 AI 6곳 사각지대 실시간 진단',
      desc: 'ChatGPT · 네이버 AI 브리핑 · Claude · Gemini\n구글 AI 개요 · 네이버 AI탭 언급률 격차 포착',
      col: BLUE,
    },
    {
      step: 'DATA 02',
      title: '1위 경쟁사 답변 원문 해부',
      desc: '상위 브랜드가 추천받는 정량 수치·스펙·페어링 키워드를\n답변 원문에서 추출해 자사 카피에 직접 주입',
      col: CYAN,
    },
    {
      step: 'DATA 03',
      title: '인용 출처 비중 & .go.kr 교차 검증',
      desc: '글로우픽·노써치·네이버 블로그 등 실제 도메인 타깃 브리프\n공공 DB(.go.kr)는 공식 표기 일치 전략으로 현실화',
      col: EMERALD,
    },
  ].forEach((b, i) => {
    const by = 2.15 + i * 1.48;
    s3.addShape(pptx.ShapeType.snip1Rect, { x: 0.6, y: by, w: 5.55, h: 1.25, fill: { color: CARD_DARK }, line: { color: b.col, width: 1.5 } });
    s3.addText(b.step, { x: 0.88, y: by + 0.16, w: 1.5, h: 0.24, fontFace: FONT, fontSize: 9.5, bold: true, color: b.col });
    s3.addText(b.title, { x: 0.88, y: by + 0.38, w: 4.95, h: 0.34, fontFace: FONT, fontSize: 15.5, bold: true, color: WHITE });
    s3.addText(b.desc, { x: 0.88, y: by + 0.74, w: 5.05, h: 0.44, fontFace: FONT, fontSize: 10.5, color: 'CBD5E1', lineSpacingMultiple: 1.28 });
  });
  // Right live screenshot
  s3.addShape(pptx.ShapeType.roundRect, { x: 6.45, y: 1.48, w: 6.3, h: 4.5, rectRadius: 0.1, fill: { color: CARD_DARK_ALT }, line: { color: CYAN, width: 1.4 } });
  s3.addImage({ path: img('02_summary_proof.png'), x: 6.57, y: 1.62, w: 6.06, h: 3.79 });
  s3.addText('실제 라이브 화면: 원클릭 프리셋 1(탈모 샴푸 · 라보에이치) 진단 & 근거 뱃지', {
    x: 6.57, y: 5.5, w: 6.06, h: 0.34, fontFace: FONT, fontSize: 10, bold: true, color: TEXT_LIGHT_MUTED, align: 'center',
  });
  addFooter(s3, 3, true);

  // =========================================================================
  // SLIDE 4: Proof of Data (결정론적 코드 채점: 0점 vs 100점)
  // =========================================================================
  const s4 = pptx.addSlide();
  s4.background = { color: BG_LIGHT };
  s4.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: EMERALD }, line: { color: EMERALD } });
  addKicker(s4, '04 · PROOF OF DATA (LLM 자가 채점 금지 · 코드 기반 결정론적 검증)', EMERALD);
  s4.addText('일반 AI 단독 기획 vs GenRank.com 연동 GEO 기획', {
    x: 0.6, y: 0.72, w: 12.1, h: 0.6, fontFace: FONT, fontSize: 28, bold: true, color: TEXT_DARK,
  });

  // Left: Generic AI = 0
  s4.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.58, w: 4.15, h: 3.65, rectRadius: 0.14, fill: { color: WHITE }, line: { color: 'CBD5E1', width: 1.4 } });
  s4.addText('일반 AI 단독 기획', { x: 0.92, y: 1.88, w: 3.5, h: 0.35, fontFace: FONT, fontSize: 14, bold: true, color: TEXT_MUTED });
  s4.addText('0점', { x: 0.92, y: 2.38, w: 3.5, h: 1.15, fontFace: FONT, fontSize: 64, bold: true, color: '94A3B8' });
  s4.addText('키워드 커버리지  0%\n인용 도메인 적중률  0%\n검증 데이터 포인트  0건', {
    x: 0.92, y: 3.75, w: 3.5, h: 1.15, fontFace: FONT, fontSize: 13.5, color: TEXT_MUTED, lineSpacingMultiple: 1.48,
  });

  // Middle: GenRank GEO = 100 (Real Live E2E)
  s4.addShape(pptx.ShapeType.roundRect, { x: 5.05, y: 1.58, w: 4.35, h: 3.65, rectRadius: 0.14, fill: { color: BG_DARK }, line: { color: EMERALD, width: 2.5 } });
  s4.addText('GenRank.com + Gemini 3.5 Flash-Lite', { x: 5.38, y: 1.88, w: 3.75, h: 0.35, fontFace: FONT, fontSize: 13, bold: true, color: MINT });
  s4.addText('100점', { x: 5.38, y: 2.32, w: 3.7, h: 1.15, fontFace: FONT, fontSize: 60, bold: true, color: WHITE });
  s4.addShape(pptx.ShapeType.roundRect, { x: 7.38, y: 2.58, w: 1.72, h: 0.44, rectRadius: 0.2, fill: { color: EMERALD }, line: { color: EMERALD } });
  s4.addText('+93~+100점', { x: 7.38, y: 2.58, w: 1.72, h: 0.44, fontFace: FONT, fontSize: 10.5, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  s4.addText('프리셋 3종 광고: 모두 0 → 100점\n로봇청소기 신제품: 0 → 100점\n은행(토스뱅크) 실측: 0 → 93점', {
    x: 5.38, y: 3.75, w: 3.8, h: 1.15, fontFace: FONT, fontSize: 13, bold: true, color: MINT, lineSpacingMultiple: 1.48,
  });

  // Right: Formula card
  s4.addShape(pptx.ShapeType.snip1Rect, { x: 9.7, y: 1.58, w: 3.03, h: 3.65, fill: { color: 'ECFDF5' }, line: { color: EMERALD, width: 1.5 } });
  s4.addText('lib/metrics.ts\n결정론적 채점 공식', { x: 9.98, y: 1.92, w: 2.48, h: 0.65, fontFace: FONT, fontSize: 13, bold: true, color: EMERALD, lineSpacingMultiple: 1.3 });
  s4.addText('• 키워드 매칭\n  가중치 40점\n\n• 인용 출처 적중\n  가중치 40점\n\n• 실측 수치 인용\n  가중치 20점\n  (건당 4점, 상한 20)', {
    x: 9.98, y: 2.75, w: 2.48, h: 2.25, fontFace: FONT, fontSize: 11.5, bold: true, color: TEXT_DARK, lineSpacingMultiple: 1.24,
  });

  // Bottom transparency bar
  s4.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 5.52, w: 12.13, h: 1.05, rectRadius: 0.1, fill: { color: WHITE }, line: { color: 'DCE3EC', width: 1.2 } });
  s4.addText('코드 기반 객관 검증 원칙 (LLM 자가 채점 배제 · 노이즈 키워드 정제)', { x: 0.92, y: 5.66, w: 7.5, h: 0.3, fontFace: FONT, fontSize: 12.5, bold: true, color: TEXT_DARK });
  s4.addText('마크다운 소제목·잘린 연도·genrank.com 자기 인용을 제거하고, 실제 AI 답변의 핵심 스펙 키워드 6개·상위 도메인 3개를 코드로 직접 대조해 93~100점을 검증했습니다.', {
    x: 0.92, y: 6.0, w: 11.5, h: 0.42, fontFace: FONT, fontSize: 12, color: TEXT_SUB,
  });
  addFooter(s4, 4, false);

  // =========================================================================
  // SLIDE 5: Finished Sales Ad Deliverable for GEO-Ad Planner Itself
  // =========================================================================
  const s5 = pptx.addSlide();
  s5.background = { color: BG_DARK };
  s5.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: ORANGE }, line: { color: ORANGE } });
  addKicker(s5, '05 · FINISHED AD DELIVERABLE (조언이 아닌, 즉시 발행 가능한 완성 광고)', AMBER);
  s5.addText('우리 앱도 이렇게 팔아야 합니다 — 완성 디스플레이 & 검색 광고 시안', {
    x: 0.6, y: 0.7, w: 12.1, h: 0.56, fontFace: FONT, fontSize: 25, bold: true, color: WHITE,
  });

  // Finished Display Hero Banner mockup for GEO-Ad Planner itself
  s5.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.5, w: 12.13, h: 3.15, rectRadius: 0.16, fill: { color: '0D1A33' }, line: { color: CYAN, width: 2.2 } });
  s5.addShape(pptx.ShapeType.roundRect, { x: 0.98, y: 1.85, w: 2.9, h: 0.38, rectRadius: 0.18, fill: { color: BLUE }, line: { color: CYAN, width: 1 } });
  s5.addText('GEO-AD PLANNER v2', { x: 0.98, y: 1.85, w: 2.9, h: 0.38, fontFace: FONT, fontSize: 10.5, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  s5.addText('데이터가 곧\n크리에이티브가 되다.', { x: 0.98, y: 2.38, w: 5.5, h: 1.32, fontFace: FONT, fontSize: 34, bold: true, color: WHITE, lineSpacingMultiple: 1.18 });
  s5.addText('철학: “전략 보고서에서 멈추지 말고, 브랜드 로고와 철학이 담긴 완성 광고를 5초 만에.”', {
    x: 0.98, y: 3.82, w: 7.1, h: 0.48, fontFace: FONT, fontSize: 12.5, bold: true, color: CYAN,
  });
  s5.addShape(pptx.ShapeType.roundRect, { x: 8.65, y: 1.88, w: 3.68, h: 2.36, rectRadius: 0.14, fill: { color: ORANGE }, line: { color: AMBER, width: 2 } });
  s5.addText('AI 6곳 · 6,549 질문\n→ 실 API 검증 100점\n→ A/B 채택률 100%\n→ PPT 5종 · PNG 4장', {
    x: 8.9, y: 2.15, w: 3.18, h: 1.8, fontFace: FONT, fontSize: 16.5, bold: true, color: WHITE, align: 'center', valign: 'middle', lineSpacingMultiple: 1.38,
  });

  // Finished Search Ad snippet below
  s5.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 4.92, w: 12.13, h: 1.72, rectRadius: 0.12, fill: { color: WHITE }, line: { color: 'CBD5E1', width: 1.5 } });
  s5.addText('AD  ·  geo-ad-planner-ebhfprakvq-el.a.run.app   ·   출처: GenRank.com', { x: 0.95, y: 5.14, w: 11.4, h: 0.28, fontFace: FONT, fontSize: 10.5, bold: true, color: EMERALD });
  s5.addText('[공식] GEO-Ad Planner v2 — 브랜드 로고·철학 반영 AI 추천 완성 광고 스튜디오', {
    x: 0.95, y: 5.48, w: 11.4, h: 0.4, fontFace: FONT, fontSize: 19, bold: true, color: BLUE,
  });
  s5.addText('로그인 없이 5초 원클릭 체험. GenRank.com API v2(2026.12.20 v7.2)와 Gemini 3.5 Flash-Lite로 AI 6곳 순위·인용 출처를 역설계(PoD 93~100점)하고, LABO·H·BESPOKE AI·Kelly 완성 PPT·카드뉴스를 즉시 추출합니다.', {
    x: 0.95, y: 5.95, w: 11.4, h: 0.56, fontFace: FONT, fontSize: 12, color: TEXT_SUB, lineSpacingMultiple: 1.35,
  });
  addFooter(s5, 5, true);

  // =========================================================================
  // SLIDE 6: Dual Mode Live Demo (광고 처방 + 신제품 스펙 기획)
  // =========================================================================
  const s6 = pptx.addSlide();
  s6.background = { color: BG_LIGHT };
  s6.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: BLUE }, line: { color: BLUE } });
  addKicker(s6, '06 · DUAL MODE LIVE DEMO (실제 배포 6개 AI 화면 시연)', BLUE);
  s6.addText('하나의 데이터로 두 가지 시장: 기존 브랜드 처방 & 신제품 역산', {
    x: 0.6, y: 0.7, w: 12.1, h: 0.58, fontFace: FONT, fontSize: 26, bold: true, color: TEXT_DARK,
  });

  // Left: Ad mode screenshot
  s6.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 1.5, w: 5.9, h: 5.1, rectRadius: 0.12, fill: { color: WHITE }, line: { color: BLUE, width: 1.8 } });
  s6.addShape(pptx.ShapeType.rect, { x: 0.6, y: 1.5, w: 5.9, h: 0.48, fill: { color: BLUE }, line: { color: BLUE } });
  s6.addText('TAB 01 · 광고·GEO 처방 모드 (AI 6곳 3×2 그리드 + 인라인 편집)', {
    x: 0.85, y: 1.5, w: 5.4, h: 0.48, fontFace: FONT, fontSize: 11.2, bold: true, color: WHITE, valign: 'middle',
  });
  s6.addImage({ path: img('03_models_copy.png'), x: 0.76, y: 2.12, w: 5.58, h: 3.49 });
  s6.addText('AI 6곳 사각지대 식별 → Before/After 카피 → [자사 실측값] 클릭 편집 시 PPT·PNG 즉시 동기화', {
    x: 0.76, y: 5.75, w: 5.58, h: 0.66, fontFace: FONT, fontSize: 11.2, bold: true, color: TEXT_SUB, align: 'center', valign: 'middle',
  });

  // Right: Product mode screenshot
  s6.addShape(pptx.ShapeType.roundRect, { x: 6.83, y: 1.5, w: 5.9, h: 5.1, rectRadius: 0.12, fill: { color: WHITE }, line: { color: EMERALD, width: 1.8 } });
  s6.addShape(pptx.ShapeType.rect, { x: 6.83, y: 1.5, w: 5.9, h: 0.48, fill: { color: EMERALD }, line: { color: EMERALD } });
  s6.addText('TAB 02 · 신제품 스펙 기획 모드 (브랜드명 없이 카테고리만 입력)', {
    x: 7.08, y: 1.5, w: 5.4, h: 0.48, fontFace: FONT, fontSize: 11.5, bold: true, color: WHITE, valign: 'middle',
  });
  s6.addImage({ path: img('10_product_mode.png'), x: 6.99, y: 2.12, w: 5.58, h: 3.49 });
  s6.addText('출시 전 AI 진입 필수 스펙 · 기존 1위 약점 기반 빈틈 기회 · R&D·인증 체크리스트 자동 설계', {
    x: 6.99, y: 5.75, w: 5.58, h: 0.66, fontFace: FONT, fontSize: 11.5, bold: true, color: TEXT_SUB, align: 'center', valign: 'middle',
  });
  addFooter(s6, 6, false);

  // =========================================================================
  // SLIDE 7: Instant Validation — 5-Persona A/B Blind Test & 4-Week KPI
  // =========================================================================
  const s7 = pptx.addSlide();
  s7.background = { color: BG_DARK };
  s7.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: EMERALD }, line: { color: EMERALD } });
  addKicker(s7, '07 · INSTANT VALIDATION & 4-WEEK KPI (실시간 A/B 검증 · 실행 KPI)', MINT);
  s7.addText('생성된 카피가 정말 통할까?\n5인 블라인드 A/B 테스트로 즉시 증명합니다', {
    x: 0.6, y: 0.72, w: 7.6, h: 1.08, fontFace: FONT, fontSize: 27, bold: true, color: WHITE, lineSpacingMultiple: 1.2,
  });
  // Giant metric callout top right
  s7.addShape(pptx.ShapeType.roundRect, { x: 8.65, y: 0.72, w: 4.08, h: 1.05, rectRadius: 0.14, fill: { color: EMERALD }, line: { color: MINT, width: 1.5 } });
  s7.addText('채택률  0% → 100%  (+100%p)', {
    x: 8.75, y: 0.88, w: 3.88, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: WHITE, align: 'center',
  });
  s7.addText('Gemini 3.5 Flash-Lite · 5대 소비자 페르소나', {
    x: 8.75, y: 1.35, w: 3.88, h: 0.28, fontFace: FONT, fontSize: 9.8, color: 'ECFDF5', align: 'center',
  });

  // Left: A/B test live screenshot
  s7.addShape(pptx.ShapeType.roundRect, { x: 0.6, y: 2.04, w: 5.95, h: 4.42, rectRadius: 0.1, fill: { color: CARD_DARK }, line: { color: BORDER_DARK, width: 1.5 } });
  s7.addImage({ path: img('04_ab_test.png'), x: 0.76, y: 2.2, w: 5.63, h: 3.52 });
  s7.addText('실제 화면: Gemini 3.5 Flash-Lite 5인 페르소나 블라인드 평가 리포트', { x: 0.76, y: 5.88, w: 5.63, h: 0.36, fontFace: FONT, fontSize: 10.2, bold: true, color: MINT, align: 'center' });

  // Right: Content briefs + KPI live screenshot
  s7.addShape(pptx.ShapeType.roundRect, { x: 6.8, y: 2.04, w: 5.93, h: 4.42, rectRadius: 0.1, fill: { color: CARD_DARK }, line: { color: BORDER_DARK, width: 1.5 } });
  s7.addImage({ path: img('05_briefs_kpi.png'), x: 6.96, y: 2.2, w: 5.61, h: 3.51 });
  s7.addText('실제 화면: 인용 도메인별 브리프(.go.kr 교차 검증) & 4주 추적 KPI', { x: 6.96, y: 5.88, w: 5.61, h: 0.36, fontFace: FONT, fontSize: 10.5, bold: true, color: CYAN, align: 'center' });
  addFooter(s7, 7, true);

  // =========================================================================
  // SLIDE 8: Finished Brand-Authentic Ad Gallery
  // =========================================================================
  const s8 = pptx.addSlide();
  s8.background = { color: BG_LIGHT };
  s8.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: TEXT_DARK }, line: { color: TEXT_DARK } });
  addKicker(s8, '08 · FINISHED BRAND-AUTHENTIC ADS (브랜드 로고 · 고유 컬러 · 철학 완성본)', BLUE);
  s8.addText('보고서가 아닌 완성 광고. 로고와 철학까지 브랜드 그 자체로 녹였습니다.', {
    x: 0.6, y: 0.7, w: 12.1, h: 0.56, fontFace: FONT, fontSize: 25, bold: true, color: TEXT_DARK,
  });

  const gallery = [
    { file: '06_card_beauty.png', code: 'LABO·H', title: '“두피도 피부니까, 스킨케어처럼”', desc: '아모레퍼시픽 스칼프 랩 로고 · 딥그린 아치 · pH 5.5 임상 완성 광고', col: EMERALD },
    { file: '07_card_tech.png', code: 'BESPOKE AI', title: '“청소를 넘어, 집의 위생을 설계하다”', desc: '삼성 블루 락업 · 고온 스팀 · Knox 보안 · 전국 직영 AS 완성 광고', col: BLUE },
    { file: '08_card_fnb_poster.png', code: 'Kelly', title: '“첫 모금은 부드럽게, 끝맛은 강렬하게”', desc: '크레스트 엠블럼 · 덴마크 맥아 100% · 더블 숙성 테이스팅 포스터', col: ORANGE },
  ];
  gallery.forEach((g, i) => {
    const gx = 0.6 + i * 4.14;
    s8.addShape(pptx.ShapeType.roundRect, { x: gx, y: 1.48, w: 3.85, h: 5.18, rectRadius: 0.14, fill: { color: WHITE }, line: { color: g.col, width: 2 } });
    s8.addImage({ path: img(g.file), x: gx + 0.18, y: 1.66, w: 3.49, h: 3.49 });
    s8.addShape(pptx.ShapeType.roundRect, { x: gx + 0.22, y: 5.3, w: 1.95, h: 0.3, rectRadius: 0.14, fill: { color: g.col }, line: { color: g.col } });
    s8.addText(g.code, { x: gx + 0.22, y: 5.3, w: 1.95, h: 0.3, fontFace: FONT, fontSize: 8.5, bold: true, color: WHITE, align: 'center', valign: 'middle' });
    s8.addText(g.title, { x: gx + 0.22, y: 5.68, w: 3.42, h: 0.32, fontFace: FONT, fontSize: 12.5, bold: true, color: TEXT_DARK });
    s8.addText(g.desc, { x: gx + 0.22, y: 6.0, w: 3.42, h: 0.48, fontFace: FONT, fontSize: 10, color: TEXT_MUTED, lineSpacingMultiple: 1.25 });
  });
  addFooter(s8, 8, false);

  // =========================================================================
  // SLIDE 9: Tech Architecture & Live API E2E Test Results
  // =========================================================================
  const s9 = pptx.addSlide();
  s9.background = { color: BG_DARK };
  s9.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.09, fill: { color: CYAN }, line: { color: CYAN } });
  addKicker(s9, '09 · ARCHITECTURE & LIVE API E2E VERIFICATION (2026.12.20 v7.2)', CYAN);
  s9.addText('프로덕션 아키텍처 & 실 API E2E 테스트 결과', {
    x: 0.6, y: 0.7, w: 12.1, h: 0.56, fontFace: FONT, fontSize: 27, bold: true, color: WHITE,
  });

  // Left: Architecture stack cards
  s9.addText('PRODUCTION ARCHITECTURE', { x: 0.6, y: 1.54, w: 5.2, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: CYAN, charSpacing: 1.4 });
  [
    { name: 'Next.js 16 (App Router · TypeScript)', desc: 'Cloud Run 실배포(rev 12) · SSRF 안전 파비콘 프록시' },
    { name: 'GenRank.com API v2 (v2.13.1)', desc: '7개 공식 GET 엔드포인트 · AI 6곳 매핑 · 6시간 캐시' },
    { name: 'Gemini 3.5 Flash-Lite Structured JSON', desc: 'Zod 스키마 검증 · .go.kr 교차 검증 · 5인 A/B 평가' },
    { name: 'lib/metrics.ts & Brand Asset Engine', desc: '결정론적 Proof of Data 채점 · pptxgenjs + html-to-image' },
  ].forEach((a, i) => {
    const ay = 1.96 + i * 1.15;
    s9.addShape(pptx.ShapeType.snip1Rect, { x: 0.6, y: ay, w: 5.45, h: 0.96, fill: { color: CARD_DARK }, line: { color: BORDER_DARK, width: 1.2 } });
    s9.addText(a.name, { x: 0.86, y: ay + 0.14, w: 4.95, h: 0.32, fontFace: FONT, fontSize: 13.2, bold: true, color: WHITE });
    s9.addText(a.desc, { x: 0.86, y: ay + 0.48, w: 4.95, h: 0.32, fontFace: FONT, fontSize: 10.2, color: '94A3B8' });
  });

  // Right: Live API E2E test results (6 verified rows)
  s9.addText('LIVE API E2E TEST RESULTS · 2026.12.20 v7.2', { x: 6.35, y: 1.54, w: 6.35, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: MINT, charSpacing: 1.3 });
  [
    { item: '탈모 샴푸 · 라보에이치 (#7)', res: '9.0s · AI 6곳 · PoD 0 → 100점', col: EMERALD },
    { item: '로봇청소기 · 비스포크 AI 스팀 (#6)', res: '9.2s · AI 6곳 · PoD 0 → 100점', col: BLUE },
    { item: '로봇청소기 · 신제품 스펙 모드', res: '6.4s · AI 6곳 · PoD 0 → 100점', col: CYAN },
    { item: '국산 맥주 · 켈리 (#23)', res: '9.7s · AI 6곳 · PoD 0 → 100점', col: ORANGE },
    { item: '은행 · 토스뱅크 (임의 신규 검색)', res: '10.1s · 실시간 조회 · PoD 0 → 93점', col: CYAN },
    { item: '5인 블라인드 A/B (Gemini 3.5 Flash-Lite)', res: '기존 0% → GEO 100% (+100%p)', col: MINT },
  ].forEach((r, i) => {
    const ry = 1.96 + i * 0.76;
    s9.addShape(pptx.ShapeType.roundRect, { x: 6.35, y: ry, w: 6.38, h: 0.64, rectRadius: 0.08, fill: { color: CARD_DARK_ALT }, line: { color: r.col, width: 1.3 } });
    s9.addText(r.item, { x: 6.58, y: ry, w: 3.3, h: 0.64, fontFace: FONT, fontSize: 10.8, bold: true, color: WHITE, valign: 'middle' });
    s9.addText(r.res, { x: 9.82, y: ry, w: 2.7, h: 0.64, fontFace: FONT, fontSize: 10.2, bold: true, color: r.col, align: 'right', valign: 'middle' });
  });
  addFooter(s9, 9, true);

  // =========================================================================
  // SLIDE 10: Business Model, Roadmap & Live CTA
  // =========================================================================
  const s10 = pptx.addSlide();
  s10.background = { color: BG_DARK };
  s10.addShape(pptx.ShapeType.parallelogram, { x: 7.4, y: -0.5, w: 6.8, h: 8.5, fill: { color: BLUE }, line: { color: BLUE } });
  s10.addText('10 · BUSINESS MODEL & LIVE CTA', { x: 0.68, y: 0.56, w: 6.2, h: 0.3, fontFace: FONT, fontSize: 10, bold: true, color: CYAN, charSpacing: 1.6 });
  s10.addText('이제, AI 추천 1위 전략을\n직접 체험해보세요.', {
    x: 0.68, y: 1.15, w: 6.3, h: 1.6, fontFace: FONT, fontSize: 34, bold: true, color: WHITE, lineSpacingMultiple: 1.24,
  });

  // Pricing tiers (Free / Pro)
  s10.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 3.12, w: 2.95, h: 2.38, rectRadius: 0.12, fill: { color: CARD_DARK }, line: { color: BORDER_DARK, width: 1.4 } });
  s10.addText('FREE  ·  체험판', { x: 0.94, y: 3.4, w: 2.4, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: CYAN });
  s10.addText('무료 · 로그인 없음', { x: 0.94, y: 3.74, w: 2.4, h: 0.38, fontFace: FONT, fontSize: 16, bold: true, color: WHITE });
  s10.addText('• 2026.12.20 v7.2 6개 AI 실측 스냅샷\n• GenRank.com API v2 실시간 연동 지원\n• PPT 5종 + PNG 4장 즉시 저장\n• 5인 A/B 블라인드 테스트', {
    x: 0.94, y: 4.22, w: 2.52, h: 1.1, fontFace: FONT, fontSize: 9.8, color: 'CBD5E1', lineSpacingMultiple: 1.38,
  });

  s10.addShape(pptx.ShapeType.roundRect, { x: 3.85, y: 3.12, w: 3.1, h: 2.38, rectRadius: 0.12, fill: { color: '0D2B22' }, line: { color: EMERALD, width: 2 } });
  s10.addText('PRO  ·  로드맵', { x: 4.1, y: 3.4, w: 2.6, h: 0.3, fontFace: FONT, fontSize: 11, bold: true, color: MINT });
  s10.addText('구독형 SaaS 확장', { x: 4.1, y: 3.74, w: 2.6, h: 0.38, fontFace: FONT, fontSize: 16, bold: true, color: WHITE });
  s10.addText('• GenRank 실데이터 주간 자동 추적\n• 15초 숏폼 광고 영상 자동 생성\n• 사각지대 하락 알림(Slack/메일)\n• 팀 워크스페이스 & 브랜드 다중 관리', {
    x: 4.1, y: 4.22, w: 2.65, h: 1.1, fontFace: FONT, fontSize: 10.2, color: 'ECFDF5', lineSpacingMultiple: 1.38,
  });

  // Right blue panel: Live URL & Hashtags
  s10.addText('LIVE DEPLOYED SERVICE', { x: 8.15, y: 1.75, w: 4.6, h: 0.32, fontFace: FONT, fontSize: 11, bold: true, color: 'DBEAFE', charSpacing: 1.8 });
  s10.addShape(pptx.ShapeType.roundRect, { x: 8.15, y: 2.22, w: 4.55, h: 1.15, rectRadius: 0.14, fill: { color: WHITE }, line: { color: WHITE } });
  s10.addText('GEO-Ad Planner v2\nhttps://geo-ad-planner-ebhfprakvq-el.a.run.app', {
    x: 8.35, y: 2.35, w: 4.15, h: 0.88, fontFace: FONT, fontSize: 11.5, bold: true, color: BG_DARK, align: 'center', valign: 'middle', lineSpacingMultiple: 1.4,
  });
  s10.addText('출처: GenRank.com', { x: 8.15, y: 3.82, w: 4.55, h: 0.45, fontFace: FONT, fontSize: 20, bold: true, color: WHITE, align: 'center' });
  s10.addText('#젠랭크  #GenRank  #GEO광고\nGenRank.com 개발·영상 공모전 2027 출품작', {
    x: 8.15, y: 4.42, w: 4.55, h: 0.85, fontFace: FONT, fontSize: 12.5, bold: true, color: 'DBEAFE', align: 'center', lineSpacingMultiple: 1.48,
  });
  s10.addText('감사합니다', { x: 8.15, y: 5.75, w: 4.55, h: 0.6, fontFace: FONT, fontSize: 28, bold: true, color: WHITE, align: 'center' });
  addFooter(s10, 10, true);

  await pptx.writeFile({ fileName: OUT_PPTX });
  const size = fs.statSync(OUT_PPTX).size;
  console.log(`Built Sales Pitch PPTX: ${OUT_PPTX} (${size} bytes, 10 slides)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
