import { useState } from 'react';
import { Globe, Monitor, Moon, Sun, Trash2, Store } from 'lucide-react';
import { COUNTRIES, DEFAULT_STORE_IDS, STORES } from '../data/stores';
import type { AppSettings, CountryCode, ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdate: (next: AppSettings) => void;
  onClearAll: () => void;
}

export function SettingsView({ settings, onUpdate, onClearAll }: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const toggleStore = (id: string) => {
    const exists = settings.stores.includes(id);
    const nextStores = exists
      ? settings.stores.filter((s) => s !== id)
      : [...settings.stores, id];
    onUpdate({
      ...settings,
      stores: nextStores.length > 0 ? nextStores : [id],
    });
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#0b1530] dark:text-[#ecf2ff]">
          الإعدادات
        </h2>
        <p className="mt-0.5 text-xs text-[#556485] dark:text-[#8fa3c9]">
          خصّص الدولة والمظهر والمتاجر التي تفضّل البحث فيها.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          {/* Country & Currency */}
          <section className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930]">
            <div className="mb-3 flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#0a4fd6] dark:text-blue-400" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                الدولة والعملة
              </h3>
            </div>
            <label htmlFor="country-select" className="sr-only">
              اختر الدولة
            </label>
            <select
              id="country-select"
              value={settings.country}
              onChange={(e) => onUpdate({ ...settings, country: e.target.value as CountryCode })}
              className="min-h-[46px] w-full rounded-xl border border-[#dce4f2] bg-[#f4f7fc] px-3.5 text-sm font-medium text-[#0b1530] focus:border-[#0a4fd6] focus:bg-white focus:outline-none dark:border-[#1f2e52] dark:bg-[#080e1e] dark:text-[#ecf2ff]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.symbol})
                </option>
              ))}
            </select>
          </section>

          {/* Theme */}
          <section className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930]">
            <h3 className="mb-3 font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              المظهر
            </h3>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#f4f7fc] p-1 dark:bg-[#080e1e]">
              {(
                [
                  { id: 'auto', label: 'تلقائي', Icon: Monitor },
                  { id: 'light', label: 'فاتح', Icon: Sun },
                  { id: 'dark', label: 'داكن', Icon: Moon },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdate({ ...settings, theme: id as ThemeMode })}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-white text-[#0a4fd6] shadow-xs dark:bg-[#182545] dark:text-blue-400'
                        : 'text-[#556485] hover:text-[#0b1530] dark:text-[#8fa3c9]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* About & Install */}
          <section className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930]">
            <div className="flex items-center gap-3.5">
              <img
                src="/brand-icon.png"
                alt="أيقونة مطابق"
                className="h-14 w-14 rounded-2xl shadow-sm"
              />
              <div>
                <h3 className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                  مطابق
                </h3>
                <p className="text-xs leading-relaxed text-[#556485] dark:text-[#8fa3c9]">
                  صوّر أي منتج واعثر على مثله وأرخص سعر له عبر أشهر المتاجر.
                </p>
              </div>
            </div>
            <div className="mt-4 empty:hidden">
              <PWAInstallButton variant="card" />
            </div>
          </section>

          {/* Clear Data */}
          <section className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930]">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/70 px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>مسح السجل والمفضلة</span>
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-[#0b1530] dark:text-[#ecf2ff]">
                  هل أنت متأكد من مسح جميع البيانات المحفوظة على هذا الجهاز؟
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="min-h-[42px] flex-1 rounded-xl bg-red-600 px-4 text-xs font-bold text-white transition-colors hover:bg-red-700 cursor-pointer"
                  >
                    نعم، امسح الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[42px] flex-1 rounded-xl border border-[#dce4f2] bg-white px-4 text-xs font-semibold text-[#0b1530] dark:border-[#1f2e52] dark:bg-[#182545] dark:text-[#ecf2ff] cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Store Selection */}
        <section className="rounded-2xl border border-[#dce4f2] bg-white p-5 dark:border-[#1f2e52] dark:bg-[#101930] lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-[#0a4fd6] dark:text-blue-400" aria-hidden="true" />
              <h3 className="font-display text-base font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                المتاجر المعروضة ({settings.stores.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onUpdate({ ...settings, stores: [...DEFAULT_STORE_IDS] })}
              className="text-xs font-semibold text-[#0a4fd6] hover:underline dark:text-blue-400 cursor-pointer"
            >
              تحديد الكل
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {STORES.map((store) => {
              const checked = settings.stores.includes(store.id);
              return (
                <label
                  key={store.id}
                  className={`flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    checked
                      ? 'border-[#0a4fd6]/40 bg-[#f4f7fc] dark:border-blue-500/40 dark:bg-[#182545]'
                      : 'border-[#dce4f2] bg-white hover:bg-[#f9fbff] dark:border-[#1f2e52] dark:bg-[#101930]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                      style={{ backgroundColor: store.bg, color: store.fg }}
                      aria-hidden="true"
                    >
                      {store.letter}
                    </span>
                    <span className="text-sm font-semibold text-[#0b1530] dark:text-[#ecf2ff]">
                      {store.name}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStore(store.id)}
                    className="h-4.5 w-4.5 rounded accent-[#0a4fd6] cursor-pointer"
                  />
                </label>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
