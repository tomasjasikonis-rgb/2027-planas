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
  order: ['timeFrames', 'progress', 'vision', 'quote', 'focuses', 'habits', 'evening'],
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

export function shiftCard(
  order: TodayCardId[],
  cardId: TodayCardId,
  delta: -1 | 1,
  hidden: TodayCardId[] = []
): TodayCardId[] {
  const visible = order.filter((id) => !hidden.includes(id));
  const visIdx = visible.indexOf(cardId);
  if (visIdx === -1) return order;
  const targetVisIdx = visIdx + delta;
  if (targetVisIdx < 0 || targetVisIdx >= visible.length) return order;
  const targetId = visible[targetVisIdx];
  const fromIdx = order.indexOf(cardId);
  const toIdx = order.indexOf(targetId);
  if (fromIdx === -1 || toIdx === -1) return order;
  const next = [...order];
  [next[fromIdx], next[toIdx]] = [next[toIdx], next[fromIdx]];
  return next;
}

export interface BentoPlacement {
  left: number;
  top: number;
  width: number;
  col: number;
  span: 1 | 2;
}

export interface BentoPackResult {
  placements: Partial<Record<TodayCardId, BentoPlacement>>;
  totalHeight: number;
}

export function getCardColumnSpan(size: TodayCardSize): 1 | 2 {
  return size === 'L' ? 2 : 1;
}

/**
 * Tikras 2D „Bento / Masonry“ kortelių dėliojimas 3 lygiuose stulpeliuose:
 * - S (kompaktiška) ir M (standartinė) užima 1 stulpelį, L (plati) – 2 stulpelius (visada lygiai užpildo plotį).
 * - Kiekviena kortelė pagal savo tikrą pamatuotą aukštį automatiškai prisiglaudžia tiksliai 20 px po viršutine
 *   kortele be jokių tuščių skylių tarp eilučių.
 */
export function packBentoCards(params: {
  visibleOrder: TodayCardId[];
  sizes: Record<TodayCardId, TodayCardSize>;
  heights: Partial<Record<TodayCardId, number>>;
  containerWidth: number;
  columns?: number;
  gap?: number;
}): BentoPackResult {
  const { visibleOrder, sizes, heights, containerWidth, columns = 3, gap = 20 } = params;
  if (containerWidth <= 0 || visibleOrder.length === 0) {
    return { placements: {}, totalHeight: 0 };
  }

  const colWidth = (containerWidth - gap * (columns - 1)) / columns;
  const occupied: Array<Array<{ top: number; bottom: number }>> = Array.from({ length: columns }, () => []);
  const placements: Partial<Record<TodayCardId, BentoPlacement>> = {};

  const overlapsAny = (colIdx: number, top: number, bottom: number) =>
    occupied[colIdx].some((seg) => top < seg.bottom && bottom > seg.top);

  const findLowestY = (startCol: number, span: number, blockHeight: number): number => {
    const candidates = new Set<number>([0]);
    for (let c = startCol; c < startCol + span; c++) {
      for (const seg of occupied[c]) {
        candidates.add(seg.bottom);
      }
    }
    const sorted = Array.from(candidates).sort((a, b) => a - b);
    for (const y of sorted) {
      const bottom = y + blockHeight;
      let free = true;
      for (let c = startCol; c < startCol + span; c++) {
        if (overlapsAny(c, y, bottom)) {
          free = false;
          break;
        }
      }
      if (free) return y;
    }
    return 0;
  };

  let maxBottom = 0;

  for (const cardId of visibleOrder) {
    const span: 1 | 2 = Math.min(columns, getCardColumnSpan(sizes[cardId] ?? 'M')) as 1 | 2;
    const rawHeight = Math.max(48, Math.ceil(heights[cardId] ?? 180));
    const blockHeight = rawHeight + gap;

    let bestCol = 0;
    let bestY = Number.POSITIVE_INFINITY;

    for (let startCol = 0; startCol <= columns - span; startCol++) {
      const y = findLowestY(startCol, span, blockHeight);
      if (y < bestY - 0.5) {
        bestY = y;
        bestCol = startCol;
      }
    }

    const width = span * colWidth + (span - 1) * gap;
    const left = bestCol * (colWidth + gap);
    placements[cardId] = { left, top: bestY, width, col: bestCol, span };

    const endWithGap = bestY + blockHeight;
    for (let c = bestCol; c < bestCol + span; c++) {
      occupied[c].push({ top: bestY, bottom: endWithGap });
    }
    if (bestY + rawHeight > maxBottom) {
      maxBottom = bestY + rawHeight;
    }
  }

  return { placements, totalHeight: Math.ceil(maxBottom) };
}
