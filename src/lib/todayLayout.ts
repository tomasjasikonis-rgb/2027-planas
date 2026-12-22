export type TodayCardId =
  | 'timeFrames'
  | 'progress'
  | 'vision'
  | 'focuses'
  | 'quote'
  | 'habits'
  | 'evening';

export type TodayCardSize = 'S' | 'M' | 'L';

export interface TodayDesktopLayout {
  order: TodayCardId[];
  sizes: Record<TodayCardId, TodayCardSize>;
  hidden: TodayCardId[];
}

const STORAGE_KEY = 'aiskumo-metai-2027:today-desktop-layout-v1';

export const ALL_TODAY_CARDS: { id: TodayCardId; label: string }[] = [
  { id: 'timeFrames', label: 'Dienos planas' },
  { id: 'progress', label: 'Progresas' },
  { id: 'vision', label: 'Vizijų lenta' },
  { id: 'focuses', label: 'Dienos fokusai' },
  { id: 'quote', label: 'Dienos citata' },
  { id: 'habits', label: 'Įpročiai' },
  { id: 'evening', label: 'Vakarinė apžvalga' },
];

export const DEFAULT_TODAY_DESKTOP_LAYOUT: TodayDesktopLayout = {
  order: ['timeFrames', 'progress', 'vision', 'focuses', 'quote', 'habits', 'evening'],
  sizes: {
    timeFrames: 'M',
    progress: 'M',
    vision: 'M',
    focuses: 'M',
    quote: 'M',
    habits: 'M',
    evening: 'M',
  },
  hidden: [],
};

function isValidCardId(value: unknown): value is TodayCardId {
  return ALL_TODAY_CARDS.some((c) => c.id === value);
}

function isValidSize(value: unknown): value is TodayCardSize {
  return value === 'S' || value === 'M' || value === 'L';
}

export function loadTodayDesktopLayout(): TodayDesktopLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneDefaultLayout();
    const parsed = JSON.parse(raw) as Partial<TodayDesktopLayout>;

    const order: TodayCardId[] = [];
    if (Array.isArray(parsed.order)) {
      for (const id of parsed.order) {
        if (isValidCardId(id) && !order.includes(id)) order.push(id);
      }
    }
    for (const card of ALL_TODAY_CARDS) {
      if (!order.includes(card.id)) order.push(card.id);
    }

    const sizes: Record<TodayCardId, TodayCardSize> = { ...DEFAULT_TODAY_DESKTOP_LAYOUT.sizes };
    if (parsed.sizes && typeof parsed.sizes === 'object') {
      for (const card of ALL_TODAY_CARDS) {
        const candidate = (parsed.sizes as Record<string, unknown>)[card.id];
        if (isValidSize(candidate)) sizes[card.id] = candidate;
      }
    }

    const hidden: TodayCardId[] = [];
    if (Array.isArray(parsed.hidden)) {
      for (const id of parsed.hidden) {
        if (isValidCardId(id) && !hidden.includes(id)) hidden.push(id);
      }
    }
    // Neleidžiame paslėpti visų kortelių
    if (hidden.length >= ALL_TODAY_CARDS.length) {
      hidden.length = 0;
    }

    return { order, sizes, hidden };
  } catch {
    return cloneDefaultLayout();
  }
}

export function saveTodayDesktopLayout(layout: TodayDesktopLayout): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore storage errors
  }
}

export function cloneDefaultLayout(): TodayDesktopLayout {
  return {
    order: [...DEFAULT_TODAY_DESKTOP_LAYOUT.order],
    sizes: { ...DEFAULT_TODAY_DESKTOP_LAYOUT.sizes },
    hidden: [],
  };
}

export function isDefaultDesktopLayout(layout: TodayDesktopLayout): boolean {
  if (layout.hidden.length > 0) return false;
  if (layout.order.some((id, idx) => DEFAULT_TODAY_DESKTOP_LAYOUT.order[idx] !== id)) return false;
  return ALL_TODAY_CARDS.every((c) => layout.sizes[c.id] === DEFAULT_TODAY_DESKTOP_LAYOUT.sizes[c.id]);
}

export function reorderCard(order: TodayCardId[], draggedId: TodayCardId, targetId: TodayCardId): TodayCardId[] {
  if (draggedId === targetId) return order;
  const fromIdx = order.indexOf(draggedId);
  const toIdx = order.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return order;
  const next = [...order];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

export function shiftCard(order: TodayCardId[], cardId: TodayCardId, delta: -1 | 1): TodayCardId[] {
  const idx = order.indexOf(cardId);
  if (idx === -1) return order;
  const targetIdx = idx + delta;
  if (targetIdx < 0 || targetIdx >= order.length) return order;
  const next = [...order];
  [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
  return next;
}

export function getCardDesktopGridClasses(cardId: TodayCardId, size: TodayCardSize, isCollapsed: boolean): string {
  if (cardId === 'timeFrames') {
    if (isCollapsed) {
      if (size === 'S') return 'xl:col-span-3';
      if (size === 'L') return 'xl:col-span-6';
      return 'xl:col-span-4';
    }
    if (size === 'S') return 'xl:col-span-3 xl:row-span-2';
    if (size === 'L') return 'xl:col-span-6 xl:row-span-3';
    return 'xl:col-span-4 xl:row-span-3';
  }

  if (size === 'S') return 'xl:col-span-3';
  if (size === 'L') return 'xl:col-span-6';
  return 'xl:col-span-4';
}
