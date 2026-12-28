import type { MetadataRoute } from 'next';
import { getSiteBaseUrl } from '@/lib/beforebuy-types';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteBaseUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
