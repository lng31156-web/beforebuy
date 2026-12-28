import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  FLAGSHIP_CATEGORIES,
  fetchCategoryLive,
  genRankFetchJson,
  setGenRankRequestSpacingMs,
} from '../lib/beforebuy-api';
import type { BeforeBuySnapshot, CategoryFactCheck } from '../lib/beforebuy-types';

async function main() {
  const apiKey = process.env.GENRANK_API_KEY?.trim();
  if (!apiKey) {
    console.error('Missing GENRANK_API_KEY in environment');
    process.exit(1);
  }

  // Pace requests at 2.2s intervals (~27 req/min, safely under 30 req/min hackathon limit)
  setGenRankRequestSpacingMs(2200);

  console.log('Checking latest completed runs (ko / en / ja) ...');
  const [runsKo, runsEn, runsJa] = await Promise.all([
    genRankFetchJson<any>('/runs?language=ko&weeks=4', apiKey),
    genRankFetchJson<any>('/runs?language=en&weeks=2', apiKey),
    genRankFetchJson<any>('/runs?language=ja&weeks=2', apiKey),
  ]);

  const koLatest = (runsKo.runs ?? []).find((r: any) => r.status === 'completed')?.week_start || '';
  const enLatest = (runsEn.runs ?? []).find((r: any) => r.status === 'completed')?.week_start || '';
  const jaLatest = (runsJa.runs ?? []).find((r: any) => r.status === 'completed')?.week_start || '';
  const methodologyVersion = runsKo.meta?.methodology_version || '';

  console.log(`Latest completed weeks: ko=${koLatest} en=${enLatest} ja=${jaLatest} (v${methodologyVersion})`);

  const categories: CategoryFactCheck[] = [];
  for (let i = 0; i < FLAGSHIP_CATEGORIES.length; i++) {
    const item = FLAGSHIP_CATEGORIES[i];
    console.log(`[${i + 1}/${FLAGSHIP_CATEGORIES.length}] Syncing ${item.key} (${item.shortLabel}) ...`);
    const cat = await fetchCategoryLive(item.key, apiKey, {
      shortLabel: item.shortLabel,
      personaMoment: item.personaMoment,
    });
    console.log(
      `  -> ${cat.nameKo} | ko=${cat.rankingsKo.length} en=${cat.rankingsEn.length} ja=${cat.rankingsJa.length} | cite=${cat.citationBias.commercialBiasPct}%/${cat.citationBias.editorialPublicPct}% | q=${cat.questions.length} | brands=${Object.keys(cat.brandDetails).length} | headline="${cat.crossCountry.divergenceHeadline}"`
    );
    categories.push(cat);
  }

  const snapshot: BeforeBuySnapshot = {
    generatedAt: new Date().toISOString(),
    source: 'genrank-api-v2',
    siteUrl: 'https://www.genrank.com/ko-kr',
    koLatestCompletedWeek: koLatest,
    enLatestCompletedWeek: enLatest,
    jaLatestCompletedWeek: jaLatest,
    methodologyVersion,
    categories,
  };

  const dataDir = join(process.cwd(), 'data');
  mkdirSync(dataDir, { recursive: true });
  const outPath = join(dataDir, 'beforebuy-snapshot.json');
  writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8');
  console.log(`WROTE ${outPath} (${categories.length} categories)`);
}

main().catch((err) => {
  console.error('SYNC FAILED:', err);
  process.exit(1);
});
