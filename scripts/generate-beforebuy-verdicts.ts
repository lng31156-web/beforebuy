import fs from 'node:fs';
import path from 'node:path';
import { loadBeforeBuySnapshot } from '../lib/beforebuy-api';
import {
  DECISION_PRESETS,
  computeWeightedComparison,
  generateGeminiVerdict,
  makeVerdictCacheKey,
  type VerdictCacheStore,
} from '../lib/beforebuy-decision';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const apiKey = (process.env.GEO_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    console.error('Missing GEO_GEMINI_API_KEY / GEMINI_API_KEY in environment (do not source .env.local)');
    process.exit(1);
  }

  const snap = loadBeforeBuySnapshot();
  if (!snap || snap.categories.length === 0) {
    console.error('Missing data/beforebuy-snapshot.json');
    process.exit(1);
  }

  const outPath = path.join(process.cwd(), 'data', 'beforebuy-verdicts.json');
  const existing: VerdictCacheStore = fs.existsSync(outPath)
    ? (JSON.parse(fs.readFileSync(outPath, 'utf-8')) as VerdictCacheStore)
    : { generatedAt: '', model: 'gemini-3.5-flash-lite', items: {} };

  const store: VerdictCacheStore = {
    generatedAt: new Date().toISOString(),
    model: 'gemini-3.5-flash-lite',
    items: { ...existing.items },
  };

  let generatedCount = 0;
  let totalTarget = 0;

  for (const cat of snap.categories) {
    const topA = cat.rankingsKo[0];
    const topB = cat.rankingsKo[1];
    if (!topA || !topB) continue;

    for (const preset of DECISION_PRESETS) {
      totalTarget += 1;
      const cacheKey = makeVerdictCacheKey(cat.key, topA.slug, topB.slug, preset.id);
      const comparison = computeWeightedComparison(cat, topA.slug, topB.slug, preset.weights, preset.id);
      if (!comparison) continue;

      console.log(`[${totalTarget}] Generating ${cat.shortLabel} (${topA.name} vs ${topB.name}) · ${preset.id} -> ${comparison.winnerSide} (${comparison.sideA.weightedScore} vs ${comparison.sideB.weightedScore})`);

      let verdict = await generateGeminiVerdict({
        comparison,
        cat,
        apiKey,
        engineLabel: 'gemini-precomputed',
      });

      if (!verdict) {
        console.log('  Retrying after 4s...');
        await sleep(4000);
        verdict = await generateGeminiVerdict({
          comparison,
          cat,
          apiKey,
          engineLabel: 'gemini-precomputed',
        });
      }

      if (!verdict) {
        console.error(`  FAILED for ${cacheKey}`);
        continue;
      }

      store.items[cacheKey] = verdict;
      if (verdict.modelName) store.model = verdict.modelName;
      generatedCount += 1;
      fs.writeFileSync(outPath, JSON.stringify(store, null, 2), 'utf-8');
      await sleep(1400);
    }
  }

  console.log(`Done: ${generatedCount}/${totalTarget} Gemini verdicts written to ${outPath}`);
  if (generatedCount < totalTarget) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
