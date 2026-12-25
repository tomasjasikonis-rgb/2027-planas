import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Loader2, Mic, MicOff, Sparkles, Square, X } from 'lucide-react';
import { AppData, PersonRole, ViewMode } from '../types';
import { getDefault2027Today } from '../lib/dates2027';
import { getRoleDisplayName } from '../lib/storage';
import { removePushEndpoints, sendWebPushNotification } from '../lib/pushNotifications';
import {
  applyVoiceActions,
  describeVoiceAction,
  parseVoiceWithGemini,
  VoiceAction,
} from '../lib/voiceAssistant';
import { useMobileBackClose } from '../hooks/useMobileBackClose';

interface VoiceAssistantModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  selectedDate: string;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onAppliedWithUndo?: (snapshotBefore: AppData, appliedCount: number, summaryLabel?: string) => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const AUTO_EXEC_KEY = 'aiskumo-metai-2027:voice-auto-exec';

const EXAMPLE_PROMPTS = [
  'Rytoj 10 val. svarbi užduotis paskambinti ir į pirkinius pieno 2 l',
  'Kas mėnesį 15 dieną 10 val. primink sumokėti mokesčius',
  'Pažymėk, kad išgėriau 2 stiklines vandens ir nuotaika 5 iš 5',
];

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VoiceAssistantModal({
  open,
  onClose,
  data,
  role,
  viewMode,
  selectedDate,
  onUpdateData,
  onAppliedWithUndo,
}: VoiceAssistantModalProps) {
  useMobileBackClose(open, onClose);

  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [actions, setActions] = useState<VoiceAction[]>([]);
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const [autoExecute, setAutoExecute] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTO_EXEC_KEY) === '1';
    } catch {
      return false;
    }
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalBufferRef = useRef<string>('');
  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      recognitionRef.current = null;
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    setListening(false);
    setInterimText('');
  }, []);

  useEffect(() => {
    if (!open) {
      stopListening();
      setError(null);
      setDoneMessage(null);
    }
  }, [open, stopListening]);

  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleAutoExecute = () => {
    setAutoExecute((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTO_EXEC_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const executeActions = useCallback(
    (itemsToRun: VoiceAction[], summaryLabel?: string) => {
      if (itemsToRun.length === 0) return;
      const otherRole: PersonRole = role === 'as' ? 'partneris' : 'as';
      const myName = getRoleDisplayName(data, role);
      const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];
      const snapshotBefore = data;

      const preview = applyVoiceActions(snapshotBefore, itemsToRun, {
        role,
        viewMode,
        selectedDate,
      });
      const appliedTotal = preview.appliedCount;
      const pingsToPush = preview.partnerMessagesToPush;

      onUpdateData((prev) => {
        const res = applyVoiceActions(prev, itemsToRun, {
          role,
          viewMode,
          selectedDate,
        });
        return res.nextData;
      });

      if (appliedTotal > 0) {
        onAppliedWithUndo?.(snapshotBefore, appliedTotal, summaryLabel);
      }

      if (pingsToPush.length > 0 && partnerSubs.length > 0) {
        for (const msg of pingsToPush) {
          void sendWebPushNotification({
            subscriptions: partnerSubs,
            title: `${myName} · Aiškumo Metai`,
            body: msg,
            url: '/',
            tag: 'partner-ping',
          }).then((res) => {
            if (res.expiredEndpoints.length > 0) {
              onUpdateData((prev) => ({
                ...prev,
                pushSubscriptions: removePushEndpoints(
                  prev.pushSubscriptions,
                  otherRole,
                  res.expiredEndpoints
                ),
              }));
            }
          });
        }
      }

      setActions([]);
      setCheckedMap({});
      setSummary(null);
      setTranscript('');
      setDoneMessage(
        appliedTotal > 0
          ? `Atlikta! Įvykdyta veiksmų: ${appliedTotal}.`
          : 'Veiksmai pritaikyti.'
      );
      window.setTimeout(() => {
        setDoneMessage(null);
        onClose();
      }, 900);
    },
    [data, onAppliedWithUndo, onClose, onUpdateData, role, selectedDate, viewMode]
  );

  const handleAnalyze = useCallback(
    async (overrideText?: string) => {
      stopListening();
      const textToSend = (overrideText ?? `${transcript} ${interimText}`).trim();
      if (!textToSend) {
        setError('Pasakykite arba įrašykite bent vieną sakinį.');
        return;
      }

      setBusy(true);
      setError(null);
      setDoneMessage(null);
      setActions([]);
      setSummary(null);

      const otherRole: PersonRole = role === 'as' ? 'partneris' : 'as';
      const partnerName = getRoleDisplayName(data, otherRole);
      const todayDate = getDefault2027Today();
      const todayTasks = (data.days[selectedDate]?.tasks ?? []).map((t) => ({
        id: t.id,
        text: t.text,
        done: t.done,
      }));
      const existingHabits = (data.habits ?? []).map((h) => ({
        id: h.id,
        title: h.title,
      }));

      const res = await parseVoiceWithGemini({
        text: textToSend,
        todayDate,
        selectedDate,
        role,
        viewMode,
        partnerName,
        existingHabits,
        existingTodayTasks: todayTasks,
      });

      setBusy(false);

      if (!res.ok) {
        setError(res.error || 'Nepavyko apdoroti prašymo.');
        return;
      }

      const parsedActions = res.actions ?? [];
      if (parsedActions.length === 0) {
        setError(res.summary || 'Nepavyko atpažinti konkretaus veiksmo. Pabandykite pasakyti tiksliau.');
        return;
      }

      const hasPartnerPing = parsedActions.some((a) => a.type === 'send_partner_ping');
      if (autoExecute && !hasPartnerPing) {
        executeActions(parsedActions, res.summary);
        return;
      }

      setSummary(
        autoExecute && hasPartnerPing
          ? `${res.summary || 'Paruošta!'} (Žinutę partneriui prašome patvirtinti prieš siunčiant.)`
          : res.summary || null
      );
      setActions(parsedActions);
      const initialChecks: Record<number, boolean> = {};
      parsedActions.forEach((_, idx) => {
        initialChecks[idx] = true;
      });
      setCheckedMap(initialChecks);
    },
    [autoExecute, data, executeActions, interimText, role, selectedDate, stopListening, transcript, viewMode]
  );

  const startListening = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError('Ši naršyklė nepalaiko tiesioginio balso įrašymo. Galite įrašyti tekstą žemiau.');
      return;
    }

    setError(null);
    setDoneMessage(null);
    finalBufferRef.current = transcript.trim();

    const rec = new Ctor();
    rec.lang = 'lt-LT';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let interim = '';
      let finalAdded = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const chunk = ev.results[i][0]?.transcript || '';
        if (ev.results[i].isFinal) {
          finalAdded += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      if (finalAdded.trim()) {
        finalBufferRef.current = `${finalBufferRef.current} ${finalAdded.trim()}`.trim();
        setTranscript(finalBufferRef.current);
      }
      setInterimText(interim.trim());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError('Suteikite naršyklei leidimą naudoti mikrofoną.');
      } else if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
        setError('Nepavyko atpažinti balso. Bandykite dar kartą arba įrašykite tekstą.');
      }
      setListening(false);
    };

    rec.onend = () => {
      recognitionRef.current = null;
      setListening(false);
      setInterimText('');
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError('Nepavyko paleisti mikrofono. Pabandykite dar kartą.');
      setListening(false);
    }
  };

  const handleStopAndAnalyze = () => {
    const combined = `${transcript} ${interimText}`.trim();
    stopListening();
    if (combined) {
      setTranscript(combined);
      void handleAnalyze(combined);
    }
  };

  if (!open) return null;

  const selectedCount = actions.filter((_, i) => checkedMap[i] !== false).length;
  const displayValue = interimText
    ? `${transcript}${transcript ? ' ' : ''}${interimText}`
    : transcript;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(6, 10, 18, 0.72)', backdropFilter: 'blur(6px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text)',
        }}
      >
        {/* Antraštė */}
        <div
          className="flex items-center justify-between gap-3 px-5 py-4 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Sparkles className="w-4.5 h-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold leading-tight">Balso asistentas</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Užduotys, pirkiniai, citatos, dienoraštis, žinutės ir kt.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl cursor-pointer hover:bg-[var(--surface-hover)]"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Uždaryti balso asistentą"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Turinys */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Didelis mikrofono mygtukas */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={listening ? handleStopAndAnalyze : startListening}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 shadow-lg ${
                listening ? 'animate-pulse' : ''
              }`}
              style={{
                backgroundColor: listening ? 'var(--danger)' : 'var(--accent)',
                color: 'var(--accent-contrast)',
                boxShadow: listening
                  ? '0 0 0 10px var(--danger-soft)'
                  : '0 10px 28px -8px var(--accent-glow)',
              }}
              aria-label={listening ? 'Stabdyti ir vykdyti' : 'Pradėti kalbėti'}
            >
              {busy ? (
                <Loader2 className="w-8 h-8 animate-spin" />
              ) : listening ? (
                <Square className="w-7 h-7 fill-current" />
              ) : speechSupported ? (
                <Mic className="w-8 h-8" />
              ) : (
                <MicOff className="w-8 h-8" />
              )}
            </button>
            <p className="text-xs font-medium text-center" style={{ color: 'var(--text-muted)' }}>
              {busy
                ? 'Gemini skirsto tavo prašymą...'
                : listening
                  ? 'Klausau lietuviškai... Baigęs paspausk raudoną mygtuką.'
                  : 'Paspausk mikrofoną ir laisvai pasakyk, ką nori pridėti ar pakeisti'}
            </p>
          </div>

          {/* Teksto laukas (redaguojamas) */}
          <div className="space-y-2">
            <textarea
              rows={3}
              value={displayValue}
              onChange={(e) => {
                setTranscript(e.target.value);
                finalBufferRef.current = e.target.value;
                setInterimText('');
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !busy && displayValue.trim()) {
                  e.preventDefault();
                  void handleAnalyze();
                }
              }}
              placeholder="Pvz.: Rytoj 10 val. svarbi užduotis paskambinti, į pirkinius įdėk pieno 2 l ir sugeneruok citatą apie ramybę..."
              className="input-field w-full text-sm resize-none"
              disabled={busy}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                className="inline-flex items-center gap-2 text-xs cursor-pointer select-none"
                style={{ color: 'var(--text-muted)' }}
                title="Paprastas užduotis ir pirkinius įrašys iškart; žinutėms partneriui vis tiek paprašys patvirtinimo"
              >
                <input
                  type="checkbox"
                  checked={autoExecute}
                  onChange={toggleAutoExecute}
                  className="rounded cursor-pointer accent-[var(--accent)]"
                />
                Greitas režimas (įrašyti iškart)
              </label>

              <div className="flex items-center gap-1.5">
                {displayValue.trim() && !busy && (
                  <button
                    type="button"
                    onClick={() => {
                      setTranscript('');
                      finalBufferRef.current = '';
                      setInterimText('');
                      setError(null);
                    }}
                    className="btn-ghost !py-2 !px-2.5 text-xs"
                  >
                    Išvalyti
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy || !displayValue.trim()}
                  onClick={() => void handleAnalyze()}
                  className="btn-primary !py-2 !px-3.5 text-xs"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  {busy ? 'Apdorojama...' : autoExecute ? 'Įrašyti su Gemini' : 'Išskaidyti su Gemini'}
                </button>
              </div>
            </div>
          </div>

          {/* Pavyzdžiai (kai dar tuščia) */}
          {!displayValue && actions.length === 0 && !doneMessage && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-subtle)' }}>
                Pavyzdžiai (gali spustelėti)
              </p>
              <div className="flex flex-col gap-1.5">
                {EXAMPLE_PROMPTS.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => {
                      setTranscript(ex);
                      finalBufferRef.current = ex;
                    }}
                    className="text-left text-xs px-3 py-2 rounded-xl border cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                    style={{
                      backgroundColor: 'var(--surface-soft)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    „{ex}“
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Klaida */}
          {error && (
            <div
              className="px-3.5 py-2.5 rounded-xl border text-xs font-medium"
              style={{
                backgroundColor: 'var(--danger-soft)',
                borderColor: 'var(--danger)',
                color: 'var(--danger)',
              }}
            >
              {error}
            </div>
          )}

          {/* Sėkmės pranešimas */}
          {doneMessage && (
            <div
              className="px-3.5 py-3 rounded-xl border text-sm font-semibold flex items-center gap-2"
              style={{
                backgroundColor: 'var(--rest-soft)',
                borderColor: 'var(--rest)',
                color: 'var(--rest)',
              }}
            >
              <Check className="w-4 h-4 shrink-0" />
              {doneMessage}
            </div>
          )}

          {/* Atpažintų veiksmų peržiūra */}
          {actions.length > 0 && (
            <div className="space-y-2.5">
              {summary && (
                <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                  {summary}
                </p>
              )}
              <div className="space-y-1.5">
                {actions.map((action, idx) => {
                  const info = describeVoiceAction(action, selectedDate);
                  const checked = checkedMap[idx] !== false;
                  return (
                    <label
                      key={idx}
                      className="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors"
                      style={{
                        backgroundColor: checked ? 'var(--surface-soft)' : 'transparent',
                        borderColor: checked ? 'var(--border-strong)' : 'var(--border)',
                        opacity: checked ? 1 : 0.55,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCheckedMap((prev) => ({ ...prev, [idx]: !checked }))
                        }
                        className="mt-0.5 rounded cursor-pointer accent-[var(--accent)]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <span
                            className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            {info.badge}
                          </span>
                          {info.meta && (
                            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                              {info.meta}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm font-medium break-words">
                          {info.title}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActions([]);
                    setSummary(null);
                  }}
                  className="btn-ghost text-xs"
                >
                  Atšaukti
                </button>
                <button
                  type="button"
                  disabled={selectedCount === 0}
                  onClick={() =>
                    executeActions(
                      actions.filter((_, i) => checkedMap[i] !== false),
                      summary ?? undefined
                    )
                  }
                  className="btn-primary text-xs"
                >
                  <Check className="w-3.5 h-3.5" />
                  Atlikti viską ({selectedCount})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
