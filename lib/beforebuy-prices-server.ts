import { GoogleGenAI } from '@google/genai';
import {
  buildLowestPriceChannels,
  cleanOfficialHost,
  formatKrw,
  type LivePriceOffer,
  type PriceChannelRow,
  type ProductPriceLookupResult,
} from './beforebuy-prices';

const SEARCH_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
const CACHE_TTL_MS = 30 * 60 * 1000;

const priceCache = new Map<string, { expiresAt: number; result: ProductPriceLookupResult }>();

interface RawOffer {
  mallName?: unknown;
  productPriceWon?: unknown;
  shippingFeeWon?: unknown;
  pointBenefit?: unknown;
  sourceHost?: unknown;
}

interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

function normalizeHost(input?: string | null): string {
  if (!input) return '';
  let host = input.trim().toLowerCase();
  try {
    const withProto = /^https?:\/\//i.test(host) ? host : `https://${host}`;
    host = new URL(withProto).hostname.toLowerCase();
  } catch {
    host = host.replace(/^https?:\/\//i, '').split('/')[0].split('?')[0];
  }
  return host.replace(/^www\./, '').trim();
}

function hostsMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
}

function extractJsonObject(text: string): { offers?: RawOffer[] } | null {
  const cleaned = text
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1)) as { offers?: RawOffer[] };
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function matchFallbackChannel(
  mallName: string,
  sourceHost: string,
  channels: PriceChannelRow[]
): PriceChannelRow {
  const key = `${mallName} ${sourceHost}`.toLowerCase();
  if (/다나와|danawa/.test(key)) return channels.find((c) => c.id === 'danawa') ?? channels[0];
  if (/네이버|naver|스마트스토어/.test(key)) {
    return channels.find((c) => c.id === 'naver') ?? channels[0];
  }
  if (/쿠팡|coupang/.test(key)) return channels.find((c) => c.id === 'coupang') ?? channels[0];
  if (/11번가|11st/.test(key)) return channels.find((c) => c.id === '11st') ?? channels[0];
  if (/지마켓|g마켓|gmarket/.test(key)) {
    return channels.find((c) => c.id === 'gmarket') ?? channels[0];
  }
  const official = channels.find((c) => c.id === 'official');
  if (official && sourceHost && hostsMatch(sourceHost, official.mallDomain)) {
    return official;
  }
  return channels.find((c) => c.id === 'naver') ?? channels[0];
}

function parseVerifiedOffers(
  text: string,
  chunks: GroundingChunk[],
  channels: PriceChannelRow[]
): LivePriceOffer[] {
  const parsed = extractJsonObject(text);
  const rawList = Array.isArray(parsed?.offers) ? parsed.offers : [];
  const validChunks = chunks
    .map((c) => ({
      uri: typeof c.web?.uri === 'string' ? c.web.uri.trim() : '',
      host: normalizeHost(c.web?.uri),
    }))
    .filter((c) => /^https?:\/\//i.test(c.uri) && c.host);

  const byMall = new Map<string, LivePriceOffer>();

  for (const raw of rawList) {
    if (!raw || typeof raw !== 'object') continue;
    const mallName = String(raw.mallName ?? '').trim().slice(0, 40);
    const productPriceWon = Math.round(Number(raw.productPriceWon));
    const rawShipping = raw.shippingFeeWon === null || raw.shippingFeeWon === undefined
      ? NaN
      : Number(raw.shippingFeeWon);
    const shippingFeeWon = Number.isFinite(rawShipping) ? Math.round(rawShipping) : NaN;
    const pointBenefit = String(raw.pointBenefit ?? '').trim().slice(0, 120) || '포인트·카드 혜택 판매처 확인';
    const sourceHost = normalizeHost(typeof raw.sourceHost === 'string' ? raw.sourceHost : '');

    if (!mallName) continue;
    if (!Number.isFinite(productPriceWon) || productPriceWon < 1000 || productPriceWon > 50_000_000) {
      continue;
    }
    if (!Number.isFinite(shippingFeeWon) || shippingFeeWon < 0 || shippingFeeWon > 200_000) {
      continue;
    }

    const totalWithShippingWon = productPriceWon + shippingFeeWon;
    const matchedChunk = sourceHost
      ? validChunks.find((c) => hostsMatch(c.host, sourceHost))
      : undefined;
    const fallbackChannel = matchFallbackChannel(mallName, sourceHost, channels);

    const offer: LivePriceOffer = {
      mallName,
      mallDomain: matchedChunk?.host || sourceHost || fallbackChannel.mallDomain,
      productPriceWon,
      shippingFeeWon,
      shippingLabel: shippingFeeWon === 0 ? '무료배송' : formatKrw(shippingFeeWon),
      totalWithShippingWon,
      pointBenefit,
      url: matchedChunk ? matchedChunk.uri : fallbackChannel.url,
      urlVerified: Boolean(matchedChunk),
    };

    const dedupeKey = mallName.toLowerCase().replace(/\s+/g, '');
    const existing = byMall.get(dedupeKey);
    if (!existing || offer.totalWithShippingWon < existing.totalWithShippingWon) {
      byMall.set(dedupeKey, offer);
    }
  }

  return Array.from(byMall.values())
    .sort((a, b) => a.totalWithShippingWon - b.totalWithShippingWon)
    .slice(0, 5);
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg);
}

export async function lookupLiveProductPrices(args: {
  productName: string;
  categoryName?: string;
  officialWebsite?: string | null;
  enFallback?: string | null;
  apiKey?: string | null;
}): Promise<ProductPriceLookupResult> {
  const productName = args.productName.trim().slice(0, 120);
  const categoryName = (args.categoryName || '').trim().slice(0, 80);
  const channels = buildLowestPriceChannels(productName, {
    officialWebsite: args.officialWebsite,
    enFallback: args.enFallback,
  });
  const checkedAt = new Date().toISOString();
  const apiKey = (args.apiKey || '').trim();

  if (!apiKey) {
    return {
      productName,
      mode: 'channel-links',
      liveStatus: 'no-key',
      checkedAt,
      notice:
        '쇼핑몰별 최저가 정렬 링크와 포인트 적립 기준입니다. 웹 검색이 지원되는 Gemini 키를 연결하면 실시간 가격·배송비 조회도 가능합니다.',
      liveOffers: [],
      channels,
    };
  }

  const cacheKey = `${productName.toLowerCase()}::${categoryName.toLowerCase()}::${cleanOfficialHost(args.officialWebsite) ?? ''}`;
  const cached = priceCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.result, channels };
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `한국 온라인 쇼핑몰에서 "${productName}"${categoryName ? ` (${categoryName})` : ''}의 현재 판매가, 배송비, 포인트·카드 혜택을 웹 검색으로 확인하세요.
반드시 아래 규칙을 지켜 JSON 객체만 출력하세요.
1. 검색 결과에서 직접 확인된 원화(KRW) 가격과 배송비만 적으세요. 추측하거나 지어내지 마세요.
2. 단일 판매가와 배송비를 명확히 확인하지 못하면 offers를 빈 배열([])로 반환하세요.
3. 배송비가 무료로 확인되면 shippingFeeWon은 0으로 적으세요.
4. pointBenefit에는 검색 결과에 나온 포인트 적립·멤버십·카드 혜택만 간결히 적고, 없으면 "판매처 확인"이라고 적으세요.
5. 출력 형식:
{
  "offers": [
    {
      "mallName": "판매처명",
      "productPriceWon": 149000,
      "shippingFeeWon": 0,
      "pointBenefit": "네이버페이 적립 등 확인된 혜택",
      "sourceHost": "shopping.naver.com"
    }
  ]
}`;

  let quotaHit = false;
  let lastOffers: LivePriceOffer[] = [];
  let succeededAnyModel = false;

  for (const model of SEARCH_MODELS) {
    try {
      const resp = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          temperature: 0.1,
        },
      });
      succeededAnyModel = true;
      const chunks = (resp.candidates?.[0]?.groundingMetadata?.groundingChunks ??
        []) as GroundingChunk[];
      const offers = parseVerifiedOffers(resp.text || '', chunks, channels);
      if (offers.length > 0) {
        lastOffers = offers;
        break;
      }
    } catch (err) {
      if (isQuotaError(err)) {
        quotaHit = true;
      }
    }
  }

  if (lastOffers.length > 0) {
    const result: ProductPriceLookupResult = {
      productName,
      mode: 'live-search',
      liveStatus: 'live',
      checkedAt,
      notice:
        '웹 검색으로 확인된 판매가와 배송비를 합산한 참고 순위입니다. 결제 직전 옵션·쿠폰·적립 조건을 판매처에서 최종 확인해 주세요.',
      liveOffers: lastOffers,
      channels,
    };
    priceCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, result });
    return result;
  }

  if (!succeededAnyModel && quotaHit) {
    return {
      productName,
      mode: 'channel-links',
      liveStatus: 'quota-limited',
      checkedAt,
      notice:
        '현재 연결된 무료 Gemini 키에서는 실시간 웹 가격 조회가 제한됩니다. 아래 최저가 정렬 링크에서 바로 확인하고 체감가 비교를 활용해 보세요.',
      liveOffers: [],
      channels,
    };
  }

  return {
    productName,
    mode: 'channel-links',
    liveStatus: 'no-verified-offers',
    checkedAt,
    notice:
      '검색 결과에서 확정된 단일 판매가를 확인하지 못했습니다. 아래 최저가 정렬 링크에서 옵션별 배송비 포함 가격을 확인해 보세요.',
    liveOffers: [],
    channels,
  };
}
