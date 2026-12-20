import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Heart,
  Home,
  Moon,
  Settings,
  Sun,
  WifiOff,
} from 'lucide-react';
import {
  DEFAULT_STORE_IDS,
  STORES,
  formatMoney,
} from './data/stores';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { readStorage, shrinkImage, writeStorage } from './utils/storage';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { FavoritesView } from './components/FavoritesView';
import { HomeView } from './components/HomeView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResultsView } from './components/ResultsView';
import { SettingsView } from './components/SettingsView';
import type {
  AppSettings,
  FavoriteItem,
  GroundedSource,
  PriceAlert,
  ProductItem,
  SearchMeta,
  SearchResponse,
  ViewId,
} from './types';

interface SearchRequest {
  query?: string;
  image?: string;
  barcode?: string;
}

interface LastResultsCache {
  query: string;
  products: ProductItem[];
  sources: GroundedSource[];
  meta?: SearchMeta;
}

const DEFAULT_SETTINGS: AppSettings = {
  country: 'sa',
  theme: 'auto',
  stores: DEFAULT_STORE_IDS,
};

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEvent {
  results: { 0: SpeechRecognitionResult };
}
interface SpeechRecognitionInstance {
  lang: string;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

export default function App() {
  const isOnline = useOnlineStatus();

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = readStorage<Partial<AppSettings>>('matabiq_settings', {});
    return {
      country: saved.country || DEFAULT_SETTINGS.country,
      theme: saved.theme || DEFAULT_SETTINGS.theme,
      stores:
        Array.isArray(saved.stores) && saved.stores.length > 0
          ? saved.stores
          : DEFAULT_STORE_IDS,
    };
  });

  const [favorites, setFavorites] = useState<FavoriteItem[]>(() =>
    readStorage<FavoriteItem[]>('matabiq_favs', [])
  );
  const [alerts, setAlerts] = useState<PriceAlert[]>(() =>
    readStorage<PriceAlert[]>('matabiq_alerts', [])
  );
  const [history, setHistory] = useState<string[]>(() =>
    readStorage<string[]>('matabiq_hist', [])
  );
  const [lastResults, setLastResults] = useState<LastResultsCache | null>(() =>
    readStorage<LastResultsCache | null>('matabiq_lastres', null)
  );

  const [view, setView] = useState<ViewId>('home');
  const [prevView, setPrevView] = useState<ViewId>('home');
  const [query, setQuery] = useState('');

  // Current search results state
  const [activeRequest, setActiveRequest] = useState<SearchRequest | null>(null);
  const [resQuery, setResQuery] = useState('');
  const [resImage, setResImage] = useState('');
  const [resProducts, setResProducts] = useState<ProductItem[]>([]);
  const [resSources, setResSources] = useState<GroundedSource[]>([]);
  const [resMeta, setResMeta] = useState<SearchMeta | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [checkingPrices, setCheckingPrices] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState(true);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  // Dismiss splash gently
  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 650);
    return () => window.clearTimeout(t);
  }, []);

  const [isDarkUi, setIsDarkUi] = useState(false);

  // Sync theme class on <html>
  const applyDarkClass = useCallback((mode: AppSettings['theme']) => {
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isDark = mode === 'dark' || (mode === 'auto' && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
    setIsDarkUi(isDark);
  }, []);

  useEffect(() => {
    applyDarkClass(settings.theme);
    writeStorage('matabiq_settings', settings);
    if (settings.theme !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyDarkClass('auto');
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, [settings, applyDarkClass]);

  useEffect(() => {
    writeStorage('matabiq_favs', favorites);
  }, [favorites]);

  useEffect(() => {
    writeStorage('matabiq_alerts', alerts);
  }, [alerts]);

  useEffect(() => {
    writeStorage('matabiq_hist', history);
  }, [history]);

  useEffect(() => {
    if (lastResults) writeStorage('matabiq_lastres', lastResults);
  }, [lastResults]);

  const enabledStores = useMemo(
    () => STORES.filter((s) => settings.stores.includes(s.id)),
    [settings.stores]
  );

  const addHistory = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setHistory((prev) => [clean, ...prev.filter((x) => x !== clean)].slice(0, 8));
  }, []);

  const navigate = useCallback(
    (next: ViewId) => {
      if (next === 'results' && view !== 'results') {
        setPrevView(view);
      }
      setView(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [view]
  );

  const executeSearch = useCallback(
    async (req: SearchRequest) => {
      setActiveRequest(req);
      setResQuery(req.query || req.barcode || '');
      setResImage(req.image || '');
      setResProducts([]);
      setResSources([]);
      setResMeta(undefined);
      setError(null);
      setLoading(true);
      navigate('results');

      if (!navigator.onLine) {
        setLoading(false);
        setError('أنت غير متصل بالإنترنت حاليًا. يمكنك تصفح المفضلة أو آخر نتائج محفوظة.');
        return;
      }

      try {
        const res = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            query: req.query,
            image: req.image,
            barcode: req.barcode,
            country: settings.country,
            stores: settings.stores,
          }),
        });

        const payload = (await res.json().catch(() => ({}))) as Partial<SearchResponse> & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(payload.error || 'تعذّر جلب النتائج حاليًا. حاول مرة أخرى.');
        }

        const items = Array.isArray(payload.products) ? payload.products : [];
        const sources = Array.isArray(payload.sources) ? payload.sources : [];
        const finalQuery = payload.query || req.query || req.barcode || 'نتائج البحث';

        setResQuery(finalQuery);
        setResProducts(items);
        setResSources(sources);
        setResMeta(payload.meta);

        if (finalQuery) addHistory(finalQuery);

        setLastResults({
          query: finalQuery,
          products: items.slice(0, 20),
          sources: sources.slice(0, 12),
          meta: payload.meta,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'تعذّر جلب النتائج حاليًا. يرجى المحاولة مجددًا.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [addHistory, navigate, settings.country, settings.stores]
  );

  const handleImageFile = useCallback(
    async (file: File) => {
      try {
        const compressed = await shrinkImage(file, 1024, 0.82);
        await executeSearch({ image: compressed });
      } catch {
        showToast('تعذّر قراءة الصورة المختارة. جرّب صورة أخرى.');
      }
    },
    [executeSearch, showToast]
  );

  const handleVoiceSearch = useCallback(() => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('البحث الصوتي غير مدعوم في هذا المتصفح');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'ar-SA';
      setIsListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim() || '';
        setIsListening(false);
        if (transcript) {
          setQuery(transcript);
          void executeSearch({ query: transcript });
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        showToast('تعذّر التعرف على الصوت. حاول مرة أخرى.');
      };
      rec.onend = () => setIsListening(false);
      rec.start();
    } catch {
      setIsListening(false);
      showToast('تعذّر تشغيل البحث الصوتي');
    }
  }, [executeSearch, showToast]);

  const handleToggleFav = useCallback(
    (product: ProductItem) => {
      setFavorites((prev) => {
        const exists = prev.some((f) => f.url === product.url);
        if (exists) {
          showToast('تمت إزالة المنتج من المفضلة');
          return prev.filter((f) => f.url !== product.url);
        }
        showToast('تم حفظ المنتج في المفضلة');
        const nextItem: FavoriteItem = {
          id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: product.title,
          price: product.price,
          start: product.price,
          currency: product.currency,
          store: product.store,
          url: product.url,
          image: product.image && product.image.startsWith('https://') ? product.image : undefined,
          track: false,
          target: 0,
          hist: product.price > 0 ? [{ t: Date.now(), p: product.price }] : [],
        };
        return [nextItem, ...prev];
      });
    },
    [showToast]
  );

  const handleShare = useCallback(
    async (product: ProductItem) => {
      const priceText = product.price > 0 ? formatMoney(product.price, product.currency) : '';
      const text = `${product.title}${priceText ? ` — ${priceText}` : ''} في ${product.store}`;
      try {
        if (navigator.share) {
          await navigator.share({ title: 'مطابق', text, url: product.url });
        } else {
          await navigator.clipboard.writeText(`${text}\n${product.url}`);
          showToast('تم نسخ رابط المنتج للمشاركة');
        }
      } catch {
        // User cancelled share sheet
      }
    },
    [showToast]
  );

  const handleCheckPrices = useCallback(async () => {
    const tracked = favorites.filter((f) => f.track && f.price > 0);
    if (tracked.length === 0 || !navigator.onLine) {
      if (!navigator.onLine) showToast('أنت غير متصل بالإنترنت حاليًا');
      return;
    }

    setCheckingPrices(true);
    let droppedCount = 0;

    const updatedFavs = [...favorites];
    const newAlerts: PriceAlert[] = [];

    for (const item of tracked) {
      try {
        const res = await fetch('/api/check-price', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: item.title, country: settings.country }),
        });
        if (!res.ok) continue;
        const data = (await res.json()) as { best?: ProductItem | null };
        const best = data.best;
        if (!best || best.price <= 0) continue;

        const idx = updatedFavs.findIndex((f) => f.id === item.id);
        if (idx === -1) continue;

        const current = updatedFavs[idx];
        const nextHist = [...(current.hist || []), { t: Date.now(), p: best.price }].slice(-30);
        const hitTarget = current.target > 0 && best.price <= current.target && !current.hit;
        const isLower = best.price < current.price * 0.98;

        if (isLower || hitTarget) {
          droppedCount += 1;
          newAlerts.push({
            id: `al-${Date.now()}-${idx}`,
            title: current.title,
            oldPrice: current.price,
            newPrice: best.price,
            currency: best.currency || current.currency,
            store: best.store,
            url: best.url,
            at: Date.now(),
          });
          updatedFavs[idx] = {
            ...current,
            price: best.price,
            store: best.store,
            url: best.url,
            hit: hitTarget ? true : current.hit,
            hist: nextHist,
          };
        } else {
          updatedFavs[idx] = {
            ...current,
            hist: nextHist,
          };
        }
      } catch {
        // Ignore single item check error
      }
    }

    setFavorites(updatedFavs);
    if (newAlerts.length > 0) {
      setAlerts((prev) => [...newAlerts, ...prev].slice(0, 20));
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('مطابق — انخفاض سعر', {
            body: `انخفض سعر ${newAlerts[0].title} إلى ${formatMoney(
              newAlerts[0].newPrice,
              newAlerts[0].currency
            )}`,
          });
        }
      } catch {
        // Ignore notification errors in sandboxed iframes
      }
    }

    setCheckingPrices(false);
    showToast(
      droppedCount > 0
        ? `تم العثور على ${droppedCount} تنبيه انخفاض سعر`
        : 'تم فحص الأسعار — لم يُرصد انخفاض جديد'
    );
  }, [favorites, settings.country, showToast]);

  const handleToggleTrack = useCallback((id: string, track: boolean) => {
    setFavorites((prev) => prev.map((f) => (f.id === id ? { ...f, track } : f)));
    if (track && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  }, []);

  const handleUpdateTarget = useCallback((id: string, target: number) => {
    setFavorites((prev) =>
      prev.map((f) => (f.id === id ? { ...f, target, hit: false } : f))
    );
  }, []);

  const handleClearAll = useCallback(() => {
    setFavorites([]);
    setAlerts([]);
    setHistory([]);
    setLastResults(null);
    window.localStorage.removeItem('matabiq_lastres');
    showToast('تم مسح جميع البيانات المحفوظة');
  }, [showToast]);

  const toggleQuickTheme = () => {
    const isDarkNow = document.documentElement.classList.contains('dark');
    setSettings((s) => ({ ...s, theme: isDarkNow ? 'light' : 'dark' }));
  };

  const navItems: Array<{ id: ViewId; label: string; Icon: typeof Home; badge?: number }> = [
    { id: 'home', label: 'الرئيسية', Icon: Home },
    { id: 'favs', label: 'المفضلة', Icon: Heart, badge: alerts.length },
    { id: 'settings', label: 'الإعدادات', Icon: Settings },
  ];

  return (
    <div className="min-h-dvh bg-[#f4f7fc] text-[#0b1530] transition-colors dark:bg-[#080e1e] dark:text-[#ecf2ff]">
      {/* Subtle Brand Splash using user's exact icon */}
      {showSplash && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-gradient-to-bl from-[#1e95ff] via-[#0a4fd6] to-[#04288a] text-white transition-opacity duration-300"
          aria-hidden="true"
        >
          <img
            src="/brand-icon.png"
            alt=""
            className="h-28 w-28 rounded-3xl shadow-2xl"
          />
          <p className="font-display text-3xl font-extrabold tracking-tight">مطابق</p>
          <p className="text-sm text-blue-100">صوّر، طابق، وفّر</p>
        </div>
      )}

      {/* Clean Single-Row Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-[#dce4f2]/90 bg-white/90 backdrop-blur-md dark:border-[#1f2e52] dark:bg-[#0d152a]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          {/* Zone 1: Brand mark (single-line wordmark + user's icon) */}
          <div className="flex items-center gap-2.5 shrink-0">
            {view === 'results' && (
              <button
                type="button"
                onClick={() => navigate(prevView)}
                aria-label="رجوع"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#0b1530] transition-colors hover:bg-[#eaf0fa] dark:text-[#ecf2ff] dark:hover:bg-[#182545] cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <img
                src="/brand-icon.png"
                alt="شعار مطابق"
                className="h-9 w-9 rounded-xl shadow-xs"
              />
              <span className="font-display text-xl font-extrabold tracking-tight text-[#0b1530] dark:text-[#ecf2ff]">
                مطابق
              </span>
            </button>
          </div>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden items-center gap-7 md:flex" aria-label="التنقل الرئيسي">
            {navItems.map(({ id, label, badge }) => {
              const active = view === id || (view === 'results' && id === prevView);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`relative inline-flex items-center gap-1.5 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#0a4fd6] dark:text-blue-400'
                      : 'text-[#556485] hover:text-[#0b1530] dark:text-[#8fa3c9] dark:hover:text-[#ecf2ff]'
                  }`}
                >
                  <span>{label}</span>
                  {badge && badge > 0 ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-0.5 bg-[#0a4fd6] dark:bg-blue-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme + Install */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleQuickTheme}
              aria-label={isDarkUi ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[#556485] transition-colors hover:bg-[#eaf0fa] hover:text-[#0b1530] dark:text-[#8fa3c9] dark:hover:bg-[#182545] dark:hover:text-[#ecf2ff] cursor-pointer"
            >
              {isDarkUi ? (
                <Sun className="h-4.5 w-4.5" aria-hidden="true" />
              ) : (
                <Moon className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
            <div className="hidden sm:block">
              <PWAInstallButton variant="header" />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5 sm:px-6 md:pb-12 md:pt-7">
        {!isOnline && (
          <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>أنت غير متصل بالإنترنت — يمكنك استعراض المفضلة وآخر نتائج محفوظة.</span>
          </div>
        )}

        {view === 'home' && (
          <HomeView
            query={query}
            onQueryChange={setQuery}
            onSubmitSearch={(q) => void executeSearch({ query: q })}
            onPickCamera={() => cameraInputRef.current?.click()}
            onPickGallery={() => galleryInputRef.current?.click()}
            onOpenBarcode={() => setScannerOpen(true)}
            onVoiceSearch={handleVoiceSearch}
            isListening={isListening}
            onDropImage={(file) => void handleImageFile(file)}
            enabledStores={enabledStores}
            country={settings.country}
            history={history}
            onAddHistory={addHistory}
            lastResultsTitle={lastResults?.query || null}
            lastResultsCount={lastResults?.products.length || 0}
            onReopenLastResults={() => {
              if (!lastResults) return;
              setResQuery(lastResults.query);
              setResImage('');
              setResProducts(lastResults.products);
              setResSources(lastResults.sources);
              setResMeta(lastResults.meta);
              setError(null);
              setLoading(false);
              navigate('results');
            }}
            onNotify={showToast}
          />
        )}

        {view === 'results' && (
          <ResultsView
            query={resQuery}
            imagePreview={resImage}
            loading={loading}
            error={error}
            products={resProducts}
            sources={resSources}
            meta={resMeta}
            country={settings.country}
            enabledStores={enabledStores}
            favorites={favorites}
            onRetry={() => {
              if (activeRequest) void executeSearch(activeRequest);
            }}
            onToggleFav={handleToggleFav}
            onShare={(p) => void handleShare(p)}
            onAddHistory={addHistory}
            onNotify={showToast}
            onBackHome={() => navigate('home')}
          />
        )}

        {view === 'favs' && (
          <FavoritesView
            favorites={favorites}
            alerts={alerts}
            checkingPrices={checkingPrices}
            onCheckPrices={() => void handleCheckPrices()}
            onDismissAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
            onRemoveFav={(id) => setFavorites((prev) => prev.filter((f) => f.id !== id))}
            onToggleTrack={handleToggleTrack}
            onUpdateTarget={handleUpdateTarget}
            onGoHome={() => navigate('home')}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdate={setSettings}
            onClearAll={handleClearAll}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (within 15% sticky height cap) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#dce4f2] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-[#1f2e52] dark:bg-[#0d152a]/95 md:hidden"
        aria-label="شريط التنقل السفلي"
      >
        <div className="grid h-15 grid-cols-3">
          {navItems.map(({ id, label, Icon, badge }) => {
            const active = view === id || (view === 'results' && id === prevView);
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate(id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0a4fd6] dark:text-blue-400'
                    : 'text-[#556485] dark:text-[#8fa3c9]'
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
                  {badge && badge > 0 ? (
                    <span className="absolute -end-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Hidden File Inputs for Camera & Gallery */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void handleImageFile(file);
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void handleImageFile(file);
        }}
      />

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => {
          setQuery(code);
          void executeSearch({ barcode: code, query: code });
        }}
      />

      {/* Toast Notification (replaces alert) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-sm rounded-2xl bg-[#0b1530] px-4 py-3 text-center text-xs font-semibold text-white shadow-xl dark:bg-white dark:text-[#0b1530] md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
