import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type {
  BeforeBuySnapshot,
  BrandDetailSnapshot,
  CategoryFactCheck,
  CitationBiasSummary,
  CitationTypeShare,
  CitedDomainEntry,
  CountryRankItem,
  CrossCountryAnalysis,
  CrossCountryVerdict,
  FreshnessStatus,
  GenRankLang,
  MatrixBrandRow,
  QuestionDetailSnapshot,
  QuestionSignalItem,
  RankTrendSeries,
  SurfaceInfo,
} from './beforebuy-types';

const DEFAULT_BASE_URL = 'https://www.genrank.com/api/v2';

export const FLAGSHIP_CATEGORIES: Array<{
  key: string;
  shortLabel: string;
  personaMoment: string;
}> = [
  {
    key: 'products-baby-strollers',
    shortLabel: '유모차·카시트',
    personaMoment: '내일 유모차·카시트를 결제하려는 부모가 전날 밤 안전·추천 근거를 따질 때',
  },
  {
    key: 'products-home-vacuums',
    shortLabel: '청소기·로봇청소기',
    personaMoment: '100만 원대 로봇청소기 결제 직전, 해외 AI가 뽑은 진짜 강자와 비교할 때',
  },
  {
    key: 'products-electronics-audio',
    shortLabel: '이어폰·헤드폰',
    personaMoment: '출퇴근용 무선 이어폰을 고르며 한·미·일 만장일치 모델을 확인할 때',
  },
  {
    key: 'products-beauty-suncare',
    shortLabel: '선크림·선케어',
    personaMoment: '피부가 예민한 소비자가 국내 인기 선크림과 해외 피부과 추천을 대조할 때',
  },
  {
    key: 'products-home-mattresses',
    shortLabel: '매트리스',
    personaMoment: '수백만 원 매트리스 계약 전, 국내 유명 브랜드와 글로벌 평가를 점검할 때',
  },
  {
    key: 'products-electronics-computers',
    shortLabel: '노트북·PC',
    personaMoment: '새 학기·업무용 노트북을 살 때, 국내 추천과 북미·일본 추천 차이를 볼 때',
  },
  {
    key: 'products-sports-running',
    shortLabel: '러닝화·장비',
    personaMoment: '첫 러닝화를 사기 전, 국내 입소문 모델과 글로벌 러너 추천을 견줄 때',
  },
];

const SOURCE_TYPE_KO: Record<string, string> = {
  portal: '포털·블로그',
  social: 'SNS·영상',
  community: '커뮤니티',
  directory: '디렉터리·리뷰',
  shopping: '쇼핑몰',
  media: '언론·매체',
  reference: '백과·공식문서',
  public: '공공기관',
  other: '일반 웹',
};

const SURFACE_DISPLAY_MAP: Array<{ match: RegExp; label: string }> = [
  { match: /openai|gpt/i, label: 'ChatGPT' },
  { match: /naver.*brief|briefing/i, label: '네이버 AI 브리핑' },
  { match: /naver.*tab|ai-tab/i, label: '네이버 AI 탭' },
  { match: /claude|anthropic/i, label: 'Claude' },
  { match: /google.*overview|ai-overview/i, label: 'Google AI 개요' },
  { match: /gemini|google/i, label: 'Gemini' },
];

export function mapSurfaceName(modelId: string, fallbackName?: string): string {
  const target = `${modelId} ${fallbackName || ''}`;
  for (const row of SURFACE_DISPLAY_MAP) {
    if (row.match.test(target)) return row.label;
  }
  return fallbackName || modelId;
}

/**
 * 한·미·일 교차 비교용 브랜드 정규화 그룹 (대표 브랜드 영·한·일 표기 통일)
 */
const BRAND_ALIAS_GROUPS: Array<{ canonical: string; patterns: RegExp[] }> = [
  { canonical: 'roborock', patterns: [/로보락/i, /roborock/i, /ロボロック/i] },
  { canonical: 'dyson', patterns: [/다이슨/i, /dyson/i, /ダイソン/i] },
  { canonical: 'lg', patterns: [/\blg\b/i, /lg전자/i, /엘지/i] },
  { canonical: 'samsung', patterns: [/삼성/i, /samsung/i, /galaxy/i, /갤럭시/i] },
  { canonical: 'shark', patterns: [/샤크/i, /shark/i, /シャーク/i] },
  { canonical: 'dreame', patterns: [/드리미/i, /dreame/i] },
  { canonical: 'eufy', patterns: [/유피/i, /eufy/i, /anker/i, /앤커/i] },
  { canonical: 'ecovacs', patterns: [/에코백스/i, /ecovacs/i] },
  { canonical: 'apple', patterns: [/애플/i, /apple/i, /airpods/i, /에어팟/i, /macbook/i, /맥북/i, /アップル/i] },
  { canonical: 'sony', patterns: [/소니/i, /sony/i, /ソニー/i] },
  { canonical: 'bose', patterns: [/보스/i, /bose/i, /ボーズ/i] },
  { canonical: 'sennheiser', patterns: [/젠하이저/i, /sennheiser/i, /ゼンハイザー/i] },
  { canonical: 'lenovo', patterns: [/레노버/i, /lenovo/i, /ideapad/i, /thinkpad/i, /レノボ/i] },
  { canonical: 'hp', patterns: [/\bhp\b/i, /omnibook/i, /pavilion/i] },
  { canonical: 'asus', patterns: [/에이수스/i, /asus/i, /zenbook/i] },
  { canonical: 'dell', patterns: [/델/i, /\bdell\b/i, /xps/i] },
  { canonical: 'nike', patterns: [/나이키/i, /nike/i, /ナイキ/i] },
  { canonical: 'asics', patterns: [/아식스/i, /asics/i, /アシックス/i, /novablast/i, /노바블라스트/i] },
  { canonical: 'adidas', patterns: [/아디다스/i, /adidas/i, /アディダス/i] },
  { canonical: 'hoka', patterns: [/호카/i, /hoka/i, /clifton/i, /speedgoat/i, /ホカ/i] },
  { canonical: 'salomon', patterns: [/살로몬/i, /salomon/i, /サロモン/i] },
  { canonical: 'brooks', patterns: [/브룩스/i, /brooks/i] },
  { canonical: 'saucony', patterns: [/써코니/i, /saucony/i] },
  { canonical: 'newbalance', patterns: [/뉴발란스/i, /new\s*balance/i] },
  { canonical: 'bugaboo', patterns: [/부가부/i, /bugaboo/i, /バガブー/i] },
  { canonical: 'joie', patterns: [/조이/i, /\bjoie\b/i] },
  { canonical: 'nuna', patterns: [/뉴나/i, /\bnuna\b/i] },
  { canonical: 'cybex', patterns: [/싸이벡스/i, /cybex/i, /サイベックス/i] },
  { canonical: 'uppababy', patterns: [/어파베이비/i, /uppababy/i] },
  { canonical: 'stokke', patterns: [/스토케/i, /stokke/i] },
  { canonical: 'graco', patterns: [/그라코/i, /graco/i] },
  { canonical: 'combi', patterns: [/콤비/i, /combi/i] },
  { canonical: 'aprica', patterns: [/아프리카/i, /aprica/i, /アップリカ/i] },
  { canonical: 'thule', patterns: [/툴레/i, /thule/i] },
  { canonical: 'tempur', patterns: [/템퍼/i, /tempur/i, /テンピュール/i] },
  { canonical: 'simmons', patterns: [/시몬스/i, /simmons/i, /シモンズ/i] },
  { canonical: 'sealy', patterns: [/씰리/i, /sealy/i, /シーリー/i] },
  { canonical: 'emma', patterns: [/엠마/i, /emma/i] },
  { canonical: 'roundlab', patterns: [/라운드랩/i, /round\s*lab/i] },
  { canonical: 'drg', patterns: [/닥터지/i, /dr\.?\s*g/i] },
  { canonical: 'goodal', patterns: [/구달/i, /goodal/i] },
  { canonical: 'anessa', patterns: [/아넷사/i, /anessa/i, /アネッサ/i] },
  { canonical: 'laroche', patterns: [/라로슈포제/i, /la\s*roche/i, /ラロッシュポゼ/i] },
  { canonical: 'biore', patterns: [/비오레/i, /biore/i, /ビオレ/i] },
  { canonical: 'curel', patterns: [/큐렐/i, /curel/i, /キュレル/i] },
  { canonical: 'eltamd', patterns: [/엘타엠디/i, /elta\s*md/i] },
  { canonical: 'earfun', patterns: [/이어펀/i, /earfun/i] },
];

export function extractCanonicalBrandKey(name: string): string {
  const s = (name || '').trim();
  for (const g of BRAND_ALIAS_GROUPS) {
    if (g.patterns.some((re) => re.test(s))) {
      return g.canonical;
    }
  }
  return s
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[\s\-_·.,'"「」『』]/g, '')
    .slice(0, 24);
}

/**
 * 제품 단위 정밀 모델명 매칭 (동일 모델 vs 동일 브랜드 구분용)
 */
function normalizeModelToken(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/[\s\-_·.,'"「」『』‑]/g, '')
    .trim();
}

export function matchRankItemAcrossCountries(
  koName: string,
  otherList: CountryRankItem[]
): CountryRankItem | null {
  const koModel = normalizeModelToken(koName);
  if (koModel.length >= 4) {
    const exactModel = otherList.find((o) => {
      const om = normalizeModelToken(o.name);
      return om === koModel || (om.length >= 6 && koModel.length >= 6 && (om.includes(koModel) || koModel.includes(om)));
    });
    if (exactModel) return exactModel;
  }
  const koBrand = extractCanonicalBrandKey(koName);
  if (!koBrand || koBrand.length < 2) return null;
  return otherList.find((o) => extractCanonicalBrandKey(o.name) === koBrand) ?? null;
}

export function computeCrossCountryAnalysis(
  categoryNameKo: string,
  koList: CountryRankItem[],
  enList: CountryRankItem[],
  jaList: CountryRankItem[]
): CrossCountryAnalysis {
  const koTop = koList.slice(0, 10);
  const enTop = enList.slice(0, 10);
  const jaTop = jaList.slice(0, 10);

  let matchEn = 0;
  let matchJa = 0;
  const consensusBrands: CrossCountryAnalysis['consensusBrands'] = [];
  const koreaOnlyTopBrands: CountryRankItem[] = [];

  for (const item of koTop) {
    const enHit = matchRankItemAcrossCountries(item.name, enTop);
    const jaHit = matchRankItemAcrossCountries(item.name, jaTop);
    if (enHit) matchEn += 1;
    if (jaHit) matchJa += 1;

    let verdict: CrossCountryVerdict = 'korea-only';
    if (enHit && jaHit) verdict = 'global-consensus';
    else if (enHit) verdict = 'kr-us';
    else if (jaHit) verdict = 'kr-jp';

    if (verdict === 'korea-only') {
      koreaOnlyTopBrands.push(item);
    }
    consensusBrands.push({
      brandKey: extractCanonicalBrandKey(item.name),
      ko: item,
      en: enHit,
      ja: jaHit,
      verdict,
    });
  }

  const denom = Math.max(1, koTop.length);
  const overlapRateKoEn = Math.round((matchEn / denom) * 100);
  const overlapRateKoJa = Math.round((matchJa / denom) * 100);

  const threeCountry = consensusBrands.filter((b) => b.verdict === 'global-consensus');
  const ko1 = koTop[0];
  const en1 = enTop[0];
  const ja1 = jaTop[0];

  let divergenceHeadline = '';
  let divergenceSummary = '';
  let verdictBadge = '';

  if (overlapRateKoEn === 0 && overlapRateKoJa === 0 && ko1 && en1 && ja1) {
    verdictBadge = '3개국 겹침 0%';
    divergenceHeadline = `${categoryNameKo}, 한·미·일 상위 10위 겹침 0% — 완전히 다른 시장`;
    divergenceSummary = `한국 1위는 ${ko1.name}, 북미는 ${en1.name}, 일본은 ${ja1.name}입니다. 한국 AI 추천이 국내 유통·리뷰 생태계에 크게 좌우됩니다.`;
  } else if (threeCountry.length >= 2 && ko1) {
    verdictBadge = `3개국 공통 ${threeCountry.length}종`;
    divergenceHeadline = `${categoryNameKo}, 3개국 AI 공통 추천 ${threeCountry.length}종 확인`;
    divergenceSummary = `${threeCountry.slice(0, 2).map((b) => b.ko?.name).join(' · ')} 등이 한국·북미·일본 AI 상위권에 함께 올랐습니다. (한·미 겹침 ${overlapRateKoEn}% · 한·일 겹침 ${overlapRateKoJa}%)`;
  } else if (threeCountry.length === 1 && ko1 && en1 && ja1) {
    const shared = threeCountry[0];
    verdictBadge = `3개국 공통 1종`;
    divergenceHeadline = `${categoryNameKo}, 3개국 공통은 ${shared.ko?.name}뿐 — 1위는 국가별 상이`;
    divergenceSummary = `한국 1위(${ko1.name}), 북미 1위(${en1.name}), 일본 1위(${ja1.name})로 갈렸습니다. 결제 전 해외 평가와 국내 AS를 함께 따져볼 필요가 있습니다.`;
  } else if (ko1 && en1 && ja1) {
    verdictBadge = `한·미 ${overlapRateKoEn}% · 한·일 ${overlapRateKoJa}%`;
    divergenceHeadline = `한국 1위 ${ko1.name}, 북미는 ${en1.name}·일본은 ${ja1.name}`;
    divergenceSummary = `한국 상위 10위 중 북미와 겹치는 브랜드는 ${overlapRateKoEn}%, 일본은 ${overlapRateKoJa}%입니다.`;
  } else {
    verdictBadge = '3개국 비교';
    divergenceHeadline = `${categoryNameKo} 한·미·일 AI 추천 비교`;
    divergenceSummary = '국가별 AI 추천 순위를 나란히 대조해 구매 전 편향 여부를 점검하세요.';
  }

  return {
    overlapRateKoEn,
    overlapRateKoJa,
    consensusBrands,
    koreaOnlyTopBrands,
    divergenceHeadline,
    divergenceSummary,
    verdictBadge,
  };
}

export function computeCitationBias(raw: {
  week_start?: string | null;
  answers?: Array<{ model_id: string; answers: number }>;
  types?: Array<{
    type: string;
    by_model?: Array<{ model_id: string; responses: number; answers: number }>;
  }>;
  domains?: Array<{
    domain: string;
    type: string;
    responses: number;
    questions: number;
    urls?: Array<{ url: string; title?: string | null; responses: number }>;
  }>;
}): CitationBiasSummary {
  const totalAnswers = Math.max(
    1,
    (raw.answers ?? []).reduce((s, a) => s + (a.answers || 0), 0)
  );

  const types: CitationTypeShare[] = (raw.types ?? [])
    .map((t) => {
      const responses = (t.by_model ?? []).reduce((s, m) => s + (m.responses || 0), 0);
      const answers = (t.by_model ?? []).reduce((s, m) => s + (m.answers || 0), 0);
      return {
        type: t.type,
        labelKo: SOURCE_TYPE_KO[t.type] || t.type,
        responses,
        answers,
        sharePct: answers > 0 ? Math.round((responses / answers) * 100) : 0,
      };
    })
    .filter((t) => t.responses > 0)
    .sort((a, b) => b.sharePct - a.sharePct);

  const byTypeMap = new Map(types.map((t) => [t.type, t]));
  const commercialSum =
    (byTypeMap.get('shopping')?.responses ?? 0) +
    (byTypeMap.get('portal')?.responses ?? 0) +
    (byTypeMap.get('community')?.responses ?? 0);
  const editorialSum =
    (byTypeMap.get('media')?.responses ?? 0) +
    (byTypeMap.get('reference')?.responses ?? 0) +
    (byTypeMap.get('public')?.responses ?? 0);
  const otherSum =
    (byTypeMap.get('other')?.responses ?? 0) +
    (byTypeMap.get('social')?.responses ?? 0) +
    (byTypeMap.get('directory')?.responses ?? 0);
  const foldTotal = Math.max(1, commercialSum + editorialSum + otherSum);

  const commercialBiasPct = Math.round((commercialSum / foldTotal) * 100);
  const editorialPublicPct = Math.round((editorialSum / foldTotal) * 100);
  const otherPct = Math.max(0, 100 - commercialBiasPct - editorialPublicPct);

  let verdictLabel = '균형형 출처';
  let verdictNote = '쇼핑·포털·언론·공식 문서가 비교적 고르게 인용되고 있습니다.';
  if (commercialBiasPct >= 55) {
    verdictLabel = '쇼핑·포털 의존 높음';
    verdictNote = '판매처·포털 블로그 인용 비중이 높아 광고성 후기와 실사용 리뷰를 구분해 확인해야 합니다.';
  } else if (commercialBiasPct >= 38) {
    verdictLabel = '커머스·리뷰 중심';
    verdictNote = '쇼핑몰과 포털 문서가 자주 인용되므로 공식 스펙 문서와 교차 확인을 권장합니다.';
  } else if (editorialPublicPct >= 35) {
    verdictLabel = '언론·공식문서 비중 높음';
    verdictNote = '언론 매체·백과·공공 자료가 상대적으로 많이 인용되는 카테고리입니다.';
  }

  const domains: CitedDomainEntry[] = (raw.domains ?? [])
    .filter((d) => !/(^|\.)genrank\.com$/i.test(d.domain || ''))
    .slice(0, 8)
    .map((d) => ({
      domain: d.domain,
      type: d.type,
      typeLabelKo: SOURCE_TYPE_KO[d.type] || d.type,
      responses: d.responses,
      questions: d.questions,
      sharePct: Math.min(100, Math.round((d.responses / totalAnswers) * 100)),
      urls: (d.urls ?? []).slice(0, 2).map((u) => ({
        url: u.url,
        title: u.title || u.url,
        responses: u.responses,
      })),
    }));

  return {
    weekStart: raw.week_start ?? null,
    totalAnswers,
    commercialBiasPct,
    editorialPublicPct,
    otherPct,
    verdictLabel,
    verdictNote,
    types,
    domains,
  };
}

/* =========================================================================
   Snapshot Loader & GenRank v2 Live Client
   ========================================================================= */

export class GenRankClientError extends Error {
  status: number;
  code: string;
  retryAfter?: number;
  constructor(message: string, status: number, code: string, retryAfter?: number) {
    super(message);
    this.name = 'GenRankClientError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

declare global {
  var __beforeBuySnapshot: BeforeBuySnapshot | null | undefined;
  var __beforeBuyLiveCache: Map<string, { data: unknown; expiresAt: number }> | undefined;
}

function getLiveCache() {
  if (!globalThis.__beforeBuyLiveCache) {
    globalThis.__beforeBuyLiveCache = new Map();
  }
  return globalThis.__beforeBuyLiveCache;
}

export function loadBeforeBuySnapshot(): BeforeBuySnapshot | null {
  if (globalThis.__beforeBuySnapshot !== undefined) {
    return globalThis.__beforeBuySnapshot;
  }
  try {
    const filePath = join(process.cwd(), 'data', 'beforebuy-snapshot.json');
    if (!existsSync(filePath)) {
      globalThis.__beforeBuySnapshot = null;
      return null;
    }
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as BeforeBuySnapshot;
    globalThis.__beforeBuySnapshot = parsed;
    return parsed;
  } catch {
    globalThis.__beforeBuySnapshot = null;
    return null;
  }
}

export function resolveGenRankKey(callerKey?: string): string | undefined {
  return callerKey?.trim() || process.env.GENRANK_API_KEY?.trim() || undefined;
}

let __genRankMinSpacingMs = 0;
let __genRankNextSlotAt = 0;

export function setGenRankRequestSpacingMs(ms: number) {
  __genRankMinSpacingMs = Math.max(0, ms);
}

async function waitForGenRankSlot() {
  if (__genRankMinSpacingMs <= 0) return;
  const now = Date.now();
  const waitMs = Math.max(0, __genRankNextSlotAt - now);
  __genRankNextSlotAt = Math.max(now, __genRankNextSlotAt) + __genRankMinSpacingMs;
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
}

export async function genRankFetchJson<T>(
  path: string,
  apiKey: string,
  opts?: { ttlMs?: number; maxRetries?: number }
): Promise<T> {
  const baseUrl = (process.env.GENRANK_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const cacheKey = `${baseUrl}${path}`;
  const ttl = opts?.ttlMs ?? 10 * 60 * 1000;
  const maxRetries = opts?.maxRetries ?? 2;
  const cached = getLiveCache().get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data as T;
  }

  let lastError: unknown = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    await waitForGenRankSlot();
    const res = await fetch(cacheKey, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });

    if (res.ok) {
      const json = (await res.json()) as T;
      getLiveCache().set(cacheKey, { data: json, expiresAt: Date.now() + ttl });
      return json;
    }

    const retryAfterRaw = Number.parseInt(res.headers.get('retry-after') || '', 10);
    const body = (await res.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      retry_after_seconds?: number;
    };
    const retryAfter = Number.isFinite(retryAfterRaw)
      ? retryAfterRaw
      : typeof body.retry_after_seconds === 'number'
        ? body.retry_after_seconds
        : undefined;

    if (res.status === 429 && body.code !== 'QUOTA_EXCEEDED' && attempt < maxRetries) {
      const delaySec = Math.min(65, Math.max(5, retryAfter ?? 15));
      await new Promise((resolve) => setTimeout(resolve, delaySec * 1000));
      continue;
    }

    const msg =
      res.status === 429
        ? `GenRank API 요청 한도 초과 (${retryAfter ? `${retryAfter}초 후 재시도` : '잠시 후 재시도'})`
        : res.status === 401
          ? 'GenRank API 키가 유효하지 않거나 만료되었습니다.'
          : res.status === 404
            ? 'GenRank 인덱스에서 해당 카테고리·브랜드를 찾지 못했습니다.'
            : body.error || `GenRank API 오류 (HTTP ${res.status})`;
    lastError = new GenRankClientError(msg, res.status, body.code || 'GENRANK_ERROR', retryAfter);
    throw lastError;
  }

  throw lastError instanceof Error ? lastError : new Error('GenRank API 요청 실패');
}

/* =========================================================================
   Response Mappers
   ========================================================================= */

function mapRankings(raw: {
  rankings?: Array<{
    id: string;
    slug: string;
    name: string;
    rank: number;
    score: number;
    previous_rank?: number | null;
  }>;
}): CountryRankItem[] {
  return (raw.rankings ?? []).map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    rank: r.rank,
    score: Number((r.score ?? 0).toFixed(2)),
    previousRank: r.previous_rank ?? null,
    rankDelta: r.previous_rank ? r.previous_rank - r.rank : null,
  }));
}

function mapMatrix(raw: {
  surfaces?: Array<{ model_id: string; name: string; role: string; weight: number }>;
  rows?: Array<{
    id: string;
    slug: string;
    name: string;
    rank: number | null;
    cells: Array<{ model_id: string; trials: number; mentions: number }>;
    total: { trials: number; mentions: number };
  }>;
}): { surfaces: SurfaceInfo[]; matrixRows: MatrixBrandRow[] } {
  const surfaces: SurfaceInfo[] = (raw.surfaces ?? []).map((s) => ({
    modelId: s.model_id,
    displayName: mapSurfaceName(s.model_id, s.name),
    role: s.role,
    weight: s.weight,
  }));
  const matrixRows: MatrixBrandRow[] = (raw.rows ?? []).slice(0, 12).map((row) => {
    const tTrials = Math.max(1, row.total?.trials ?? 1);
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      rank: row.rank,
      totalTrials: row.total?.trials ?? 0,
      totalMentions: row.total?.mentions ?? 0,
      totalRatePct: Math.round(((row.total?.mentions ?? 0) / tTrials) * 100),
      cells: surfaces.map((sf) => {
        const cell = row.cells.find((c) => c.model_id === sf.modelId);
        const trials = cell?.trials ?? 0;
        const mentions = cell?.mentions ?? 0;
        return {
          modelId: sf.modelId,
          displayName: sf.displayName,
          trials,
          mentions,
          ratePct: trials > 0 ? Math.round((mentions / trials) * 100) : 0,
        };
      }),
    };
  });
  return { surfaces, matrixRows };
}

function mapHistory(raw: {
  weeks?: Array<{ week_start: string }>;
  entities?: Array<{ id: string; slug: string; name: string; current_rank: number | null }>;
  points?: Array<{ week_start: string; entity_id: string; rank: number; score: number }>;
}): { historyWeeks: string[]; historySeries: RankTrendSeries[] } {
  const historyWeeks = (raw.weeks ?? []).map((w) => w.week_start).slice(-12);
  const weekSet = new Set(historyWeeks);
  const historySeries: RankTrendSeries[] = (raw.entities ?? []).slice(0, 6).map((e) => ({
    id: e.id,
    slug: e.slug,
    name: e.name,
    currentRank: e.current_rank ?? null,
    points: (raw.points ?? [])
      .filter((p) => p.entity_id === e.id && weekSet.has(p.week_start))
      .map((p) => ({
        weekStart: p.week_start,
        rank: p.rank,
        score: Number((p.score ?? 0).toFixed(2)),
      })),
  }));
  return { historyWeeks, historySeries };
}

function stripMarkdownPreview(raw: string, maxLen = 280): string {
  const clean = (raw || '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[\d+(?:,\s*\d+)*\]/g, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/^\|.*\|$/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trim()}…`;
}

function mapQuestionDetail(
  raw: {
    question?: { slug: string; text: string; intent?: string };
    week_start?: string;
    methodology_version?: string;
    responses?: Array<{
      model_id: string;
      measured_at: string;
      response_text: string;
      status: string;
      entities?: Array<{ id: string; slug: string; name: string; rank: number }>;
      citations?: Array<{ url: string; domain: string; title?: string | null }>;
    }>;
  },
  categoryKey: string,
  categoryNameKo: string,
  sig?: QuestionSignalItem
): QuestionDetailSnapshot | null {
  if (!raw.question) return null;
  const responses = (raw.responses ?? [])
    .filter((r) => r.status === 'ok' && (r.response_text || '').trim().length > 0)
    .slice(0, 6)
    .map((r) => ({
      modelId: r.model_id,
      displayName: mapSurfaceName(r.model_id),
      measuredAt: r.measured_at,
      excerpt: stripMarkdownPreview(r.response_text, 280),
      entities: (r.entities ?? []).slice(0, 6).map((e) => ({
        id: e.id,
        slug: e.slug,
        name: e.name,
        rank: e.rank,
      })),
      citations: (r.citations ?? [])
        .filter((c) => !/(^|\.)genrank\.com$/i.test(c.domain || ''))
        .slice(0, 4)
        .map((c) => ({
          url: c.url,
          domain: c.domain,
          title: c.title || null,
        })),
    }));

  return {
    slug: raw.question.slug,
    text: raw.question.text,
    intent: raw.question.intent || sig?.intent || 'best',
    categoryKey,
    categoryNameKo,
    weekStart: raw.week_start || '',
    methodologyVersion: raw.methodology_version || '',
    naverPc: sig?.naverPc ?? null,
    naverMobile: sig?.naverMobile ?? null,
    google: sig?.google ?? null,
    responses,
  };
}

function mapBrandDetail(
  ov: {
    entity?: {
      id: string;
      slug: string;
      name: string;
      website?: string | null;
      description?: string | null;
      score_summary?: {
        inclusion_rate_4w?: number;
        trials_4w?: number;
        mentions_4w?: number;
        questions?: number;
      } | null;
      site?: {
        host?: string;
        cited_answers?: number;
        reading?: {
          robots_found?: boolean | null;
          has_sitemap?: boolean | null;
          has_llms_txt?: boolean | null;
          crawlers?: Record<string, string>;
        } | null;
      } | null;
    };
    sources?: Array<{
      domain: string;
      type: string;
      answers: number;
      questions: number;
    }>;
    questions?: Array<{
      slug: string;
      text: string;
      inclusion_rate_4w?: number;
      mean_rank?: number | null;
    }>;
    co_mentions?: Array<{
      id: string;
      slug: string;
      name: string;
      answers: number;
    }>;
  },
  cat: Pick<CategoryFactCheck, 'key' | 'nameKo' | 'totalBrandsKo' | 'rankingsEn' | 'rankingsJa'>,
  rankItem?: CountryRankItem
): BrandDetailSnapshot | null {
  const e = ov.entity;
  if (!e) return null;
  const matchedInEn = matchRankItemAcrossCountries(e.name, cat.rankingsEn.slice(0, 10));
  const matchedInJa = matchRankItemAcrossCountries(e.name, cat.rankingsJa.slice(0, 10));
  let verdict: CrossCountryVerdict = 'korea-only';
  if (matchedInEn && matchedInJa) verdict = 'global-consensus';
  else if (matchedInEn) verdict = 'kr-us';
  else if (matchedInJa) verdict = 'kr-jp';

  return {
    id: e.id,
    slug: e.slug,
    name: e.name,
    categoryKey: cat.key,
    categoryNameKo: cat.nameKo,
    rankKo: rankItem?.rank ?? null,
    totalKo: cat.totalBrandsKo,
    previousRankKo: rankItem?.previousRank ?? null,
    scoreSummary: e.score_summary
      ? {
          inclusionRate4w: Math.round((e.score_summary.inclusion_rate_4w ?? 0) * 100),
          trials4w: e.score_summary.trials_4w ?? 0,
          mentions4w: e.score_summary.mentions_4w ?? 0,
          questions: e.score_summary.questions ?? 0,
        }
      : null,
    website: e.website || null,
    description: e.description || null,
    site: e.site?.host
      ? {
          host: e.site.host,
          citedAnswers: e.site.cited_answers ?? 0,
          robotsFound: e.site.reading?.robots_found ?? null,
          hasSitemap: e.site.reading?.has_sitemap ?? null,
          hasLlmsTxt: e.site.reading?.has_llms_txt ?? null,
          crawlers: e.site.reading?.crawlers ?? {},
        }
      : null,
    matchedInEn,
    matchedInJa,
    verdict,
    sources: (ov.sources ?? [])
      .filter((s) => !/(^|\.)genrank\.com$/i.test(s.domain || ''))
      .slice(0, 6)
      .map((s) => ({
        domain: s.domain,
        type: s.type,
        typeLabelKo: SOURCE_TYPE_KO[s.type] || s.type,
        answers: s.answers,
        questions: s.questions,
      })),
    topQuestions: (ov.questions ?? []).slice(0, 5).map((q) => ({
      slug: q.slug,
      text: q.text,
      inclusionRate4w: Math.round((q.inclusion_rate_4w ?? 0) * 100),
      meanRank: q.mean_rank ?? null,
    })),
    coMentions: (ov.co_mentions ?? []).slice(0, 5).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      answers: c.answers,
    })),
  };
}

/* =========================================================================
   Public Data Accessors (Snapshot-first + Live API v2 fallback)
   ========================================================================= */

export async function fetchCategoryLive(
  categoryKey: string,
  apiKey: string,
  metaOverride?: { shortLabel?: string; personaMoment?: string }
): Promise<CategoryFactCheck> {
  const [koRankRaw, enRankRaw, jaRankRaw, matrixRaw, citeRaw, histRaw, qRaw] =
    await Promise.all([
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/rankings?language=ko&limit=10`, apiKey),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/rankings?language=en&limit=10`, apiKey).catch(() => ({ rankings: [], week_start: '' })),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/rankings?language=ja&limit=10`, apiKey).catch(() => ({ rankings: [], week_start: '' })),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/matrix?language=ko&limit=12`, apiKey),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/citations?language=ko&limit=8&urls=2`, apiKey),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/history?language=ko&weeks=12&top=8`, apiKey).catch(() => ({ weeks: [], entities: [], points: [] })),
      genRankFetchJson<any>(`/categories/${encodeURIComponent(categoryKey)}/questions?language=ko&limit=6`, apiKey).catch(() => ({ questions: [] })),
    ]);

  const nameKo = koRankRaw.category?.name_ko || categoryKey;
  const rankingsKo = mapRankings(koRankRaw);
  const rankingsEn = mapRankings(enRankRaw);
  const rankingsJa = mapRankings(jaRankRaw);
  const { surfaces, matrixRows } = mapMatrix(matrixRaw);
  const { historyWeeks, historySeries } = mapHistory(histRaw);
  const citationBias = computeCitationBias(citeRaw);
  const crossCountry = computeCrossCountryAnalysis(nameKo, rankingsKo, rankingsEn, rankingsJa);

  const questions: QuestionSignalItem[] = (qRaw.questions ?? [])
    .filter((q: any) => q.status === 'active')
    .slice(0, 6)
    .map((q: any) => ({
      id: q.id,
      slug: q.slug,
      text: q.text,
      intent: q.intent || 'best',
      naverPc: q.signals?.naver_pc ?? null,
      naverMobile: q.signals?.naver_mobile ?? null,
      google: q.signals?.google ?? null,
      weeksMeasured: q.weeks_measured ?? 0,
      firstMeasuredWeek: q.first_measured_week ?? null,
    }));

  let featuredQuestion: QuestionDetailSnapshot | null = null;
  if (questions[0]) {
    const qRes = await genRankFetchJson<any>(
      `/questions/${encodeURIComponent(questions[0].slug)}/results?language=ko`,
      apiKey
    ).catch(() => null);
    if (qRes) {
      featuredQuestion = mapQuestionDetail(qRes, categoryKey, nameKo, questions[0]);
    }
  }

  const brandDetails: Record<string, BrandDetailSnapshot> = {};
  for (const r of rankingsKo.slice(0, 2)) {
    const ov = await genRankFetchJson<any>(
      `/entities/${encodeURIComponent(r.id)}/overview?language=ko`,
      apiKey
    ).catch(() => null);
    if (ov) {
      const mapped = mapBrandDetail(
        ov,
        {
          key: categoryKey,
          nameKo,
          totalBrandsKo: koRankRaw.total ?? rankingsKo.length,
          rankingsEn,
          rankingsJa,
        },
        r
      );
      if (mapped) brandDetails[r.slug] = mapped;
    }
  }

  const presetMeta = FLAGSHIP_CATEGORIES.find((f) => f.key === categoryKey);
  return {
    key: categoryKey,
    nameKo,
    nameEn: koRankRaw.category?.name_en || '',
    nameJa: koRankRaw.category?.name_ja || '',
    shortLabel: metaOverride?.shortLabel || presetMeta?.shortLabel || nameKo,
    personaMoment:
      metaOverride?.personaMoment ||
      presetMeta?.personaMoment ||
      `${nameKo} 결제 전날 밤, 한·미·일 AI 추천 차이와 인용 출처를 확인하고 결정하는 순간`,
    weekStartKo: koRankRaw.week_start || '',
    weekStartEn: enRankRaw.week_start || '',
    weekStartJa: jaRankRaw.week_start || '',
    previousWeekKo: koRankRaw.previous_week || null,
    methodologyVersion: koRankRaw.methodology_version || koRankRaw.meta?.methodology_version || '',
    totalBrandsKo: koRankRaw.total ?? rankingsKo.length,
    rankingsKo,
    rankingsEn,
    rankingsJa,
    crossCountry,
    citationBias,
    surfaces,
    matrixRows,
    historyWeeks,
    historySeries,
    questions,
    featuredQuestion,
    brandDetails,
  };
}

export async function getCategoryFactCheck(
  categoryKey: string,
  callerKey?: string
): Promise<CategoryFactCheck | null> {
  const snap = loadBeforeBuySnapshot();
  const snapCat = snap?.categories.find((c) => c.key === categoryKey) ?? null;

  const apiKey = resolveGenRankKey(callerKey);
  if (snapCat && !callerKey) {
    return snapCat;
  }
  if (!apiKey) return snapCat;

  try {
    return await fetchCategoryLive(categoryKey, apiKey);
  } catch {
    return snapCat;
  }
}

export async function getAllCategoriesForHome(): Promise<{
  snapshot: BeforeBuySnapshot;
  categories: CategoryFactCheck[];
}> {
  const snap = loadBeforeBuySnapshot();
  if (!snap) {
    throw new Error('data/beforebuy-snapshot.json 파일이 없습니다. scripts/sync-beforebuy-snapshot.ts를 먼저 실행하세요.');
  }
  return { snapshot: snap, categories: snap.categories };
}

export async function getBrandDetailBySlug(
  slug: string,
  callerKey?: string
): Promise<{ brand: BrandDetailSnapshot; category: CategoryFactCheck } | null> {
  const snap = loadBeforeBuySnapshot();
  if (snap) {
    for (const cat of snap.categories) {
      if (cat.brandDetails[slug]) {
        return { brand: cat.brandDetails[slug], category: cat };
      }
      const rankHit = cat.rankingsKo.find((r) => r.slug === slug);
      if (rankHit) {
        const apiKey = resolveGenRankKey(callerKey);
        if (apiKey) {
          const ov = await genRankFetchJson<any>(
            `/entities/${encodeURIComponent(rankHit.id)}/overview?language=ko`,
            apiKey
          ).catch(() => null);
          if (ov) {
            const mapped = mapBrandDetail(ov, cat, rankHit);
            if (mapped) return { brand: mapped, category: cat };
          }
        }
        const matchedInEn = matchRankItemAcrossCountries(rankHit.name, cat.rankingsEn.slice(0, 10));
        const matchedInJa = matchRankItemAcrossCountries(rankHit.name, cat.rankingsJa.slice(0, 10));
        let verdict: CrossCountryVerdict = 'korea-only';
        if (matchedInEn && matchedInJa) verdict = 'global-consensus';
        else if (matchedInEn) verdict = 'kr-us';
        else if (matchedInJa) verdict = 'kr-jp';
        return {
          brand: {
            id: rankHit.id,
            slug: rankHit.slug,
            name: rankHit.name,
            categoryKey: cat.key,
            categoryNameKo: cat.nameKo,
            rankKo: rankHit.rank,
            totalKo: cat.totalBrandsKo,
            previousRankKo: rankHit.previousRank,
            scoreSummary: null,
            website: null,
            description: null,
            site: null,
            matchedInEn,
            matchedInJa,
            verdict,
            sources: [],
            topQuestions: [],
            coMentions: [],
          },
          category: cat,
        };
      }
    }
  }

  const apiKey = resolveGenRankKey(callerKey);
  if (!apiKey) return null;
  try {
    const ov = await genRankFetchJson<any>(
      `/entities/${encodeURIComponent(slug)}/overview?language=ko`,
      apiKey
    );
    const primaryCat = (ov.categories ?? []).find((c: any) => c.level >= 2) ?? ov.categories?.[0];
    if (!primaryCat) return null;
    const cat = await fetchCategoryLive(primaryCat.key, apiKey);
    const rankHit = cat.rankingsKo.find((r) => r.slug === slug || r.id === ov.entity?.id);
    const mapped = mapBrandDetail(ov, cat, rankHit);
    if (!mapped) return null;
    return { brand: mapped, category: cat };
  } catch {
    return null;
  }
}

export async function getQuestionDetailBySlug(
  slug: string,
  callerKey?: string
): Promise<QuestionDetailSnapshot | null> {
  const snap = loadBeforeBuySnapshot();
  if (snap) {
    for (const cat of snap.categories) {
      if (cat.featuredQuestion?.slug === slug) {
        return cat.featuredQuestion;
      }
    }
  }
  const apiKey = resolveGenRankKey(callerKey);
  if (!apiKey) return null;
  try {
    const raw = await genRankFetchJson<any>(
      `/questions/${encodeURIComponent(slug)}/results?language=ko`,
      apiKey
    );
    const catKey = raw.question?.categories?.[0] || 'products';
    const snapCat = snap?.categories.find((c) => c.key === catKey);
    const sig = snapCat?.questions.find((q) => q.slug === slug);
    return mapQuestionDetail(raw, catKey, snapCat?.nameKo || catKey, sig);
  } catch {
    return null;
  }
}

/**
 * GET /runs?language=ko 를 확인하여 새 측정 주가 열렸는지 점검합니다.
 */
export async function checkFreshnessStatus(callerKey?: string): Promise<FreshnessStatus> {
  const snap = loadBeforeBuySnapshot();
  const storedKoWeek = snap?.koLatestCompletedWeek || '';
  const apiKey = resolveGenRankKey(callerKey);
  const checkedAt = new Date().toISOString();

  if (!apiKey) {
    return {
      storedKoWeek,
      latestKoWeek: storedKoWeek || null,
      latestEnWeek: snap?.enLatestCompletedWeek || null,
      latestJaWeek: snap?.jaLatestCompletedWeek || null,
      methodologyVersion: snap?.methodologyVersion || '',
      isStale: false,
      checkedAt,
      liveKeyConfigured: false,
      message: `저장된 검증 스냅샷(${storedKoWeek} 주)을 표시 중입니다. 실시간 새 주 점검은 GenRank API 키 연결 시 활성화됩니다.`,
    };
  }

  try {
    const [runsKo, runsEn, runsJa] = await Promise.all([
      genRankFetchJson<any>('/runs?language=ko&weeks=4', apiKey, { ttlMs: 5 * 60 * 1000 }),
      genRankFetchJson<any>('/runs?language=en&weeks=2', apiKey, { ttlMs: 10 * 60 * 1000 }).catch(() => ({ runs: [] })),
      genRankFetchJson<any>('/runs?language=ja&weeks=2', apiKey, { ttlMs: 10 * 60 * 1000 }).catch(() => ({ runs: [] })),
    ]);

    const latestKo = (runsKo.runs ?? []).find((r: any) => r.status === 'completed')?.week_start ?? null;
    const latestEn = (runsEn.runs ?? []).find((r: any) => r.status === 'completed')?.week_start ?? null;
    const latestJa = (runsJa.runs ?? []).find((r: any) => r.status === 'completed')?.week_start ?? null;
    const isStale = Boolean(latestKo && storedKoWeek && latestKo > storedKoWeek);

    return {
      storedKoWeek,
      latestKoWeek: latestKo,
      latestEnWeek: latestEn,
      latestJaWeek: latestJa,
      methodologyVersion: runsKo.meta?.methodology_version || snap?.methodologyVersion || '',
      isStale,
      checkedAt,
      liveKeyConfigured: true,
      message: isStale
        ? `새 측정 주(${latestKo})가 완료되었습니다. 실시간 API로 최신 순위를 다시 불러올 수 있습니다.`
        : `최신 측정 주(${latestKo || storedKoWeek})와 일치합니다.`,
    };
  } catch (err) {
    return {
      storedKoWeek,
      latestKoWeek: storedKoWeek || null,
      latestEnWeek: snap?.enLatestCompletedWeek || null,
      latestJaWeek: snap?.jaLatestCompletedWeek || null,
      methodologyVersion: snap?.methodologyVersion || '',
      isStale: false,
      checkedAt,
      liveKeyConfigured: true,
      message:
        err instanceof Error
          ? `최신 측정 주 확인 지연: ${err.message}`
          : '최신 측정 주 확인 중 오류가 발생했습니다.',
    };
  }
}

export function buildCuratedVsPairs(categories: CategoryFactCheck[]) {
  const pairs: Array<{
    categoryKey: string;
    categoryLabel: string;
    slugA: string;
    nameA: string;
    slugB: string;
    nameB: string;
    hook: string;
  }> = [];

  for (const cat of categories) {
    const a = cat.rankingsKo[0];
    const b = cat.rankingsKo[1];
    if (!a || !b) continue;
    pairs.push({
      categoryKey: cat.key,
      categoryLabel: cat.shortLabel,
      slugA: a.slug,
      nameA: a.name,
      slugB: b.slug,
      nameB: b.name,
      hook: `${cat.shortLabel} 1위 vs 2위 — 한국 AI·해외 AI·출처 비교`,
    });
  }
  return pairs;
}
