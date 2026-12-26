import { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] px-4 rounded-xl bg-[#181715] hover:bg-[#312F2B] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
      >
        <Download className="w-4 h-4" aria-hidden="true" />
        <span>Install app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[40px] px-3.5 rounded-xl bg-white hover:bg-[#F3EEE3] border border-[#CFC6B6] text-xs font-medium text-[#181715] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Smartphone className="w-4 h-4" aria-hidden="true" />
          <span>Install on iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181715]/40 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-[#FBF8F1] border border-[#CFC6B6] p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-display text-lg font-semibold text-[#181715]">
                Add FOUNDER ARC. to Home Screen
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-[#524F49] leading-relaxed">
                <li>Tap the Share button in Safari.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
                <li>Tap Add to launch in full screen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#181715] text-white text-sm font-medium"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mb-5 rounded-2xl bg-[#FBF1CF] border border-[#E4C977] px-4 py-3 text-xs sm:text-sm text-[#5B4212] flex items-center gap-2.5"
    >
      <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>Offline mode — showing saved app shell. Changes sync when you reconnect.</span>
    </div>
  );
}
