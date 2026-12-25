import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';

export const PWA_UPDATE_EVENT = 'aiskumo-pwa-updated';

export function PwaUpdateBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onUpdated = () => setVisible(true);
    window.addEventListener(PWA_UPDATE_EVENT, onUpdated);
    return () => window.removeEventListener(PWA_UPDATE_EVENT, onUpdated);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,420px)] animate-fade-in">
      <div
        className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border shadow-xl text-xs"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--accent)',
          color: 'var(--text)',
        }}
      >
        <span className="font-medium">Yra nauja programėlės versija</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary !py-1 !px-2.5 text-xs"
          >
            <RefreshCw className="w-3 h-3" />
            Atnaujinti
          </button>
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="p-1 rounded-lg cursor-pointer hover:bg-[var(--surface-hover)]"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Slėpti atnaujinimo pranešimą"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
