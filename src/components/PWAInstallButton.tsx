import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  variant?: 'header' | 'card';
}

export function PWAInstallButton({ variant = 'header' }: Props) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0a4fd6] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#083fb0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a4fd6] dark:bg-blue-500 dark:hover:bg-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>تثبيت التطبيق</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0a4fd6] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400 cursor-pointer"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>تثبيت «مطابق» على شاشتك الرئيسية</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#dce4f2] bg-white p-6 shadow-xl dark:border-[#1f2e52] dark:bg-[#101930]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="/brand-icon.png"
                  alt="أيقونة مطابق"
                  className="h-10 w-10 rounded-xl object-cover"
                />
                <h3 id="ios-install-title" className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
                  تثبيت مطابق على آيفون
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-[#556485] transition-colors hover:bg-[#eaf0fa] dark:text-[#8fa3c9] dark:hover:bg-[#182545] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="space-y-3 text-sm leading-relaxed text-[#334155] dark:text-[#cbd5e1]">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-semibold text-[#0a4fd6] dark:text-blue-400">١.</span>
                <span className="flex flex-wrap items-center gap-1">
                  اضغط على زر المشاركة <Share className="inline h-4 w-4 text-[#0a4fd6] dark:text-blue-400" /> في شريط Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-semibold text-[#0a4fd6] dark:text-blue-400">٢.</span>
                <span>مرّر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية</strong>.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 font-semibold text-[#0a4fd6] dark:text-blue-400">٣.</span>
                <span>اضغط <strong>إضافة</strong> ليظهر مطابق بأيقونته مباشرة على هاتفك.</span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#eaf0fa] px-4 py-2.5 text-sm font-semibold text-[#0b1530] transition-colors hover:bg-[#dce4f2] dark:bg-[#182545] dark:text-[#ecf2ff] dark:hover:bg-[#22345e] cursor-pointer"
            >
              حسنًا، فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
}
