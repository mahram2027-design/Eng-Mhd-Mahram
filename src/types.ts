export type CountryCode = 'sa' | 'ae' | 'kw' | 'qa' | 'eg';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type ViewId = 'home' | 'results' | 'favs' | 'settings';
export type MatchType = 'exact' | 'similar';

export interface ProductItem {
  id: string;
  title: string;
  price: number;
  currency: string;
  store: string;
  storeId?: string;
  url: string;
  image?: string;
  match: MatchType;
  note?: string;
}

export interface GroundedSource {
  url: string;
  title?: string;
}

export interface SearchMeta {
  identifiedName?: string;
  brand?: string;
  category?: string;
  features?: string[];
}

export interface SearchResponse {
  query: string;
  products: ProductItem[];
  sources: GroundedSource[];
  meta?: SearchMeta;
}

export interface PricePoint {
  t: number;
  p: number;
}

export interface FavoriteItem {
  id: string;
  title: string;
  price: number;
  start: number;
  currency: string;
  store: string;
  url: string;
  image?: string;
  track: boolean;
  target: number;
  hit?: boolean;
  hist: PricePoint[];
}

export interface PriceAlert {
  id: string;
  title: string;
  oldPrice: number;
  newPrice: number;
  currency: string;
  store: string;
  url: string;
  at: number;
}

export interface AppSettings {
  country: CountryCode;
  theme: ThemeMode;
  stores: string[];
}

export interface StoreDef {
  id: string;
  name: string;
  shortName: string;
  bg: string;
  fg: string;
  letter: string;
  domains: string[];
  searchUrl: (encodedQuery: string, country: CountryCode) => string;
}
