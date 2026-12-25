import React, { useEffect, useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { AppData, MonthPhoto, PersonRole, ViewMode, VisibilityScope } from '../../types';
import { formatShortLithuanianDate } from '../../lib/dates2027';
import { createId } from '../../lib/storage';
import { ScopeBadge, ScopeSelector } from '../ScopeBadge';

interface ExpandedVisionPanelProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedDate: string;
  selectedMonth: number;
  previewPhoto: MonthPhoto | null;
  onSelectPreviewPhoto: (photo: MonthPhoto | null) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onCompressImage: (file: File) => Promise<string>;
}

export function ExpandedVisionPanel({
  data,
  role,
  viewMode,
  onChangeViewMode,
  selectedDate,
  selectedMonth,
  previewPhoto,
  onSelectPreviewPhoto,
  onUpdateData,
  onCompressImage,
}: ExpandedVisionPanelProps) {
  const [visionCaption, setVisionCaption] = useState('');
  const [visionUrl, setVisionUrl] = useState('');
  const [visionScope, setVisionScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useEffect(() => {
    setVisionScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const allVisionPhotos: { month: number; photo: MonthPhoto }[] = [];
  for (let m = 1; m <= 12; m++) {
    const photos = data.months[m]?.photos ?? [];
    for (const p of photos) {
      if (p.isNoteCard || !p.imageUrl) continue;
      const allowed =
        viewMode === 'as'
          ? p.scope === 'as' && p.owner === role
          : (p.scope === 'as' && p.owner === role) || p.scope === 'bendras';
      if (allowed) allVisionPhotos.push({ month: m, photo: p });
    }
  }

  const handleDeletePhoto = (month: number, photoId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.filter((p) => p.id !== photoId),
        },
      },
    }));
    if (previewPhoto?.id === photoId) onSelectPreviewPhoto(null);
  };

  const handleUpdatePhotoCaption = (month: number, photoId: string, caption: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.map((p) => (p.id === photoId ? { ...p, caption } : p)),
        },
      },
    }));
  };

  const handleTogglePhotoScope = (month: number, photoId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [month]: {
          ...prev.months[month],
          photos: prev.months[month].photos.map((p) =>
            p.id === photoId ? { ...p, scope: p.scope === 'as' ? 'bendras' : 'as' } : p
          ),
        },
      },
    }));
  };

  const handleAddVisionPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionUrl.trim()) return;
    const newPhoto: MonthPhoto = {
      id: createId('ph'),
      caption: visionCaption.trim() || 'Vizijos akimirka',
      date: selectedDate,
      imageUrl: visionUrl.trim(),
      owner: role,
      scope: visionScope,
    };
    onUpdateData((prev) => ({
      ...prev,
      months: {
        ...prev.months,
        [selectedMonth]: {
          ...prev.months[selectedMonth],
          photos: [newPhoto, ...prev.months[selectedMonth].photos],
        },
      },
    }));
    if (visionScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setVisionCaption('');
    setVisionUrl('');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleAddVisionPhoto}
        className="p-4 rounded-2xl border space-y-3"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
          <ImagePlus className="w-4 h-4" />
          Įkelti naują vizijos nuotrauką
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                const dataUrl = await onCompressImage(f);
                setVisionUrl(dataUrl);
                if (!visionCaption.trim()) setVisionCaption(f.name.replace(/\.[^.]+$/, ''));
              } catch {
                // ignore
              }
            }}
            className="input-field !py-1.5 text-xs"
          />
          <input
            type="url"
            value={visionUrl.startsWith('data:') ? '' : visionUrl}
            onChange={(e) => setVisionUrl(e.target.value)}
            placeholder="Arba nuotraukos nuoroda https://..."
            className="input-field text-xs"
          />
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <input
            type="text"
            value={visionCaption}
            onChange={(e) => setVisionCaption(e.target.value)}
            placeholder="Vizijos pavadinimas (pvz., Mūsų namai 2027, Kelionė į kalnus)..."
            className="input-field flex-1 text-sm"
          />
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <ScopeSelector value={visionScope} onChange={setVisionScope} compact />
            <button type="submit" disabled={!visionUrl.trim()} className="btn-primary text-xs shrink-0">
              <Plus className="w-4 h-4" />
              Įkelti
            </button>
          </div>
        </div>
      </form>

      {previewPhoto && (
        <div className="p-4 rounded-2xl border space-y-3 animate-fade-in" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--accent)' }}>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-sm">{previewPhoto.caption}</span>
            <button type="button" onClick={() => onSelectPreviewPhoto(null)} className="btn-ghost !py-1 !px-2 text-xs">
              Uždaryti peržiūrą
            </button>
          </div>
          <img src={previewPhoto.imageUrl} alt={previewPhoto.caption} className="w-full max-h-[42dvh] object-contain rounded-xl bg-black/30" />
        </div>
      )}

      {allVisionPhotos.length === 0 ? (
        <div className="p-10 rounded-2xl border border-dashed text-center text-sm" style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}>
          Kol kas nėra įkeltų vizijų nuotraukų. Įkelkite pirmą viršuje!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allVisionPhotos.map(({ month, photo }) => (
            <div
              key={photo.id}
              className="rounded-2xl border overflow-hidden flex flex-col"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: photo.scope === 'bendras' ? 'color-mix(in srgb, var(--shared) 45%, var(--border))' : 'var(--border)',
              }}
            >
              <button
                type="button"
                onClick={() => onSelectPreviewPhoto(photo)}
                className="w-full aspect-[4/3] overflow-hidden cursor-pointer bg-black/20"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.caption}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </button>
              <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <input
                  type="text"
                  value={photo.caption}
                  onChange={(e) => handleUpdatePhotoCaption(month, photo.id, e.target.value)}
                  className="input-field !py-1.5 text-xs font-medium"
                  aria-label="Nuotraukos pavadinimas"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePhotoScope(month, photo.id)}
                      className="cursor-pointer"
                      title="Spustelėkite pakeisti tarp Aš ir Mūsų"
                    >
                      <ScopeBadge scope={photo.scope} />
                    </button>
                    <span className="text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                      {formatShortLithuanianDate(photo.date)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(month, photo.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer hover:brightness-110"
                    style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--danger)', color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Ištrinti
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
