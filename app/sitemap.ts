import type { MetadataRoute } from 'next';
import { loadBeforeBuySnapshot } from '@/lib/beforebuy-api';
import { encodeSlugSegment, getSiteBaseUrl } from '@/lib/beforebuy-types';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteBaseUrl();
  const snap = loadBeforeBuySnapshot();
  const lastModified = snap?.generatedAt ? new Date(snap.generatedAt) : new Date();

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    },
  ];

  if (!snap) return entries;

  const seenBrands = new Set<string>();
  const seenQuestions = new Set<string>();

  for (const cat of snap.categories) {
    entries.push({
      url: `${siteUrl}/category/${encodeURIComponent(cat.key)}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 0.9,
    });

    const a = cat.rankingsKo[0];
    const b = cat.rankingsKo[1];
    if (a && b) {
      entries.push({
        url: `${siteUrl}/vs/${encodeURIComponent(cat.key)}/${encodeSlugSegment(a.slug)}/${encodeSlugSegment(b.slug)}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    }

    for (const r of cat.rankingsKo.slice(0, 6)) {
      if (seenBrands.has(r.slug)) continue;
      seenBrands.add(r.slug);
      entries.push({
        url: `${siteUrl}/brand/${encodeSlugSegment(r.slug)}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.75,
      });
    }

    for (const q of cat.questions.slice(0, 2)) {
      if (seenQuestions.has(q.slug)) continue;
      seenQuestions.add(q.slug);
      entries.push({
        url: `${siteUrl}/question/${encodeSlugSegment(q.slug)}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.7,
      });
    }
  }

  return entries;
}
