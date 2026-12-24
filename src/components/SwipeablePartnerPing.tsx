import { useEffect, useRef, useState } from 'react';
import { BellRing, Check } from 'lucide-react';
import { PartnerPing } from '../types';

interface SwipeablePartnerPingProps {
  ping: PartnerPing;
  partnerName: string;
  onDismiss: (pingId: string) => void;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastTime: number;
  velocityX: number;
  axis: 'undecided' | 'horizontal' | 'vertical';
  width: number;
}

const SLOP_PX = 8;
const MIN_FLICK_PX = 34;
const MIN_FLICK_VELOCITY = 0.42; // px/ms

function computeDismissThreshold(width: number): number {
  return Math.min(110, Math.max(72, width * 0.32));
}

export function SwipeablePartnerPing({
  ping,
  partnerName,
  onDismiss,
}: SwipeablePartnerPingProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const dismissedRef = useRef(false);
  const pendingCommitRef = useRef(false);
  const dismissTimerRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const suppressClickTimerRef = useRef<number | null>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);
  const [dismissThreshold, setDismissThreshold] = useState(96);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current !== null) {
        window.clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
      if (suppressClickTimerRef.current !== null) {
        window.clearTimeout(suppressClickTimerRef.current);
        suppressClickTimerRef.current = null;
      }
      if (pendingCommitRef.current) {
        pendingCommitRef.current = false;
        onDismissRef.current(ping.id);
      }
    };
  }, [ping.id]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dismissedRef.current || isDismissing) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    if (suppressClickTimerRef.current !== null) {
      window.clearTimeout(suppressClickTimerRef.current);
      suppressClickTimerRef.current = null;
    }
    suppressClickRef.current = false;

    const width = cardRef.current?.offsetWidth || 280;
    const nextThreshold = computeDismissThreshold(width);
    if (nextThreshold !== dismissThreshold) {
      setDismissThreshold(nextThreshold);
    }

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0,
      axis: 'undecided',
      width,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || dismissedRef.current) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.axis === 'vertical') return;

    if (drag.axis === 'undecided') {
      if (Math.abs(dx) < SLOP_PX && Math.abs(dy) < SLOP_PX) return;

      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        drag.axis = 'vertical';
        return;
      }

      drag.axis = 'horizontal';
      suppressClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unavailable
      }
      setIsDragging(true);
    }

    const now = performance.now();
    const dt = now - drag.lastTime;
    if (dt > 0) {
      const instantVelocity = (e.clientX - drag.lastX) / dt;
      drag.velocityX = drag.velocityX * 0.4 + instantVelocity * 0.6;
      drag.lastX = e.clientX;
      drag.lastTime = now;
    }

    setOffsetX(dx);
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;

    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if capture was already released
    }

    if (drag.axis !== 'horizontal') {
      setIsDragging(false);
      return;
    }

    setIsDragging(false);
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false;
      suppressClickTimerRef.current = null;
    }, 80);

    if (cancelled || dismissedRef.current) {
      setOffsetX(0);
      return;
    }

    const dx = e.clientX - drag.startX;
    const timeSinceLastMove = performance.now() - drag.lastTime;
    const effectiveVelocity = timeSinceLastMove > 120 ? 0 : drag.velocityX;
    const threshold = computeDismissThreshold(drag.width);

    const passedDistance = Math.abs(dx) >= threshold;
    const passedFlick =
      Math.abs(dx) >= MIN_FLICK_PX &&
      Math.abs(effectiveVelocity) >= MIN_FLICK_VELOCITY &&
      Math.sign(effectiveVelocity) === Math.sign(dx);

    if (passedDistance || passedFlick) {
      dismissedRef.current = true;
      pendingCommitRef.current = true;
      setIsDismissing(true);

      const direction = dx >= 0 ? 1 : -1;
      const flyDistance = Math.max(drag.width + 80, 340);
      setOffsetX(direction * flyDistance);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const exitDuration = prefersReducedMotion ? 50 : 220;

      dismissTimerRef.current = window.setTimeout(() => {
        pendingCommitRef.current = false;
        dismissTimerRef.current = null;
        onDismissRef.current(ping.id);
      }, exitDuration);
    } else {
      setOffsetX(0);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      e.stopPropagation();
      e.preventDefault();
      suppressClickRef.current = false;
    }
  };

  const handleSeenButtonClick = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismissRef.current(ping.id);
  };

  const progress = Math.min(1, Math.abs(offsetX) / dismissThreshold);
  const rotation = isDismissing
    ? offsetX >= 0
      ? 3.5
      : -3.5
    : Math.max(-2.5, Math.min(2.5, offsetX * 0.012));
  const opacity = isDismissing ? 0 : Math.max(0.35, 1 - progress * 0.6);
  const transform = `translate3d(${offsetX}px, 0, 0) rotate(${rotation}deg)`;
  const transition = isDragging
    ? 'none'
    : isDismissing
      ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease'
      : 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease';

  return (
    <div className="flex justify-center">
      <div
        ref={cardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, false)}
        onPointerCancel={(e) => finishDrag(e, true)}
        onLostPointerCapture={(e) => finishDrag(e, true)}
        onClickCapture={handleClickCapture}
        onDragStart={(e) => e.preventDefault()}
        title="Nustumkite į šoną arba paspauskite „Mačiau“"
        className={`w-full sm:w-auto inline-flex flex-wrap items-center justify-between sm:justify-center gap-2.5 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm touch-pan-y select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundColor: 'var(--shared-soft)',
          borderColor: 'var(--shared)',
          color: 'var(--text)',
          transform,
          opacity,
          transition,
          willChange: isDragging || isDismissing ? 'transform, opacity' : undefined,
        }}
      >
        <span className="inline-flex items-center gap-2">
          <BellRing className="w-4 h-4 shrink-0" style={{ color: 'var(--shared)' }} />
          <span>
            <strong style={{ color: 'var(--shared)' }}>{partnerName}</strong>: {ping.message}
          </span>
        </span>
        <button
          type="button"
          onClick={handleSeenButtonClick}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
          style={{ backgroundColor: 'var(--shared)', color: 'var(--shared-contrast)' }}
        >
          <Check className="w-3.5 h-3.5" />
          Mačiau
        </button>
      </div>
    </div>
  );
}
