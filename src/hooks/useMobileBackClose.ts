import { useEffect, useRef } from 'react';

interface StackEntry {
  id: number;
  close: () => void;
  poppedByBrowser: boolean;
}

const overlayStack: StackEntry[] = [];
let nextOverlayId = 1;
let ignoreNextPopCount = 0;
let listenerAttached = false;

function ensurePopStateListener() {
  if (listenerAttached || typeof window === 'undefined') return;
  listenerAttached = true;

  window.addEventListener('popstate', () => {
    if (ignoreNextPopCount > 0) {
      ignoreNextPopCount--;
      return;
    }
    const top = overlayStack.pop();
    if (!top) return;
    top.poppedByBrowser = true;
    top.close();
  });
}

/**
 * Suteikia „Android“ atgalinio mygtuko (Back / braukimo iš krašto) palaikymą bet kuriai
 * atidarytai formai, redagavimo laukeliui ar langui: paspaudus „Atgal“ uždaroma tik forma,
 * neišeinant iš visos programėlės.
 */
export function useMobileBackClose(isOpen: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    ensurePopStateListener();

    const entry: StackEntry = {
      id: nextOverlayId++,
      close: () => closeRef.current(),
      poppedByBrowser: false,
    };

    overlayStack.push(entry);
    try {
      window.history.pushState(
        { ...(window.history.state && typeof window.history.state === 'object' ? window.history.state : {}), __overlayId: entry.id },
        ''
      );
    } catch {
      // ignore restricted history environments
    }

    return () => {
      const idx = overlayStack.findIndex((item) => item.id === entry.id);
      if (idx !== -1) {
        overlayStack.splice(idx, 1);
      }
      if (!entry.poppedByBrowser && window.history.state?.__overlayId === entry.id) {
        ignoreNextPopCount++;
        try {
          window.history.back();
        } catch {
          ignoreNextPopCount = Math.max(0, ignoreNextPopCount - 1);
        }
      }
    };
  }, [isOpen]);
}
