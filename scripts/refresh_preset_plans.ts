import fs from 'node:fs';
import path from 'node:path';
import { analyzeGeoGap } from '../lib/gap-analysis';
import { generateGeoPlan, generateProductPlan } from '../lib/gemini';
import { buildGenericBaseline, evaluateProofOfData } from '../lib/metrics';
import type { GeminiGeoPlan, GenRankData, ProductPlan } from '../lib/types';

const SNAPSHOTS_PATH = path.join(process.cwd(), 'data', 'genrank-verified-snapshots.json');
const OUT_PATH = path.join(process.cwd(), 'data', 'preset-verified-plans.json');

const PRESET_IDS = ['hair-loss-shampoo', 'robot-vacuum', 'korean-beer'] as const;
const FORBIDDEN_RE =
  /extractedWinningKeywords|citationDomains|modelRankings|blindSpotModels|winningKeywords|\bMZ\b/i;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function scrubText(val: unknown): unknown {
  if (typeof val === 'string') {
    return val
      .replace(/extractedWinningKeywords인?\s*/g, '핵심 추천 키워드인 ')
      .replace(/extractedWinningKeywords/g, '핵심 추천 키워드')
      .replace(/winningKeywords/g, '핵심 추천 키워드')
      .replace(/citationDomains/g, '주요 인용 도메인')
      .replace(/modelRankings/g, 'AI 모델별 순위')
      .replace(/blindSpotModels/g, '사각지대 모델');
  }
  if (Array.isArray(val)) return val.map(scrubText);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) out[k] = scrubText(v);
    return out;
  }
  return val;
}

async function runWithRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[${label}] attempt ${attempt} failed: ${msg.slice(0, 180)}`);
      if (attempt === 3) throw err;
      await sleep(attempt === 1 ? 3000 : 6000);
    }
  }
  throw new Error(`Unreachable: ${label}`);
}

async function main() {
  const apiKey =
    process.env.GEO_GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Missing GEO_GEMINI_API_KEY / GEMINI_API_KEY');
  }

  const snapshots = JSON.parse(fs.readFileSync(SNAPSHOTS_PATH, 'utf-8')) as Record<
    string,
    GenRankData
  >;
  const modelName = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';

  const adPlans: Record<string, GeminiGeoPlan> = {};
  const productPlans: Record<string, ProductPlan> = {};

  for (const presetId of PRESET_IDS) {
    const snap = snapshots[presetId];
    if (!snap) throw new Error(`Missing snapshot for presetId=${presetId}`);

    const gap = analyzeGeoGap(snap);

    // 1. Ad Mode
    const adRes = await runWithRetry(`ad::${presetId}`, () =>
      generateGeoPlan(snap, gap, { apiKey })
    );
    const adPlan = scrubText(adRes.plan) as GeminiGeoPlan;
    const adPod = evaluateProofOfData({
      mode: 'ad',
      genRankData: snap,
      gapAnalysis: gap,
      baseline: buildGenericBaseline(snap.category, snap.myBrand, 'ad'),
      adPlan,
    });
    const adLeak = FORBIDDEN_RE.exec(JSON.stringify(adPlan));
    console.log(
      `[ad::${presetId}] PoD=${adPod.baseline.geoReadinessScore}->${adPod.geoPlan.geoReadinessScore} kw=${adPod.geoPlan.keywordCoverage}% cite=${adPod.geoPlan.citationHitRate}% pts=${adPod.geoPlan.verifiedDataPoints} leak=${adLeak?.[0] ?? 'none'}`
    );
    adPlans[presetId] = adPlan;
    await sleep(1500);

    // 2. Product Mode
    const prodRes = await runWithRetry(`product::${presetId}`, () =>
      generateProductPlan(snap, gap, { apiKey })
    );
    const prodPlan = scrubText(prodRes.plan) as ProductPlan;
    const prodPod = evaluateProofOfData({
      mode: 'product',
      genRankData: snap,
      gapAnalysis: gap,
      baseline: buildGenericBaseline(snap.category, snap.myBrand, 'product'),
      productPlan: prodPlan,
    });
    const prodLeak = FORBIDDEN_RE.exec(JSON.stringify(prodPlan));
    console.log(
      `[product::${presetId}] PoD=${prodPod.baseline.geoReadinessScore}->${prodPod.geoPlan.geoReadinessScore} kw=${prodPod.geoPlan.keywordCoverage}% cite=${prodPod.geoPlan.citationHitRate}% pts=${prodPod.geoPlan.verifiedDataPoints} title="${prodPlan.productConceptSheet.workingTitle}" leak=${prodLeak?.[0] ?? 'none'}`
    );
    productPlans[presetId] = prodPlan;
    await sleep(1500);
  }

  const bundle = {
    model: modelName,
    generatedAt: new Date().toISOString(),
    ad: adPlans,
    product: productPlans,
  };
  fs.writeFileSync(OUT_PATH, JSON.stringify(bundle, null, 2), 'utf-8');
  console.log(`Saved verified preset plans to ${OUT_PATH} (${fs.statSync(OUT_PATH).size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
