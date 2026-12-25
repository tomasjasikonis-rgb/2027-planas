import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, EyeOff, GripVertical } from 'lucide-react';
import {
  ALL_TODAY_CARDS,
  cloneDefaultLayout,
  loadTodayDesktopLayout,
  packBentoCards,
  reorderCard,
  saveTodayDesktopLayout,
  shiftCard,
  TodayCardId,
  TodayCardSize,
  TodayDesktopLayout,
} from '../../lib/todayLayout';
import { MOBILE_DEFAULT_ORDER } from './todayHelpers';

export function useTodayBentoLayout(collapsed: Record<string, boolean>) {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1280px)').matches : false
  );
  const [desktopLayout, setDesktopLayout] = useState<TodayDesktopLayout>(() => loadTodayDesktopLayout());
  const [layoutEditMode, setLayoutEditMode] = useState(false);
  const [dragCardId, setDragCardId] = useState<TodayCardId | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<TodayCardId | null>(null);

  const bentoContainerRef = useRef<HTMLDivElement | null>(null);
  const cardElRefs = useRef<Partial<Record<TodayCardId, HTMLElement | null>>>({});
  const [bentoWidth, setBentoWidth] = useState<number>(0);
  const [cardHeights, setCardHeights] = useState<Partial<Record<TodayCardId, number>>>({});
  const [bentoAnimated, setBentoAnimated] = useState<boolean>(false);
  const lastSwapRef = useRef<{ targetId: TodayCardId; x: number; y: number; time: number } | null>(null);

  const cardRefCallbacks = useMemo(() => {
    const map = {} as Record<TodayCardId, (el: HTMLElement | null) => void>;
    for (const card of ALL_TODAY_CARDS) {
      map[card.id] = (el: HTMLElement | null) => {
        cardElRefs.current[card.id] = el;
      };
    }
    return map;
  }, []);

  const visibleCardOrder = useMemo(
    () => desktopLayout.order.filter((id) => !desktopLayout.hidden.includes(id)),
    [desktopLayout.order, desktopLayout.hidden]
  );

  const measureBentoNow = useCallback(() => {
    if (!isDesktop) return;
    const container = bentoContainerRef.current;
    if (container) {
      const nextWidth = Math.round(container.clientWidth);
      if (nextWidth > 0) {
        setBentoWidth((prev) => (Math.abs(prev - nextWidth) >= 1 ? nextWidth : prev));
      }
    }
    setCardHeights((prev) => {
      let changed = false;
      let next: Partial<Record<TodayCardId, number>> | null = null;
      for (const card of ALL_TODAY_CARDS) {
        const el = cardElRefs.current[card.id];
        if (!el) continue;
        const h = Math.ceil(el.offsetHeight);
        if (h > 0 && Math.abs((prev[card.id] ?? 0) - h) >= 1) {
          if (!next) next = { ...prev };
          next[card.id] = h;
          changed = true;
        }
      }
      return changed && next ? next : prev;
    });
  }, [isDesktop]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1280px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => {
    if (!isDesktop) {
      setBentoAnimated(false);
      return;
    }
    measureBentoNow();
  }, [isDesktop, bentoWidth, desktopLayout, collapsed, layoutEditMode, measureBentoNow]);

  useEffect(() => {
    if (!isDesktop) return;
    const observer = new ResizeObserver(() => {
      measureBentoNow();
    });
    if (bentoContainerRef.current) observer.observe(bentoContainerRef.current);
    for (const card of ALL_TODAY_CARDS) {
      const el = cardElRefs.current[card.id];
      if (el) observer.observe(el);
    }
    let fontsCancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!fontsCancelled) measureBentoNow();
      });
    }
    return () => {
      fontsCancelled = true;
      observer.disconnect();
    };
  }, [isDesktop, measureBentoNow]);

  useEffect(() => {
    if (!isDesktop || bentoWidth <= 0 || bentoAnimated) return;
    const raf = window.requestAnimationFrame(() => setBentoAnimated(true));
    return () => window.cancelAnimationFrame(raf);
  }, [isDesktop, bentoWidth, bentoAnimated]);

  const bentoLayout = useMemo(
    () =>
      isDesktop && bentoWidth > 0
        ? packBentoCards({
            visibleOrder: visibleCardOrder,
            sizes: desktopLayout.sizes,
            heights: cardHeights,
            containerWidth: bentoWidth,
            columns: 3,
            gap: 20,
          })
        : { placements: {}, totalHeight: 0 },
    [isDesktop, bentoWidth, visibleCardOrder, desktopLayout.sizes, cardHeights]
  );

  useEffect(() => {
    saveTodayDesktopLayout(desktopLayout);
  }, [desktopLayout]);

  useEffect(() => {
    if (!layoutEditMode) {
      setDragCardId(null);
      setDragOverCardId(null);
      lastSwapRef.current = null;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLayoutEditMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [layoutEditMode]);

  const handleSetCardSize = (cardId: TodayCardId, size: TodayCardSize) => {
    setDesktopLayout((prev) => ({
      ...prev,
      sizes: { ...prev.sizes, [cardId]: size },
    }));
  };

  const handleHideCard = (cardId: TodayCardId) => {
    setDesktopLayout((prev) => {
      const visibleCount = prev.order.filter((id) => !prev.hidden.includes(id)).length;
      if (visibleCount <= 1 || prev.hidden.includes(cardId)) return prev;
      return { ...prev, hidden: [...prev.hidden, cardId] };
    });
  };

  const handleShowCard = (cardId: TodayCardId) => {
    setDesktopLayout((prev) => ({
      ...prev,
      hidden: prev.hidden.filter((id) => id !== cardId),
    }));
  };

  const handleShiftCard = (cardId: TodayCardId, delta: -1 | 1) => {
    setDesktopLayout((prev) => ({
      ...prev,
      order: shiftCard(prev.order, cardId, delta, prev.hidden),
    }));
  };

  const handleDropCard = (draggedId: TodayCardId, targetId: TodayCardId) => {
    if (draggedId === targetId) return;
    setDesktopLayout((prev) => ({
      ...prev,
      order: reorderCard(prev.order, draggedId, targetId),
    }));
  };

  const handleResetDesktopLayout = () => {
    setDesktopLayout(cloneDefaultLayout());
  };

  const getEffectiveCardSize = (cardId: TodayCardId): TodayCardSize =>
    isDesktop ? desktopLayout.sizes[cardId] : 'M';

  const getCardWrapperProps = (cardId: TodayCardId, extraSpacing = 'space-y-3') => {
    const size = getEffectiveCardSize(cardId);
    const isHiddenOnDesktop = isDesktop && desktopLayout.hidden.includes(cardId);
    const padClasses = isDesktop && size === 'S' ? 'p-3.5' : 'p-4 sm:p-5';
    const placement = isDesktop ? bentoLayout.placements[cardId] : undefined;
    const isPositioned = Boolean(isDesktop && bentoWidth > 0 && placement && !isHiddenOnDesktop);
    const orderIndex = isDesktop
      ? desktopLayout.order.indexOf(cardId)
      : MOBILE_DEFAULT_ORDER.indexOf(cardId);
    const isDragging = layoutEditMode && dragCardId === cardId;
    const isDropTarget = layoutEditMode && dragCardId !== null && dragCardId !== cardId && dragOverCardId === cardId;

    const style: React.CSSProperties =
      isPositioned && placement
        ? {
            position: 'absolute',
            top: 0,
            left: 0,
            width: `${placement.width}px`,
            transform: `translate3d(${placement.left}px, ${placement.top}px, 0)`,
            zIndex: isDragging ? 30 : isDropTarget ? 25 : 1,
            willChange: layoutEditMode ? 'transform' : undefined,
            borderColor: isDropTarget
              ? 'var(--accent)'
              : layoutEditMode
                ? 'color-mix(in srgb, var(--accent) 44%, var(--border))'
                : undefined,
          }
        : {
            order: orderIndex >= 0 ? orderIndex : 0,
            borderColor: isDropTarget
              ? 'var(--accent)'
              : layoutEditMode && isDesktop
                ? 'color-mix(in srgb, var(--accent) 44%, var(--border))'
                : undefined,
          };

    return {
      ref: cardRefCallbacks[cardId],
      draggable: layoutEditMode && isDesktop,
      onDragStart: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode || !isDesktop) return;
        setDragCardId(cardId);
        lastSwapRef.current = null;
        e.dataTransfer.setData('application/x-today-card', cardId);
        e.dataTransfer.effectAllowed = 'move';
      },
      onDragOver: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode || !dragCardId || dragCardId === cardId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverCardId !== cardId) setDragOverCardId(cardId);

        const now = Date.now();
        const last = lastSwapRef.current;
        const canSwap =
          !last ||
          (last.targetId !== cardId && now - last.time > 140) ||
          (last.targetId === cardId &&
            now - last.time > 380 &&
            Math.hypot(e.clientX - last.x, e.clientY - last.y) > 24);

        if (canSwap) {
          handleDropCard(dragCardId, cardId);
          lastSwapRef.current = { targetId: cardId, x: e.clientX, y: e.clientY, time: now };
        }
      },
      onDragLeave: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode) return;
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverCardId === cardId) {
          setDragOverCardId(null);
        }
      },
      onDrop: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode) return;
        e.preventDefault();
        const droppedCard = (e.dataTransfer.getData('application/x-today-card') || dragCardId) as TodayCardId | null;
        if (droppedCard && droppedCard !== cardId && lastSwapRef.current?.targetId !== cardId) {
          handleDropCard(droppedCard, cardId);
        }
        setDragCardId(null);
        setDragOverCardId(null);
        lastSwapRef.current = null;
      },
      onDragEnd: () => {
        setDragCardId(null);
        setDragOverCardId(null);
        lastSwapRef.current = null;
      },
      style,
      className: `card ${padClasses} ${extraSpacing} min-w-0 ${
        isPositioned
          ? bentoAnimated
            ? 'transition-[transform,border-color,box-shadow,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'transition-[border-color,box-shadow,opacity] duration-200'
          : 'transition-all duration-200'
      } ${isHiddenOnDesktop ? 'hidden' : ''} ${
        layoutEditMode && isDesktop ? 'cursor-grab active:cursor-grabbing border-dashed' : ''
      } ${isDragging ? 'opacity-50 ring-2 ring-[var(--accent)] shadow-2xl' : ''} ${
        isDropTarget ? 'ring-2 ring-[var(--accent)]' : ''
      }`,
    };
  };

  const renderCardEditToolbar = (cardId: TodayCardId) => {
    if (!layoutEditMode || !isDesktop) return null;
    const size = desktopLayout.sizes[cardId];
    const idx = visibleCardOrder.indexOf(cardId);
    const canHide = visibleCardOrder.length > 1;
    const sizeTitles: Record<TodayCardSize, string> = {
      S: 'Kompaktiška (1 stulpelis)',
      M: 'Standartinė (1 stulpelis)',
      L: 'Plati (2 stulpeliai)',
    };

    return (
      <div
        className="hidden xl:flex items-center justify-between gap-2 pb-2 mb-1 border-b"
        style={{ borderColor: 'var(--border)' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>
          <GripVertical className="w-3.5 h-3.5 shrink-0" />
          <span>Tempti</span>
          <div className="inline-flex items-center gap-0.5 ml-1">
            <button
              type="button"
              disabled={idx <= 0}
              onClick={() => handleShiftCard(cardId, -1)}
              className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Perkelti ankstyn"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={idx < 0 || idx >= visibleCardOrder.length - 1}
              onClick={() => handleShiftCard(cardId, 1)}
              className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Perkelti tolyn"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-lg p-0.5 border gap-0.5"
            style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
            title="Pasirinkti kortelės dydį"
          >
            {(['S', 'M', 'L'] as TodayCardSize[]).map((s) => {
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSetCardSize(cardId, s)}
                  title={sizeTitles[s]}
                  className="px-2 py-0.5 rounded-md text-[10.5px] font-extrabold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {canHide && (
            <button
              type="button"
              onClick={() => handleHideCard(cardId)}
              className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Paslėpti kortelę šiame kompiuteryje"
              aria-label="Paslėpti kortelę"
            >
              <EyeOff className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return {
    isDesktop,
    desktopLayout,
    layoutEditMode,
    setLayoutEditMode,
    dragCardId,
    bentoAnimated,
    bentoContainerRef,
    bentoWidth,
    bentoLayout,
    handleShowCard,
    handleResetDesktopLayout,
    getEffectiveCardSize,
    getCardWrapperProps,
    renderCardEditToolbar,
  };
}
