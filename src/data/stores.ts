import type { CountryCode, StoreDef } from '../types';

export const COUNTRIES: Array<{ code: CountryCode; label: string; currency: string; symbol: string }> = [
  { code: 'sa', label: 'السعودية', currency: 'SAR', symbol: 'ر.س' },
  { code: 'ae', label: 'الإمارات', currency: 'AED', symbol: 'د.إ' },
  { code: 'kw', label: 'الكويت', currency: 'KWD', symbol: 'د.ك' },
  { code: 'qa', label: 'قطر', currency: 'QAR', symbol: 'ر.ق' },
  { code: 'eg', label: 'مصر', currency: 'EGP', symbol: 'ج.م' },
];

export const CURRENCY_SYMBOL: Record<string, string> = {
  SAR: 'ر.س',
  AED: 'د.إ',
  KWD: 'د.ك',
  QAR: 'ر.ق',
  EGP: 'ج.م',
  USD: '$',
};

export const CATEGORIES: string[] = [
  'ملابس',
  'أحذية',
  'شنط',
  'ساعات',
  'أثاث',
  'إلكترونيات',
  'عطور',
  'أجهزة منزلية',
];

export const STORES: StoreDef[] = [
  {
    id: 'amazon',
    name: 'أمازون',
    shortName: 'أمازون',
    bg: '#FF9900',
    fg: '#111827',
    letter: 'أ',
    domains: ['amazon.sa', 'amazon.ae', 'amazon.eg', 'amazon.com'],
    searchUrl: (q, c) =>
      `https://www.${c === 'ae' ? 'amazon.ae' : c === 'eg' ? 'amazon.eg' : 'amazon.sa'}/s?k=${q}`,
  },
  {
    id: 'noon',
    name: 'نون',
    shortName: 'نون',
    bg: '#FEEE00',
    fg: '#111827',
    letter: 'ن',
    domains: ['noon.com'],
    searchUrl: (q, c) => {
      const regionMap: Record<CountryCode, string> = {
        sa: 'saudi',
        ae: 'uae',
        kw: 'kuwait',
        qa: 'qatar',
        eg: 'egypt',
      };
      return `https://www.noon.com/${regionMap[c] || 'saudi'}-ar/search/?q=${q}`;
    },
  },
  {
    id: 'jarir',
    name: 'جرير',
    shortName: 'جرير',
    bg: '#E2231A',
    fg: '#FFFFFF',
    letter: 'ج',
    domains: ['jarir.com'],
    searchUrl: (q, c) =>
      `https://www.jarir.com/${c === 'ae' ? 'ae-en' : c === 'kw' ? 'kw-ar' : c === 'qa' ? 'qa-ar' : 'sa-ar'}/catalogsearch/result/?q=${q}`,
  },
  {
    id: 'extra',
    name: 'إكسترا',
    shortName: 'إكسترا',
    bg: '#009E52',
    fg: '#FFFFFF',
    letter: 'إ',
    domains: ['extra.com'],
    searchUrl: (q) => `https://www.extra.com/ar-sa/search/?text=${q}`,
  },
  {
    id: 'shein',
    name: 'شي إن',
    shortName: 'شي إن',
    bg: '#18181B',
    fg: '#FFFFFF',
    letter: 'ش',
    domains: ['shein.com'],
    searchUrl: (q) => `https://ar.shein.com/pdsearch/${q}`,
  },
  {
    id: 'namshi',
    name: 'نمشي',
    shortName: 'نمشي',
    bg: '#C8102E',
    fg: '#FFFFFF',
    letter: 'ن',
    domains: ['namshi.com'],
    searchUrl: (q, c) => `https://www.namshi.com/${c === 'ae' ? 'ae' : 'sa'}-ar/search/?q=${q}`,
  },
  {
    id: 'ali',
    name: 'علي إكسبرس',
    shortName: 'علي',
    bg: '#E43225',
    fg: '#FFFFFF',
    letter: 'ع',
    domains: ['aliexpress.com'],
    searchUrl: (q) => `https://ar.aliexpress.com/wholesale?SearchText=${q}`,
  },
  {
    id: 'temu',
    name: 'تيمو',
    shortName: 'تيمو',
    bg: '#FB7701',
    fg: '#FFFFFF',
    letter: 'ت',
    domains: ['temu.com'],
    searchUrl: (q) => `https://www.temu.com/search_result.html?search_key=${q}`,
  },
  {
    id: 'ikea',
    name: 'إيكيا',
    shortName: 'إيكيا',
    bg: '#0058A3',
    fg: '#FFDA1A',
    letter: 'إ',
    domains: ['ikea.com'],
    searchUrl: (q, c) => `https://www.ikea.com/${c === 'ae' ? 'ae' : c === 'eg' ? 'eg' : 'sa'}/ar/search/?q=${q}`,
  },
  {
    id: 'trendyol',
    name: 'ترنديول',
    shortName: 'ترنديول',
    bg: '#F27A1A',
    fg: '#FFFFFF',
    letter: 'ت',
    domains: ['trendyol.com'],
    searchUrl: (q) => `https://www.trendyol.com/sr?q=${q}`,
  },
  {
    id: '6th',
    name: '6th Street',
    shortName: '6th',
    bg: '#111827',
    fg: '#FFFFFF',
    letter: '6',
    domains: ['6thstreet.com'],
    searchUrl: (q, c) => `https://6thstreet.com/${c === 'ae' ? 'ae' : 'sa'}-ar/search/?q=${q}`,
  },
  {
    id: 'mumz',
    name: 'مومزورلد',
    shortName: 'مومزورلد',
    bg: '#DB2777',
    fg: '#FFFFFF',
    letter: 'م',
    domains: ['mumzworld.com'],
    searchUrl: (q, c) => `https://www.mumzworld.com/${c === 'ae' ? 'ae' : 'sa'}-ar/search?q=${q}`,
  },
  {
    id: 'lulu',
    name: 'لولو',
    shortName: 'لولو',
    bg: '#0A8F3C',
    fg: '#FFFFFF',
    letter: 'ل',
    domains: ['luluhypermarket.com'],
    searchUrl: (q) => `https://gcc.luluhypermarket.com/ar-sa/search/?text=${q}`,
  },
  {
    id: 'google',
    name: 'جوجل تسوق',
    shortName: 'جوجل',
    bg: '#2563EB',
    fg: '#FFFFFF',
    letter: 'G',
    domains: ['google.com'],
    searchUrl: (q) => `https://www.google.com/search?tbm=shop&q=${q}`,
  },
];

export const DEFAULT_STORE_IDS = STORES.map((s) => s.id);

export function buildStoreSearchUrl(store: StoreDef, query: string, country: CountryCode): string {
  return store.searchUrl(encodeURIComponent(query.trim()), country);
}

export function findStoreByNameOrUrl(storeName?: string, url?: string): StoreDef | undefined {
  const lowerUrl = (url || '').toLowerCase();
  if (lowerUrl) {
    const byDomain = STORES.find((s) => s.domains.some((d) => lowerUrl.includes(d)));
    if (byDomain) return byDomain;
  }
  const lowerName = (storeName || '').toLowerCase();
  if (!lowerName) return undefined;
  return STORES.find(
    (s) =>
      lowerName.includes(s.id.toLowerCase()) ||
      lowerName.includes(s.name.toLowerCase()) ||
      lowerName.includes(s.shortName.toLowerCase())
  );
}

export function formatMoney(price: number, currency = 'SAR'): string {
  const rounded = currency === 'KWD' ? price.toFixed(2) : Math.round(price).toLocaleString('en-US');
  const symbol = CURRENCY_SYMBOL[currency] || currency;
  return `${rounded} ${symbol}`;
}

export function safeExternalUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return null;
}

export function getCountryInfo(code: CountryCode) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}
