import { useEffect, useState } from 'react';
import { ArrowRight, Check, Plus, Quote, Trash2 } from 'lucide-react';
import { AppData, DailyTask, EveningPace, PersonDayLog, PersonRole, ViewMode, VisibilityScope } from '../../types';
import { MAX_DATE_KEY } from '../../lib/dates2027';
import { createId } from '../../lib/storage';
import { ScopeBadge, ScopeSelector, useScopeLabels } from '../ScopeBadge';

interface ExpandedQuotePanelProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  autoQuotes: { text: string; author: string }[];
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

export function ExpandedQuotePanel({
  data,
  role,
  viewMode,
  onChangeViewMode,
  autoQuotes,
  onUpdateData,
}: ExpandedQuotePanelProps) {
  const scopeLabels = useScopeLabels();
  const [newQuoteText, setNewQuoteText] = useState('');
  const [newQuoteAuthor, setNewQuoteAuthor] = useState('');
  const [newQuoteScope, setNewQuoteScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  useEffect(() => {
    setNewQuoteScope(viewMode === 'musu' ? 'bendras' : 'as');
  }, [viewMode]);

  const visibleCustomQuotes = (data.customQuotes ?? []).filter((q) =>
    viewMode === 'as' ? q.scope === 'as' && q.owner === role : (q.scope === 'as' && q.owner === role) || q.scope === 'bendras'
  );

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!newQuoteText.trim()) return;
          onUpdateData((prev) => ({
            ...prev,
            customQuotes: [
              {
                id: createId('qt'),
                text: newQuoteText.trim(),
                author: newQuoteAuthor.trim() || (newQuoteScope === 'bendras' ? `${scopeLabels.bendras} mintis` : `${scopeLabels.as} mintis`),
                scope: newQuoteScope,
                owner: role,
              },
              ...(prev.customQuotes ?? []),
            ],
          }));
          if (newQuoteScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
          setNewQuoteText('');
          setNewQuoteAuthor('');
        }}
        className="p-4 rounded-2xl border space-y-3"
        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
      >
        <textarea
          rows={2}
          value={newQuoteText}
          onChange={(e) => setNewQuoteText(e.target.value)}
          placeholder="Pridėkite savo motyvacinę citatą arba mintį..."
          className="input-field resize-none text-sm"
        />
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <input
            type="text"
            value={newQuoteAuthor}
            onChange={(e) => setNewQuoteAuthor(e.target.value)}
            placeholder="Autorius arba pastaba (nebūtina)"
            className="input-field flex-1 text-xs"
          />
          <div className="flex items-center justify-between sm:justify-end gap-2">
            <ScopeSelector value={newQuoteScope} onChange={setNewQuoteScope} compact />
            <button type="submit" disabled={!newQuoteText.trim()} className="btn-primary text-xs shrink-0">
              <Plus className="w-4 h-4" />
              Išsaugoti
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3">
        <h4 className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
          Jūsų įkeltos mintys ir citatos ({visibleCustomQuotes.length})
        </h4>
        {visibleCustomQuotes.length === 0 ? (
          <p className="text-xs italic" style={{ color: 'var(--text-subtle)' }}>
            Dar neįkėlėte savo citatų – pridėkite pirmą viršuje.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleCustomQuotes.map((q) => (
              <div key={q.id} className="p-4 rounded-2xl border space-y-2" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}>
                <div className="flex items-start justify-between gap-2">
                  <ScopeBadge scope={q.scope} />
                  <button
                    type="button"
                    onClick={() => onUpdateData((prev) => ({ ...prev, customQuotes: (prev.customQuotes ?? []).filter((x) => x.id !== q.id) }))}
                    className="p-1 cursor-pointer"
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="font-sans not-italic text-[15px] sm:text-base font-semibold leading-relaxed tracking-[-0.01em]">„{q.text}“</p>
                <p className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                  — {q.author}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
        <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Quote className="w-3.5 h-3.5" />
          Automatinės dienos citatos ({autoQuotes.length})
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {autoQuotes.map((q, i) => (
            <div key={i} className="p-3.5 rounded-xl border" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
              <p className="font-sans not-italic text-sm font-medium leading-relaxed">„{q.text}“</p>
              <p className="text-xs font-semibold mt-1.5" style={{ color: 'var(--text-muted)' }}>
                — {q.author}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ExpandedEveningPanelProps {
  log: PersonDayLog;
  selectedDate: string;
  undoneTasks: DailyTask[];
  onUpdatePersonLog: (updater: (prev: PersonDayLog) => PersonDayLog) => void;
  onMoveUndoneToTomorrow: () => void;
}

export function ExpandedEveningPanel({
  log,
  selectedDate,
  undoneTasks,
  onUpdatePersonLog,
  onMoveUndoneToTomorrow,
}: ExpandedEveningPanelProps) {
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          Kaip praėjo diena?
        </p>
        <div className="grid grid-cols-3 gap-2.5">
          {(
            [
              { id: 'ramiai', label: 'Ramiai' },
              { id: 'produktyviai', label: 'Produktyviai' },
              { id: 'intensyviai', label: 'Intensyviai' },
            ] as { id: EveningPace; label: string }[]
          ).map((opt) => {
            const active = log.eveningPace === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdatePersonLog((prev) => ({ ...prev, eveningPace: opt.id }))}
                className="py-3 px-4 rounded-xl border text-sm font-semibold cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: active ? 'var(--accent)' : 'var(--border)',
                  color: active ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold uppercase tracking-wider block" style={{ color: 'var(--text-muted)' }}>
          Kas šiandien pavyko geriausiai?
        </label>
        <textarea
          rows={3}
          value={log.eveningBestWin ?? ''}
          onChange={(e) => onUpdatePersonLog((prev) => ({ ...prev, eveningBestWin: e.target.value }))}
          placeholder="Aprašykite, kuo šiandien džiaugiatės..."
          className="input-field resize-none text-sm"
        />
      </div>

      <div className="p-4 rounded-2xl border space-y-3" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold">Neįvykdytos užduotys ({undoneTasks.length})</span>
          {undoneTasks.length > 0 && selectedDate < MAX_DATE_KEY && (
            <button type="button" onClick={onMoveUndoneToTomorrow} className="btn-primary text-xs">
              Perkelti visas į rytojų
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {undoneTasks.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--rest)' }}>
            Visos šiandienos užduotys užbaigtos!
          </p>
        ) : (
          <ul className="space-y-1.5">
            {undoneTasks.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-xs py-1">
                <span>• {t.text}</span>
                <ScopeBadge scope={t.scope} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onUpdatePersonLog((prev) => ({ ...prev, eveningCompleted: !prev.eveningCompleted }))}
          className="btn-primary"
        >
          <Check className="w-4 h-4" />
          {log.eveningCompleted ? 'Dienos apžvalga užbaigta' : 'Užbaigti dienos apžvalgą'}
        </button>
      </div>
    </div>
  );
}
