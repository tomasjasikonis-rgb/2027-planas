import React from 'react';
import { createPortal } from 'react-dom';
import { Camera, ImagePlus, Layers, LayoutGrid, StickyNote, Trash2, X } from 'lucide-react';
import { MonthPhoto, MonthPlan, VisibilityScope } from '../../types';
import { formatLithuanianDate, formatShortLithuanianDate, MONTHS_LT, toDateKey } from '../../lib/dates2027';
import { ScopeBadge, ScopeSelector } from '../../components/ScopeBadge';

interface MonthVisionSectionProps {
  selectedYear: number;
  selectedMonth: number;
  daysInMonth: number;
  galleryMode: 'juosta' | 'lenta';
  onChangeGalleryMode: (mode: 'juosta' | 'lenta') => void;
  noteFormOpen: boolean;
  onToggleNoteForm: () => void;
  onCloseNoteForm: () => void;
  noteCardText: string;
  onChangeNoteCardText: (val: string) => void;
  onAddNoteCard: (e: React.FormEvent) => void;
  photoFormOpen: boolean;
  onTogglePhotoForm: () => void;
  photoUrlInput: string;
  onChangePhotoUrlInput: (val: string) => void;
  photoCaption: string;
  onChangePhotoCaption: (val: string) => void;
  photoDate: string;
  onChangePhotoDate: (val: string) => void;
  photoScope: VisibilityScope;
  onChangePhotoScope: (scope: VisibilityScope) => void;
  photoError: string;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onAddPhoto: (e: React.FormEvent) => void;
  visiblePhotos: MonthPhoto[];
  onUpdateMonth: (updater: (m: MonthPlan) => MonthPlan) => void;
  renderVisionCanvas: (fullscreen: boolean) => React.ReactNode;
  boardFullscreen: boolean;
  onCloseBoardFullscreen: () => void;
  lightboxPhoto: { imageUrl: string; caption: string; date: string } | null;
  onOpenLightboxPhoto: (photo: { imageUrl: string; caption: string; date: string }) => void;
  onCloseLightboxPhoto: () => void;
}

export function MonthVisionSection({
  selectedYear,
  selectedMonth,
  daysInMonth,
  galleryMode,
  onChangeGalleryMode,
  noteFormOpen,
  onToggleNoteForm,
  onCloseNoteForm,
  noteCardText,
  onChangeNoteCardText,
  onAddNoteCard,
  photoFormOpen,
  onTogglePhotoForm,
  photoUrlInput,
  onChangePhotoUrlInput,
  photoCaption,
  onChangePhotoCaption,
  photoDate,
  onChangePhotoDate,
  photoScope,
  onChangePhotoScope,
  photoError,
  onFileUpload,
  onAddPhoto,
  visiblePhotos,
  onUpdateMonth,
  renderVisionCanvas,
  boardFullscreen,
  onCloseBoardFullscreen,
  lightboxPhoto,
  onOpenLightboxPhoto,
  onCloseLightboxPhoto,
}: MonthVisionSectionProps) {
  return (
    <>
      <section className="card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif-display text-2xl sm:text-3xl font-semibold flex items-center gap-2">
              <Camera className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              Vizijų lenta ir nuotraukų juosta
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {galleryMode === 'lenta'
                ? 'Tempkite nuotraukas ir mintis pele arba pirštu · Keiskite dydį, kampą arba atverkite per visą ekraną.'
                : 'Šio mėnesio akimirkų ir užrašų juosta.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg p-0.5 border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <button
                type="button"
                onClick={() => onChangeGalleryMode('lenta')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: galleryMode === 'lenta' ? 'var(--surface-hover)' : 'transparent',
                  color: galleryMode === 'lenta' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                <Layers className="w-3.5 h-3.5" />
                Vizijų lenta
              </button>
              <button
                type="button"
                onClick={() => onChangeGalleryMode('juosta')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: galleryMode === 'juosta' ? 'var(--surface-hover)' : 'transparent',
                  color: galleryMode === 'juosta' ? 'var(--text)' : 'var(--text-muted)',
                }}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Juosta
              </button>
            </div>
            <button type="button" onClick={onToggleNoteForm} className="btn-ghost text-xs">
              <StickyNote className="w-3.5 h-3.5" />
              Pridėti mintį
            </button>
            <button type="button" onClick={onTogglePhotoForm} className="btn-primary text-xs">
              <ImagePlus className="w-3.5 h-3.5" />
              Pridėti nuotrauką
            </button>
          </div>
        </div>

        {noteFormOpen && (
          <form onSubmit={onAddNoteCard} className="card-soft p-4 space-y-3 animate-fade-in">
            <input
              type="text"
              value={noteCardText}
              onChange={(e) => onChangeNoteCardText(e.target.value)}
              placeholder="Trumpa minties kortelė..."
              className="input-field"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onCloseNoteForm} className="btn-ghost text-xs">
                Atšaukti
              </button>
              <button type="submit" disabled={!noteCardText.trim()} className="btn-primary text-xs">
                Pridėti
              </button>
            </div>
          </form>
        )}

        {photoFormOpen && (
          <form onSubmit={onAddPhoto} className="card-soft p-4 space-y-3 animate-fade-in">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="file" accept="image/*" onChange={onFileUpload} className="input-field !py-1.5 text-xs" />
              <input
                type="url"
                value={photoUrlInput.startsWith('data:') ? '' : photoUrlInput}
                onChange={(e) => onChangePhotoUrlInput(e.target.value)}
                placeholder="Arba nuotraukos nuoroda https://..."
                className="input-field text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <input
                type="text"
                value={photoCaption}
                onChange={(e) => onChangePhotoCaption(e.target.value)}
                placeholder="Prierašas..."
                className="input-field text-sm"
              />
              <input
                type="date"
                min={toDateKey(selectedYear, selectedMonth, 1)}
                max={toDateKey(selectedYear, selectedMonth, daysInMonth)}
                value={photoDate}
                onChange={(e) => onChangePhotoDate(e.target.value)}
                className="input-field text-sm"
              />
              <div className="flex items-center justify-between gap-2">
                <ScopeSelector value={photoScope} onChange={onChangePhotoScope} compact />
                <button type="submit" className="btn-primary text-xs shrink-0">
                  Išsaugoti
                </button>
              </div>
            </div>
            {photoError && (
              <p className="text-xs" style={{ color: 'var(--danger)' }}>
                {photoError}
              </p>
            )}
          </form>
        )}

        {galleryMode === 'juosta' ? (
          visiblePhotos.length === 0 ? (
            <div className="card-soft p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Šiam mėnesiui nuotraukų dar nėra. Pridėkite pirmą akimirką viršuje.
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
              {visiblePhotos.map((photo) => (
                <figure
                  key={photo.id}
                  className="w-64 sm:w-72 shrink-0 snap-start rounded-xl overflow-hidden border card-interactive"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
                >
                  {photo.isNoteCard || !photo.imageUrl ? (
                    <div className="aspect-[3/2] p-5 flex items-center justify-center text-center font-sans not-italic text-base font-semibold leading-relaxed">
                      „{photo.caption}“
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenLightboxPhoto({ imageUrl: photo.imageUrl, caption: photo.caption, date: photo.date })}
                      className="block w-full aspect-[3/2] overflow-hidden cursor-pointer"
                    >
                      <img src={photo.imageUrl} alt={photo.caption} className="w-full h-full object-cover transition-transform duration-300 hover:scale-105" />
                    </button>
                  )}
                  <figcaption className="p-3 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{photo.caption}</p>
                      <button
                        type="button"
                        onClick={() => onUpdateMonth((m) => ({ ...m, photos: m.photos.filter((p) => p.id !== photo.id) }))}
                        className="p-1 opacity-60 hover:opacity-100 cursor-pointer"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: 'var(--text-subtle)' }}>{formatShortLithuanianDate(photo.date)}</span>
                      <ScopeBadge scope={photo.scope} />
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )
        ) : (
          renderVisionCanvas(false)
        )}
      </section>

      {boardFullscreen &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex flex-col justify-center p-4 sm:p-6 animate-fade-in"
            style={{ backgroundColor: 'rgba(5, 6, 9, 0.94)', backdropFilter: 'blur(12px)' }}
            onClick={onCloseBoardFullscreen}
          >
            <div className="w-full max-w-6xl mx-auto space-y-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em]" style={{ color: 'var(--accent)' }}>
                    Vizijų lenta · 2027
                  </p>
                  <h3 className="font-serif-display text-3xl font-semibold leading-none mt-0.5">
                    {MONTHS_LT[selectedMonth - 1]}
                  </h3>
                </div>
                <button type="button" onClick={onCloseBoardFullscreen} className="btn-ghost !p-2" aria-label="Uždaryti pilną ekraną">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderVisionCanvas(true)}
            </div>
          </div>,
          document.body
        )}

      {lightboxPhoto &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
            style={{ backgroundColor: 'rgba(4, 5, 8, 0.9)', backdropFilter: 'blur(8px)' }}
            onClick={onCloseLightboxPhoto}
          >
            <div className="card max-w-2xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <img src={lightboxPhoto.imageUrl} alt={lightboxPhoto.caption} className="w-full max-h-[70dvh] object-contain bg-black/50" />
              <div className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{lightboxPhoto.caption}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {formatLithuanianDate(lightboxPhoto.date)}
                  </p>
                </div>
                <button type="button" onClick={onCloseLightboxPhoto} className="btn-ghost !p-2" aria-label="Uždaryti nuotrauką">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
