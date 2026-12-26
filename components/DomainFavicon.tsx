'use client';

import { useState } from 'react';
import { extractCleanDomain, getDomainInitial } from '@/lib/theme';

interface DomainFaviconProps {
  domain: string;
  size?: number;
  accentColor?: string;
  proxyForCapture?: boolean;
  className?: string;
}

export function DomainFavicon({
  domain,
  size = 20,
  accentColor = '#0B0F19',
  proxyForCapture = false,
  className = '',
}: DomainFaviconProps) {
  const [failed, setFailed] = useState(false);
  const cleanDomain = extractCleanDomain(domain);
  const initial = getDomainInitial(cleanDomain);

  if (!cleanDomain || failed) {
    return (
      <span
        aria-hidden="true"
        style={{
          width: size,
          height: size,
          fontSize: Math.max(9, Math.round(size * 0.5)),
          backgroundColor: accentColor,
        }}
        className={`inline-flex shrink-0 items-center justify-center rounded font-mono font-extrabold text-white ${className}`}
      >
        {initial}
      </span>
    );
  }

  // Always use our same-origin CORS-safe favicon proxy so both inline UI and
  // html-to-image 1080×1080 PNG capture render real site logos without CORS errors.
  const src = `/api/favicon?domain=${encodeURIComponent(cleanDomain)}`;

  return (
    <img
      src={src}
      alt={`${cleanDomain} favicon`}
      width={size}
      height={size}
      crossOrigin="anonymous"
      loading={proxyForCapture ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded border border-[#E2E8F0] bg-white object-contain p-[1px] ${className}`}
    />
  );
}
