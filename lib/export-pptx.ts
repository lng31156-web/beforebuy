import type PptxGenJS from 'pptxgenjs';
import { type BrandIdentity, resolveBrandIdentity } from './brand-identity';
import {
  formatCreativeCopy,
  getCreativeProfile,
  stripHash,
} from './creative-presets';
import type { GEOPlanResponse } from './types';

const FONT_FACE = '맑은 고딕';
const WHITE = 'FFFFFF';
const DEEP_GREEN = '082E1E';
const GREEN_CARD = '11422E';
const MINT_TEXT = 'A7F3D0';
const MINT_BRIGHT = '6EE7B7';
const INK_FNB = '1A120B';
const ESPRESSO = '231A14';
const CREAM_FNB = 'FFF7E6';
const ORANGE_FNB = 'EA580C';
const AMBER_FNB = 'FBBF24';

function truncate(text: string, maxLen: number): string {
  const clean = formatCreativeCopy(text).replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function addCreditFooter(
  slide: PptxGenJS.Slide,
  brand: BrandIdentity,
  page: number,
  color: string
) {
  slide.addText(
    `${brand.wordmark}  ·  ${brand.philosophyEn}  ·  출처: GenRank.com  ·  0${page} / 05`,
    {
      x: 5.2,
      y: 6.96,
      w: 7.55,
      h: 0.28,
      fontFace: FONT_FACE,
      fontSize: 9,
      bold: true,
      color,
      align: 'right',
    }
  );
}

/**
 * 각 브랜드 고유의 벡터 워드마크 + 엠블럼 락업을 PPTX 네이티브 도형으로 렌더링
 */
function addBrandLogoLockup(
  pptx: PptxGenJS,
  slide: PptxGenJS.Slide,
  brand: BrandIdentity,
  x: number,
  y: number,
  tone: 'light' | 'dark' = 'light'
) {
  const fg = tone === 'light' ? WHITE : stripHash(brand.brandDeep);
  const sub = tone === 'light' ? 'CBD5E1' : '64748B';

  if (brand.brandKey === 'laboh') {
    slide.addShape(pptx.ShapeType.ellipse, {
      x,
      y,
      w: 0.56,
      h: 0.56,
      fill: { type: 'none' },
      line: { color: tone === 'light' ? MINT_BRIGHT : stripHash(brand.brandPrimary), width: 2 },
    });
    slide.addText('+', {
      x,
      y: y - 0.02,
      w: 0.56,
      h: 0.56,
      fontFace: FONT_FACE,
      fontSize: 22,
      bold: true,
      color: tone === 'light' ? MINT_BRIGHT : stripHash(brand.brandPrimary),
      align: 'center',
      valign: 'middle',
    });
    slide.addText('LABO·H', {
      x: x + 0.68,
      y: y + 0.02,
      w: 2.35,
      h: 0.34,
      fontFace: FONT_FACE,
      fontSize: 19,
      bold: true,
      color: fg,
      charSpacing: 2.2,
    });
    slide.addText('AMOREPACIFIC SCALP LAB', {
      x: x + 0.68,
      y: y + 0.36,
      w: 2.9,
      h: 0.2,
      fontFace: FONT_FACE,
      fontSize: 7.5,
      bold: true,
      color: tone === 'light' ? MINT_TEXT : sub,
      charSpacing: 1.3,
    });
    return;
  }

  if (brand.brandKey === 'bespoke') {
    slide.addShape(pptx.ShapeType.roundRect, {
      x,
      y: y + 0.06,
      w: 1.48,
      h: 0.42,
      rectRadius: 0.2,
      fill: { color: '1428A0' },
      line: { color: tone === 'light' ? '38BDF8' : '1428A0', width: 1 },
    });
    slide.addText('SAMSUNG', {
      x,
      y: y + 0.06,
      w: 1.48,
      h: 0.42,
      fontFace: FONT_FACE,
      fontSize: 9.5,
      bold: true,
      color: WHITE,
      align: 'center',
      valign: 'middle',
      charSpacing: 1.4,
    });
    slide.addText('BESPOKE AI', {
      x: x + 1.62,
      y: y + 0.02,
      w: 2.4,
      h: 0.34,
      fontFace: FONT_FACE,
      fontSize: 17,
      bold: true,
      color: fg,
      charSpacing: 1.0,
    });
    slide.addText('STEAM · KNOX SECURITY', {
      x: x + 1.62,
      y: y + 0.36,
      w: 2.5,
      h: 0.2,
      fontFace: FONT_FACE,
      fontSize: 7.5,
      bold: true,
      color: tone === 'light' ? '7DD3FC' : sub,
      charSpacing: 1.1,
    });
    return;
  }

  if (brand.brandKey === 'kelly') {
    slide.addShape(pptx.ShapeType.pentagon, {
      x,
      y,
      w: 0.56,
      h: 0.58,
      fill: { color: tone === 'light' ? AMBER_FNB : INK_FNB },
      line: { color: tone === 'light' ? INK_FNB : ORANGE_FNB, width: 2 },
      rotate: 90,
    });
    slide.addText('K', {
      x,
      y,
      w: 0.56,
      h: 0.58,
      fontFace: 'Georgia',
      fontSize: 18,
      bold: true,
      color: tone === 'light' ? INK_FNB : AMBER_FNB,
      align: 'center',
      valign: 'middle',
    });
    slide.addText('Kelly', {
      x: x + 0.68,
      y: y - 0.03,
      w: 2.0,
      h: 0.38,
      fontFace: 'Georgia',
      fontSize: 24,
      bold: true,
      italic: true,
      color: fg,
    });
    slide.addText('DOUBLE IMPACT LAGER', {
      x: x + 0.68,
      y: y + 0.37,
      w: 2.6,
      h: 0.2,
      fontFace: FONT_FACE,
      fontSize: 7.8,
      bold: true,
      color: tone === 'light' ? AMBER_FNB : '7C2D12',
      charSpacing: 1.2,
    });
    return;
  }

  // Custom monogram
  slide.addShape(pptx.ShapeType.roundRect, {
    x,
    y,
    w: 0.56,
    h: 0.56,
    rectRadius: 0.1,
    fill: { type: 'none' },
    line: { color: tone === 'light' ? WHITE : stripHash(brand.brandPrimary), width: 2 },
  });
  slide.addText(brand.monogram, {
    x,
    y,
    w: 0.56,
    h: 0.56,
    fontFace: FONT_FACE,
    fontSize: 14,
    bold: true,
    color: fg,
    align: 'center',
    valign: 'middle',
  });
  slide.addText(brand.wordmark, {
    x: x + 0.68,
    y: y + 0.02,
    w: 3.1,
    h: 0.34,
    fontFace: FONT_FACE,
    fontSize: 16,
    bold: true,
    color: fg,
    charSpacing: 1.0,
  });
  slide.addText(brand.parentLockup, {
    x: x + 0.68,
    y: y + 0.36,
    w: 3.2,
    h: 0.2,
    fontFace: FONT_FACE,
    fontSize: 7.5,
    bold: true,
    color: sub,
    charSpacing: 1.0,
  });
}

/* =========================================================================
   1. BEAUTY — Finished Consumer Ad Pack (LABO·H Scalp Skinification)
   ========================================================================= */
function buildBeautyAdPack(pptx: PptxGenJS, brand: BrandIdentity, category: string) {
  const surface = stripHash(brand.brandSurface);
  const deep = DEEP_GREEN;
  const accent = stripHash(brand.brandAccent);
  const primary = stripHash(brand.brandPrimary);
  const tint = stripHash(brand.brandTint);

  // Slide 1: Full-height Deep Green Arch Cover + Brand Philosophy Hero
  const s1 = pptx.addSlide();
  s1.background = { color: surface };
  s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 5.5, h: 7.5, fill: { color: deep }, line: { color: deep } });
  addBrandLogoLockup(pptx, s1, brand, 0.62, 0.5, 'light');
  s1.addShape(pptx.ShapeType.round2SameRect, {
    x: 1.02, y: 1.48, w: 3.4, h: 4.95, rectRadius: 0.5, fill: { color: surface }, line: { color: accent, width: 1.8, dashType: 'dash' },
  });
  s1.addText(`${brand.wordmark}\n\n[ 보틀 + 거품 텍스처 컷 ]\n투명 배경 PNG · 1000×1200px`, {
    x: 1.24, y: 2.85, w: 2.96, h: 2.2, fontFace: FONT_FACE, fontSize: 12, bold: true, color: primary, align: 'center', valign: 'middle', lineSpacingMultiple: 1.38,
  });
  s1.addShape(pptx.ShapeType.ellipse, {
    x: 4.74, y: 1.72, w: 1.42, h: 1.42, fill: { color: accent }, line: { color: WHITE, width: 2.2, dashType: 'dash' }, rotate: 352,
  });
  s1.addText('pH 5.5\n약산성', {
    x: 4.74, y: 1.72, w: 1.42, h: 1.42, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: WHITE, align: 'center', valign: 'middle', rotate: 352, lineSpacingMultiple: 1.15,
  });
  s1.addText(brand.philosophyEn, {
    x: 0.62, y: 6.82, w: 4.2, h: 0.28, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: MINT_BRIGHT, align: 'center', charSpacing: 1.8,
  });

  s1.addText(brand.heritageBadge, { x: 6.52, y: 0.72, w: 6.1, h: 0.32, fontFace: FONT_FACE, fontSize: 11, bold: true, color: primary, charSpacing: 1.0 });
  s1.addText(brand.adHeroHeadline, {
    x: 6.52, y: 1.28, w: 6.1, h: 1.85, fontFace: FONT_FACE, fontSize: 38, bold: true, color: deep, lineSpacingMultiple: 1.2, valign: 'middle',
  });
  s1.addText(truncate(brand.adHeroSub, 110), {
    x: 6.52, y: 3.22, w: 5.95, h: 0.92, fontFace: FONT_FACE, fontSize: 14, color: '35594D', lineSpacingMultiple: 1.45,
  });
  brand.adHeroChips.forEach((chip, i) => {
    const cy = 4.35 + i * 0.54;
    s1.addShape(pptx.ShapeType.roundRect, { x: 6.52, y: cy, w: 3.65, h: 0.42, rectRadius: 0.2, fill: { color: WHITE }, line: { color: accent, width: 1.2 } });
    s1.addText(`✓  ${chip}`, { x: 6.72, y: cy, w: 3.3, h: 0.42, fontFace: FONT_FACE, fontSize: 10.8, bold: true, color: primary, valign: 'middle' });
  });
  s1.addShape(pptx.ShapeType.roundRect, { x: 6.52, y: 6.12, w: 4.35, h: 0.62, rectRadius: 0.28, fill: { color: deep }, line: { color: deep } });
  s1.addText(brand.adCtaLabel, { x: 6.52, y: 6.12, w: 4.35, h: 0.62, fontFace: FONT_FACE, fontSize: 12.8, bold: true, color: MINT_TEXT, align: 'center', valign: 'middle' });
  addCreditFooter(s1, brand, 1, '64748B');

  // Slide 2: Consumer Choice Comparison Ad (일반 탈모 샴푸 고민 vs LABO·H)
  const s2 = pptx.addSlide();
  s2.background = { color: surface };
  addBrandLogoLockup(pptx, s2, brand, 0.65, 0.42, 'dark');
  s2.addText(brand.consumerCompareTitle, { x: 0.65, y: 1.15, w: 12.0, h: 0.6, fontFace: FONT_FACE, fontSize: 27, bold: true, color: deep });

  s2.addShape(pptx.ShapeType.roundRect, { x: 0.65, y: 1.98, w: 4.45, h: 4.6, rectRadius: 0.16, fill: { color: 'EAF5EF' }, line: { color: 'CBE3D7', width: 1.2 } });
  s2.addText(`일반 ${category}의 아쉬움`, { x: 0.98, y: 2.32, w: 3.8, h: 0.36, fontFace: FONT_FACE, fontSize: 14, bold: true, color: '5C7C70' });
  brand.consumerPainPoints.forEach((txt, i) => {
    const ry = 3.0 + i * 1.12;
    s2.addShape(pptx.ShapeType.rect, { x: 0.98, y: ry + 0.84, w: 3.8, h: 0.02, fill: { color: 'CBE3D7' }, line: { color: 'CBE3D7' } });
    s2.addText(`0${i + 1}  ${truncate(txt, 38)}`, { x: 0.98, y: ry, w: 3.8, h: 0.78, fontFace: FONT_FACE, fontSize: 13, bold: true, color: '35594D', valign: 'middle', lineSpacingMultiple: 1.3 });
  });

  s2.addShape(pptx.ShapeType.roundRect, { x: 5.45, y: 1.98, w: 7.22, h: 4.6, rectRadius: 0.2, fill: { color: WHITE }, line: { color: accent, width: 2 } });
  s2.addShape(pptx.ShapeType.roundRect, { x: 5.85, y: 2.32, w: 2.7, h: 0.38, rectRadius: 0.18, fill: { color: deep }, line: { color: deep } });
  s2.addText(`${brand.wordmark}의 해답`, { x: 5.85, y: 2.32, w: 2.7, h: 0.38, fontFace: FONT_FACE, fontSize: 10.5, bold: true, color: MINT_TEXT, align: 'center', valign: 'middle' });
  s2.addText(`“${brand.philosophyKo}”`, { x: 5.85, y: 2.82, w: 6.45, h: 0.45, fontFace: FONT_FACE, fontSize: 16.5, bold: true, color: primary });
  brand.consumerSolutions.forEach((txt, i) => {
    const ry = 3.45 + i * 0.98;
    s2.addShape(pptx.ShapeType.ellipse, { x: 5.85, y: ry + 0.1, w: 0.52, h: 0.52, fill: { color: tint }, line: { color: accent, width: 1.2 } });
    s2.addText('✓', { x: 5.85, y: ry + 0.1, w: 0.52, h: 0.52, fontFace: FONT_FACE, fontSize: 15, bold: true, color: primary, align: 'center', valign: 'middle' });
    s2.addText(truncate(txt, 46), { x: 6.56, y: ry, w: 5.75, h: 0.72, fontFace: FONT_FACE, fontSize: 14, bold: true, color: deep, valign: 'middle', lineSpacingMultiple: 1.28 });
  });
  addCreditFooter(s2, brand, 2, '64748B');

  // Slide 3: Finished Olive Young / Hwahae Mobile Product Ad
  const s3 = pptx.addSlide();
  s3.background = { color: surface };
  addBrandLogoLockup(pptx, s3, brand, 0.65, 0.42, 'dark');
  s3.addText(brand.adChannelName, { x: 0.65, y: 1.22, w: 6.5, h: 0.34, fontFace: FONT_FACE, fontSize: 11.5, bold: true, color: primary, charSpacing: 1.2 });
  s3.addText(brand.adHeroHeadline, { x: 0.65, y: 1.65, w: 6.6, h: 1.85, fontFace: FONT_FACE, fontSize: 36, bold: true, color: deep, lineSpacingMultiple: 1.2 });
  s3.addText(truncate(brand.adHeroSub, 120), { x: 0.65, y: 3.62, w: 6.4, h: 1.2, fontFace: FONT_FACE, fontSize: 15, color: '35594D', lineSpacingMultiple: 1.44 });
  s3.addShape(pptx.ShapeType.roundRect, { x: 0.65, y: 5.15, w: 3.55, h: 0.54, rectRadius: 0.26, fill: { color: deep }, line: { color: deep } });
  s3.addText(brand.consumerSearchMeta, { x: 0.65, y: 5.15, w: 3.55, h: 0.54, fontFace: FONT_FACE, fontSize: 11.5, bold: true, color: MINT_TEXT, align: 'center', valign: 'middle' });

  // Vertical mobile store frame
  s3.addShape(pptx.ShapeType.roundRect, { x: 8.12, y: 0.52, w: 3.9, h: 6.24, rectRadius: 0.34, fill: { color: WHITE }, line: { color: deep, width: 5 } });
  s3.addShape(pptx.ShapeType.roundRect, { x: 9.48, y: 0.68, w: 1.18, h: 0.14, rectRadius: 0.07, fill: { color: deep }, line: { color: deep } });
  s3.addShape(pptx.ShapeType.round2SameRect, { x: 8.4, y: 1.15, w: 3.34, h: 2.5, rectRadius: 0.38, fill: { color: deep }, line: { color: deep } });
  s3.addText(`${brand.wordmark}\n\n${brand.philosophyKo}`, { x: 8.6, y: 1.68, w: 2.94, h: 1.45, fontFace: FONT_FACE, fontSize: 14.5, bold: true, color: MINT_TEXT, align: 'center', valign: 'middle', lineSpacingMultiple: 1.32 });
  s3.addText(brand.displayBrand, { x: 8.42, y: 3.88, w: 3.3, h: 0.42, fontFace: FONT_FACE, fontSize: 17, bold: true, color: deep });
  s3.addText(brand.adHeroChips.join(' · '), { x: 8.42, y: 4.34, w: 3.3, h: 0.56, fontFace: FONT_FACE, fontSize: 10.5, bold: true, color: primary, lineSpacingMultiple: 1.3 });
  s3.addShape(pptx.ShapeType.roundRect, { x: 8.42, y: 5.18, w: 3.3, h: 0.52, rectRadius: 0.24, fill: { color: accent }, line: { color: accent } });
  s3.addText('자세히 보기 · 구매하기', { x: 8.42, y: 5.18, w: 3.3, h: 0.52, fontFace: FONT_FACE, fontSize: 11.5, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  s3.addText('★ 4.8  ·  화해·올리브영 공식', { x: 8.42, y: 5.88, w: 3.3, h: 0.3, fontFace: FONT_FACE, fontSize: 10, bold: true, color: '5C7C70', align: 'center' });
  addCreditFooter(s3, brand, 3, '64748B');

  // Slide 4: Brand Proof Receipt & Customer Q&A Banner
  const s4 = pptx.addSlide();
  s4.background = { color: surface };
  s4.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 5.7, h: 7.5, fill: { color: deep }, line: { color: deep } });
  addBrandLogoLockup(pptx, s4, brand, 0.62, 0.48, 'light');
  s4.addText(brand.adProofTitle, { x: 0.62, y: 1.35, w: 4.5, h: 1.05, fontFace: FONT_FACE, fontSize: 22, bold: true, color: WHITE, lineSpacingMultiple: 1.25 });
  brand.adProofMetrics.slice(0, 3).forEach((m, i) => {
    const ry = 2.68 + i * 1.28;
    s4.addShape(pptx.ShapeType.roundRect, { x: 0.62, y: ry, w: 4.45, h: 1.02, rectRadius: 0.16, fill: { color: GREEN_CARD }, line: { color: accent, width: 1 } });
    s4.addText(m.label, { x: 0.88, y: ry + 0.12, w: 3.9, h: 0.24, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: MINT_BRIGHT });
    s4.addText(`${m.value}  ·  ${truncate(m.note, 22)}`, { x: 0.88, y: ry + 0.42, w: 3.9, h: 0.44, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: WHITE, valign: 'middle' });
  });
  s4.addText('Q.', { x: 6.32, y: 1.12, w: 1.3, h: 1.15, fontFace: FONT_FACE, fontSize: 64, bold: true, color: accent });
  s4.addText(brand.consumerFaqQ, { x: 6.35, y: 2.38, w: 6.25, h: 1.05, fontFace: FONT_FACE, fontSize: 24, bold: true, color: deep, lineSpacingMultiple: 1.3 });
  s4.addShape(pptx.ShapeType.rect, { x: 6.35, y: 3.65, w: 1.45, h: 0.05, fill: { color: accent }, line: { color: accent } });
  s4.addText(`A. ${brand.consumerFaqA}`, { x: 6.35, y: 3.95, w: 6.2, h: 1.7, fontFace: FONT_FACE, fontSize: 15.5, color: '35594D', lineSpacingMultiple: 1.48 });
  s4.addShape(pptx.ShapeType.roundRect, { x: 6.35, y: 5.95, w: 4.5, h: 0.56, rectRadius: 0.26, fill: { color: deep }, line: { color: deep } });
  s4.addText(`“${brand.philosophyKo}”`, { x: 6.35, y: 5.95, w: 4.5, h: 0.56, fontFace: FONT_FACE, fontSize: 12.5, bold: true, color: MINT_TEXT, align: 'center', valign: 'middle' });
  addCreditFooter(s4, brand, 4, '64748B');

  // Slide 5: Staggered 3-Cut Finished Campaign Carousel
  const s5 = pptx.addSlide();
  s5.background = { color: surface };
  addBrandLogoLockup(pptx, s5, brand, 0.65, 0.42, 'dark');
  s5.addText(brand.carouselTitle, { x: 0.65, y: 1.12, w: 12, h: 0.52, fontFace: FONT_FACE, fontSize: 24, bold: true, color: deep });
  const cuts = [
    { y: 1.88, h: 4.35, fill: WHITE, fg: deep, sub: primary, bdr: 'CBE3D7', arch: true, tag: 'CUT 01 · PHILOSOPHY', title: brand.adHeroHeadline, body: brand.philosophyKo },
    { y: 2.38, h: 4.2, fill: tint, fg: deep, sub: primary, bdr: accent, arch: false, tag: 'CUT 02 · PROOF', title: brand.adProofMetrics[0].value, body: brand.adHeroChips.map((c) => `✓ ${c}`).join('\n') },
    { y: 1.88, h: 4.35, fill: deep, fg: WHITE, sub: MINT_BRIGHT, bdr: deep, arch: true, tag: 'CUT 03 · EXPERIENCE', title: brand.wordmark, body: `${brand.adCtaLabel}\n\n${brand.adChannelName}` },
  ];
  cuts.forEach((c, i) => {
    const cx = 0.72 + i * 4.08;
    s5.addShape(c.arch ? pptx.ShapeType.round2SameRect : pptx.ShapeType.roundRect, {
      x: cx, y: c.y, w: 3.72, h: c.h, rectRadius: c.arch ? 0.44 : 0.2, fill: { color: c.fill }, line: { color: c.bdr, width: 1.6 },
    });
    s5.addText(c.tag, { x: cx + 0.3, y: c.y + 0.42, w: 3.12, h: 0.28, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: c.sub, align: c.arch ? 'center' : 'left' });
    s5.addText(c.title, { x: cx + 0.3, y: c.y + 1.05, w: 3.12, h: 1.35, fontFace: FONT_FACE, fontSize: 22, bold: true, color: c.fg, align: c.arch ? 'center' : 'left', valign: 'middle', lineSpacingMultiple: 1.24 });
    s5.addText(c.body, { x: cx + 0.3, y: c.y + 2.55, w: 3.12, h: 1.25, fontFace: FONT_FACE, fontSize: 12, bold: true, color: c.sub, align: c.arch ? 'center' : 'left', lineSpacingMultiple: 1.4 });
  });
  addCreditFooter(s5, brand, 5, '64748B');
}

/* =========================================================================
   2. TECH — Finished Consumer Ad Pack (SAMSUNG BESPOKE AI Steam)
   ========================================================================= */
function buildTechAdPack(pptx: PptxGenJS, brand: BrandIdentity, category: string) {
  const bg = stripHash(brand.brandDeep);
  const cardBg = '101726';
  const cardAlt = '162035';
  const border = '233047';
  const primary = '1428A0';
  const accent = stripHash(brand.brandAccent);
  const cyan = '38BDF8';

  // Slide 1: Obsidian Keynote + Brand Lockup + LiDAR Steam Ring + 3-Col Feature Tape
  const s1 = pptx.addSlide();
  s1.background = { color: bg };
  s1.addShape(pptx.ShapeType.rect, { x: 8.45, y: 0, w: 4.883, h: 5.55, fill: { color: '0D1A33' }, line: { color: '0D1A33' } });
  addBrandLogoLockup(pptx, s1, brand, 0.65, 0.48, 'light');
  s1.addShape(pptx.ShapeType.ellipse, { x: 8.85, y: 0.72, w: 4.0, h: 4.0, fill: { type: 'none' }, line: { color: cyan, width: 1.2, dashType: 'dash' } });
  s1.addShape(pptx.ShapeType.ellipse, { x: 9.25, y: 1.12, w: 3.2, h: 3.2, fill: { color: cardBg }, line: { color: accent, width: 2 } });
  s1.addShape(pptx.ShapeType.ellipse, { x: 9.65, y: 1.52, w: 2.4, h: 2.4, fill: { type: 'none' }, line: { color: cyan, width: 1.5 } });
  s1.addText(`${brand.wordmark}\n\n[ 본체 + 스테이션 컷 ]\n투명 PNG · 1000×1200px`, {
    x: 9.0, y: 2.02, w: 3.7, h: 1.45, fontFace: FONT_FACE, fontSize: 11.5, bold: true, color: cyan, align: 'center', valign: 'middle', lineSpacingMultiple: 1.35,
  });
  s1.addText(brand.philosophyKo, { x: 0.65, y: 1.48, w: 7.4, h: 0.36, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: cyan });
  s1.addText(brand.adHeroHeadline, { x: 0.65, y: 1.98, w: 7.5, h: 1.85, fontFace: FONT_FACE, fontSize: 40, bold: true, color: WHITE, lineSpacingMultiple: 1.18, valign: 'middle' });
  s1.addText(truncate(brand.adHeroSub, 110), { x: 0.65, y: 3.88, w: 7.2, h: 0.78, fontFace: FONT_FACE, fontSize: 13.5, color: 'CBD5E1', lineSpacingMultiple: 1.4 });
  s1.addShape(pptx.ShapeType.snip1Rect, { x: 0.65, y: 4.74, w: 4.25, h: 0.62, fill: { color: primary }, line: { color: cyan, width: 1.2 } });
  s1.addText(brand.adCtaLabel, { x: 0.65, y: 4.74, w: 4.25, h: 0.62, fontFace: FONT_FACE, fontSize: 13, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  brand.adHeroChips.forEach((chip, i) => {
    const sx = i * 4.444;
    s1.addShape(pptx.ShapeType.snip1Rect, { x: sx, y: 5.55, w: 4.444, h: 1.2, fill: { color: i === 1 ? cardAlt : cardBg }, line: { color: border, width: 1 } });
    s1.addText(`KEY FEATURE 0${i + 1}`, { x: sx + 0.45, y: 5.76, w: 3.5, h: 0.24, fontFace: FONT_FACE, fontSize: 9.2, bold: true, color: cyan });
    s1.addText(chip, { x: sx + 0.45, y: 6.06, w: 3.5, h: 0.46, fontFace: FONT_FACE, fontSize: 17, bold: true, color: WHITE });
  });
  addCreditFooter(s1, brand, 1, '94A3B8');

  // Slide 2: Consumer Choice Comparison Dashboard
  const s2 = pptx.addSlide();
  s2.background = { color: bg };
  addBrandLogoLockup(pptx, s2, brand, 0.65, 0.42, 'light');
  s2.addText(brand.consumerCompareTitle, { x: 0.65, y: 1.18, w: 12, h: 0.56, fontFace: FONT_FACE, fontSize: 27, bold: true, color: WHITE });
  brand.consumerSolutions.forEach((sol, i) => {
    const ry = 2.02 + i * 1.54;
    s2.addShape(pptx.ShapeType.snip1Rect, { x: 0.65, y: ry, w: 8.2, h: 1.28, fill: { color: cardBg }, line: { color: i === 0 ? cyan : border, width: 1.2 } });
    s2.addText(`일반 ${category} 불편  ·  ${truncate(brand.consumerPainPoints[i], 38)}`, { x: 0.98, y: ry + 0.16, w: 7.5, h: 0.28, fontFace: FONT_FACE, fontSize: 11, color: '94A3B8' });
    s2.addText(`✓  ${truncate(sol, 48)}`, { x: 0.98, y: ry + 0.52, w: 7.5, h: 0.52, fontFace: FONT_FACE, fontSize: 15.5, bold: true, color: WHITE, valign: 'middle' });
  });
  s2.addShape(pptx.ShapeType.snip2DiagRect, { x: 9.15, y: 2.02, w: 3.52, h: 4.36, fill: { color: primary }, line: { color: cyan, width: 1.8 } });
  s2.addText(brand.heritageBadge, { x: 9.4, y: 2.6, w: 3.0, h: 0.85, fontFace: FONT_FACE, fontSize: 13, bold: true, color: 'DBEAFE', align: 'center', lineSpacingMultiple: 1.35 });
  s2.addText('ALL-IN\nONE', { x: 9.3, y: 3.62, w: 3.2, h: 1.55, fontFace: FONT_FACE, fontSize: 42, bold: true, color: WHITE, align: 'center', valign: 'middle', lineSpacingMultiple: 1.05 });
  s2.addText(brand.philosophyEn, { x: 9.3, y: 5.4, w: 3.2, h: 0.4, fontFace: FONT_FACE, fontSize: 11, bold: true, color: cyan, align: 'center', charSpacing: 1.5 });
  addCreditFooter(s2, brand, 2, '94A3B8');

  // Slide 3: Finished Portal Search & Shopping Spec Card
  const s3 = pptx.addSlide();
  s3.background = { color: bg };
  addBrandLogoLockup(pptx, s3, brand, 0.65, 0.42, 'light');
  s3.addText(`${brand.adChannelName} 완성 노출 시안`, { x: 0.65, y: 1.18, w: 11.5, h: 0.52, fontFace: FONT_FACE, fontSize: 24, bold: true, color: WHITE });
  s3.addShape(pptx.ShapeType.rect, { x: 0.85, y: 1.92, w: 11.63, h: 0.56, fill: { color: cardAlt }, line: { color: border, width: 1 } });
  s3.addText(`● ● ●     ${brand.consumerSearchQuery}`, { x: 1.15, y: 1.92, w: 9.0, h: 0.56, fontFace: FONT_FACE, fontSize: 12.5, bold: true, color: 'CBD5E1', valign: 'middle' });
  s3.addShape(pptx.ShapeType.rect, { x: 10.25, y: 2.02, w: 2.05, h: 0.36, fill: { color: cyan }, line: { color: cyan } });
  s3.addText(brand.consumerSearchMeta.split('·')[0].trim(), { x: 10.25, y: 2.02, w: 2.05, h: 0.36, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: bg, align: 'center', valign: 'middle' });
  s3.addShape(pptx.ShapeType.rect, { x: 0.85, y: 2.48, w: 11.63, h: 4.1, fill: { color: cardBg }, line: { color: accent, width: 1.5 } });
  s3.addText(brand.consumerSearchDomain, { x: 1.25, y: 2.78, w: 9.5, h: 0.3, fontFace: FONT_FACE, fontSize: 11, bold: true, color: cyan });
  s3.addText(`[공식] ${brand.displayBrand} — ${brand.philosophyKo}`, { x: 1.25, y: 3.16, w: 10.8, h: 0.5, fontFace: FONT_FACE, fontSize: 21, bold: true, color: WHITE });
  s3.addText(truncate(brand.adHeroSub, 125), { x: 1.25, y: 3.74, w: 10.8, h: 0.72, fontFace: FONT_FACE, fontSize: 13.5, color: 'CBD5E1', lineSpacingMultiple: 1.38 });
  brand.adHeroChips.forEach((chip, i) => {
    const cx = 1.25 + i * 3.68;
    s3.addShape(pptx.ShapeType.snip1Rect, { x: cx, y: 4.72, w: 3.45, h: 1.48, fill: { color: cardAlt }, line: { color: accent, width: 1.2 } });
    s3.addText(`FEATURE 0${i + 1}`, { x: cx + 0.2, y: 4.9, w: 3.05, h: 0.24, fontFace: FONT_FACE, fontSize: 9, bold: true, color: cyan });
    s3.addText(chip, { x: cx + 0.2, y: 5.2, w: 3.05, h: 0.42, fontFace: FONT_FACE, fontSize: 14, bold: true, color: WHITE });
    s3.addText(brand.consumerSiteLinks[i], { x: cx + 0.2, y: 5.68, w: 3.05, h: 0.32, fontFace: FONT_FACE, fontSize: 10.5, color: cyan });
  });
  addCreditFooter(s3, brand, 3, '94A3B8');

  // Slide 4: 1+3 Asymmetric Spec Bento & Customer Q&A
  const s4 = pptx.addSlide();
  s4.background = { color: bg };
  addBrandLogoLockup(pptx, s4, brand, 0.65, 0.42, 'light');
  s4.addText(brand.adProofTitle.replace('\n', ' '), { x: 0.65, y: 1.18, w: 12, h: 0.54, fontFace: FONT_FACE, fontSize: 24, bold: true, color: WHITE });
  s4.addShape(pptx.ShapeType.snip1Rect, { x: 0.65, y: 1.92, w: 7.0, h: 4.66, fill: { color: cardBg }, line: { color: accent, width: 2 } });
  s4.addText('고객이 가장 궁금해하는 질문', { x: 1.05, y: 2.3, w: 5.5, h: 0.3, fontFace: FONT_FACE, fontSize: 11, bold: true, color: cyan });
  s4.addText(`Q. ${brand.consumerFaqQ}`, { x: 1.05, y: 2.75, w: 6.2, h: 1.05, fontFace: FONT_FACE, fontSize: 22, bold: true, color: WHITE, lineSpacingMultiple: 1.3 });
  s4.addText(`A. ${brand.consumerFaqA}`, { x: 1.05, y: 4.0, w: 6.2, h: 1.75, fontFace: FONT_FACE, fontSize: 15, color: 'CBD5E1', lineSpacingMultiple: 1.45 });
  brand.adProofMetrics.slice(0, 3).forEach((m, i) => {
    const ty = 1.92 + i * 1.62;
    s4.addShape(pptx.ShapeType.snip1Rect, { x: 8.0, y: ty, w: 4.68, h: 1.42, fill: { color: i === 0 ? primary : cardAlt }, line: { color: cyan, width: 1.2 } });
    s4.addText(m.label, { x: 8.3, y: ty + 0.16, w: 4.0, h: 0.24, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: i === 0 ? 'DBEAFE' : cyan });
    s4.addText(m.value, { x: 8.3, y: ty + 0.44, w: 4.0, h: 0.42, fontFace: FONT_FACE, fontSize: 18, bold: true, color: WHITE });
    s4.addText(m.note, { x: 8.3, y: ty + 0.9, w: 4.0, h: 0.34, fontFace: FONT_FACE, fontSize: 10, color: 'CBD5E1' });
  });
  addCreditFooter(s4, brand, 4, '94A3B8');

  // Slide 5: Multi-Channel YouTube 16:9 + 2 Instagram Cuts
  const s5 = pptx.addSlide();
  s5.background = { color: bg };
  addBrandLogoLockup(pptx, s5, brand, 0.65, 0.42, 'light');
  s5.addText(brand.carouselTitle, { x: 0.65, y: 1.15, w: 12, h: 0.52, fontFace: FONT_FACE, fontSize: 24, bold: true, color: WHITE });
  s5.addShape(pptx.ShapeType.rect, { x: 0.65, y: 1.9, w: 7.75, h: 4.36, fill: { color: '0D1A33' }, line: { color: cyan, width: 2 } });
  s5.addShape(pptx.ShapeType.rect, { x: 1.0, y: 2.25, w: 2.2, h: 0.38, fill: { color: primary }, line: { color: cyan, width: 1 } });
  s5.addText('YOUTUBE 16:9 완성 시안', { x: 1.0, y: 2.25, w: 2.2, h: 0.38, fontFace: FONT_FACE, fontSize: 10, bold: true, color: WHITE, align: 'center', valign: 'middle' });
  s5.addText(brand.adHeroHeadline, { x: 1.0, y: 2.9, w: 6.2, h: 1.9, fontFace: FONT_FACE, fontSize: 32, bold: true, color: WHITE, lineSpacingMultiple: 1.24, valign: 'middle' });
  s5.addText(`▶  ${brand.adHeroChips.join('  ·  ')}`, { x: 1.0, y: 5.1, w: 6.8, h: 0.44, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: cyan });
  s5.addShape(pptx.ShapeType.snip1Rect, { x: 8.75, y: 1.9, w: 3.92, h: 2.04, fill: { color: cardBg }, line: { color: cyan, width: 1.5 } });
  s5.addText('INSTA CUT 01 · CARE', { x: 9.0, y: 2.1, w: 3.4, h: 0.26, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: cyan });
  s5.addText(brand.philosophyKo, { x: 9.0, y: 2.48, w: 3.4, h: 1.15, fontFace: FONT_FACE, fontSize: 18, bold: true, color: WHITE, lineSpacingMultiple: 1.28, valign: 'middle' });
  s5.addShape(pptx.ShapeType.snip1Rect, { x: 8.75, y: 4.22, w: 3.92, h: 2.04, fill: { color: primary }, line: { color: cyan, width: 1.2 } });
  s5.addText('INSTA CUT 02 · CTA', { x: 9.0, y: 4.42, w: 3.4, h: 0.26, fontFace: FONT_FACE, fontSize: 9.5, bold: true, color: 'DBEAFE' });
  s5.addText(brand.adCtaLabel, { x: 9.0, y: 4.82, w: 3.4, h: 1.05, fontFace: FONT_FACE, fontSize: 16, bold: true, color: WHITE, valign: 'middle' });
  addCreditFooter(s5, brand, 5, '94A3B8');
}

/* =========================================================================
   3. F&B — Finished Consumer Ad Pack (Kelly Double Impact Lager)
   ========================================================================= */
function buildFnbAdPack(pptx: PptxGenJS, brand: BrandIdentity, category: string) {
  // Slide 1: Two-Tone Cream / Orange Poster + Kelly Crest + Starburst
  const s1 = pptx.addSlide();
  s1.background = { color: CREAM_FNB };
  s1.addShape(pptx.ShapeType.rect, { x: 0, y: 4.62, w: 13.333, h: 2.88, fill: { color: ORANGE_FNB }, line: { color: ORANGE_FNB } });
  s1.addShape(pptx.ShapeType.rect, { x: 0, y: 4.58, w: 13.333, h: 0.08, fill: { color: INK_FNB }, line: { color: INK_FNB } });
  addBrandLogoLockup(pptx, s1, brand, 0.65, 0.44, 'dark');
  s1.addText(brand.adHeroHeadline, { x: 0.65, y: 1.38, w: 7.4, h: 2.35, fontFace: FONT_FACE, fontSize: 44, bold: true, color: INK_FNB, lineSpacingMultiple: 1.15, valign: 'middle' });
  s1.addText(brand.philosophyKo, { x: 0.65, y: 3.82, w: 7.4, h: 0.46, fontFace: FONT_FACE, fontSize: 15.5, bold: true, color: '7C2D12' });

  s1.addShape(pptx.ShapeType.roundRect, { x: 8.65, y: 1.4, w: 3.95, h: 4.8, rectRadius: 0.14, fill: { color: INK_FNB }, line: { color: AMBER_FNB, width: 3 }, rotate: 3 });
  s1.addText(`${brand.wordmark}\n\n[ 얼음·물방울 패키지 컷 ]\n탄산·거품 클로즈업 PNG`, {
    x: 8.9, y: 2.75, w: 3.45, h: 2.0, fontFace: FONT_FACE, fontSize: 12.5, bold: true, color: AMBER_FNB, align: 'center', valign: 'middle', rotate: 3, lineSpacingMultiple: 1.35,
  });
  s1.addShape(pptx.ShapeType.star12, { x: 10.95, y: 0.28, w: 1.9, h: 1.9, fill: { color: AMBER_FNB }, line: { color: INK_FNB, width: 2.5 }, rotate: 8 });
  s1.addText(brand.brandKey === 'kelly' ? '덴마크 맥아\n100%!' : 'NEW\nPICK!', {
    x: 10.95, y: 0.28, w: 1.9, h: 1.9, fontFace: FONT_FACE, fontSize: 12, bold: true, color: INK_FNB, align: 'center', valign: 'middle', rotate: 8, lineSpacingMultiple: 1.15,
  });
  brand.adHeroChips.forEach((chip, i) => {
    const px = 0.65 + i * 2.58;
    s1.addShape(pptx.ShapeType.parallelogram, { x: px, y: 5.1, w: 2.42, h: 0.56, fill: { color: i === 0 ? AMBER_FNB : INK_FNB }, line: { color: INK_FNB, width: 1.5 } });
    s1.addText(`#${chip}`, { x: px + 0.08, y: 5.1, w: 2.26, h: 0.56, fontFace: FONT_FACE, fontSize: 11, bold: true, color: i === 0 ? INK_FNB : AMBER_FNB, align: 'center', valign: 'middle' });
  });
  s1.addText(brand.adCtaLabel, { x: 0.65, y: 6.0, w: 6.8, h: 0.52, fontFace: FONT_FACE, fontSize: 18, bold: true, color: WHITE });
  addCreditFooter(s1, brand, 1, CREAM_FNB);

  // Slide 2: Pub Tasting & Pairing Coaster Story
  const s2 = pptx.addSlide();
  s2.background = { color: ESPRESSO };
  addBrandLogoLockup(pptx, s2, brand, 0.65, 0.42, 'light');
  s2.addText(brand.consumerCompareTitle, { x: 0.65, y: 1.18, w: 12, h: 0.56, fontFace: FONT_FACE, fontSize: 27, bold: true, color: CREAM_FNB });
  s2.addShape(pptx.ShapeType.roundRect, { x: 0.68, y: 1.98, w: 5.45, h: 4.5, rectRadius: 0.14, fill: { color: CREAM_FNB }, line: { color: INK_FNB, width: 2.5 }, rotate: 358 });
  s2.addText(`기존 ${category}에서 아쉬웠던 점`, { x: 1.05, y: 2.28, w: 4.7, h: 0.36, fontFace: FONT_FACE, fontSize: 13, bold: true, color: '7C6553', rotate: 358 });
  brand.consumerPainPoints.forEach((txt, i) => {
    const cy = 2.86 + i * 1.08;
    s2.addShape(pptx.ShapeType.ellipse, { x: 1.08, y: cy, w: 0.72, h: 0.72, fill: { color: INK_FNB }, line: { color: AMBER_FNB, width: 2 } });
    s2.addText(`0${i + 1}`, { x: 1.08, y: cy, w: 0.72, h: 0.72, fontFace: FONT_FACE, fontSize: 13, bold: true, color: AMBER_FNB, align: 'center', valign: 'middle' });
    s2.addText(truncate(txt, 30), { x: 1.98, y: cy, w: 3.72, h: 0.72, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: INK_FNB, valign: 'middle' });
  });
  s2.addShape(pptx.ShapeType.roundRect, { x: 7.2, y: 1.98, w: 5.45, h: 4.5, rectRadius: 0.14, fill: { color: ORANGE_FNB }, line: { color: AMBER_FNB, width: 2.5 }, rotate: 2 });
  s2.addText(`★ ${brand.wordmark}의 반전 공식`, { x: 7.58, y: 2.28, w: 4.7, h: 0.36, fontFace: FONT_FACE, fontSize: 14, bold: true, color: CREAM_FNB, rotate: 2 });
  brand.consumerSolutions.forEach((txt, i) => {
    const cy = 2.86 + i * 1.08;
    s2.addShape(pptx.ShapeType.ellipse, { x: 7.6, y: cy, w: 0.72, h: 0.72, fill: { color: AMBER_FNB }, line: { color: INK_FNB, width: 2 } });
    s2.addText('✓', { x: 7.6, y: cy, w: 0.72, h: 0.72, fontFace: FONT_FACE, fontSize: 16, bold: true, color: INK_FNB, align: 'center', valign: 'middle' });
    s2.addText(truncate(txt, 34), { x: 8.5, y: cy, w: 3.72, h: 0.72, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: WHITE, valign: 'middle' });
  });
  s2.addShape(pptx.ShapeType.star12, { x: 5.95, y: 3.45, w: 1.44, h: 1.44, fill: { color: AMBER_FNB }, line: { color: INK_FNB, width: 2.5 }, rotate: 352 });
  s2.addText('PICK!', { x: 5.95, y: 3.45, w: 1.44, h: 1.44, fontFace: FONT_FACE, fontSize: 18, bold: true, color: INK_FNB, align: 'center', valign: 'middle', rotate: 352 });
  addCreditFooter(s2, brand, 2, 'FDBA74');

  // Slide 3: Convenience Store Shelf Wobbler POP + Review Card
  const s3 = pptx.addSlide();
  s3.background = { color: CREAM_FNB };
  addBrandLogoLockup(pptx, s3, brand, 0.65, 0.42, 'dark');
  s3.addText('편의점 매대 POP 와블러 & 모바일 리뷰 완성 시안', { x: 0.65, y: 1.18, w: 12, h: 0.52, fontFace: FONT_FACE, fontSize: 25, bold: true, color: INK_FNB });
  s3.addShape(pptx.ShapeType.rect, { x: 2.9, y: 1.72, w: 0.36, h: 0.7, fill: { color: INK_FNB }, line: { color: INK_FNB } });
  s3.addShape(pptx.ShapeType.ellipse, { x: 0.95, y: 2.15, w: 4.2, h: 4.2, fill: { color: ORANGE_FNB }, line: { color: INK_FNB, width: 4 }, rotate: 355 });
  s3.addShape(pptx.ShapeType.star12, { x: 3.55, y: 1.88, w: 1.75, h: 1.75, fill: { color: AMBER_FNB }, line: { color: INK_FNB, width: 2.5 }, rotate: 12 });
  s3.addText('4캔\n만천원\nPICK!', { x: 3.55, y: 1.88, w: 1.75, h: 1.75, fontFace: FONT_FACE, fontSize: 11.5, bold: true, color: INK_FNB, align: 'center', valign: 'middle', rotate: 12, lineSpacingMultiple: 1.1 });
  s3.addText(`${brand.wordmark}\n\n${brand.adHeroHeadline}\n\n${brand.adHeroChips[0]}`, {
    x: 1.32, y: 3.12, w: 3.45, h: 2.35, fontFace: FONT_FACE, fontSize: 16.5, bold: true, color: WHITE, align: 'center', valign: 'middle', rotate: 355, lineSpacingMultiple: 1.28,
  });
  s3.addShape(pptx.ShapeType.roundRect, { x: 6.18, y: 1.98, w: 6.45, h: 4.35, rectRadius: 0.14, fill: { color: WHITE }, line: { color: INK_FNB, width: 3 } });
  s3.addText(brand.consumerSearchMeta, { x: 6.55, y: 2.35, w: 5.5, h: 0.34, fontFace: FONT_FACE, fontSize: 12, bold: true, color: ORANGE_FNB });
  s3.addText(brand.adHeroHeadline.replace('\n', ' '), { x: 6.55, y: 2.78, w: 5.7, h: 0.62, fontFace: FONT_FACE, fontSize: 22, bold: true, color: INK_FNB });
  s3.addText(truncate(brand.adHeroSub, 115), { x: 6.55, y: 3.52, w: 5.7, h: 1.32, fontFace: FONT_FACE, fontSize: 14.5, bold: true, color: '4A392B', lineSpacingMultiple: 1.42 });
  brand.consumerSiteLinks.forEach((sl, i) => {
    const sx = 6.55 + i * 1.94;
    s3.addShape(pptx.ShapeType.roundRect, { x: sx, y: 5.2, w: 1.82, h: 0.54, rectRadius: 0.08, fill: { color: i === 0 ? AMBER_FNB : CREAM_FNB }, line: { color: INK_FNB, width: 1.8 } });
    s3.addText(sl, { x: sx, y: 5.2, w: 1.82, h: 0.54, fontFace: FONT_FACE, fontSize: 9.8, bold: true, color: INK_FNB, align: 'center', valign: 'middle' });
  });
  addCreditFooter(s3, brand, 3, '7C6553');

  // Slide 4: Tasting Menu Board + Speech-Bubble Pairing Q&A
  const s4 = pptx.addSlide();
  s4.background = { color: CREAM_FNB };
  s4.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 5.75, h: 7.5, fill: { color: INK_FNB }, line: { color: INK_FNB } });
  addBrandLogoLockup(pptx, s4, brand, 0.62, 0.48, 'light');
  s4.addText(brand.adProofTitle, { x: 0.62, y: 1.35, w: 4.5, h: 1.05, fontFace: FONT_FACE, fontSize: 22, bold: true, color: CREAM_FNB, lineSpacingMultiple: 1.25 });
  const meters = [
    { label: '청량 탄산감', score: 94, sub: brand.adProofMetrics[1]?.value ?? '더블 숙성' },
    { label: '부드러운 목넘김', score: 90, sub: brand.adProofMetrics[0]?.value ?? '프리미엄 맥아' },
    { label: '안주 페어링력', score: 96, sub: brand.adProofMetrics[3]?.value ?? '치맥·삼겹살' },
  ];
  meters.forEach((m, i) => {
    const my = 2.8 + i * 1.3;
    s4.addText(`${m.label}   ${m.score}%`, { x: 0.62, y: my, w: 4.4, h: 0.34, fontFace: FONT_FACE, fontSize: 13.5, bold: true, color: WHITE });
    s4.addText(m.sub, { x: 0.62, y: my + 0.34, w: 4.4, h: 0.28, fontFace: FONT_FACE, fontSize: 10.5, color: 'FDBA74' });
    s4.addShape(pptx.ShapeType.rect, { x: 0.62, y: my + 0.72, w: 4.35, h: 0.24, fill: { color: '3B2B20' }, line: { color: '3B2B20' } });
    s4.addShape(pptx.ShapeType.rect, { x: 0.62, y: my + 0.72, w: 4.35 * (m.score / 100), h: 0.24, fill: { color: i === 0 ? AMBER_FNB : ORANGE_FNB }, line: { color: i === 0 ? AMBER_FNB : ORANGE_FNB } });
  });
  s4.addShape(pptx.ShapeType.wedgeRoundRectCallout, { x: 6.32, y: 1.05, w: 6.35, h: 2.1, rectRadius: 0.14, fill: { color: WHITE }, line: { color: INK_FNB, width: 3 } });
  s4.addText(`Q. ${brand.consumerFaqQ}`, { x: 6.68, y: 1.3, w: 5.65, h: 1.55, fontFace: FONT_FACE, fontSize: 21, bold: true, color: INK_FNB, lineSpacingMultiple: 1.32, valign: 'middle' });
  s4.addShape(pptx.ShapeType.roundRect, { x: 6.32, y: 3.68, w: 6.35, h: 2.7, rectRadius: 0.12, fill: { color: ORANGE_FNB }, line: { color: INK_FNB, width: 3 } });
  s4.addText(`${brand.wordmark} 테이스팅 가이드`, { x: 6.68, y: 3.96, w: 5.0, h: 0.34, fontFace: FONT_FACE, fontSize: 12, bold: true, color: AMBER_FNB });
  s4.addText(`A. ${brand.consumerFaqA}`, { x: 6.68, y: 4.4, w: 5.65, h: 1.6, fontFace: FONT_FACE, fontSize: 14.5, bold: true, color: WHITE, lineSpacingMultiple: 1.44 });
  addCreditFooter(s4, brand, 4, '7C6553');

  // Slide 5: Polaroid 3-Cut Pairing Campaign
  const s5 = pptx.addSlide();
  s5.background = { color: CREAM_FNB };
  addBrandLogoLockup(pptx, s5, brand, 0.65, 0.42, 'dark');
  s5.addText(brand.carouselTitle, { x: 0.65, y: 1.15, w: 12, h: 0.52, fontFace: FONT_FACE, fontSize: 25, bold: true, color: INK_FNB });
  const polaroids = [
    { x: 0.72, y: 1.92, rot: 357, fill: WHITE, top: INK_FNB, title: brand.adHeroHeadline, cap: `CUT 01 · ${brand.philosophyEn}` },
    { x: 4.82, y: 1.78, rot: 0, fill: AMBER_FNB, top: ORANGE_FNB, title: brand.adProofMetrics[1].value, cap: `CUT 02 · ${brand.adHeroChips[0]}` },
    { x: 8.9, y: 1.96, rot: 3, fill: WHITE, top: INK_FNB, title: brand.adCtaLabel, cap: `CUT 03 · ${brand.wordmark}` },
  ];
  polaroids.forEach((p) => {
    s5.addShape(pptx.ShapeType.rect, { x: p.x + 0.14, y: p.y + 0.14, w: 3.62, h: 4.4, fill: { color: INK_FNB }, line: { color: INK_FNB }, rotate: p.rot });
    s5.addShape(pptx.ShapeType.rect, { x: p.x, y: p.y, w: 3.62, h: 4.4, fill: { color: p.fill }, line: { color: INK_FNB, width: 2.5 }, rotate: p.rot });
    s5.addShape(pptx.ShapeType.rect, { x: p.x + 0.24, y: p.y + 0.26, w: 3.14, h: 2.8, fill: { color: p.top }, line: { color: INK_FNB, width: 1.5 }, rotate: p.rot });
    s5.addText(p.title, { x: p.x + 0.4, y: p.y + 0.56, w: 2.82, h: 2.2, fontFace: FONT_FACE, fontSize: 18, bold: true, color: WHITE, align: 'center', valign: 'middle', rotate: p.rot, lineSpacingMultiple: 1.28 });
    s5.addText(p.cap, { x: p.x + 0.24, y: p.y + 3.4, w: 3.14, h: 0.65, fontFace: FONT_FACE, fontSize: 12.5, bold: true, color: INK_FNB, align: 'center', valign: 'middle', rotate: p.rot });
  });
  addCreditFooter(s5, brand, 5, '7C6553');
}

/* =========================================================================
   4. LIFESTYLE / CUSTOM — Finished Brand Editorial Pack
   ========================================================================= */
function buildLifestyleAdPack(pptx: PptxGenJS, brand: BrandIdentity, category: string) {
  const bg = stripHash(brand.brandSurface);
  const deep = stripHash(brand.brandDeep);
  const accent = stripHash(brand.brandAccent);

  for (let idx = 0; idx < 5; idx++) {
    const s = pptx.addSlide();
    s.background = { color: bg };
    s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 1.78, h: 7.5, fill: { color: idx % 2 === 0 ? accent : deep }, line: { color: idx % 2 === 0 ? accent : deep } });
    s.addText(`0${idx + 1}`, { x: 0, y: 2.8, w: 1.78, h: 1.8, fontFace: FONT_FACE, fontSize: 64, bold: true, color: WHITE, align: 'center', valign: 'middle' });
    addBrandLogoLockup(pptx, s, brand, 2.35, 0.45, 'dark');

    if (idx === 0) {
      s.addText(brand.philosophyKo, { x: 2.35, y: 1.35, w: 9.8, h: 0.36, fontFace: FONT_FACE, fontSize: 13, bold: true, color: accent });
      s.addText(brand.adHeroHeadline, { x: 2.35, y: 1.82, w: 9.8, h: 1.6, fontFace: FONT_FACE, fontSize: 38, bold: true, color: deep, lineSpacingMultiple: 1.2 });
      s.addText(truncate(brand.adHeroSub, 130), { x: 2.35, y: 3.55, w: 9.8, h: 0.9, fontFace: FONT_FACE, fontSize: 15, color: '475569', lineSpacingMultiple: 1.42 });
      brand.adHeroChips.forEach((chip, i) => {
        s.addShape(pptx.ShapeType.rect, { x: 2.35 + i * 2.75, y: 4.78, w: 2.55, h: 0.46, fill: { color: stripHash(brand.brandTint) }, line: { color: accent, width: 1 } });
        s.addText(`✓ ${chip}`, { x: 2.35 + i * 2.75, y: 4.78, w: 2.55, h: 0.46, fontFace: FONT_FACE, fontSize: 10.5, bold: true, color: accent, align: 'center', valign: 'middle' });
      });
      s.addShape(pptx.ShapeType.roundRect, { x: 2.35, y: 5.7, w: 4.1, h: 0.62, rectRadius: 0.08, fill: { color: deep }, line: { color: deep } });
      s.addText(brand.adCtaLabel, { x: 2.35, y: 5.7, w: 4.1, h: 0.62, fontFace: FONT_FACE, fontSize: 13, bold: true, color: WHITE, align: 'center', valign: 'middle' });
    } else if (idx === 1) {
      s.addText(brand.consumerCompareTitle, { x: 2.35, y: 1.35, w: 10, h: 0.6, fontFace: FONT_FACE, fontSize: 26, bold: true, color: deep });
      brand.consumerSolutions.forEach((sol, i) => {
        const y = 2.28 + i * 1.35;
        s.addShape(pptx.ShapeType.rect, { x: 2.35, y: y + 1.05, w: 9.9, h: 0.02, fill: { color: 'DCE3EC' }, line: { color: 'DCE3EC' } });
        s.addText(`기존 ${category} 아쉬움: ${truncate(brand.consumerPainPoints[i], 42)}`, { x: 2.35, y, w: 9.9, h: 0.34, fontFace: FONT_FACE, fontSize: 12, color: '64748B' });
        s.addText(`✓  ${brand.wordmark}: ${truncate(sol, 52)}`, { x: 2.35, y: y + 0.38, w: 9.9, h: 0.56, fontFace: FONT_FACE, fontSize: 17, bold: true, color: deep });
      });
    } else if (idx === 2) {
      s.addText(`${brand.adChannelName} 완성 노출 시안`, { x: 2.35, y: 1.35, w: 10, h: 0.52, fontFace: FONT_FACE, fontSize: 24, bold: true, color: deep });
      s.addShape(pptx.ShapeType.rect, { x: 2.35, y: 2.2, w: 10.0, h: 3.9, fill: { color: WHITE }, line: { color: 'DCE3EC', width: 1.6 } });
      s.addText(brand.consumerSearchDomain, { x: 2.75, y: 2.6, w: 9.0, h: 0.3, fontFace: FONT_FACE, fontSize: 11, color: '64748B' });
      s.addText(`[공식] ${brand.displayBrand} — ${brand.philosophyKo}`, { x: 2.75, y: 3.02, w: 9.1, h: 0.52, fontFace: FONT_FACE, fontSize: 22, bold: true, color: accent });
      s.addText(truncate(brand.adHeroSub, 130), { x: 2.75, y: 3.72, w: 9.1, h: 1.25, fontFace: FONT_FACE, fontSize: 14.5, color: '475569', lineSpacingMultiple: 1.44 });
      brand.consumerSiteLinks.forEach((sl, i) => {
        s.addText(`${sl} →`, { x: 2.75 + i * 3.0, y: 5.2, w: 2.7, h: 0.44, fontFace: FONT_FACE, fontSize: 12, bold: true, color: accent });
      });
    } else if (idx === 3) {
      s.addText(brand.adProofTitle.replace('\n', ' '), { x: 2.35, y: 1.35, w: 10, h: 0.54, fontFace: FONT_FACE, fontSize: 24, bold: true, color: deep });
      s.addText(`Q. ${brand.consumerFaqQ}`, { x: 2.35, y: 2.4, w: 9.9, h: 0.9, fontFace: FONT_FACE, fontSize: 23, bold: true, color: deep });
      s.addText(`A. ${brand.consumerFaqA}`, { x: 2.35, y: 3.5, w: 9.9, h: 1.9, fontFace: FONT_FACE, fontSize: 15.5, color: '475569', lineSpacingMultiple: 1.48 });
    } else {
      s.addText(brand.carouselTitle, { x: 2.35, y: 1.35, w: 10, h: 0.52, fontFace: FONT_FACE, fontSize: 24, bold: true, color: deep });
      [
        { t: brand.adHeroHeadline, c: brand.philosophyKo, bgCol: WHITE, fgCol: deep },
        { t: brand.adProofMetrics[0].value, c: brand.adHeroChips.join('\n'), bgCol: stripHash(brand.brandTint), fgCol: deep },
        { t: brand.wordmark, c: brand.adCtaLabel, bgCol: deep, fgCol: WHITE },
      ].forEach((card, i) => {
        const cx = 2.35 + i * 3.4;
        s.addShape(pptx.ShapeType.rect, { x: cx, y: 2.25, w: 3.12, h: 3.75, fill: { color: card.bgCol }, line: { color: 'DCE3EC', width: 1.5 } });
        s.addText(`CUT 0${i + 1}`, { x: cx + 0.28, y: 2.55, w: 2.56, h: 0.28, fontFace: FONT_FACE, fontSize: 10, bold: true, color: i === 2 ? '93C5FD' : accent });
        s.addText(card.t, { x: cx + 0.28, y: 3.05, w: 2.56, h: 1.15, fontFace: FONT_FACE, fontSize: 19, bold: true, color: card.fgCol, lineSpacingMultiple: 1.25 });
        s.addText(card.c, { x: cx + 0.28, y: 4.35, w: 2.56, h: 1.2, fontFace: FONT_FACE, fontSize: 12, color: i === 2 ? 'CBD5E1' : '475569', lineSpacingMultiple: 1.38 });
      });
    }

    addCreditFooter(s, brand, idx + 1, '64748B');
  }
}

export async function buildGeoPptx(result: GEOPlanResponse): Promise<PptxGenJS> {
  const { default: PptxGenJSLib } = await import('pptxgenjs');
  const pptx = new PptxGenJSLib();
  const profile = getCreativeProfile(result.meta.category);
  const brand = resolveBrandIdentity(result);

  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = 'GEO-Ad Planner v2';
  pptx.title = `${brand.displayBrand} (${brand.wordmark}) 완성 광고 시안 팩`;

  if (profile.id === 'beauty') {
    buildBeautyAdPack(pptx, brand, result.meta.category);
  } else if (profile.id === 'tech') {
    buildTechAdPack(pptx, brand, result.meta.category);
  } else if (profile.id === 'fnb') {
    buildFnbAdPack(pptx, brand, result.meta.category);
  } else {
    buildLifestyleAdPack(pptx, brand, result.meta.category);
  }

  return pptx;
}

export async function downloadGeoPptx(result: GEOPlanResponse): Promise<string> {
  const pptx = await buildGeoPptx(result);
  const brand = resolveBrandIdentity(result);
  const safeBrand =
    brand.wordmark.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 28) || 'brand';
  const modeTag = result.mode === 'product' ? 'LaunchAd' : 'FinalAd';
  const fileName = `${modeTag}_${safeBrand}_${result.meta.editionDate.replace(/\./g, '')}.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}
