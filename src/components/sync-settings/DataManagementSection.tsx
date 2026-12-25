import React, { useRef, useState } from 'react';
import { Download, History, RotateCcw, Trash2, Upload } from 'lucide-react';
import { AppData } from '../../types';

interface DataManagementSectionProps {
  data: AppData;
  confirmClear: boolean;
  onSetConfirmClear: (v: boolean) => void;
  pendingImport: { data: AppData; summary: string } | null;
  onSetPendingImport: (v: { data: AppData; summary: string } | null) => void;
  onClearDemoData: () => void;
  onRestoreDemoData: () => void;
  onImportData: (imported: AppData) => void;
  localBackupMeta?: { savedAt: string; reason: string } | null;
  onRestoreLocalBackup?: () => boolean;
}

export function DataManagementSection({
  data,
  confirmClear,
  onSetConfirmClear,
  pendingImport,
  onSetPendingImport,
  onClearDemoData,
  onRestoreDemoData,
  onImportData,
  localBackupMeta,
  onRestoreLocalBackup,
}: DataManagementSectionProps) {
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aiskumo-metai-2027-kopija-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as Partial<AppData>;
        if (!parsed || parsed.version !== 1 || !parsed.days || !parsed.months || !parsed.mountain) {
          setImportFeedback({ type: 'err', text: 'Netinkamas failas – pasirinkite „Aiškumo Metai 2027“ JSON kopiją.' });
          return;
        }
        const dayCount = Object.keys(parsed.days).length;
        const listCount = Array.isArray(parsed.lists) ? parsed.lists.length : 0;
        const weekCount = Array.isArray(parsed.weeklyItems) ? parsed.weeklyItems.length : 0;
        onSetPendingImport({
          data: parsed as AppData,
          summary: `${dayCount} d. įrašų, ${weekCount} savaitės planų, ${listCount} sąrašo eilučių`,
        });
      } catch {
        setImportFeedback({ type: 'err', text: 'Nepavyko perskaityti failo – patikrinkite, ar tai tvarkingas JSON.' });
      }
    };
    reader.onerror = () => setImportFeedback({ type: 'err', text: 'Nepavyko nuskaityti pasirinkto failo.' });
    reader.readAsText(file);
  };

  return (
    <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
      <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        4. Duomenų valdymas
      </h3>
      <div className="flex flex-wrap gap-2.5">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => onSetConfirmClear(true)}
            className="btn-ghost"
            style={{ color: 'var(--danger)', borderColor: 'var(--danger-soft)' }}
          >
            <Trash2 className="w-4 h-4" />
            Išvalyti demonstracinius duomenis
          </button>
        ) : (
          <div
            className="w-full p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--danger-soft)', borderColor: 'var(--danger)' }}
          >
            <span className="text-xs sm:text-sm font-medium">
              Ar tikrai norite pradėti nuo švaraus 2027 m. lapo? (Prieš tai automatiškai išsaugosime atsarginę kopiją.)
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" onClick={() => onSetConfirmClear(false)} className="btn-ghost !py-1.5 !px-3 !text-xs">
                Atšaukti
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearDemoData();
                  onSetConfirmClear(false);
                  setImportFeedback({ type: 'ok', text: 'Duomenys išvalyti. Ankstesnė būsena išsaugota automatinėje atsarginėje kopijoje.' });
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: 'var(--danger)', color: 'var(--accent-contrast)' }}
              >
                Taip, išvalyti
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onRestoreDemoData();
            onSetConfirmClear(false);
          }}
          className="btn-ghost"
        >
          <RotateCcw className="w-4 h-4" />
          Atkurti 2027 m. pavyzdžius
        </button>

        <button type="button" onClick={handleExportJson} className="btn-ghost">
          <Download className="w-4 h-4" />
          Atsisiųsti JSON kopiją
        </button>

        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          onChange={handleImportFileChange}
          className="hidden"
        />
        <button type="button" onClick={() => importInputRef.current?.click()} className="btn-ghost">
          <Upload className="w-4 h-4" />
          Įkelti kopiją (JSON)
        </button>

        {localBackupMeta && onRestoreLocalBackup && (
          <button
            type="button"
            onClick={() => {
              const ok = onRestoreLocalBackup();
              setImportFeedback(
                ok
                  ? { type: 'ok', text: 'Atkurta paskutinė automatinė atsarginė kopija.' }
                  : { type: 'err', text: 'Nepavyko atkurti atsarginės kopijos.' }
              );
            }}
            className="btn-ghost"
            title={`${localBackupMeta.reason} (${new Date(localBackupMeta.savedAt).toLocaleString('lt-LT')})`}
          >
            <History className="w-4 h-4" />
            Atkurti paskutinę kopiją ({new Date(localBackupMeta.savedAt).toLocaleTimeString('lt-LT', { hour: '2-digit', minute: '2-digit' })})
          </button>
        )}
      </div>

      {pendingImport && (
        <div
          className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
          style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' }}
        >
          <div className="text-xs sm:text-sm space-y-0.5">
            <p className="font-semibold">Atkurti duomenis iš kopijos?</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Failo turinys: {pendingImport.summary}. Dabartiniai įrašai prieš keičiant bus automatiškai išsaugoti atsarginėje kopijoje.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={() => onSetPendingImport(null)} className="btn-ghost !py-1.5 !px-3 !text-xs">
              Atšaukti
            </button>
            <button
              type="button"
              onClick={() => {
                onImportData(pendingImport.data);
                onSetPendingImport(null);
                setImportFeedback({ type: 'ok', text: 'Duomenys sėkmingai atkurti iš atsarginės kopijos.' });
              }}
              className="btn-primary !py-1.5 !px-3 !text-xs"
            >
              Patvirtinti atkūrimą
            </button>
          </div>
        </div>
      )}

      {importFeedback && (
        <p
          className="text-xs font-medium"
          style={{ color: importFeedback.type === 'ok' ? 'var(--rest)' : 'var(--danger)' }}
        >
          {importFeedback.text}
        </p>
      )}
    </section>
  );
}
