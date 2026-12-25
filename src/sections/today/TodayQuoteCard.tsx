import React from 'react';
import { ChevronLeft, ChevronRight, Minus, Pencil, Plus } from 'lucide-react';
import { ViewMode, VisibilityScope } from '../../types';
import { TodayCardSize } from '../../lib/todayLayout';
import { ScopeSelector } from '../../components/ScopeBadge';

interface TodayQuoteCardProps {
  wrapperProps: React.HTMLAttributes<HTMLElement> & { ref?: React.Ref<HTMLElement> };
  editToolbar: React.ReactNode;
  headerButton: React.ReactNode;
  collapsed: boolean;
  onToggleCollapse: () => void;
  cardSize: TodayCardSize;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  activeModeColor: string;
  scopeLabels: { as: string; bendras: string };
  activeQuote: { text: string; author: string };
  safeQuoteIndex: number;
  quotePoolLength: number;
  onPrevQuote: () => void;
  onNextQuote: () => void;
  quoteFormOpen: boolean;
  quoteDraft: string;
  quoteAuthorDraft: string;
  quoteScope: VisibilityScope;
  onToggleQuoteForm: () => void;
  onChangeQuoteDraft: (val: string) => void;
  onChangeQuoteAuthorDraft: (val: string) => void;
  onChangeQuoteScope: (scope: VisibilityScope) => void;
  onAddCustomQuote: (e: React.FormEvent) => void;
  dailyInsight: string;
  onChangeDailyInsight: (val: string) => void;
}

export function TodayQuoteCard({
  wrapperProps,
  editToolbar,
  headerButton,
  collapsed,
  onToggleCollapse,
  cardSize,
  viewMode,
  onChangeViewMode,
  activeModeColor,
  scopeLabels,
  activeQuote,
  safeQuoteIndex,
  quotePoolLength,
  onPrevQuote,
  onNextQuote,
  quoteFormOpen,
  quoteDraft,
  quoteAuthorDraft,
  quoteScope,
  onToggleQuoteForm,
  onChangeQuoteDraft,
  onChangeQuoteAuthorDraft,
  onChangeQuoteScope,
  onAddCustomQuote,
  dailyInsight,
  onChangeDailyInsight,
}: TodayQuoteCardProps) {
  return (
    <section {...wrapperProps}>
      {editToolbar}
      <div className="flex items-center justify-between gap-2">
        {headerButton}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          {collapsed ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
        </button>
      </div>

      {!collapsed &&
        (cardSize === 'S' ? (
          <div className="space-y-2">
            <blockquote
              className="pl-3 py-0.5 border-l-[3px] rounded-r-lg"
              style={{ borderColor: activeModeColor }}
            >
              <p
                className="font-sans not-italic text-xs font-semibold leading-snug line-clamp-2"
                style={{ color: 'var(--text)' }}
                title={activeQuote.text}
              >
                „{activeQuote.text}“
              </p>
            </blockquote>
            <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate font-medium">— {activeQuote.author}</span>
              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onPrevQuote}
                  className="p-0.5 rounded hover:text-[var(--accent)] cursor-pointer"
                  title="Ankstesnė citata"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onNextQuote}
                  className="p-0.5 rounded hover:text-[var(--accent)] cursor-pointer"
                  title="Kita citata"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeViewMode('as')}
                  className="px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: viewMode === 'as' ? 'var(--accent-soft)' : 'transparent',
                    borderColor: viewMode === 'as' ? 'var(--accent)' : 'var(--border)',
                    color: viewMode === 'as' ? 'var(--accent)' : 'var(--text-subtle)',
                  }}
                >
                  {scopeLabels.as}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('musu')}
                  className="px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: viewMode === 'musu' ? 'var(--shared-soft)' : 'transparent',
                    borderColor: viewMode === 'musu' ? 'var(--shared)' : 'var(--border)',
                    color: viewMode === 'musu' ? 'var(--shared)' : 'var(--text-subtle)',
                  }}
                >
                  {scopeLabels.bendras}
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleQuoteForm}
                className="text-[11px] font-medium cursor-pointer hover:underline"
                style={{ color: 'var(--accent)' }}
              >
                + Savo mintis
              </button>
            </div>

            {quoteFormOpen && (
              <form
                onSubmit={onAddCustomQuote}
                className="space-y-2 p-2.5 rounded-xl border animate-fade-in"
                style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
              >
                <textarea
                  rows={2}
                  value={quoteDraft}
                  onChange={(e) => onChangeQuoteDraft(e.target.value)}
                  placeholder="Įrašykite savo citatą arba mintį..."
                  className="input-field !py-1.5 text-xs resize-none"
                  autoFocus
                />
                <input
                  type="text"
                  value={quoteAuthorDraft}
                  onChange={(e) => onChangeQuoteAuthorDraft(e.target.value)}
                  placeholder="Autorius arba šaltinis (nebūtina)"
                  className="input-field !py-1 text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <ScopeSelector value={quoteScope} onChange={onChangeQuoteScope} compact />
                  <button type="submit" disabled={!quoteDraft.trim()} className="btn-primary !py-1 !px-2.5 text-xs">
                    Išsaugoti
                  </button>
                </div>
              </form>
            )}

            <blockquote
              className="pl-3.5 py-1 border-l-[3px] space-y-1.5 rounded-r-lg"
              style={{ borderColor: activeModeColor }}
            >
              <p
                className="font-sans not-italic font-semibold leading-relaxed tracking-[-0.01em] text-[15px] sm:text-base"
                style={{ color: 'var(--text)' }}
              >
                „{activeQuote.text}“
              </p>
              <footer className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                — {activeQuote.author}
              </footer>
            </blockquote>

            <div className="pt-2.5 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
              <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                <Pencil className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <input
                  type="text"
                  value={dailyInsight}
                  onChange={(e) => onChangeDailyInsight(e.target.value)}
                  placeholder="Šiandienos įžvalga: pvz., judėti ramiai..."
                  className="w-full bg-transparent outline-none text-[13px] font-medium"
                  style={{ color: 'var(--text)' }}
                />
              </label>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={onPrevQuote}
                  className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors hover:text-[var(--accent)]"
                  style={{ color: 'var(--text-muted)' }}
                  title="Grįžti prie ankstesnės citatos"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Ankstesnė
                </button>
                <span className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-subtle)' }}>
                  {safeQuoteIndex + 1} / {quotePoolLength}
                </span>
                <button
                  type="button"
                  onClick={onNextQuote}
                  className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors hover:text-[var(--accent)]"
                  style={{ color: 'var(--text-muted)' }}
                  title="Kita citata"
                >
                  Kita
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
    </section>
  );
}
