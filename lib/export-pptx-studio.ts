import type PptxGenJS from 'pptxgenjs';
import {
  type BrandDeckBlueprint,
  type BrandResearchProfile,
  type DeckVisualMood,
  mixHex,
  pickReadableInk,
  stripHex,
} from './brand-deck-types';
import { formatCreativeCopy } from './creative-presets';
import type { GEOPlanResponse } from './types';

const FONT_FACE = '맑은 고딕';
const SLIDE_W = 13.333;
const SLIDE_H = 7.5;

function cleanText(text: string | undefined, maxLen = 180): string {
  const s = formatCreativeCopy(text || '')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, maxLen - 1).trim()}…`;
}

function cleanHeadline(text: string | undefined, maxLen = 46): string {
  const raw = formatCreativeCopy(text || '').replace(/\r/g, '').trim();
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2);
  const joined = lines.join('\n');
  if (joined.length <= maxLen) return joined;
  return `${joined.slice(0, maxLen - 1).trim()}…`;
}

function deriveMonogram(brand: string): string {
  const ascii = (brand || '').replace(/[^A-Za-z0-9]/g, '');
  if (ascii.length >= 2) return ascii.slice(0, 2).toUpperCase();
  if (ascii.length === 1) return ascii.toUpperCase();
  const compact = (brand || '').replace(/\s+/g, '');
  return compact.slice(0, 2) || 'BR';
}

function getSlideTheme(mood: DeckVisualMood, pal: BrandResearchProfile['palette'], slideIndex: number) {
  const p = pal.primary;
  const s = pal.secondary;
  const a = pal.accent;
  const surf = pal.surface;
  const deep = pal.deep;

  switch (mood) {
    case 'obsidian-keynote': {
      const bg = slideIndex === 0 ? deep : slideIndex === 4 ? mixHex(deep, p, 0.22) : mixHex(deep, '#111827', 0.35);
      const ink = pickReadableInk(bg, '#F8FAFC', '#0F172A');
      return {
        bg,
        ink,
        muted: '#94A3B8',
        cardBg: mixHex(bg, '#FFFFFF', 0.08),
        cardBorder: mixHex(bg, a, 0.38),
        accentBg: p,
        accentInk: pickReadableInk(p),
        subAccent: a,
        isDark: true,
      };
    }
    case 'bold-brand-block': {
      const bg =
        slideIndex === 0
          ? p
          : slideIndex === 4
            ? deep
            : surf;
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      const ink = isDark ? '#FFFFFF' : '#111827';
      return {
        bg,
        ink,
        muted: isDark ? mixHex(bg, '#FFFFFF', 0.72) : '#475569',
        cardBg: isDark ? mixHex(bg, '#FFFFFF', 0.1) : '#FFFFFF',
        cardBorder: isDark ? mixHex(bg, '#FFFFFF', 0.22) : mixHex(p, '#CBD5E1', 0.65),
        accentBg: slideIndex === 0 ? deep : p,
        accentInk: pickReadableInk(slideIndex === 0 ? deep : p),
        subAccent: isDark ? a : s,
        isDark,
      };
    }
    case 'warm-craft-poster': {
      const bg =
        slideIndex === 4
          ? deep
          : slideIndex === 0
            ? '#FFF7E8'
            : surf;
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FFF8EB' : '#23180F',
        muted: isDark ? '#D6C7B5' : '#6B5645',
        cardBg: isDark ? mixHex(deep, '#FFFFFF', 0.08) : '#FFFFFF',
        cardBorder: isDark ? mixHex(a, deep, 0.45) : mixHex(p, '#E7D8C5', 0.72),
        accentBg: p,
        accentInk: pickReadableInk(p),
        subAccent: a,
        isDark,
      };
    }
    case 'swiss-fintech-grid': {
      const bg = slideIndex === 4 ? deep : '#FFFFFF';
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FFFFFF' : '#0F172A',
        muted: isDark ? '#CBD5E1' : '#475569',
        cardBg: isDark ? mixHex(deep, '#FFFFFF', 0.08) : '#F8FAFC',
        cardBorder: isDark ? mixHex(deep, '#FFFFFF', 0.2) : '#E2E8F0',
        accentBg: p,
        accentInk: pickReadableInk(p),
        subAccent: s,
        isDark,
      };
    }
    case 'editorial-magazine':
    default: {
      const bg =
        slideIndex === 0
          ? '#FAF7F2'
          : slideIndex === 4
            ? deep
            : mixHex(surf, '#FAF7F2', 0.45);
      const isDark = pickReadableInk(bg, 'LIGHT', 'DARK') === 'LIGHT';
      return {
        bg,
        ink: isDark ? '#FAF7F2' : '#1A1A1A',
        muted: isDark ? '#CBD5E1' : '#57534E',
        cardBg: isDark ? mixHex(deep, '#FFFFFF', 0.08) : '#FFFFFF',
        cardBorder: isDark ? mixHex(deep, '#FFFFFF', 0.2) : '#E7E2DA',
        accentBg: p,
        accentInk: pickReadableInk(p),
        subAccent: s,
        isDark,
      };
    }
  }
}

/**
 * 브라우저 환경에서 무드·브랜드 컬러별 1280×720 에디토리얼 그래픽 배경 PNG Data URI 생성.
 * Node/비DOM 환경에서는 null을 반환하고 순색 배경으로 안전하게 폴백.
 */
export async function renderMoodBackdropDataUri(
  mood: DeckVisualMood,
  palette: BrandResearchProfile['palette'],
  slideIndex: number
): Promise<string | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const t = getSlideTheme(mood, palette, slideIndex);
  const bg = t.bg;
  const p = palette.primary;
  const s = palette.secondary;
  const a = palette.accent;

  let decor = '';
  if (mood === 'obsidian-keynote') {
    decor = `
      <defs>
        <radialGradient id="g1" cx="${slideIndex % 2 === 0 ? '85%' : '18%'}" cy="18%" r="55%">
          <stop offset="0%" stop-color="${p}" stop-opacity="0.48"/>
          <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="g2" cx="20%" cy="88%" r="48%">
          <stop offset="0%" stop-color="${a}" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
        </radialGradient>
        <pattern id="dots" width="32" height="32" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.1" fill="#FFFFFF" fill-opacity="0.06"/>
        </pattern>
      </defs>
      <rect width="1280" height="720" fill="${bg}"/>
      <rect width="1280" height="720" fill="url(#g1)"/>
      <rect width="1280" height="720" fill="url(#g2)"/>
      <rect width="1280" height="720" fill="url(#dots)"/>
      <circle cx="${slideIndex === 0 ? 1050 : 1140}" cy="${slideIndex === 0 ? 340 : 120}" r="${slideIndex === 0 ? 290 : 180}" fill="none" stroke="${a}" stroke-opacity="0.18" stroke-width="1.5"/>
    `;
  } else if (mood === 'bold-brand-block') {
    decor =
      slideIndex === 0
        ? `
      <rect width="1280" height="720" fill="${bg}"/>
      <rect x="820" y="0" width="460" height="720" fill="${palette.deep}" fill-opacity="0.94"/>
      <circle cx="1090" cy="540" r="240" fill="${a}" fill-opacity="0.14"/>
      <rect x="0" y="698" width="1280" height="22" fill="${a}"/>
    `
        : slideIndex === 4
          ? `
      <rect width="1280" height="720" fill="${bg}"/>
      <rect x="0" y="0" width="1280" height="14" fill="${p}"/>
      <circle cx="1120" cy="140" r="260" fill="${p}" fill-opacity="0.22"/>
      <circle cx="140" cy="640" r="200" fill="${a}" fill-opacity="0.14"/>
    `
          : `
      <rect width="1280" height="720" fill="${bg}"/>
      <rect x="0" y="0" width="16" height="720" fill="${p}"/>
      <rect x="0" y="0" width="1280" height="6" fill="${palette.deep}"/>
      <circle cx="1210" cy="630" r="190" fill="${p}" fill-opacity="0.09"/>
    `;
  } else if (mood === 'swiss-fintech-grid') {
    const strokeCol = t.isDark ? '#FFFFFF' : '#0F172A';
    decor = `
      <defs>
        <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M 64 0 L 0 0 0 64" fill="none" stroke="${strokeCol}" stroke-opacity="${t.isDark ? '0.07' : '0.045'}" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="1280" height="720" fill="${bg}"/>
      <rect width="1280" height="720" fill="url(#grid)"/>
      <rect x="0" y="0" width="1280" height="8" fill="${p}"/>
      <rect x="1140" y="0" width="140" height="8" fill="${a}"/>
    `;
  } else if (mood === 'warm-craft-poster') {
    decor = `
      <defs>
        <radialGradient id="wg" cx="84%" cy="16%" r="55%">
          <stop offset="0%" stop-color="${p}" stop-opacity="${t.isDark ? '0.32' : '0.12'}"/>
          <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="${bg}"/>
      <rect width="1280" height="720" fill="url(#wg)"/>
      <rect x="24" y="24" width="1232" height="672" rx="18" fill="none" stroke="${t.isDark ? a : p}" stroke-opacity="0.28" stroke-width="2"/>
      <rect x="34" y="34" width="1212" height="652" rx="14" fill="none" stroke="${t.isDark ? a : s}" stroke-opacity="0.14" stroke-width="1"/>
    `;
  } else {
    // editorial-magazine
    decor = `
      <defs>
        <radialGradient id="eg" cx="${slideIndex % 2 === 0 ? '88%' : '12%'}" cy="12%" r="50%">
          <stop offset="0%" stop-color="${p}" stop-opacity="${t.isDark ? '0.28' : '0.11'}"/>
          <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="1280" height="720" fill="${bg}"/>
      <rect width="1280" height="720" fill="url(#eg)"/>
      <line x1="60" y1="88" x2="1220" y2="88" stroke="${t.isDark ? '#FFFFFF' : '#1A1A1A'}" stroke-opacity="0.12" stroke-width="1"/>
      <line x1="60" y1="652" x2="1220" y2="652" stroke="${t.isDark ? '#FFFFFF' : '#1A1A1A'}" stroke-opacity="0.12" stroke-width="1"/>
    `;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">${decor}</svg>`;
  const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  return await new Promise<string | null>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, 1280, 720);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = svgUrl;
  });
}

function addBrandHeaderLockup(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  profile: BrandResearchProfile,
  x: number,
  y: number,
  inkColor: string,
  mutedColor: string
) {
  const frameBg = 'FFFFFF';
  const badgeBorder = stripHex(profile.palette.primary);

  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: 0.56,
    h: 0.56,
    rectRadius: 0.14,
    fill: { color: profile.logoDataUri ? frameBg : badgeBorder },
    line: { color: badgeBorder, width: 1.2 },
  });

  if (profile.logoDataUri) {
    try {
      slide.addImage({
        data: profile.logoDataUri,
        x: x + 0.08,
        y: y + 0.08,
        w: 0.4,
        h: 0.4,
        sizing: { type: 'contain', w: 0.4, h: 0.4 },
      });
    } catch {
      slide.addText(deriveMonogram(profile.wordmark), {
        x,
        y,
        w: 0.56,
        h: 0.56,
        fontFace: FONT_FACE,
        fontSize: 13,
        bold: true,
        color: stripHex(pickReadableInk(profile.palette.primary)),
        align: 'center',
        valign: 'middle',
      });
    }
  } else {
    slide.addText(deriveMonogram(profile.wordmark), {
      x,
      y,
      w: 0.56,
      h: 0.56,
      fontFace: FONT_FACE,
      fontSize: 13,
      bold: true,
      color: stripHex(pickReadableInk(profile.palette.primary)),
      align: 'center',
      valign: 'middle',
    });
  }

  slide.addText(profile.wordmark.toUpperCase(), {
    x: x + 0.68,
    y: y + 0.03,
    w: 3.4,
    h: 0.3,
    fontFace: FONT_FACE,
    fontSize: 15,
    bold: true,
    color: stripHex(inkColor),
    charSpacing: 1.2,
  });
  slide.addText(profile.parentOrGroup.toUpperCase(), {
    x: x + 0.68,
    y: y + 0.33,
    w: 3.6,
    h: 0.2,
    fontFace: FONT_FACE,
    fontSize: 7.5,
    bold: true,
    color: stripHex(mutedColor),
    charSpacing: 1.1,
  });
}

function addFooter(
  slide: PptxGenJS.Slide,
  profile: BrandResearchProfile,
  page: number,
  editionDate: string,
  colorHex: string
) {
  slide.addText(
    `${profile.wordmark}  ·  ${profile.taglineEn}  ·  출처: GenRank.com (${editionDate})  ·  0${page} / 05`,
    {
      x: 4.5,
      y: 6.92,
      w: 8.18,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 8.5,
      bold: true,
      color: stripHex(colorHex),
      align: 'right',
    }
  );
  if (profile.officialDomain) {
    slide.addText(profile.officialDomain, {
      x: 0.65,
      y: 6.92,
      w: 3.2,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 8.5,
      color: stripHex(colorHex),
      align: 'left',
    });
  }
}

function addPill(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fillHex: string,
  textHex: string,
  borderHex?: string
) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w,
    h,
    rectRadius: 0.2,
    fill: { color: stripHex(fillHex) },
    line: borderHex ? { color: stripHex(borderHex), width: 0.9 } : { type: 'none' },
  });
  slide.addText(cleanText(label, 24), {
    x: x + 0.08,
    y,
    w: w - 0.16,
    h,
    fontFace: FONT_FACE,
    fontSize: 9.5,
    bold: true,
    color: stripHex(textHex),
    align: 'center',
    valign: 'middle',
  });
}

function addKickerAndHeadline(
  slide: PptxGenJS.Slide,
  kicker: string,
  headline: string,
  x: number,
  y: number,
  w: number,
  kickerColor: string,
  headlineColor: string,
  headlineSize = 31
) {
  slide.addText(kicker.toUpperCase(), {
    x,
    y,
    w,
    h: 0.26,
    fontFace: FONT_FACE,
    fontSize: 9.5,
    bold: true,
    color: stripHex(kickerColor),
    charSpacing: 1.5,
  });
  slide.addText(cleanHeadline(headline, 44), {
    x,
    y: y + 0.28,
    w,
    h: 1.18,
    fontFace: FONT_FACE,
    fontSize: headlineSize,
    bold: true,
    color: stripHex(headlineColor),
    valign: 'top',
  });
}

/* =========================================================================
   Slide 1 — Cover (4 Layouts)
   ========================================================================= */
function renderCoverSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  bp: BrandDeckBlueprint,
  editionDate: string
) {
  const { profile, slides, layouts, mood } = bp;
  const t = getSlideTheme(mood, profile.palette, 0);
  const c = slides.cover;
  const rightBg =
    mood === 'bold-brand-block' ? profile.palette.deep : profile.palette.primary;
  const rightInk = pickReadableInk(rightBg);

  if (layouts.coverLayout === 'full-bleed-poster') {
    addBrandHeaderLockup(pptx, slide, profile, 0.72, 0.58, t.ink, t.muted);
    addPill(
      pptx,
      slide,
      c.kicker,
      9.1,
      0.66,
      3.5,
      0.38,
      t.accentBg,
      t.accentInk
    );
    slide.addText(cleanHeadline(c.headline, 44), {
      x: 0.72,
      y: 1.78,
      w: 7.7,
      h: 2.35,
      fontFace: FONT_FACE,
      fontSize: 42,
      bold: true,
      color: stripHex(t.ink),
      valign: 'middle',
    });
    slide.addText(cleanText(c.subcopy, 130), {
      x: 0.72,
      y: 4.25,
      w: 7.2,
      h: 1.05,
      fontFace: FONT_FACE,
      fontSize: 15,
      color: stripHex(t.muted),
    });
    c.tags.slice(0, 3).forEach((tag, i) => {
      addPill(
        pptx,
        slide,
        `# ${tag}`,
        0.72 + i * 2.4,
        5.55,
        2.25,
        0.4,
        t.cardBg,
        t.ink,
        t.cardBorder
      );
    });
    // Right poster callout card
    const rx = mood === 'bold-brand-block' ? 8.85 : 8.95;
    slide.addShape(pptx.ShapeType.roundRect, {
      x: rx,
      y: 1.75,
      w: 3.68,
      h: 4.2,
      rectRadius: 0.2,
      fill: { color: stripHex(mood === 'bold-brand-block' ? mixHex(profile.palette.deep, '#FFFFFF', 0.08) : rightBg) },
      line: { color: stripHex(profile.palette.accent), width: 1.5 },
    });
    const callInk = mood === 'bold-brand-block' ? '#FFFFFF' : rightInk;
    slide.addText(c.heroCalloutLabel.toUpperCase(), {
      x: rx + 0.35,
      y: 2.2,
      w: 2.98,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(mood === 'bold-brand-block' ? profile.palette.accent : callInk),
      charSpacing: 1.4,
    });
    slide.addText(cleanText(c.heroCalloutValue, 12), {
      x: rx + 0.35,
      y: 2.55,
      w: 2.98,
      h: 1.15,
      fontFace: FONT_FACE,
      fontSize: 48,
      bold: true,
      color: stripHex(callInk),
    });
    slide.addShape(pptx.ShapeType.line, {
      x: rx + 0.35,
      y: 3.9,
      w: 2.98,
      h: 0,
      line: { color: stripHex(callInk), width: 0.8, transparency: 65 },
    });
    slide.addText(cleanText(profile.taglineKo, 38), {
      x: rx + 0.35,
      y: 4.15,
      w: 2.98,
      h: 0.72,
      fontFace: FONT_FACE,
      fontSize: 14,
      bold: true,
      color: stripHex(callInk),
    });
    slide.addText(cleanText(profile.brandPhilosophy, 84), {
      x: rx + 0.35,
      y: 4.92,
      w: 2.98,
      h: 0.82,
      fontFace: FONT_FACE,
      fontSize: 10.5,
      color: stripHex(callInk),
      transparency: 20,
    });
  } else if (layouts.coverLayout === 'magazine-masthead') {
    addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.42, t.ink, t.muted);
    slide.addText(c.kicker.toUpperCase(), {
      x: 8.1,
      y: 0.56,
      w: 4.55,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(profile.palette.primary),
      align: 'right',
      charSpacing: 1.8,
    });
    slide.addText(profile.wordmark.toUpperCase(), {
      x: 0.7,
      y: 1.3,
      w: 11.9,
      h: 1.1,
      fontFace: FONT_FACE,
      fontSize: 56,
      bold: true,
      color: stripHex(profile.palette.primary),
      charSpacing: 3.5,
    });
    slide.addText(cleanHeadline(c.headline, 44), {
      x: 0.7,
      y: 2.55,
      w: 8.2,
      h: 1.85,
      fontFace: FONT_FACE,
      fontSize: 34,
      bold: true,
      color: stripHex(t.ink),
    });
    slide.addText(cleanText(c.subcopy, 130), {
      x: 0.7,
      y: 4.45,
      w: 7.4,
      h: 1.1,
      fontFace: FONT_FACE,
      fontSize: 14,
      color: stripHex(t.muted),
    });
    // Editorial side note box
    slide.addShape(pptx.ShapeType.rect, {
      x: 9.25,
      y: 2.55,
      w: 3.4,
      h: 3.1,
      fill: { color: stripHex(t.cardBg) },
      line: { color: stripHex(t.cardBorder), width: 1 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      x: 9.25,
      y: 2.55,
      w: 3.4,
      h: 0.12,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    slide.addText(c.heroCalloutLabel.toUpperCase(), {
      x: 9.55,
      y: 2.9,
      w: 2.8,
      h: 0.25,
      fontFace: FONT_FACE,
      fontSize: 9,
      bold: true,
      color: stripHex(t.muted),
      charSpacing: 1.3,
    });
    slide.addText(cleanText(c.heroCalloutValue, 12), {
      x: 9.55,
      y: 3.22,
      w: 2.8,
      h: 0.85,
      fontFace: FONT_FACE,
      fontSize: 40,
      bold: true,
      color: stripHex(profile.palette.primary),
    });
    slide.addText(cleanText(profile.brandPhilosophy, 90), {
      x: 9.55,
      y: 4.2,
      w: 2.8,
      h: 1.2,
      fontFace: FONT_FACE,
      fontSize: 10.5,
      color: stripHex(t.ink),
    });
    c.tags.slice(0, 3).forEach((tag, i) => {
      addPill(
        pptx,
        slide,
        tag,
        0.7 + i * 2.35,
        5.82,
        2.2,
        0.38,
        t.accentBg,
        t.accentInk
      );
    });
  } else if (layouts.coverLayout === 'bento-cover') {
    addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.55, t.ink, t.muted);
    // Main hero bento card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 1.45,
      w: 8.15,
      h: 4.9,
      rectRadius: 0.22,
      fill: { color: stripHex(t.cardBg) },
      line: { color: stripHex(t.cardBorder), width: 1.2 },
    });
    slide.addText(c.kicker.toUpperCase(), {
      x: 1.15,
      y: 1.9,
      w: 7.2,
      h: 0.28,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(t.subAccent),
      charSpacing: 1.6,
    });
    slide.addText(cleanHeadline(c.headline, 44), {
      x: 1.15,
      y: 2.28,
      w: 7.25,
      h: 2.0,
      fontFace: FONT_FACE,
      fontSize: 38,
      bold: true,
      color: stripHex(t.ink),
    });
    slide.addText(cleanText(c.subcopy, 130), {
      x: 1.15,
      y: 4.35,
      w: 7.0,
      h: 1.0,
      fontFace: FONT_FACE,
      fontSize: 14,
      color: stripHex(t.muted),
    });
    c.tags.slice(0, 3).forEach((tag, i) => {
      addPill(
        pptx,
        slide,
        tag,
        1.15 + i * 2.25,
        5.55,
        2.1,
        0.38,
        t.accentBg,
        t.accentInk
      );
    });
    // Right top bento
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.15,
      y: 1.45,
      w: 3.48,
      h: 2.32,
      rectRadius: 0.22,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    const pInk = pickReadableInk(profile.palette.primary);
    slide.addText(c.heroCalloutLabel.toUpperCase(), {
      x: 9.5,
      y: 1.82,
      w: 2.8,
      h: 0.28,
      fontFace: FONT_FACE,
      fontSize: 9.5,
      bold: true,
      color: stripHex(pInk),
      transparency: 20,
    });
    slide.addText(cleanText(c.heroCalloutValue, 12), {
      x: 9.5,
      y: 2.15,
      w: 2.8,
      h: 1.2,
      fontFace: FONT_FACE,
      fontSize: 44,
      bold: true,
      color: stripHex(pInk),
    });
    // Right bottom bento
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.15,
      y: 4.02,
      w: 3.48,
      h: 2.33,
      rectRadius: 0.22,
      fill: { color: stripHex(t.cardBg) },
      line: { color: stripHex(t.cardBorder), width: 1.2 },
    });
    slide.addText('BRAND PHILOSOPHY', {
      x: 9.5,
      y: 4.35,
      w: 2.8,
      h: 0.24,
      fontFace: FONT_FACE,
      fontSize: 8.5,
      bold: true,
      color: stripHex(t.subAccent),
      charSpacing: 1.3,
    });
    slide.addText(cleanText(profile.taglineKo, 36), {
      x: 9.5,
      y: 4.65,
      w: 2.8,
      h: 0.58,
      fontFace: FONT_FACE,
      fontSize: 13.5,
      bold: true,
      color: stripHex(t.ink),
    });
    slide.addText(cleanText(profile.brandPhilosophy, 78), {
      x: 9.5,
      y: 5.26,
      w: 2.8,
      h: 0.9,
      fontFace: FONT_FACE,
      fontSize: 10,
      color: stripHex(t.muted),
    });
  } else {
    // asymmetric-split (default Swiss Grid)
    slide.addShape(pptx.ShapeType.rect, {
      x: 8.45,
      y: 0,
      w: SLIDE_W - 8.45,
      h: SLIDE_H,
      fill: { color: stripHex(rightBg) },
      line: { type: 'none' },
    });
    addBrandHeaderLockup(pptx, slide, profile, 0.72, 0.62, t.ink, t.muted);
    slide.addText(c.kicker.toUpperCase(), {
      x: 0.72,
      y: 1.85,
      w: 7.2,
      h: 0.28,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(profile.palette.primary),
      charSpacing: 1.6,
    });
    slide.addText(cleanHeadline(c.headline, 44), {
      x: 0.72,
      y: 2.22,
      w: 7.2,
      h: 2.1,
      fontFace: FONT_FACE,
      fontSize: 38,
      bold: true,
      color: stripHex(t.ink),
    });
    slide.addText(cleanText(c.subcopy, 130), {
      x: 0.72,
      y: 4.45,
      w: 6.9,
      h: 1.0,
      fontFace: FONT_FACE,
      fontSize: 14,
      color: stripHex(t.muted),
    });
    c.tags.slice(0, 3).forEach((tag, i) => {
      addPill(
        pptx,
        slide,
        tag,
        0.72 + i * 2.35,
        5.75,
        2.2,
        0.38,
        t.cardBg,
        t.ink,
        t.cardBorder
      );
    });
    slide.addText(c.heroCalloutLabel.toUpperCase(), {
      x: 9.0,
      y: 1.95,
      w: 3.7,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(rightInk),
      transparency: 20,
      charSpacing: 1.5,
    });
    slide.addText(cleanText(c.heroCalloutValue, 12), {
      x: 9.0,
      y: 2.35,
      w: 3.7,
      h: 1.25,
      fontFace: FONT_FACE,
      fontSize: 52,
      bold: true,
      color: stripHex(rightInk),
    });
    slide.addText(cleanText(profile.taglineKo, 36), {
      x: 9.0,
      y: 4.1,
      w: 3.7,
      h: 0.75,
      fontFace: FONT_FACE,
      fontSize: 16,
      bold: true,
      color: stripHex(rightInk),
    });
    slide.addText(cleanText(profile.brandPhilosophy, 90), {
      x: 9.0,
      y: 4.92,
      w: 3.7,
      h: 1.1,
      fontFace: FONT_FACE,
      fontSize: 11,
      color: stripHex(rightInk),
      transparency: 15,
    });
  }

  addFooter(
    slide,
    profile,
    1,
    editionDate,
    layouts.coverLayout === 'asymmetric-split' ? t.muted : t.muted
  );
}

/* =========================================================================
   Slide 2 — Proof & Data (3 Layouts)
   ========================================================================= */
function renderProofSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  bp: BrandDeckBlueprint,
  editionDate: string
) {
  const { profile, slides, layouts, mood } = bp;
  const t = getSlideTheme(mood, profile.palette, 1);
  const p = slides.proof;

  addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.42, t.ink, t.muted);
  addKickerAndHeadline(
    slide,
    p.kicker,
    p.headline,
    0.7,
    1.15,
    8.5,
    t.isDark ? profile.palette.accent : profile.palette.primary,
    t.ink,
    30
  );

  if (layouts.proofLayout === 'hero-stat-split') {
    // Huge left stat block
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.65,
      w: 4.45,
      h: 3.85,
      rectRadius: 0.22,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    const pInk = pickReadableInk(profile.palette.primary);
    slide.addText(cleanText(p.bigStatLabel, 28), {
      x: 1.1,
      y: 3.1,
      w: 3.65,
      h: 0.35,
      fontFace: FONT_FACE,
      fontSize: 12,
      bold: true,
      color: stripHex(pInk),
      transparency: 15,
    });
    slide.addText(cleanText(p.bigStatValue, 14), {
      x: 1.1,
      y: 3.55,
      w: 3.65,
      h: 1.25,
      fontFace: FONT_FACE,
      fontSize: 54,
      bold: true,
      color: stripHex(pInk),
    });
    slide.addText(cleanText(p.bigStatNote, 72), {
      x: 1.1,
      y: 5.05,
      w: 3.65,
      h: 1.0,
      fontFace: FONT_FACE,
      fontSize: 12.5,
      color: stripHex(pInk),
      transparency: 12,
    });

    // Right 2×2 metric cards
    p.metrics.slice(0, 4).forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = 5.45 + col * 3.68;
      const cy = 2.65 + row * 2.02;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: cy,
        w: 3.45,
        h: 1.82,
        rectRadius: 0.18,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.1 },
      });
      slide.addText(cleanText(m.label, 22), {
        x: cx + 0.28,
        y: cy + 0.25,
        w: 2.9,
        h: 0.26,
        fontFace: FONT_FACE,
        fontSize: 10,
        bold: true,
        color: stripHex(t.muted),
      });
      slide.addText(cleanText(m.value, 20), {
        x: cx + 0.28,
        y: cy + 0.56,
        w: 2.9,
        h: 0.52,
        fontFace: FONT_FACE,
        fontSize: 20,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(m.detail, 64), {
        x: cx + 0.28,
        y: cy + 1.12,
        w: 2.9,
        h: 0.56,
        fontFace: FONT_FACE,
        fontSize: 10.5,
        color: stripHex(t.muted),
      });
    });
  } else if (layouts.proofLayout === 'editorial-rows') {
    // Top stat strip
    slide.addShape(pptx.ShapeType.rect, {
      x: 9.2,
      y: 1.15,
      w: 3.45,
      h: 1.32,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    const pInk = pickReadableInk(profile.palette.primary);
    slide.addText(cleanText(p.bigStatValue, 14), {
      x: 9.45,
      y: 1.28,
      w: 2.95,
      h: 0.65,
      fontFace: FONT_FACE,
      fontSize: 32,
      bold: true,
      color: stripHex(pInk),
    });
    slide.addText(cleanText(p.bigStatLabel, 28), {
      x: 9.45,
      y: 1.98,
      w: 2.95,
      h: 0.35,
      fontFace: FONT_FACE,
      fontSize: 10,
      bold: true,
      color: stripHex(pInk),
    });
    p.metrics.slice(0, 4).forEach((m, i) => {
      const ry = 2.75 + i * 0.96;
      slide.addShape(pptx.ShapeType.line, {
        x: 0.7,
        y: ry,
        w: 11.95,
        h: 0,
        line: { color: stripHex(t.cardBorder), width: 1 },
      });
      slide.addText(`0${i + 1}`, {
        x: 0.7,
        y: ry + 0.22,
        w: 0.7,
        h: 0.45,
        fontFace: FONT_FACE,
        fontSize: 18,
        bold: true,
        color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
      });
      slide.addText(cleanText(m.label, 24), {
        x: 1.5,
        y: ry + 0.26,
        w: 2.8,
        h: 0.4,
        fontFace: FONT_FACE,
        fontSize: 12,
        bold: true,
        color: stripHex(t.muted),
      });
      slide.addText(cleanText(m.value, 22), {
        x: 4.35,
        y: ry + 0.2,
        w: 3.1,
        h: 0.5,
        fontFace: FONT_FACE,
        fontSize: 20,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(m.detail, 70), {
        x: 7.55,
        y: ry + 0.22,
        w: 5.05,
        h: 0.56,
        fontFace: FONT_FACE,
        fontSize: 11.5,
        color: stripHex(t.muted),
      });
    });
  } else {
    // bento-kpi-grid
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 9.05,
      y: 1.15,
      w: 3.58,
      h: 1.38,
      rectRadius: 0.16,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    const pInk = pickReadableInk(profile.palette.primary);
    slide.addText(cleanText(p.bigStatValue, 14), {
      x: 9.3,
      y: 1.25,
      w: 3.1,
      h: 0.68,
      fontFace: FONT_FACE,
      fontSize: 34,
      bold: true,
      color: stripHex(pInk),
    });
    slide.addText(cleanText(p.bigStatLabel, 30), {
      x: 9.3,
      y: 1.98,
      w: 3.1,
      h: 0.35,
      fontFace: FONT_FACE,
      fontSize: 10.5,
      bold: true,
      color: stripHex(pInk),
    });
    const colW = 2.82;
    p.metrics.slice(0, 4).forEach((m, i) => {
      const cx = 0.7 + i * 3.04;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 2.9,
        w: colW,
        h: 3.55,
        rectRadius: 0.2,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.2 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: cx + 0.28,
        y: 3.22,
        w: 0.55,
        h: 0.08,
        fill: { color: stripHex(i % 2 === 0 ? profile.palette.primary : profile.palette.accent) },
        line: { type: 'none' },
      });
      slide.addText(cleanText(m.label, 22), {
        x: cx + 0.28,
        y: 3.48,
        w: colW - 0.56,
        h: 0.32,
        fontFace: FONT_FACE,
        fontSize: 10.5,
        bold: true,
        color: stripHex(t.muted),
      });
      slide.addText(cleanText(m.value, 18), {
        x: cx + 0.28,
        y: 3.92,
        w: colW - 0.56,
        h: 0.9,
        fontFace: FONT_FACE,
        fontSize: 23,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(m.detail, 70), {
        x: cx + 0.28,
        y: 4.95,
        w: colW - 0.56,
        h: 1.15,
        fontFace: FONT_FACE,
        fontSize: 11.5,
        color: stripHex(t.muted),
      });
    });
  }

  addFooter(slide, profile, 2, editionDate, t.muted);
}

/* =========================================================================
   Slide 3 — Brand Story (3 Layouts)
   ========================================================================= */
function renderStorySlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  bp: BrandDeckBlueprint,
  editionDate: string
) {
  const { profile, slides, layouts, mood } = bp;
  const t = getSlideTheme(mood, profile.palette, 2);
  const s = slides.story;

  addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.42, t.ink, t.muted);
  addKickerAndHeadline(
    slide,
    s.kicker,
    s.headline,
    0.7,
    1.12,
    10.8,
    t.isDark ? profile.palette.accent : profile.palette.primary,
    t.ink,
    30
  );

  if (layouts.storyLayout === 'before-after-contrast') {
    // Left Before card (muted)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.6,
      w: 5.75,
      h: 3.85,
      rectRadius: 0.2,
      fill: { color: stripHex(t.isDark ? mixHex(t.bg, '#FFFFFF', 0.05) : '#F1F5F9') },
      line: { color: stripHex(t.cardBorder), width: 1 },
    });
    addPill(pptx, slide, s.beforeLabel, 1.05, 2.92, 2.8, 0.36, t.isDark ? '#334155' : '#CBD5E1', t.isDark ? '#E2E8F0' : '#334155');
    s.beforeItems.slice(0, 3).forEach((item, i) => {
      slide.addText(`✕  ${cleanText(item, 62)}`, {
        x: 1.05,
        y: 3.55 + i * 0.9,
        w: 5.05,
        h: 0.72,
        fontFace: FONT_FACE,
        fontSize: 13.5,
        color: stripHex(t.muted),
      });
    });

    // Right After card (brand primary accent)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 6.85,
      y: 2.6,
      w: 5.78,
      h: 3.85,
      rectRadius: 0.2,
      fill: { color: stripHex(profile.palette.primary) },
      line: { type: 'none' },
    });
    const pInk = pickReadableInk(profile.palette.primary);
    addPill(pptx, slide, s.afterLabel, 7.2, 2.92, 2.95, 0.36, profile.palette.deep, pickReadableInk(profile.palette.deep));
    s.afterItems.slice(0, 3).forEach((item, i) => {
      slide.addText(`✓  ${cleanText(item, 62)}`, {
        x: 7.2,
        y: 3.55 + i * 0.9,
        w: 5.05,
        h: 0.72,
        fontFace: FONT_FACE,
        fontSize: 14,
        bold: true,
        color: stripHex(pInk),
      });
    });
  } else if (layouts.storyLayout === 'manifesto-split') {
    // Huge quote panel left
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.6,
      w: 5.2,
      h: 3.85,
      rectRadius: 0.2,
      fill: { color: stripHex(profile.palette.deep) },
      line: { type: 'none' },
    });
    const dInk = pickReadableInk(profile.palette.deep);
    slide.addText('“', {
      x: 1.05,
      y: 2.75,
      w: 0.8,
      h: 0.8,
      fontFace: FONT_FACE,
      fontSize: 56,
      bold: true,
      color: stripHex(profile.palette.accent),
    });
    slide.addText(cleanText(s.manifestoQuote, 100), {
      x: 1.08,
      y: 3.55,
      w: 4.45,
      h: 2.0,
      fontFace: FONT_FACE,
      fontSize: 18,
      bold: true,
      color: stripHex(dInk),
    });
    slide.addText(`— ${profile.wordmark}`, {
      x: 1.08,
      y: 5.72,
      w: 4.45,
      h: 0.35,
      fontFace: FONT_FACE,
      fontSize: 11,
      bold: true,
      color: stripHex(profile.palette.accent),
    });
    // Right stacked pillars
    s.pillars.slice(0, 3).forEach((pl, i) => {
      const ry = 2.6 + i * 1.32;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 6.25,
        y: ry,
        w: 6.38,
        h: 1.15,
        rectRadius: 0.16,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.1 },
      });
      slide.addText(pl.num, {
        x: 6.55,
        y: ry + 0.28,
        w: 0.65,
        h: 0.55,
        fontFace: FONT_FACE,
        fontSize: 22,
        bold: true,
        color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
      });
      slide.addText(cleanText(pl.title, 26), {
        x: 7.3,
        y: ry + 0.2,
        w: 5.05,
        h: 0.35,
        fontFace: FONT_FACE,
        fontSize: 14,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(pl.body, 70), {
        x: 7.3,
        y: ry + 0.56,
        w: 5.05,
        h: 0.45,
        fontFace: FONT_FACE,
        fontSize: 11,
        color: stripHex(t.muted),
      });
    });
  } else {
    // three-pillar-columns
    s.pillars.slice(0, 3).forEach((pl, i) => {
      const cx = 0.7 + i * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 2.65,
        w: 3.8,
        h: 3.8,
        rectRadius: 0.2,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.2 },
      });
      slide.addText(pl.num, {
        x: cx + 0.35,
        y: 3.0,
        w: 1.2,
        h: 0.6,
        fontFace: FONT_FACE,
        fontSize: 28,
        bold: true,
        color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: cx + 0.35,
        y: 3.72,
        w: 0.85,
        h: 0.06,
        fill: { color: stripHex(profile.palette.primary) },
        line: { type: 'none' },
      });
      slide.addText(cleanText(pl.title, 26), {
        x: cx + 0.35,
        y: 3.98,
        w: 3.1,
        h: 0.65,
        fontFace: FONT_FACE,
        fontSize: 17,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(pl.body, 90), {
        x: cx + 0.35,
        y: 4.72,
        w: 3.1,
        h: 1.35,
        fontFace: FONT_FACE,
        fontSize: 12,
        color: stripHex(t.muted),
      });
    });
  }

  addFooter(slide, profile, 3, editionDate, t.muted);
}

/* =========================================================================
   Slide 4 — Channel Execution (3 Layouts)
   ========================================================================= */
function renderChannelSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  bp: BrandDeckBlueprint,
  editionDate: string
) {
  const { profile, slides, layouts, mood } = bp;
  const t = getSlideTheme(mood, profile.palette, 3);
  const ch = slides.channel;

  addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.42, t.ink, t.muted);
  addKickerAndHeadline(
    slide,
    ch.kicker,
    ch.headline,
    0.7,
    1.12,
    11.5,
    t.isDark ? profile.palette.accent : profile.palette.primary,
    t.ink,
    29
  );

  if (layouts.channelLayout === 'journey-ribbon') {
    ch.tactics.slice(0, 3).forEach((tc, i) => {
      const cx = 0.7 + i * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 2.7,
        w: 3.8,
        h: 3.65,
        rectRadius: 0.2,
        fill: { color: stripHex(i === 0 ? profile.palette.primary : t.cardBg) },
        line: { color: stripHex(i === 0 ? profile.palette.primary : t.cardBorder), width: 1.2 },
      });
      const fg = i === 0 ? pickReadableInk(profile.palette.primary) : t.ink;
      const mut = i === 0 ? pickReadableInk(profile.palette.primary) : t.muted;
      slide.addText(`STEP ${tc.step}`, {
        x: cx + 0.34,
        y: 3.02,
        w: 3.1,
        h: 0.28,
        fontFace: FONT_FACE,
        fontSize: 10,
        bold: true,
        color: stripHex(fg),
        transparency: i === 0 ? 15 : 0,
        charSpacing: 1.5,
      });
      slide.addText(cleanText(tc.channel, 26), {
        x: cx + 0.34,
        y: 3.35,
        w: 3.1,
        h: 0.4,
        fontFace: FONT_FACE,
        fontSize: 13,
        bold: true,
        color: stripHex(i === 0 ? fg : t.isDark ? profile.palette.accent : profile.palette.primary),
      });
      slide.addText(cleanText(tc.action, 44), {
        x: cx + 0.34,
        y: 3.88,
        w: 3.1,
        h: 0.82,
        fontFace: FONT_FACE,
        fontSize: 16.5,
        bold: true,
        color: stripHex(fg),
      });
      slide.addText(cleanText(tc.copyLine, 84), {
        x: cx + 0.34,
        y: 4.85,
        w: 3.1,
        h: 1.15,
        fontFace: FONT_FACE,
        fontSize: 11.5,
        color: stripHex(mut),
        transparency: i === 0 ? 15 : 0,
      });
    });
  } else if (layouts.channelLayout === 'channel-tactics-grid') {
    // Top search card + bottom 3 tactics
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.52,
      w: 11.93,
      h: 1.4,
      rectRadius: 0.16,
      fill: { color: stripHex(t.cardBg) },
      line: { color: stripHex(t.cardBorder), width: 1.1 },
    });
    slide.addText(`Q.  ${cleanText(ch.faqQuestion, 68)}`, {
      x: 1.05,
      y: 2.72,
      w: 11.2,
      h: 0.38,
      fontFace: FONT_FACE,
      fontSize: 13.5,
      bold: true,
      color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
    });
    slide.addText(`A.  ${cleanText(ch.faqAnswer, 145)}`, {
      x: 1.05,
      y: 3.14,
      w: 11.2,
      h: 0.65,
      fontFace: FONT_FACE,
      fontSize: 12,
      color: stripHex(t.ink),
    });
    ch.tactics.slice(0, 3).forEach((tc, i) => {
      const cx = 0.7 + i * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 4.18,
        w: 3.8,
        h: 2.35,
        rectRadius: 0.16,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.1 },
      });
      addPill(pptx, slide, tc.channel, cx + 0.25, 4.42, 2.4, 0.32, profile.palette.primary, pickReadableInk(profile.palette.primary));
      slide.addText(cleanText(tc.action, 40), {
        x: cx + 0.25,
        y: 4.88,
        w: 3.3,
        h: 0.56,
        fontFace: FONT_FACE,
        fontSize: 14,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(tc.copyLine, 70), {
        x: cx + 0.25,
        y: 5.5,
        w: 3.3,
        h: 0.85,
        fontFace: FONT_FACE,
        fontSize: 11,
        color: stripHex(t.muted),
      });
    });
  } else {
    // search-and-channel-board (default editorial/swiss)
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.7,
      y: 2.6,
      w: 6.25,
      h: 3.85,
      rectRadius: 0.2,
      fill: { color: stripHex(t.cardBg) },
      line: { color: stripHex(t.cardBorder), width: 1.1 },
    });
    // Search bar mockup
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 1.02,
      y: 2.92,
      w: 5.6,
      h: 0.5,
      rectRadius: 0.25,
      fill: { color: stripHex(t.isDark ? mixHex(t.bg, '#FFFFFF', 0.1) : '#F1F5F9') },
      line: { color: stripHex(t.cardBorder), width: 0.8 },
    });
    slide.addText(`⌕  ${cleanText(ch.searchQuery, 42)}`, {
      x: 1.24,
      y: 2.92,
      w: 5.2,
      h: 0.5,
      fontFace: FONT_FACE,
      fontSize: 11.5,
      bold: true,
      color: stripHex(t.ink),
      valign: 'middle',
    });
    slide.addText(cleanText(ch.searchDomain, 44), {
      x: 1.06,
      y: 3.65,
      w: 5.5,
      h: 0.26,
      fontFace: FONT_FACE,
      fontSize: 9.5,
      color: stripHex(t.muted),
    });
    slide.addText(cleanText(ch.searchTitle, 44), {
      x: 1.06,
      y: 3.92,
      w: 5.5,
      h: 0.42,
      fontFace: FONT_FACE,
      fontSize: 15,
      bold: true,
      color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
    });
    slide.addText(cleanText(ch.searchSnippet, 120), {
      x: 1.06,
      y: 4.38,
      w: 5.5,
      h: 0.8,
      fontFace: FONT_FACE,
      fontSize: 11.5,
      color: stripHex(t.ink),
    });
    slide.addShape(pptx.ShapeType.line, {
      x: 1.06,
      y: 5.25,
      w: 5.5,
      h: 0,
      line: { color: stripHex(t.cardBorder), width: 0.9 },
    });
    slide.addText(`Q. ${cleanText(ch.faqQuestion, 48)}`, {
      x: 1.06,
      y: 5.38,
      w: 5.5,
      h: 0.34,
      fontFace: FONT_FACE,
      fontSize: 11,
      bold: true,
      color: stripHex(t.ink),
    });
    slide.addText(cleanText(ch.faqAnswer, 100), {
      x: 1.06,
      y: 5.72,
      w: 5.5,
      h: 0.6,
      fontFace: FONT_FACE,
      fontSize: 10,
      color: stripHex(t.muted),
    });

    // Right 3 channel tactics
    ch.tactics.slice(0, 3).forEach((tc, i) => {
      const ry = 2.6 + i * 1.32;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 7.22,
        y: ry,
        w: 5.4,
        h: 1.15,
        rectRadius: 0.16,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.1 },
      });
      slide.addShape(pptx.ShapeType.rect, {
        x: 7.22,
        y: ry,
        w: 0.12,
        h: 1.15,
        fill: { color: stripHex(i === 0 ? profile.palette.primary : profile.palette.accent) },
        line: { type: 'none' },
      });
      slide.addText(`${tc.step} · ${cleanText(tc.channel, 26)}`, {
        x: 7.52,
        y: ry + 0.16,
        w: 4.88,
        h: 0.24,
        fontFace: FONT_FACE,
        fontSize: 9.5,
        bold: true,
        color: stripHex(t.isDark ? profile.palette.accent : profile.palette.primary),
      });
      slide.addText(cleanText(tc.action, 36), {
        x: 7.52,
        y: ry + 0.4,
        w: 4.88,
        h: 0.3,
        fontFace: FONT_FACE,
        fontSize: 12.5,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(tc.copyLine, 60), {
        x: 7.52,
        y: ry + 0.72,
        w: 4.88,
        h: 0.32,
        fontFace: FONT_FACE,
        fontSize: 10.5,
        color: stripHex(t.muted),
      });
    });
  }

  addFooter(slide, profile, 4, editionDate, t.muted);
}

/* =========================================================================
   Slide 5 — Campaign Finale (2 Layouts)
   ========================================================================= */
function renderFinaleSlide(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  bp: BrandDeckBlueprint,
  editionDate: string
) {
  const { profile, slides, layouts, mood } = bp;
  const t = getSlideTheme(mood, profile.palette, 4);
  const f = slides.finale;

  addBrandHeaderLockup(pptx, slide, profile, 0.7, 0.48, t.ink, t.muted);

  if (layouts.finaleLayout === 'triptych-campaign') {
    addKickerAndHeadline(
      slide,
      f.kicker,
      f.headline,
      0.7,
      1.32,
      8.8,
      profile.palette.accent,
      t.ink,
      36
    );
    addPill(
      pptx,
      slide,
      f.ctaLabel,
      9.6,
      1.95,
      3.02,
      0.56,
      profile.palette.primary,
      pickReadableInk(profile.palette.primary)
    );
    slide.addText(cleanText(f.subcopy, 110), {
      x: 0.7,
      y: 2.8,
      w: 8.6,
      h: 0.55,
      fontFace: FONT_FACE,
      fontSize: 14.5,
      color: stripHex(t.muted),
    });
    f.cards.slice(0, 3).forEach((card, i) => {
      const cx = 0.7 + i * 4.06;
      slide.addShape(pptx.ShapeType.roundRect, {
        x: cx,
        y: 3.65,
        w: 3.8,
        h: 2.75,
        rectRadius: 0.2,
        fill: { color: stripHex(t.cardBg) },
        line: { color: stripHex(t.cardBorder), width: 1.1 },
      });
      slide.addText(cleanText(card.tag, 24).toUpperCase(), {
        x: cx + 0.3,
        y: 3.98,
        w: 3.2,
        h: 0.26,
        fontFace: FONT_FACE,
        fontSize: 9.5,
        bold: true,
        color: stripHex(profile.palette.accent),
        charSpacing: 1.2,
      });
      slide.addText(cleanText(card.title, 28), {
        x: cx + 0.3,
        y: 4.35,
        w: 3.2,
        h: 0.65,
        fontFace: FONT_FACE,
        fontSize: 16.5,
        bold: true,
        color: stripHex(t.ink),
      });
      slide.addText(cleanText(card.body, 74), {
        x: cx + 0.3,
        y: 5.1,
        w: 3.2,
        h: 1.05,
        fontFace: FONT_FACE,
        fontSize: 11.5,
        color: stripHex(t.muted),
      });
    });
  } else {
    // billboard-hero
    slide.addText(f.kicker.toUpperCase(), {
      x: 0.9,
      y: 1.85,
      w: 11.5,
      h: 0.3,
      fontFace: FONT_FACE,
      fontSize: 11,
      bold: true,
      color: stripHex(profile.palette.accent),
      align: 'center',
      charSpacing: 2.2,
    });
    slide.addText(cleanHeadline(f.headline, 44), {
      x: 0.9,
      y: 2.32,
      w: 11.5,
      h: 1.95,
      fontFace: FONT_FACE,
      fontSize: 44,
      bold: true,
      color: stripHex(t.ink),
      align: 'center',
      valign: 'middle',
    });
    slide.addText(cleanText(f.subcopy, 120), {
      x: 2.1,
      y: 4.35,
      w: 9.1,
      h: 0.72,
      fontFace: FONT_FACE,
      fontSize: 15.5,
      color: stripHex(t.muted),
      align: 'center',
    });
    addPill(
      pptx,
      slide,
      `${f.ctaLabel}  →`,
      4.65,
      5.28,
      4.03,
      0.62,
      profile.palette.primary,
      pickReadableInk(profile.palette.primary)
    );
    slide.addText(cleanText(f.channelLine, 80), {
      x: 1.5,
      y: 6.12,
      w: 10.3,
      h: 0.35,
      fontFace: FONT_FACE,
      fontSize: 11,
      color: stripHex(t.muted),
      align: 'center',
    });
  }

  addFooter(slide, profile, 5, editionDate, t.muted);
}

export async function buildStudioPptx(
  blueprint: BrandDeckBlueprint,
  result: GEOPlanResponse
): Promise<PptxGenJS> {
  const { default: PptxGenJSLib } = await import('pptxgenjs');
  const pptx = new PptxGenJSLib();

  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'GEO-Ad Planner v2 Studio';
  pptx.title = `${blueprint.profile.brandName} — ${blueprint.profile.taglineKo}`;
  pptx.subject = `${result.meta.category} AI Brand Research & Campaign Deck`;

  const backdrops = await Promise.all(
    [0, 1, 2, 3, 4].map((idx) =>
      renderMoodBackdropDataUri(blueprint.mood, blueprint.profile.palette, idx)
    )
  );

  const editionDate = result.meta.editionDate || 'GenRank v2';

  const makeSlide = (idx: number): PptxGenJS.Slide => {
    const s = pptx.addSlide();
    const t = getSlideTheme(blueprint.mood, blueprint.profile.palette, idx);
    s.background = { color: stripHex(t.bg) };
    const bgData = backdrops[idx];
    if (bgData) {
      try {
        s.addImage({
          data: bgData,
          x: 0,
          y: 0,
          w: SLIDE_W,
          h: SLIDE_H,
        });
      } catch {
        // Fallback stays on solid slide background
      }
    }
    return s;
  };

  renderCoverSlide(pptx, makeSlide(0), blueprint, editionDate);
  renderProofSlide(pptx, makeSlide(1), blueprint, editionDate);
  renderStorySlide(pptx, makeSlide(2), blueprint, editionDate);
  renderChannelSlide(pptx, makeSlide(3), blueprint, editionDate);
  renderFinaleSlide(pptx, makeSlide(4), blueprint, editionDate);

  return pptx;
}

export async function downloadStudioPptx(
  blueprint: BrandDeckBlueprint,
  result: GEOPlanResponse
): Promise<string> {
  const pptx = await buildStudioPptx(blueprint, result);
  const safeBrand =
    blueprint.profile.wordmark.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 28) || 'brand';
  const modeTag = result.mode === 'product' ? 'LaunchStudio' : 'BrandStudio';
  const fileName = `${modeTag}_${safeBrand}_${blueprint.mood}_${result.meta.editionDate.replace(/\./g, '')}.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}
