import { useState, useRef } from 'react';
import {
  Camera,
  ImagePlus,
  ScanBarcode,
  Search,
  Mic,
  History,
  ArrowLeft,
  Store,
} from 'lucide-react';
import { CATEGORIES } from '../data/stores';
import type { CountryCode, StoreDef } from '../types';
import { StoreGrid } from './StoreGrid';

interface HomeViewProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (q: string) => void;
  onPickCamera: () => void;
  onPickGallery: () => void;
  onOpenBarcode: () => void;
  onVoiceSearch: () => void;
  isListening: boolean;
  onDropImage: (file: File) => void;
  enabledStores: StoreDef[];
  country: CountryCode;
  history: string[];
  onAddHistory: (q: string) => void;
  lastResultsTitle: string | null;
  lastResultsCount: number;
  onReopenLastResults: () => void;
  onNotify: (msg: string) => void;
}

export function HomeView({
  query,
  onQueryChange,
  onSubmitSearch,
  onPickCamera,
  onPickGallery,
  onOpenBarcode,
  onVoiceSearch,
  isListening,
  onDropImage,
  enabledStores,
  country,
  history,
  onAddHistory,
  lastResultsTitle,
  lastResultsCount,
  onReopenLastResults,
  onNotify,
}: HomeViewProps) {
  const [dragging, setDragging] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      searchInputRef.current?.focus();
      onNotify('اكتب اسم المنتج أو صوّره للبدء');
      return;
    }
    onSubmitSearch(trimmed);
  };

  const handleEmptyStoreClick = () => {
    searchInputRef.current?.focus();
    onNotify('اكتب اسم المنتج أولًا ثم اختر المتجر');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(true);
  };

  const handleDragLeave = () => setDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropImage(file);
    } else if (file) {
      onNotify('يرجى سحب ملف صورة صالح (JPG أو PNG أو WebP)');
    }
  };

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Hero Section: balanced 2-column split on desktop, crisp stacked flow on mobile */}
      <section className="grid items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-bl from-[#1e8ff5] via-[#0a4fd6] to-[#062b8f] p-6 text-white shadow-lg shadow-[#0a4fd6]/15 sm:p-8 lg:col-span-8">
          <div>
            <p className="mb-3 text-xs font-medium text-blue-100">
              البحث المرئي ومقارنة الأسعار · ١٤ متجرًا عربيًا وعالميًا
            </p>
            <h2
              className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl"
              style={{ textWrap: 'balance' }}
            >
              شفت منتج وعجبك؟
              <br />
              صوّره ونعرض لك الأرخص.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-50/95 sm:text-base">
              ارفع صورة المنتج أو ابحث بالاسم أو الباركود، ليطابقه «مطابق» عبر أمازون ونون وجرير
              وإكسترا وغيرها ويعرض لك أقل سعر متاح الآن.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <form onSubmit={handleFormSubmit} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex flex-1 items-center">
                <Search
                  className="pointer-events-none absolute start-3.5 h-4 w-4 text-[#556485]"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="ابحث باسم المنتج أو الموديل..."
                  aria-label="ابحث باسم المنتج"
                  className="min-h-[48px] w-full rounded-2xl border-0 bg-white ps-10 pe-12 text-sm text-[#0b1530] shadow-sm placeholder:text-[#6b7a99] focus:outline-2 focus:outline-offset-2 focus:outline-white sm:text-base"
                />
                <button
                  type="button"
                  onClick={onVoiceSearch}
                  aria-label={isListening ? 'جارٍ الاستماع' : 'بحث صوتي'}
                  title="بحث صوتي بالعربية"
                  className={`absolute end-1.5 flex h-9 w-9 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-red-500 text-white'
                      : 'text-[#556485] hover:bg-[#eaf0fa] hover:text-[#0a4fd6]'
                  }`}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <button
                type="submit"
                className="min-h-[48px] rounded-2xl bg-[#061d5c] px-6 text-sm font-bold text-white transition-colors hover:bg-[#041442] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                ابحث الآن
              </button>
            </form>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onPickCamera}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-3 text-xs font-bold text-[#073196] transition-colors hover:bg-blue-50 sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>صوّر المنتج</span>
              </button>
              <button
                type="button"
                onClick={onPickGallery}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/15 px-3 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>المعرض</span>
              </button>
              <button
                type="button"
                onClick={onOpenBarcode}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white/15 px-3 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:text-sm whitespace-nowrap cursor-pointer"
              >
                <ScanBarcode className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>باركود</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right/Secondary visual drop-zone card matching hero height */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={onPickGallery}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPickGallery();
            }
          }}
          className={`flex flex-col justify-between rounded-3xl border-2 border-dashed p-6 transition-all duration-150 lg:col-span-4 cursor-pointer ${
            dragging
              ? 'border-[#0a4fd6] bg-[#e8f0ff] dark:border-blue-400 dark:bg-[#16274d]'
              : 'border-[#c8d5ed] bg-white hover:border-[#0a4fd6]/60 dark:border-[#24365f] dark:bg-[#101930] dark:hover:border-blue-400/50'
          }`}
        >
          <div className="flex flex-col items-center py-2 text-center">
            <img
              src="/brand-icon.png"
              alt="شعار مطابق"
              className="mb-4 h-24 w-24 rounded-3xl shadow-md shadow-[#0a4fd6]/20 transition-transform duration-200 hover:scale-105"
            />
            <h3 className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              اسحب صورة المنتج هنا
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#556485] dark:text-[#8fa3c9]">
              أو اضغط للاختيار من جهازك · JPG, PNG, WebP
            </p>
          </div>

          <div className="mt-4 space-y-2 border-t border-[#e5ecf7] pt-4 text-xs dark:border-[#1f2e52]">
            <div className="flex items-center justify-between text-[#334155] dark:text-[#cbd5e1]">
              <span className="font-semibold text-[#0a4fd6] dark:text-blue-400 tabular-nums">01</span>
              <span className="flex-1 px-2.5 font-medium">صوّر أو ارفع صورة</span>
            </div>
            <div className="flex items-center justify-between text-[#334155] dark:text-[#cbd5e1]">
              <span className="font-semibold text-[#0a4fd6] dark:text-blue-400 tabular-nums">02</span>
              <span className="flex-1 px-2.5 font-medium">نطابق المنتج تلقائيًا</span>
            </div>
            <div className="flex items-center justify-between text-[#334155] dark:text-[#cbd5e1]">
              <span className="font-semibold text-[#0a4fd6] dark:text-blue-400 tabular-nums">03</span>
              <span className="flex-1 px-2.5 font-medium">قارن واختر الأرخص</span>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Quick Search */}
      <section aria-labelledby="cats-heading">
        <div className="mb-3 flex items-center justify-between">
          <h3 id="cats-heading" className="font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
            تصفّح حسب الفئة
          </h3>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSubmitSearch(cat)}
              className="min-h-[40px] shrink-0 rounded-xl border border-[#dce4f2] bg-white px-4 text-sm font-medium text-[#0b1530] transition-colors hover:border-[#0a4fd6] hover:text-[#0a4fd6] dark:border-[#1f2e52] dark:bg-[#101930] dark:text-[#ecf2ff] dark:hover:border-blue-400 dark:hover:text-blue-400 whitespace-nowrap cursor-pointer"
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Store Direct Launch Grid */}
      <section aria-labelledby="stores-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-[#0a4fd6] dark:text-blue-400" aria-hidden="true" />
            <h3 id="stores-heading" className="font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              ابحث مباشرة في متجر محدد
            </h3>
          </div>
          <span className="text-xs text-[#556485] dark:text-[#8fa3c9]">
            {query.trim() ? `سيُفتح البحث عن «${query.trim()}»` : 'اكتب اسم المنتج في الأعلى أولًا'}
          </span>
        </div>
        <StoreGrid
          stores={enabledStores}
          query={query}
          country={country}
          onEmptyQuery={handleEmptyStoreClick}
          onStoreLaunch={(q) => onAddHistory(q)}
        />
      </section>

      {/* Recent Searches & Last Saved Results */}
      {(history.length > 0 || lastResultsTitle) && (
        <section className="grid gap-4 md:grid-cols-2" aria-labelledby="hist-heading">
          {history.length > 0 && (
            <div className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930]">
              <div className="mb-3 flex items-center gap-2">
                <History className="h-4 w-4 text-[#556485] dark:text-[#8fa3c9]" aria-hidden="true" />
                <h3 id="hist-heading" className="font-display text-sm font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                  آخر عمليات البحث
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => onSubmitSearch(term)}
                    className="min-h-[38px] rounded-xl bg-[#f4f7fc] px-3.5 text-xs font-medium text-[#0b1530] transition-colors hover:bg-[#e5edfa] hover:text-[#0a4fd6] dark:bg-[#182545] dark:text-[#ecf2ff] dark:hover:bg-[#22345e] cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {lastResultsTitle && lastResultsCount > 0 && (
            <button
              type="button"
              onClick={onReopenLastResults}
              className="group flex flex-col justify-between rounded-2xl border border-[#dce4f2] bg-white p-5 text-start transition-all hover:border-[#0a4fd6]/50 hover:shadow-sm dark:border-[#1f2e52] dark:bg-[#101930] dark:hover:border-blue-400/50 cursor-pointer"
            >
              <div>
                <p className="text-xs font-medium text-[#556485] dark:text-[#8fa3c9]">
                  استعراض آخر مقارنة محفوظة
                </p>
                <p className="mt-1 font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                  {lastResultsTitle}
                </p>
                <p className="mt-1 text-xs text-[#556485] tabular-nums dark:text-[#8fa3c9]">
                  {lastResultsCount} منتجات محفوظة للاستعراض بدون اتصال
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0a4fd6] dark:text-blue-400">
                <span>افتح النتائج</span>
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
              </span>
            </button>
          )}
        </section>
      )}
    </div>
  );
}
