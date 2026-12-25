import { YearSpanEvent } from '../../types';

export interface WeekRibbon {
  event: YearSpanEvent;
  startCol: number;
  endCol: number;
  lane: number;
  continuesLeft: boolean;
  continuesRight: boolean;
}

export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 760;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function layoutWeekRibbons(weekDates: (string | null)[], events: YearSpanEvent[]): WeekRibbon[] {
  const validEntries = weekDates
    .map((dk, col) => (dk ? { dk, col } : null))
    .filter((v): v is { dk: string; col: number } => v !== null);
  if (validEntries.length === 0) return [];

  const firstEntry = validEntries[0];
  const lastEntry = validEntries[validEntries.length - 1];

  const overlapping = events
    .filter((ev) => ev.startDate <= lastEntry.dk && ev.endDate >= firstEntry.dk)
    .map((ev) => {
      const startCol = validEntries.find((v) => v.dk >= ev.startDate)?.col ?? firstEntry.col;
      let endCol = lastEntry.col;
      for (let i = validEntries.length - 1; i >= 0; i--) {
        if (validEntries[i].dk <= ev.endDate) {
          endCol = validEntries[i].col;
          break;
        }
      }
      return {
        event: ev,
        startCol,
        endCol,
        continuesLeft: ev.startDate < firstEntry.dk,
        continuesRight: ev.endDate > lastEntry.dk,
      };
    })
    .sort((a, b) => a.startCol - b.startCol || b.endCol - a.endCol);

  const laneEnds: number[] = [];
  return overlapping.map((item) => {
    let lane = laneEnds.findIndex((e) => e < item.startCol);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(item.endCol);
    } else {
      laneEnds[lane] = item.endCol;
    }
    return { ...item, lane };
  });
}

export function getEventRibbonStyle(ev: YearSpanEvent) {
  if (ev.scope === 'bendras') {
    return {
      bg: 'color-mix(in srgb, var(--shared) 22%, var(--surface))',
      border: 'var(--shared)',
      text: 'var(--text)',
    };
  }
  return {
    bg: 'color-mix(in srgb, var(--accent) 20%, var(--surface))',
    border: 'var(--accent)',
    text: 'var(--text)',
  };
}
