import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ExternalLink,
  Heart,
  RefreshCw,
  Share2,
  ShoppingBag,
  AlertCircle,
  Search,
} from 'lucide-react';
import {
  findStoreByNameOrUrl,
  formatMoney,
  safeExternalUrl,
} from '../data/stores';
import type {
  CountryCode,
  FavoriteItem,
  GroundedSource,
  ProductItem,
  SearchMeta,
  StoreDef,
} from '../types';
import { StoreGrid } from './StoreGrid';

interface ResultsViewProps {
  query: string;
  imagePreview: string;
  loading: boolean;
  error: string | null;
  products: ProductItem[];
  sources: GroundedSource[];
  meta?: SearchMeta;
  country: CountryCode;
  enabledStores: StoreDef[];
  favorites: FavoriteItem[];
  onRetry: () => void;
  onToggleFav: (product: ProductItem) => void;
  onShare: (product: ProductItem) => void;
  onAddHistory: (q: string) => void;
  onNotify: (msg: string) => void;
  onBackHome: () => void;
}

function ProductThumb({ product }: { product: ProductItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const storeDef = findStoreByNameOrUrl(product.store, product.url);
  const validImg = product.image && !imgFailed ? safeExternalUrl(product.image) || (product.image.startsWith('data:image/') ? product.image : null) : null;

  if (validImg) {
    return (
      <img
        src={validImg}
        alt={product.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
      style={{
        background: storeDef
          ? `linear-gradient(135deg, ${storeDef.bg}22, ${storeDef.bg}0a)`
          : undefined,
      }}
    >
      <span
        className="flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-bold shadow-xs"
        style={{
          backgroundColor: storeDef?.bg || '#0a4fd6',
          color: storeDef?.fg || '#ffffff',
        }}
        aria-hidden="true"
      >
        {storeDef ? storeDef.letter : <ShoppingBag className="h-6 w-6" />}
      </span>
      <span className="max-w-full truncate text-xs font-semibold text-[#556485] dark:text-[#8fa3c9]">
        {product.store}
      </span>
    </div>
  );
}

export function ResultsView({
  query,
  imagePreview,
  loading,
  error,
  products,
  sources,
  meta,
  country,
  enabledStores,
  favorites,
  onRetry,
  onToggleFav,
  onShare,
  onAddHistory,
  onNotify,
  onBackHome,
}: ResultsViewProps) {
  const [tab, setTab] = useState<'all' | 'exact' | 'similar'>('all');
  const [sort, setSort] = useState<'price' | 'match'>('price');
  const [selectedStore, setSelectedStore] = useState<string>('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [showStoreDrawer, setShowStoreDrawer] = useState(false);

  const uniqueStores = useMemo(
    () => Array.from(new Set(products.map((p) => p.store).filter(Boolean))),
    [products]
  );

  const pricedProducts = useMemo(
    () => products.filter((p) => p.price > 0),
    [products]
  );

  const cheapest = useMemo(
    () =>
      pricedProducts.length > 0
        ? pricedProducts.reduce((a, b) => (a.price <= b.price ? a : b))
        : null,
    [pricedProducts]
  );

  const highestPrice = useMemo(
    () =>
      pricedProducts.length > 0
        ? Math.max(...pricedProducts.map((p) => p.price))
        : 0,
    [pricedProducts]
  );

  const savingsPct =
    cheapest && highestPrice > cheapest.price
      ? Math.round(((highestPrice - cheapest.price) / highestPrice) * 100)
      : 0;

  const filtered = useMemo(() => {
    const minVal = Number(minPrice) || 0;
    const maxVal = Number(maxPrice) || 0;

    return products
      .filter((p) => {
        if (tab !== 'all' && p.match !== tab) return false;
        if (selectedStore && p.store !== selectedStore) return false;
        if (minVal > 0 && p.price > 0 && p.price < minVal) return false;
        if (maxVal > 0 && p.price > maxVal) return false;
        return true;
      })
      .sort((a, b) => {
        if (sort === 'price') {
          const ap = a.price > 0 ? a.price : Number.MAX_SAFE_INTEGER;
          const bp = b.price > 0 ? b.price : Number.MAX_SAFE_INTEGER;
          return ap - bp;
        }
        if (a.match === b.match) return 0;
        return a.match === 'exact' ? -1 : 1;
      });
  }, [products, tab, selectedStore, minPrice, maxPrice, sort]);

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-up">
        <div className="flex items-center gap-4 rounded-2xl border border-[#dce4f2] bg-white p-4 dark:border-[#1f2e52] dark:bg-[#101930]">
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="الصورة المرفوعة"
              className="h-16 w-16 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#eaf0fa] text-[#0a4fd6] dark:bg-[#182545] dark:text-blue-400">
              <Search className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              {imagePreview ? 'جارٍ تحليل الصورة ومطابقة الأسعار...' : `جارٍ البحث عن «${query}»...`}
            </p>
            <p className="mt-0.5 text-xs text-[#556485] dark:text-[#8fa3c9]">
              نجمع العروض المتاحة من المتاجر لنرتبها من الأرخص إلى الأعلى.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="overflow-hidden rounded-2xl border border-[#dce4f2] bg-white dark:border-[#1f2e52] dark:bg-[#101930]"
            >
              <div className="shimmer-block aspect-[4/3] w-full" />
              <div className="space-y-3 p-4">
                <div className="shimmer-block h-4 w-3/4 rounded-md" />
                <div className="shimmer-block h-3 w-1/3 rounded-md" />
                <div className="shimmer-block h-6 w-1/2 rounded-md" />
                <div className="shimmer-block h-10 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6 animate-fade-up">
        <div className="rounded-3xl border border-[#dce4f2] bg-white p-8 text-center dark:border-[#1f2e52] dark:bg-[#101930]">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
            تعذّر إتمام المطابقة
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#556485] dark:text-[#8fa3c9]">
            {error}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0a4fd6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>أعد المحاولة</span>
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-[#dce4f2] bg-white px-5 text-sm font-semibold text-[#0b1530] transition-colors hover:bg-[#f4f7fc] dark:border-[#1f2e52] dark:bg-[#182545] dark:text-[#ecf2ff] cursor-pointer"
            >
              العودة للرئيسية
            </button>
          </div>
        </div>

        {query && (
          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              أو افتح البحث عن «{query}» مباشرة في المتاجر:
            </h4>
            <StoreGrid
              stores={enabledStores}
              query={query}
              country={country}
              onEmptyQuery={() => onNotify('اكتب اسم المنتج أولًا')}
              onStoreLaunch={onAddHistory}
              compact
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Query Summary + Savings Callout */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex items-center gap-4 rounded-2xl border border-[#dce4f2] bg-white p-4 dark:border-[#1f2e52] dark:bg-[#101930] lg:col-span-7">
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="الصورة المبحوث بها"
              className="h-20 w-20 shrink-0 rounded-xl object-cover border border-[#dce4f2] dark:border-[#1f2e52]"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#eaf0fa] text-[#0a4fd6] dark:bg-[#182545] dark:text-blue-400">
              <ShoppingBag className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-bold text-[#0b1530] dark:text-[#ecf2ff] truncate">
              {meta?.identifiedName || query || 'نتائج المطابقة'}
            </h2>
            <p className="mt-1 text-xs text-[#556485] dark:text-[#8fa3c9]">
              <span className="tabular-nums">{products.length}</span> عرض
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{uniqueStores.length}</span> متاجر
              {meta?.brand && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{meta.brand}</span>
                </>
              )}
              {meta?.category && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{meta.category}</span>
                </>
              )}
            </p>
            {meta?.features && meta.features.length > 0 && (
              <p className="mt-1.5 text-xs text-[#556485] dark:text-[#8fa3c9]">
                {meta.features.join(' · ')}
              </p>
            )}
          </div>
        </div>

        {cheapest ? (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/35 lg:col-span-5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                أقل سعر مكتشف · {cheapest.store}
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-emerald-900 tabular-nums dark:text-emerald-200">
                {formatMoney(cheapest.price, cheapest.currency)}
              </p>
              {savingsPct > 0 && (
                <p className="mt-0.5 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                  توفّر حتى {savingsPct}% عن أعلى سعر
                </p>
              )}
            </div>
            {safeExternalUrl(cheapest.url) && (
              <a
                href={safeExternalUrl(cheapest.url)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap dark:bg-emerald-600 dark:hover:bg-emerald-500"
              >
                <span>افتح الأرخص</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        ) : (
          <div className="flex items-center rounded-2xl border border-[#dce4f2] bg-white p-4 text-sm text-[#556485] dark:border-[#1f2e52] dark:bg-[#101930] dark:text-[#8fa3c9] lg:col-span-5">
            تظهر الأسعار المحدثة مباشرة داخل صفحة كل متجر.
          </div>
        )}
      </div>

      {/* Expandable Direct Store Links */}
      {query && (
        <div className="rounded-2xl border border-[#dce4f2] bg-white dark:border-[#1f2e52] dark:bg-[#101930]">
          <button
            type="button"
            onClick={() => setShowStoreDrawer((v) => !v)}
            className="flex min-h-[50px] w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[#0b1530] dark:text-[#ecf2ff] cursor-pointer"
          >
            <span>افتح «{query}» مباشرة في متاجر أخرى</span>
            <ChevronDown
              className={`h-4 w-4 text-[#556485] transition-transform duration-150 ${
                showStoreDrawer ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
          {showStoreDrawer && (
            <div className="border-t border-[#dce4f2] p-4 dark:border-[#1f2e52]">
              <StoreGrid
                stores={enabledStores}
                query={query}
                country={country}
                onEmptyQuery={() => onNotify('اكتب اسم المنتج أولًا')}
                onStoreLaunch={onAddHistory}
                compact
              />
            </div>
          )}
        </div>
      )}

      {/* Filter & Sort Controls */}
      <div className="space-y-3 rounded-2xl border border-[#dce4f2] bg-white p-4 dark:border-[#1f2e52] dark:bg-[#101930]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-[#f4f7fc] p-1 dark:bg-[#080e1e]" role="tablist" aria-label="تصفية التطابق">
            {(
              [
                ['all', 'الكل'],
                ['exact', 'مطابق'],
                ['similar', 'مشابه'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                onClick={() => setTab(value)}
                className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === value
                    ? 'bg-white text-[#0a4fd6] shadow-xs dark:bg-[#182545] dark:text-blue-400'
                    : 'text-[#556485] hover:text-[#0b1530] dark:text-[#8fa3c9] dark:hover:text-[#ecf2ff]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSort((s) => (s === 'price' ? 'match' : 'price'))}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#dce4f2] bg-white px-3.5 text-xs font-semibold text-[#0b1530] transition-colors hover:border-[#0a4fd6] dark:border-[#1f2e52] dark:bg-[#182545] dark:text-[#ecf2ff] whitespace-nowrap cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-[#0a4fd6] dark:text-blue-400" aria-hidden="true" />
              <span>{sort === 'price' ? 'الأرخص أولًا' : 'الأقرب أولًا'}</span>
            </button>

            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="أقل سعر"
              aria-label="أقل سعر"
              className="min-h-[40px] w-24 rounded-xl border border-[#dce4f2] bg-[#f4f7fc] px-3 text-xs text-[#0b1530] tabular-nums placeholder:text-[#7c8baa] focus:border-[#0a4fd6] focus:bg-white focus:outline-none dark:border-[#1f2e52] dark:bg-[#080e1e] dark:text-[#ecf2ff]"
            />
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="أعلى سعر"
              aria-label="أعلى سعر"
              className="min-h-[40px] w-24 rounded-xl border border-[#dce4f2] bg-[#f4f7fc] px-3 text-xs text-[#0b1530] tabular-nums placeholder:text-[#7c8baa] focus:border-[#0a4fd6] focus:bg-white focus:outline-none dark:border-[#1f2e52] dark:bg-[#080e1e] dark:text-[#ecf2ff]"
            />
          </div>
        </div>

        {uniqueStores.length > 1 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto pt-1">
            <button
              type="button"
              onClick={() => setSelectedStore('')}
              className={`min-h-[34px] shrink-0 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedStore === ''
                  ? 'bg-[#0a4fd6] text-white dark:bg-blue-500'
                  : 'bg-[#f4f7fc] text-[#556485] hover:text-[#0b1530] dark:bg-[#080e1e] dark:text-[#8fa3c9]'
              }`}
            >
              كل المتاجر
            </button>
            {uniqueStores.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSelectedStore(st)}
                className={`min-h-[34px] shrink-0 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedStore === st
                    ? 'bg-[#0a4fd6] text-white dark:bg-blue-500'
                    : 'bg-[#f4f7fc] text-[#556485] hover:text-[#0b1530] dark:bg-[#080e1e] dark:text-[#8fa3c9]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Grid */}
      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => {
            const isFav = favorites.some((f) => f.url === product.url);
            const isCheapest = cheapest && product.id === cheapest.id;
            const validHref = safeExternalUrl(product.url);

            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#dce4f2] bg-white transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:border-[#1f2e52] dark:bg-[#101930]"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f4f7fc] dark:bg-[#0d162a]">
                  <ProductThumb product={product} />
                  <button
                    type="button"
                    onClick={() => onToggleFav(product)}
                    aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className={`absolute end-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-white/60 bg-white/90 shadow-sm backdrop-blur-xs transition-colors dark:border-[#1f2e52] dark:bg-[#101930]/90 cursor-pointer ${
                      isFav ? 'text-rose-500' : 'text-[#556485] hover:text-rose-500 dark:text-[#cbd5e1]'
                    }`}
                  >
                    <Heart className="h-4.5 w-4.5" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs text-[#556485] dark:text-[#8fa3c9]">
                    <span className="truncate font-semibold text-[#0b1530] dark:text-[#ecf2ff]">
                      {product.store}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={product.match === 'exact' ? 'font-medium text-emerald-700 dark:text-emerald-400' : ''}>
                      {product.match === 'exact' ? 'مطابق' : 'مشابه'}
                    </span>
                    {isCheapest && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-[#0a4fd6] dark:text-blue-400">الأرخص</span>
                      </>
                    )}
                  </div>

                  <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-[#0b1530] dark:text-[#ecf2ff]">
                    {product.title}
                  </h3>

                  {product.note && (
                    <p className="mt-1 truncate text-xs text-[#556485] dark:text-[#8fa3c9]">
                      {product.note}
                    </p>
                  )}

                  <div className="mt-auto pt-4">
                    <div className="mb-3 font-display text-xl font-extrabold text-[#0a4fd6] tabular-nums dark:text-blue-400">
                      {product.price > 0
                        ? formatMoney(product.price, product.currency)
                        : 'السعر في المتجر'}
                    </div>

                    <div className="flex gap-2">
                      {validHref && (
                        <a
                          href={validHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0a4fd6] px-3 text-xs font-bold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400"
                        >
                          <span>افتح المتجر</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onShare(product)}
                        aria-label="مشاركة المنتج"
                        className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#dce4f2] bg-white text-[#556485] transition-colors hover:border-[#0a4fd6] hover:text-[#0a4fd6] dark:border-[#1f2e52] dark:bg-[#182545] dark:text-[#cbd5e1] cursor-pointer"
                      >
                        <Share2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#dce4f2] bg-white p-10 text-center dark:border-[#1f2e52] dark:bg-[#101930]">
          <p className="text-sm font-medium text-[#0b1530] dark:text-[#ecf2ff]">
            لا توجد نتائج مطابقة لهذا الفلتر.
          </p>
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setSelectedStore('');
              setMinPrice('');
              setMaxPrice('');
            }}
            className="mt-4 min-h-[40px] rounded-xl bg-[#eaf0fa] px-4 text-xs font-semibold text-[#0a4fd6] transition-colors hover:bg-[#dce4f2] dark:bg-[#182545] dark:text-blue-400 cursor-pointer"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      )}

      {/* Grounded Sources Strip */}
      {sources.length > 0 && (
        <section className="rounded-2xl border border-[#dce4f2] bg-white p-4 dark:border-[#1f2e52] dark:bg-[#101930]">
          <h4 className="mb-2 text-xs font-semibold text-[#556485] dark:text-[#8fa3c9]">
            مصادر البحث الموثقة
          </h4>
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
            {sources.map((src) => {
              const safe = safeExternalUrl(src.url);
              if (!safe) return null;
              let label = src.title;
              if (!label) {
                try {
                  label = new URL(safe).hostname.replace(/^www\./, '');
                } catch {
                  label = 'رابط المتجر';
                }
              }
              return (
                <a
                  key={safe}
                  href={safe}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0a4fd6] hover:underline dark:text-blue-400"
                >
                  <span className="max-w-[200px] truncate">{label}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
