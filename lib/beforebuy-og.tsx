import { ImageResponse } from 'next/og';

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = 'image/png';

const fontCache = new Map<string, ArrayBuffer>();

async function loadGoogleSubsetFont(text: string, weight: 400 | 700): Promise<ArrayBuffer | null> {
  const uniqueChars = Array.from(new Set(text)).join('').slice(0, 220);
  if (!uniqueChars.trim()) return null;
  const cacheKey = `${weight}:${uniqueChars}`;
  const hit = fontCache.get(cacheKey);
  if (hit) return hit;

  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@${weight}&text=${encodeURIComponent(uniqueChars)}`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; en-us) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\((https?:\/\/[^)]+)\)/);
    if (!match) return null;
    const fontRes = await fetch(match[1], { signal: AbortSignal.timeout(4000) });
    if (!fontRes.ok) return null;
    const buf = await fontRes.arrayBuffer();
    if (fontCache.size > 100) fontCache.clear();
    fontCache.set(cacheKey, buf);
    return buf;
  } catch {
    return null;
  }
}

export interface EditorialOgProps {
  kicker: string;
  title: string;
  subtitle: string;
  leftLabel: string;
  leftValue: string;
  midLabel?: string;
  midValue?: string;
  rightLabel: string;
  rightValue: string;
  accent?: 'vermilion' | 'forest';
  footerRight: string;
}

export async function renderEditorialOg(props: EditorialOgProps) {
  const allText = [
    '결제 전야 BEFOREBUY 출처: GenRank.com',
    props.kicker,
    props.title,
    props.subtitle,
    props.leftLabel,
    props.leftValue,
    props.midLabel || '',
    props.midValue || '',
    props.rightLabel,
    props.rightValue,
    props.footerRight,
  ].join(' ');

  const [fontBold, fontReg] = await Promise.all([
    loadGoogleSubsetFont(allText, 700),
    loadGoogleSubsetFont(allText, 400),
  ]);

  const fonts: Array<{ name: string; data: ArrayBuffer; weight: 400 | 700; style: 'normal' }> = [];
  if (fontReg) fonts.push({ name: 'NotoKR', data: fontReg, weight: 400, style: 'normal' });
  if (fontBold) fonts.push({ name: 'NotoKR', data: fontBold, weight: 700, style: 'normal' });

  const accentHex = props.accent === 'forest' ? '#1F5E3B' : '#C84B2A';
  const fontFamily = fonts.length > 0 ? 'NotoKR, sans-serif' : 'sans-serif';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#F5EFE6',
          color: '#1A1917',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          fontFamily,
        }}
      >
        {/* Midnight Masthead Band */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: '#161513',
            color: '#F5EFE6',
            padding: '28px 64px',
            borderBottom: `6px solid ${accentHex}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
            <span style={{ fontSize: '30px', fontWeight: 700, color: '#F5EFE6' }}>
              결제 전야
            </span>
            <span style={{ fontSize: '16px', fontWeight: 700, color: '#C9A96E', letterSpacing: '0.18em' }}>
              BEFOREBUY
            </span>
          </div>
          <span style={{ fontSize: '18px', color: '#CFC7BB' }}>{props.kicker}</span>
        </div>

        {/* Center Warm Linen Body */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '44px 64px 48px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                fontSize: props.title.length > 26 ? '42px' : '52px',
                fontWeight: 700,
                lineHeight: 1.24,
                color: '#1A1917',
                letterSpacing: '-0.02em',
              }}
            >
              {props.title.length > 60 ? `${props.title.slice(0, 59)}…` : props.title}
            </div>
            <div style={{ fontSize: '23px', color: '#716B62', lineHeight: 1.4 }}>
              {props.subtitle.length > 74 ? `${props.subtitle.slice(0, 73)}…` : props.subtitle}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                display: 'flex',
                backgroundColor: '#FBF8F3',
                border: '1.5px solid #C4B9A7',
                padding: '22px 26px',
                justifyContent: 'space-between',
                gap: '20px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                <span style={{ fontSize: '15px', color: '#716B62' }}>{props.leftLabel}</span>
                <span style={{ fontSize: '22px', fontWeight: 700, color: '#1A1917', lineHeight: 1.3 }}>
                  {props.leftValue.length > 22 ? `${props.leftValue.slice(0, 21)}…` : props.leftValue}
                </span>
              </div>
              {props.midLabel && props.midValue ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    flex: 1,
                    borderLeft: '1px solid #DDD5C7',
                    paddingLeft: '20px',
                  }}
                >
                  <span style={{ fontSize: '15px', color: '#716B62' }}>{props.midLabel}</span>
                  <span style={{ fontSize: '22px', fontWeight: 700, color: '#1A1917', lineHeight: 1.3 }}>
                    {props.midValue.length > 22 ? `${props.midValue.slice(0, 21)}…` : props.midValue}
                  </span>
                </div>
              ) : null}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  flex: 1,
                  borderLeft: '1px solid #DDD5C7',
                  paddingLeft: '20px',
                }}
              >
                <span style={{ fontSize: '15px', color: '#716B62' }}>{props.rightLabel}</span>
                <span style={{ fontSize: '22px', fontWeight: 700, color: accentHex, lineHeight: 1.3 }}>
                  {props.rightValue.length > 22 ? `${props.rightValue.slice(0, 21)}…` : props.rightValue}
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '17px',
                color: '#716B62',
              }}
            >
              <span>출처: GenRank.com</span>
              <span>{props.footerRight}</span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: fonts.length > 0 ? fonts : undefined,
    }
  );
}
