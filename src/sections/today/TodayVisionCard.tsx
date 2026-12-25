import React from 'react';
import { ImagePlus, Minus, Plus, X } from 'lucide-react';
import { MonthPhoto } from '../../types';
import { TodayCardSize } from '../../lib/todayLayout';
import { compressVisionImage, getSeasonLabel } from './todayHelpers';

export interface VisionEntry {
  month: number;
  photo: MonthPhoto;
}

interface TodayVisionCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  cardSize: TodayCardSize;
  selectedMonth: number;
  visionEntries: VisionEntry[];
  visionFormOpen: boolean;
  visionCaption: string;
  visionUrl: string;
  onToggleVisionForm: () => void;
  onCloseVisionForm: () => void;
  onChangeVisionCaption: (val: string) => void;
  onChangeVisionUrl: (val: string) => void;
  onAddVisionPhoto: (e: React.FormEvent) => void;
  onQuickDeleteVisionPhoto: (month: number, photoId: string) => void;
  onOpenExpanded: () => void;
  onOpenLightbox: (photo: MonthPhoto) => void;
}

export function TodayVisionCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  selectedMonth,
  visionEntries,
  visionFormOpen,
  visionCaption,
  visionUrl,
  onToggleVisionForm,
  onCloseVisionForm,
  onChangeVisionCaption,
  onChangeVisionUrl,
  onAddVisionPhoto,
  onQuickDeleteVisionPhoto,
  onOpenExpanded,
  onOpenLightbox,
}: TodayVisionCardProps) {
  return (
    <section {...wrapperProps}>
      {editToolbar}
      <div className="flex items-center justify-between gap-2">
        {headerButton}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleVisionForm}
            className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
            title="Greitai įkelti nuotrauką"
          >
            <ImagePlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            {collapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {cardSize !== 'S' && (
            <p className="text-[11px] -mt-1" style={{ color: 'var(--text-subtle)' }}>
              {getSeasonLabel(selectedMonth)} · Spustelėkite antraštę pilnam valdymui
            </p>
          )}

          {visionFormOpen && (
            <form
              onSubmit={onAddVisionPhoto}
              className="space-y-2 p-2.5 rounded-xl border animate-fade-in"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
            >
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const dataUrl = await compressVisionImage(f);
                    onChangeVisionUrl(dataUrl);
                    if (!visionCaption.trim()) onChangeVisionCaption(f.name.replace(/\.[^.]+$/, ''));
                  } catch {
                    // ignore
                  }
                }}
                className="input-field !py-1 text-[11px]"
              />
              <input
                type="text"
                value={visionCaption}
                onChange={(e) => onChangeVisionCaption(e.target.value)}
                placeholder="Trumpas pavadinimas..."
                className="input-field !py-1.5 text-xs"
              />
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={onCloseVisionForm} className="btn-ghost !py-1 !px-2 text-xs">
                  Atšaukti
                </button>
                <button type="submit" disabled={!visionUrl} className="btn-primary !py-1 !px-3 text-xs">
                  Įkelti
                </button>
              </div>
            </form>
          )}

          {visionEntries.length === 0 ? (
            <button
              type="button"
              onClick={onOpenExpanded}
              className="w-full py-6 rounded-xl border border-dashed text-xs text-center cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
            >
              + Įkelkite pirmą vizijos nuotrauką
            </button>
          ) : cardSize === 'S' ? (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {visionEntries.slice(0, 4).map(({ photo }) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => onOpenLightbox(photo)}
                  className="shrink-0 w-14 h-14 rounded-xl overflow-hidden border p-0.5 bg-white/95 cursor-pointer transition-transform hover:scale-105 shadow-sm"
                  style={{ borderColor: photo.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }}
                  title={photo.caption}
                >
                  <img src={photo.imageUrl} alt={photo.caption} className="w-full h-full object-cover rounded-lg block" />
                </button>
              ))}
              {visionEntries.length > 4 && (
                <button
                  type="button"
                  onClick={onOpenExpanded}
                  className="shrink-0 w-14 h-14 rounded-xl border text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                  title="Atidaryti visas vizijų nuotraukas"
                >
                  +{visionEntries.length - 4}
                </button>
              )}
            </div>
          ) : (
            <div
              className={`grid gap-2 ${
                cardSize === 'L' && visionEntries.length >= 4 ? 'grid-cols-4' : 'grid-cols-3'
              }`}
            >
              {(cardSize === 'L' ? visionEntries : visionEntries.slice(0, 3)).map(({ month, photo }) => (
                <div
                  key={photo.id}
                  className="group relative rounded-xl overflow-hidden border bg-white/95 text-[#141414] p-1 pb-1.5 text-center transition-transform duration-200 hover:-translate-y-0.5 shadow-md"
                  style={{ borderColor: photo.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickDeleteVisionPhoto(month, photo.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 z-20 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-opacity shadow"
                    style={{ backgroundColor: 'rgba(18, 22, 32, 0.88)', color: '#fff' }}
                    title="Ištrinti nuotrauką"
                    aria-label="Ištrinti nuotrauką"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(photo)}
                    className="block w-full text-center cursor-pointer"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.caption}
                      className="w-full aspect-square object-cover rounded-lg block"
                    />
                    <p className="text-[10px] font-semibold leading-tight mt-1 line-clamp-2 px-0.5">{photo.caption}</p>
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
