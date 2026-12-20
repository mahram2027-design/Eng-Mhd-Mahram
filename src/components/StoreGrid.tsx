import { buildStoreSearchUrl } from '../data/stores';
import type { CountryCode, StoreDef } from '../types';

interface StoreGridProps {
  stores: StoreDef[];
  query: string;
  country: CountryCode;
  onEmptyQuery: () => void;
  onStoreLaunch?: (query: string) => void;
  compact?: boolean;
}

export function StoreGrid({
  stores,
  query,
  country,
  onEmptyQuery,
  onStoreLaunch,
  compact = false,
}: StoreGridProps) {
  const trimmed = query.trim();

  return (
    <div
      className={`grid gap-2.5 ${
        compact
          ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-7'
          : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7'
      }`}
    >
      {stores.map((store) => {
        const inner = (
          <>
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-base font-bold shadow-xs transition-transform duration-150 group-hover:scale-105"
              style={{ backgroundColor: store.bg, color: store.fg }}
              aria-hidden="true"
            >
              {store.letter}
            </span>
            <span className="max-w-full truncate text-xs font-semibold text-[#0b1530] dark:text-[#ecf2ff]">
              {store.shortName}
            </span>
          </>
        );

        const baseClass =
          'group flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border border-[#dce4f2] bg-white px-2 py-3 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-[#0a4fd6]/40 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a4fd6] dark:border-[#1f2e52] dark:bg-[#101930] dark:hover:border-blue-400/50 cursor-pointer';

        if (trimmed) {
          const href = buildStoreSearchUrl(store, trimmed, country);
          return (
            <a
              key={store.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onStoreLaunch?.(trimmed)}
              className={baseClass}
              title={`ابحث عن ${trimmed} في ${store.name}`}
            >
              {inner}
            </a>
          );
        }

        return (
          <button
            key={store.id}
            type="button"
            onClick={onEmptyQuery}
            className={baseClass}
            title={`اكتب اسم منتج للبحث في ${store.name}`}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
