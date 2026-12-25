import React from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X } from 'lucide-react';
import { VisibilityScope, YearSpanKind } from '../../types';
import { MAX_DATE_KEY, MIN_DATE_KEY } from '../../lib/dates2027';
import { ScopeBadge, ScopeSelector } from '../../components/ScopeBadge';
import { SPAN_KIND_META } from './mountainHelpers';

interface YearEventModalProps {
  open: boolean;
  editingEventId: string | null;
  evTitle: string;
  evStart: string;
  evEnd: string;
  evKind: YearSpanKind;
  evScope: VisibilityScope;
  onChangeTitle: (val: string) => void;
  onChangeStart: (val: string) => void;
  onChangeEnd: (val: string) => void;
  onChangeKind: (kind: YearSpanKind) => void;
  onChangeScope: (scope: VisibilityScope) => void;
  onDelete: () => void;
  onSave: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function YearEventModal({
  open,
  editingEventId,
  evTitle,
  evStart,
  evEnd,
  evKind,
  evScope,
  onChangeTitle,
  onChangeStart,
  onChangeEnd,
  onChangeKind,
  onChangeScope,
  onDelete,
  onSave,
  onClose,
}: YearEventModalProps) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-fade-in"
      style={{ backgroundColor: 'rgba(4, 5, 8, 0.82)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <form onSubmit={onSave} onClick={(e) => e.stopPropagation()} className="card w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-display text-2xl font-semibold">
            {editingEventId ? 'Redaguoti metų įvykį' : 'Naujas metų įvykis'}
          </h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg cursor-pointer" style={{ color: 'var(--text-muted)' }} aria-label="Uždaryti">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input type="text" value={evTitle} onChange={(e) => onChangeTitle(e.target.value)} placeholder="Pavadinimas..." className="input-field" required autoFocus />
        <div className="grid grid-cols-2 gap-3">
          <input type="date" min={MIN_DATE_KEY} max={MAX_DATE_KEY} value={evStart} onChange={(e) => onChangeStart(e.target.value)} className="input-field text-xs" />
          <input type="date" min={MIN_DATE_KEY} max={MAX_DATE_KEY} value={evEnd} onChange={(e) => onChangeEnd(e.target.value)} className="input-field text-xs" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(SPAN_KIND_META) as YearSpanKind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onChangeKind(k)}
              className="px-2.5 py-1 rounded-lg border text-xs cursor-pointer"
              style={{
                backgroundColor: evKind === k ? SPAN_KIND_META[k].bg : 'var(--bg-elevated)',
                borderColor: evKind === k ? SPAN_KIND_META[k].border : 'var(--border)',
              }}
            >
              {SPAN_KIND_META[k].label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
          {editingEventId ? (
            <button type="button" onClick={onDelete} className="btn-ghost text-xs" style={{ color: 'var(--danger)' }}>
              <Trash2 className="w-3.5 h-3.5" />
              Ištrinti
            </button>
          ) : (
            <ScopeBadge scope={evScope} />
          )}
          <div className="flex items-center gap-2">
            <ScopeSelector value={evScope} onChange={onChangeScope} compact />
            <button type="submit" className="btn-primary text-xs">
              Išsaugoti
            </button>
          </div>
        </div>
      </form>
    </div>,
    document.body
  );
}
