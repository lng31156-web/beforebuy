import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fetchGenRankFromApi } from '../lib/genrank';
import { DEMO_PRESETS } from '../lib/presets';
import type { GenRankData } from '../lib/types';

// Respect GenRank.com Sunday KST rate limit (10 req/min = 1 req per 6.5s)
const origFetch = globalThis.fetch;
let nextAllowedAt = Date.now();
const MIN_GAP_MS = 6500;

globalThis.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  if (url.includes('genrank.com/api/v2')) {
    const now = Date.now();
    const waitMs = Math.max(0, nextAllowedAt - now);
    nextAllowedAt = Math.max(now, nextAllowedAt) + MIN_GAP_MS;
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    const freshInit = { ...init, signal: AbortSignal.timeout(20000) };
    const res = await origFetch(input, freshInit);
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') || '10');
      console.log(`  [429] Waiting ${retryAfter + 1}s before single retry...`);
      await new Promise((r) => setTimeout(r, (retryAfter + 1) * 1000));
      nextAllowedAt = Date.now() + MIN_GAP_MS;
      return origFetch(input, { ...init, signal: AbortSignal.timeout(20000) });
    }
    return res;
  }
  return origFetch(input, init);
};

async function main() {
  if (!process.env.GENRANK_API_KEY?.trim()) {
    throw new Error('GENRANK_API_KEY 환경변수가 필요합니다.');
  }

  const snapshots: Record<string, GenRankData> = {};

  for (const preset of DEMO_PRESETS) {
    console.log(`Fetching GenRank.com API v2 snapshot for [${preset.id}] ${preset.category} / ${preset.myBrand}...`);
    const data = await fetchGenRankFromApi(preset.category, preset.myBrand);
    snapshots[preset.id] = {
      ...data,
      snapshotCached: true,
    };
    console.log(
      `  -> categoryKey=${data.categoryKey} (${data.categoryNameKo}), entity=${data.matchedEntityName ?? 'NONE'} (rank ${data.matchedEntityRank ?? 'N/A'}), models=${data.models.length}, competitors=${data.topCompetitors.length}, citations=${data.citations.length}, edition=${data.editionDate} v${data.methodologyVersion}`
    );
  }

  const outDir = join(process.cwd(), 'data');
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, 'genrank-verified-snapshots.json');
  writeFileSync(outPath, JSON.stringify(snapshots, null, 2), 'utf-8');
  console.log(`Saved verified snapshots to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
