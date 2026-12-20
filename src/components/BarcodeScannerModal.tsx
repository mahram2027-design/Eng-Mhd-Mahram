import { useEffect, useRef, useState } from 'react';
import { ScanBarcode, X, Search } from 'lucide-react';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
}

interface BarcodeResult {
  rawValue: string;
}

interface BarcodeDetectorInstance {
  detect: (source: HTMLVideoElement) => Promise<BarcodeResult[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: new () => BarcodeDetectorInstance;
  }
}

export function BarcodeScannerModal({ open, onClose, onDetected }: BarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'unsupported' | 'error'>('idle');
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!open) {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setStatus('idle');
      return;
    }

    let cancelled = false;

    async function startCamera() {
      if (!('BarcodeDetector' in window) || !navigator.mediaDevices?.getUserMedia) {
        setStatus('unsupported');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('scanning');

        const detector = new window.BarcodeDetector!();
        intervalRef.current = window.setInterval(async () => {
          if (!videoRef.current || cancelled) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              const value = codes[0].rawValue.trim();
              if (value) {
                onDetected(value);
                onClose();
              }
            }
          } catch {
            // Keep polling on transient frame errors
          }
        }, 380);
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open, onClose, onDetected]);

  if (!open) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code) return;
    onDetected(code);
    setManualCode('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#dce4f2] bg-white shadow-2xl dark:border-[#1f2e52] dark:bg-[#101930]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#dce4f2] px-5 py-4 dark:border-[#1f2e52]">
          <div className="flex items-center gap-2.5">
            <ScanBarcode className="h-5 w-5 text-[#0a4fd6] dark:text-blue-400" aria-hidden="true" />
            <h3 id="barcode-modal-title" className="font-display text-lg font-bold text-[#0b1530] dark:text-[#ecf2ff]">
              مسح باركود المنتج
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#556485] transition-colors hover:bg-[#eaf0fa] dark:text-[#8fa3c9] dark:hover:bg-[#182545] cursor-pointer"
            aria-label="إغلاق الماسح"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5">
          {status === 'scanning' || status === 'idle' ? (
            <div className="relative mb-4 aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-950">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-32 w-56 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.42)]" />
              </div>
              <p className="absolute inset-x-0 bottom-3 text-center text-xs font-medium text-white">
                وجّه الكاميرا نحو رمز الباركود
              </p>
            </div>
          ) : (
            <div className="mb-4 rounded-2xl border border-[#dce4f2] bg-[#f4f7fc] px-4 py-6 text-center dark:border-[#1f2e52] dark:bg-[#182545]">
              <ScanBarcode className="mx-auto mb-2.5 h-8 w-8 text-[#556485] dark:text-[#8fa3c9]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0b1530] dark:text-[#ecf2ff]">
                {status === 'unsupported'
                  ? 'المسح المباشر غير مدعوم في هذا المتصفح'
                  : 'تعذّر فتح الكاميرا للتحقق من الباركود'}
              </p>
              <p className="mt-1 text-xs text-[#556485] dark:text-[#8fa3c9]">
                يمكنك كتابة رقم الباركود أدناه، أو تصوير المنتج مباشرة من زر الكاميرا.
              </p>
            </div>
          )}

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="مثال: 6281006000012"
              className="min-h-[44px] flex-1 rounded-xl border border-[#dce4f2] bg-[#f4f7fc] px-3.5 text-sm text-[#0b1530] tabular-nums placeholder:text-[#7c8baa] focus:border-[#0a4fd6] focus:bg-white focus:outline-none dark:border-[#1f2e52] dark:bg-[#080e1e] dark:text-[#ecf2ff] dark:focus:border-blue-400"
              aria-label="إدخال رقم الباركود"
            />
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0a4fd6] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#083fb0] dark:bg-blue-500 dark:hover:bg-blue-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>بحث</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
