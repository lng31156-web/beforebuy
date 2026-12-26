export const DARK_CHARCOAL = '#0B0F19';
export const PURE_WHITE = '#FFFFFF';
export const ALERT_CRIMSON = '#DC2626';

export interface CategoryTheme {
  id: 'tech' | 'beauty' | 'fnb';
  label: string;
  accent: string;
  accentDark: string;
  softBg: string;
  border: string;
  chartHex: string; // '#' 제거 hex (pptxgenjs용)
}

const TECH_THEME: CategoryTheme = {
  id: 'tech',
  label: '테크/가전',
  accent: '#2563EB',
  accentDark: '#1D4ED8',
  softBg: '#EFF6FF',
  border: '#BFDBFE',
  chartHex: '2563EB',
};

const BEAUTY_THEME: CategoryTheme = {
  id: 'beauty',
  label: '뷰티/헬스',
  accent: '#059669',
  accentDark: '#047857',
  softBg: '#ECFDF5',
  border: '#A7F3D0',
  chartHex: '059669',
};

const FNB_THEME: CategoryTheme = {
  id: 'fnb',
  label: '식음료/리테일',
  accent: '#EA580C',
  accentDark: '#C2410C',
  softBg: '#FFF7ED',
  border: '#FED7AA',
  chartHex: 'EA580C',
};

const BEAUTY_KEYWORDS = [
  '탈모',
  '샴푸',
  '뷰티',
  '화장품',
  '스킨',
  '헬스',
  '건강',
  '영양',
  '헤어',
  '더마',
  '선크림',
  '향수',
  '치약',
  '세럼',
  '앰플',
];

const FNB_KEYWORDS = [
  '맥주',
  '음료',
  '커피',
  '식품',
  '푸드',
  '라면',
  '과자',
  '주류',
  '소주',
  '와인',
  '편의점',
  '리테일',
  '밀키트',
  '유통',
  '생수',
];

const TECH_KEYWORDS = [
  '로봇',
  '청소기',
  '가전',
  '테크',
  'it',
  '전자',
  '스마트폰',
  '노트북',
  '이어폰',
  'tv',
  '냉장고',
  '세탁기',
  '카메라',
  'ai',
  '모니터',
];

export function getCategoryTheme(category: string): CategoryTheme {
  const lower = (category || '').toLowerCase();

  if (BEAUTY_KEYWORDS.some((kw) => lower.includes(kw))) {
    return BEAUTY_THEME;
  }
  if (FNB_KEYWORDS.some((kw) => lower.includes(kw))) {
    return FNB_THEME;
  }
  if (TECH_KEYWORDS.some((kw) => lower.includes(kw))) {
    return TECH_THEME;
  }
  return TECH_THEME;
}

/**
 * 프로토콜/경로/슬래시 구분 별칭을 제거하고 Google Favicon API에 넘길 깨끗한 호스트명만 추출합니다.
 */
export function extractCleanDomain(rawDomain: string): string {
  const firstSegment = (rawDomain || '').split('/')[0]?.trim() ?? '';
  const withoutProtocol = firstSegment.replace(/^https?:\/\//i, '');
  const hostOnly = withoutProtocol.split(/[\s,/?#]/)[0]?.trim() ?? '';
  return hostOnly.toLowerCase();
}

export function isValidPublicHostname(domain: string): boolean {
  const clean = extractCleanDomain(domain);
  if (!clean || clean === 'localhost' || clean.endsWith('.local')) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(clean)) return false;
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
    clean
  );
}

export function isPublicInstitutionDomain(domain: string): boolean {
  const clean = extractCleanDomain(domain);
  return /\.go\.kr$/i.test(clean) || /\.gov(\.[a-z]{2})?$/i.test(clean) || /mfds\.go\.kr$/i.test(clean);
}

/**
 * "ChatGPT · ChatGPT" 같은 중복 타깃 모델 표기를 제거합니다.
 */
export function normalizeTargetModelString(raw: string): string {
  const tokens = (raw || '')
    .split(/[·,/|]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(tokens));
  return unique.length > 0 ? unique.join(' · ') : 'ChatGPT';
}

export function formatEditionDate(isoOrDate?: string): string {
  const date = isoOrDate ? new Date(isoOrDate) : new Date();
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    return `${fallback.getFullYear()}.${String(fallback.getMonth() + 1).padStart(2, '0')}.${String(fallback.getDate()).padStart(2, '0')}`;
  }
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}.${mm}.${dd}`;
}

export function getDomainInitial(domain: string): string {
  const clean = extractCleanDomain(domain);
  const withoutWww = clean.replace(/^www\./, '');
  const firstChar = withoutWww.charAt(0).toUpperCase();
  return firstChar || 'W';
}
