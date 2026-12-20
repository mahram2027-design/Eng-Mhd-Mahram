import {
  Bell,
  ExternalLink,
  Heart,
  RefreshCw,
  ShoppingBag,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  findStoreByNameOrUrl,
  formatMoney,
  safeExternalUrl,
} from '../data/stores';
import type { FavoriteItem, PriceAlert, PricePoint } from '../types';

interface FavoritesViewProps {
  favorites: FavoriteItem[];
  alerts: PriceAlert[];
  checkingPrices: boolean;
  onCheckPrices: () => void;
  onDismissAlert: (id: string) => void;
  onRemoveFav: (id: string) => void;
  onToggleTrack: (id: string, track: boolean) => void;
  onUpdateTarget: (id: string, target: number) => void;
  onGoHome: () => void;
}

function PriceSparkline({ points }: { points: PricePoint[] }) {
  if (!points || points.length < 2) return null;
  const values = points.map((p) => p.p);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coords = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 26 - ((v - min) / range) * 20;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox="0 0 100 30"
      className="mt-2 h-8 w-full text-[#0a4fd6] dark:text-blue-400"
      preserveAspectRatio="none"
      aria-label="تاريخ السعر"
    >
      <polyline
        points={coords}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FavoritesView({
  favorites,
  alerts,
  checkingPrices,
  onCheckPrices,
  onDismissAlert,
  onRemoveFav,
  onToggleTrack,
  onUpdateTarget,
  onGoHome,
}: FavoritesViewProps) {
  const hasTracked = favorites.some((f) => f.track && f.price > 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0b1530] dark:text-[#ecf2ff]">
            المفضلة والتنبيهات
          </h2>
          <p className="mt-0.5 text-xs text-[#556485] dark:text-[#8fa3c9]">
            <span className="tabular-nums">{favorites.length}</span> منتج محفوظ
            {alerts.length > 0 && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                  {alerts.length} تنبيه انخفاض
                </span>
              </>
            )}
          </p>
        </div>

        {hasTracked && (
          <button
            type="button"
            disabled={checkingPrices}
            onClick={onCheckPrices}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0a4fd6] px-4 text-xs font-bold text-white transition-colors hover:bg-[#083fb0] disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingPrices ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{checkingPrices ? 'جارٍ الفحص...' : 'فحص الأسعار الآن'}</span>
          </button>
        )}
      </div>

      {/* Price Drop Alerts */}
      {alerts.length > 0 && (
        <section className="space-y-2.5" aria-label="تنبيهات انخفاض الأسعار">
          {alerts.map((alert) => {
            const href = safeExternalUrl(alert.url);
            return (
              <div
                key={alert.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/35"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                    <TrendingDown className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                      انخفض سعر {alert.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#475569] tabular-nums dark:text-[#cbd5e1]">
                      من {formatMoney(alert.oldPrice, alert.currency)} إلى{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {formatMoney(alert.newPrice, alert.currency)}
                      </strong>{' '}
                      في {alert.store}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-[#0a4fd6] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#083fb0]"
                    >
                      <span>افتح</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismissAlert(alert.id)}
                    aria-label="إخفاء التنبيه"
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/70 bg-white/70 text-amber-900 transition-colors hover:bg-white dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Favorites Grid */}
      {favorites.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((item) => {
            const storeDef = findStoreByNameOrUrl(item.store, item.url);
            const href = safeExternalUrl(item.url);
            const dropped = item.start > item.price && item.price > 0;

            return (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-[#dce4f2] bg-white p-4 dark:border-[#1f2e52] dark:bg-[#101930]"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl text-lg font-bold"
                    style={{
                      backgroundColor: storeDef?.bg || '#0a4fd6',
                      color: storeDef?.fg || '#ffffff',
                    }}
                  >
                    {item.image && item.image.startsWith('https://') ? (
                      <img
                        src={item.image}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : storeDef ? (
                      storeDef.letter
                    ) : (
                      <ShoppingBag className="h-6 w-6" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#556485] dark:text-[#8fa3c9]">
                      {item.store}
                    </p>
                    <h3 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-[#0b1530] dark:text-[#ecf2ff]">
                      {item.title}
                    </h3>
                  </div>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-display text-xl font-extrabold text-[#0a4fd6] tabular-nums dark:text-blue-400">
                    {item.price > 0 ? formatMoney(item.price, item.currency) : '—'}
                  </span>
                  {dropped && (
                    <span className="text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                      وفّرت {formatMoney(item.start - item.price, item.currency)}
                    </span>
                  )}
                </div>

                <PriceSparkline points={item.hist} />

                <div className="mt-3 space-y-2 border-t border-[#e5ecf7] pt-3 dark:border-[#1f2e52]">
                  <label className="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[#0b1530] dark:text-[#ecf2ff]">
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5 text-[#556485] dark:text-[#8fa3c9]" aria-hidden="true" />
                      <span>نبّهني إذا نزل السعر</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={item.track}
                      onChange={(e) => onToggleTrack(item.id, e.target.checked)}
                      className="h-4.5 w-4.5 rounded accent-[#0a4fd6] cursor-pointer"
                    />
                  </label>

                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    value={item.target || ''}
                    onChange={(e) => onUpdateTarget(item.id, Number(e.target.value) || 0)}
                    placeholder="السعر المستهدف (اختياري)"
                    aria-label="السعر المستهدف"
                    className="min-h-[40px] w-full rounded-xl border border-[#dce4f2] bg-[#f4f7fc] px-3 text-xs text-[#0b1530] tabular-nums placeholder:text-[#7c8baa] focus:border-[#0a4fd6] focus:bg-white focus:outline-none dark:border-[#1f2e52] dark:bg-[#080e1e] dark:text-[#ecf2ff]"
                  />
                </div>

                <div className="mt-3 flex gap-2">
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0a4fd6] px-3 text-xs font-bold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400"
                    >
                      <span>افتح المتجر</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveFav(item.id)}
                    aria-label="حذف من المفضلة"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#dce4f2] bg-white text-[#556485] transition-colors hover:border-red-300 hover:text-red-600 dark:border-[#1f2e52] dark:bg-[#182545] dark:text-[#cbd5e1] dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-[#dce4f2] bg-white px-6 py-14 text-center dark:border-[#1f2e52] dark:bg-[#101930]">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf0fa] text-[#0a4fd6] dark:bg-[#182545] dark:text-blue-400">
            <Heart className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
            لا توجد منتجات محفوظة بعد
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#556485] dark:text-[#8fa3c9]">
            اضغط على أيقونة القلب في أي منتج لحفظه هنا ومتابعة تغيّر سعره وتفعيل التنبيهات.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-5 min-h-[44px] rounded-xl bg-[#0a4fd6] px-6 text-sm font-bold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400 cursor-pointer"
          >
            ابحث عن منتج الآن
          </button>
        </div>
      )}
    </div>
  );
}
