import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Cloud,
  CloudOff,
  Copy,
  Download,
  Moon,
  Palette,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AppData,
  ColorMode,
  PeriodicReminderFilter,
  PeriodicReminderSettings,
  PersonRole,
  PushSubscriptionRecord,
  SyncStatus,
  ThemeId,
  VisibilityScope,
} from '../types';
import { generateRoomCode, isValidRoomCode, normalizeRoomCode } from '../lib/firebase';
import {
  getCurrentDevicePushEndpoint,
  getPushEnvironmentInfo,
  isWebPushConfigured,
  sendWebPushNotification,
  subscribeCurrentDeviceToPush,
  unsubscribeCurrentDeviceFromPush,
} from '../lib/pushNotifications';
import { getPeriodicReminderSettings, getRoleDisplayName, getScopeLabels, THEMES } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';

interface SyncSettingsModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  onUpdateProfileNames: (names: Record<PersonRole, string>) => void;
  onUpdateScopeLabels: (labels: Record<VisibilityScope, string>) => void;
  theme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
  colorMode: ColorMode;
  onChangeColorMode: (m: ColorMode) => void;
  role: PersonRole;
  onSelectRole: (r: PersonRole) => void;
  roomCode: string;
  onSaveRoomCode: (code: string) => void;
  firebaseAvailable: boolean;
  syncStatus: SyncStatus;
  syncMessage: string;
  lastSyncedAt: string | null;
  onForceSync: () => void;
  onClearDemoData: () => void;
  onRestoreDemoData: () => void;
  onImportData: (imported: AppData) => void;
  onSavePushSubscription: (targetRole: PersonRole, sub: PushSubscriptionRecord) => void;
  onRemovePushEndpoints: (targetRole: PersonRole, endpoints: string[]) => void;
  onUpdatePeriodicReminder: (targetRole: PersonRole, settings: PeriodicReminderSettings) => void;
}

export function SyncSettingsModal({
  open,
  onClose,
  data,
  onUpdateProfileNames,
  onUpdateScopeLabels,
  theme,
  onSelectTheme,
  colorMode,
  onChangeColorMode,
  role,
  onSelectRole,
  roomCode,
  onSaveRoomCode,
  firebaseAvailable,
  syncStatus,
  syncMessage,
  lastSyncedAt,
  onForceSync,
  onClearDemoData,
  onRestoreDemoData,
  onImportData,
  onSavePushSubscription,
  onRemovePushEndpoints,
  onUpdatePeriodicReminder,
}: SyncSettingsModalProps) {
  const [roomInput, setRoomInput] = useState(roomCode);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ data: AppData; summary: string } | null>(null);
  const [importFeedback, setImportFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [devicePushEndpoint, setDevicePushEndpoint] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [nudgeTestBusy, setNudgeTestBusy] = useState(false);
  const [nudgeFeedback, setNudgeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useMobileBackClose(open, () => {
    if (pendingImport) setPendingImport(null);
    else if (confirmClear) setConfirmClear(false);
    else onClose();
  });
  const [nameAs, setNameAs] = useState(data.profileNames.as);
  const [namePartner, setNamePartner] = useState(data.profileNames.partneris);
  const currentScopeLabels = getScopeLabels(data);
  const [labelAs, setLabelAs] = useState(currentScopeLabels.as);
  const [labelShared, setLabelShared] = useState(currentScopeLabels.bendras);

  useEffect(() => {
    if (!open) return;
    setNameAs(data.profileNames.as);
    setNamePartner(data.profileNames.partneris);
    const next = getScopeLabels(data);
    setLabelAs(next.as);
    setLabelShared(next.bendras);
    setRoomInput(roomCode);
    setConfirmClear(false);
    setPendingImport(null);
    setImportFeedback(null);
    setPushFeedback(null);
    setNudgeFeedback(null);
    void getCurrentDevicePushEndpoint().then((ep) => setDevicePushEndpoint(ep));
  }, [open, data, roomCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (pendingImport) setPendingImport(null);
        else if (confirmClear) setConfirmClear(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, confirmClear, pendingImport, onClose]);

  if (!open) return null;

  const normalizedInput = normalizeRoomCode(roomInput);
  const inputValid = isValidRoomCode(normalizedInput);

  const handleCopyCode = async () => {
    if (!roomCode) return;
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyInviteLink = async () => {
    if (!roomCode) return;
    try {
      const inviteUrl = `${window.location.origin}${window.location.pathname}?kambarys=${encodeURIComponent(roomCode)}`;
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // ignore
    }
  };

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
        setPendingImport({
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

  const handleSaveNames = () => {
    onUpdateProfileNames({
      as: nameAs.trim() || 'Aš',
      partneris: namePartner.trim() || 'Partneris',
    });
  };

  const handleSaveScopeLabels = () => {
    onUpdateScopeLabels({
      as: labelAs.trim() || 'Aš',
      bendras: labelShared.trim() || 'Mūsų',
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(5, 7, 12, 0.78)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Nustatymai ir sinchronizacija"
      onClick={onClose}
    >
      <div className="card w-full max-w-xl max-h-[90dvh] overflow-y-auto p-5 sm:p-6 animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold">
              Nustatymai ir sinchronizacija
            </h2>
            <p className="text-sm mt-0.5" style={{ color: 'var(--text-muted)' }}>
              Tema, rolė, kambario kodas ir demonstracinių duomenų valdymas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl transition-colors cursor-pointer"
            style={{ backgroundColor: 'var(--surface-soft)', color: 'var(--text-muted)' }}
            aria-label="Uždaryti langą"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6 mt-5">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              1. Kas dabar planuoja?
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['as', 'partneris'] as PersonRole[]).map((r) => {
                const active = role === r;
                const label = r === 'as' ? 'Aš' : 'Partneris';
                const customName = data.profileNames[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onSelectRole(r)}
                    className="p-3.5 rounded-2xl border text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-soft)',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-semibold text-sm">
                        {r === 'as' ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
                        {label}
                      </span>
                      {active && <Check className="w-4 h-4" style={{ color: 'var(--accent)' }} />}
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      {customName !== label
                        ? `Vardas: ${customName}`
                        : r === 'as'
                          ? `Matote „${currentScopeLabels.as}“ ir „${currentScopeLabels.bendras}“ įrašus`
                          : `Partnerio asmeniniai ir „${currentScopeLabels.bendras}“ įrašai`}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 items-end">
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Rodomas vardas („Aš“)
                </label>
                <input
                  type="text"
                  value={nameAs}
                  onChange={(e) => setNameAs(e.target.value)}
                  onBlur={handleSaveNames}
                  className="input-field text-sm"
                  placeholder="Aš"
                />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Rodomas vardas („Partneris“)
                </label>
                <input
                  type="text"
                  value={namePartner}
                  onChange={(e) => setNamePartner(e.target.value)}
                  onBlur={handleSaveNames}
                  className="input-field text-sm"
                  placeholder="Partneris"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1 items-end">
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Asmeninės žymos pavadinimas
                </label>
                <input
                  type="text"
                  value={labelAs}
                  onChange={(e) => setLabelAs(e.target.value)}
                  onBlur={handleSaveScopeLabels}
                  className="input-field text-sm"
                  placeholder="Aš"
                />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Bendros žymos pavadinimas
                </label>
                <input
                  type="text"
                  value={labelShared}
                  onChange={(e) => setLabelShared(e.target.value)}
                  onBlur={handleSaveScopeLabels}
                  className="input-field text-sm"
                  placeholder="Mūsų"
                />
              </div>
            </div>
          </section>

          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
                2. Bendras kambarys
              </h3>
              <span
                className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium"
                style={{
                  backgroundColor: syncStatus === 'synced' ? 'var(--rest-soft)' : syncStatus === 'error' ? 'var(--danger-soft)' : 'var(--surface-soft)',
                  color: syncStatus === 'synced' ? 'var(--rest)' : syncStatus === 'error' ? 'var(--danger)' : 'var(--text-muted)',
                }}
              >
                {syncStatus === 'synced' ? (
                  <><Cloud className="w-3.5 h-3.5" /> Sinchronizuota</>
                ) : syncStatus === 'connecting' ? (
                  <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Jungiamasi...</>
                ) : (
                  <><CloudOff className="w-3.5 h-3.5" /> Vietinis režimas</>
                )}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(normalizeRoomCode(e.target.value))}
                placeholder="Pvz. AISKUMAS-2027"
                className="input-field font-mono tracking-wider uppercase"
              />
              <button type="button" onClick={() => setRoomInput(generateRoomCode())} className="btn-ghost whitespace-nowrap">
                <Sparkles className="w-4 h-4" />
                Generuoti
              </button>
              <button
                type="button"
                onClick={() => onSaveRoomCode(normalizedInput)}
                disabled={Boolean(roomInput) && !inputValid}
                className="btn-primary whitespace-nowrap"
              >
                {normalizedInput ? 'Prijungti' : 'Atjungti'}
              </button>
            </div>

            {roomCode && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <span style={{ color: 'var(--text-muted)' }}>
                  Aktyvus kambarys: <strong style={{ color: 'var(--text)' }}>{roomCode}</strong>
                  {lastSyncedAt && <> · {new Date(lastSyncedAt).toLocaleTimeString('lt-LT', { hour: '2-digit', minute: '2-digit' })}</>}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={handleCopyCode} className="btn-ghost !py-1 !px-2.5 !text-xs">
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Nukopijuota' : 'Kopijuoti kodą'}
                  </button>
                  <button type="button" onClick={handleCopyInviteLink} className="btn-ghost !py-1 !px-2.5 !text-xs">
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Nuoroda nukopijuota' : 'Pakvietimo nuoroda'}
                  </button>
                  {firebaseAvailable && (
                    <button type="button" onClick={onForceSync} className="btn-ghost !py-1 !px-2.5 !text-xs">
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sinchronizuoti
                    </button>
                  )}
                </div>
              </div>
            )}
            {syncMessage && <p className="text-xs" style={{ color: syncStatus === 'error' ? 'var(--danger)' : 'var(--text-muted)' }}>{syncMessage}</p>}

            {/* Tikri telefono / naršyklės Push pranešimai */}
            {(() => {
              const pushEnv = getPushEnvironmentInfo();
              const pushConfigured = isWebPushConfigured();
              const mySubs = data.pushSubscriptions?.[role] ?? [];
              const otherRole: PersonRole = role === 'as' ? 'partneris' : 'as';
              const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];
              const partnerDisplay = getRoleDisplayName(data, otherRole);
              const myDisplay = getRoleDisplayName(data, role);
              const thisDeviceRegistered = Boolean(
                devicePushEndpoint && mySubs.some((s) => s.endpoint === devicePushEndpoint)
              );

              const handleEnablePush = async () => {
                setPushBusy(true);
                setPushFeedback(null);
                const res = await subscribeCurrentDeviceToPush();
                setPushBusy(false);
                if (res.ok) {
                  setDevicePushEndpoint(res.subscription.endpoint);
                  onSavePushSubscription(role, res.subscription);
                  setPushFeedback({
                    type: 'ok',
                    text: `Push pranešimai įjungti (${res.subscription.deviceLabel}) – dabar gausite pranešimus net užrakintame ekrane!`,
                  });
                } else {
                  setPushFeedback({ type: 'err', text: res.error });
                }
              };

              const handleDisablePush = async () => {
                setPushBusy(true);
                setPushFeedback(null);
                const endpoint = (await unsubscribeCurrentDeviceFromPush()) ?? devicePushEndpoint;
                setPushBusy(false);
                setDevicePushEndpoint(null);
                if (endpoint) {
                  onRemovePushEndpoints(role, [endpoint]);
                }
                setPushFeedback({ type: 'ok', text: 'Push pranešimai šiame įrenginyje išjungti.' });
              };

              const handleTestPushSelf = async () => {
                const targetSubs = devicePushEndpoint
                  ? mySubs.filter((s) => s.endpoint === devicePushEndpoint)
                  : mySubs;
                if (!targetSubs.length) return;
                setPushBusy(true);
                setPushFeedback(null);
                const res = await sendWebPushNotification({
                  subscriptions: targetSubs,
                  title: 'Aiškumo Metai 2027 · Testas',
                  body: `Puiku, ${myDisplay}! Tikri Push pranešimai šiame įrenginyje veikia.`,
                  url: '/',
                  tag: 'push-self-test',
                });
                setPushBusy(false);
                if (res.expiredEndpoints.length) {
                  onRemovePushEndpoints(role, res.expiredEndpoints);
                }
                if (res.ok) {
                  setPushFeedback({ type: 'ok', text: 'Bandomasis pranešimas išsiųstas! Patikrinkite pranešimų juostą.' });
                } else {
                  setPushFeedback({ type: 'err', text: res.error ?? 'Nepavyko išsiųsti bandomojo pranešimo.' });
                }
              };

              return (
                <div
                  className="p-3.5 rounded-2xl border space-y-2.5"
                  style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {thisDeviceRegistered ? (
                        <Bell className="w-3.5 h-3.5" style={{ color: 'var(--rest)' }} />
                      ) : (
                        <BellOff className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                      )}
                      Tikri telefono pranešimai (Push)
                    </span>
                    <span
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: thisDeviceRegistered ? 'var(--rest-soft)' : 'var(--bg-elevated)',
                        color: thisDeviceRegistered ? 'var(--rest)' : 'var(--text-muted)',
                      }}
                    >
                      {thisDeviceRegistered ? 'Įjungta šiame įrenginyje' : 'Neįjungta'}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {partnerSubs.length > 0 ? (
                      <>
                        <strong style={{ color: 'var(--text)' }}>{partnerDisplay}</strong> pasiekiamas (-a) per Push ({partnerSubs.map((s) => s.deviceLabel).join(', ')}).
                      </>
                    ) : (
                      <>
                        <strong style={{ color: 'var(--text)' }}>{partnerDisplay}</strong> dar neįjungė Push savo įrenginyje – paprašykite jo (-s) paspausti šį mygtuką savo telefone.
                      </>
                    )}
                  </p>

                  {pushEnv.isIOS && !pushEnv.isStandalone && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--accent)' }}>
                      iPhone telefone atidarykite programėlę per pradinio ekrano piktogramą (Safari → Dalintis → Pridėti prie pradinio ekrano), kad veiktų Push pranešimai.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    {!thisDeviceRegistered ? (
                      <button
                        type="button"
                        onClick={() => void handleEnablePush()}
                        disabled={pushBusy || !pushConfigured}
                        className="btn-primary !py-1.5 !px-3 !text-xs"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        {pushBusy ? 'Jungiama...' : 'Įjungti Push šiame įrenginyje'}
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleTestPushSelf()}
                          disabled={pushBusy}
                          className="btn-ghost !py-1.5 !px-3 !text-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {pushBusy ? 'Siunčiama...' : 'Bandomasis pranešimas'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDisablePush()}
                          disabled={pushBusy}
                          className="btn-ghost !py-1.5 !px-3 !text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <BellOff className="w-3.5 h-3.5" />
                          Išjungti
                        </button>
                      </>
                    )}
                  </div>

                  {pushFeedback && (
                    <p
                      className="text-xs font-medium"
                      style={{ color: pushFeedback.type === 'ok' ? 'var(--rest)' : 'var(--danger)' }}
                    >
                      {pushFeedback.text}
                    </p>
                  )}
                </div>
              );
            })()}

            {/* Periodiniai paprasti priminimai apie nepadarytus darbus (be žadintuvo) */}
            {(() => {
              const nudge = getPeriodicReminderSettings(data, role);
              const myDisplay = getRoleDisplayName(data, role);
              const mySubs = data.pushSubscriptions?.[role] ?? [];
              const updateNudge = (patch: Partial<PeriodicReminderSettings>) => {
                const nextStart = patch.startHour ?? nudge.startHour;
                const nextEnd = Math.max(nextStart, patch.endHour ?? nudge.endHour);
                onUpdatePeriodicReminder(role, {
                  ...nudge,
                  ...patch,
                  startHour: nextStart,
                  endHour: nextEnd,
                });
              };

              const slotLabels: string[] = [];
              for (let h = nudge.startHour; h <= nudge.endHour; h += nudge.intervalHours) {
                slotLabels.push(`${String(h).padStart(2, '0')}:00`);
              }

              const handleSendSampleNudge = async () => {
                const targetSubs = devicePushEndpoint
                  ? mySubs.filter((s) => s.endpoint === devicePushEndpoint)
                  : mySubs;
                if (!targetSubs.length) return;
                setNudgeTestBusy(true);
                setNudgeFeedback(null);
                const res = await sendWebPushNotification({
                  subscriptions: targetSubs,
                  title:
                    nudge.filter === 'important'
                      ? '📋 Liko 2 svarbūs darbai'
                      : '📋 Liko 2 nepadaryti darbai',
                  body: '🔴 Pavyzdys: Labai skubu · ⚡ Pavyzdys: Būtina (paprastas pranešimas be žadintuvo)',
                  url: '/',
                  tag: `nudge-${role}`,
                  urgent: false,
                });
                setNudgeTestBusy(false);
                if (res.expiredEndpoints.length) {
                  onRemovePushEndpoints(role, res.expiredEndpoints);
                }
                if (res.ok) {
                  setNudgeFeedback({
                    type: 'ok',
                    text: 'Išsiųstas bandomasis paprastas pranešimas (be žadintuvo).',
                  });
                } else {
                  setNudgeFeedback({
                    type: 'err',
                    text: res.error ?? 'Nepavyko išsiųsti pranešimo.',
                  });
                }
              };

              return (
                <div
                  className="p-3.5 rounded-2xl border space-y-3"
                  style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                        Periodiniai priminimai ({myDisplay})
                      </span>
                      <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                        Paprastas telefono pranešimas (ne žadintuvas), kol šiandien lieka nebaigtų darbų.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={nudge.enabled}
                      onClick={() => updateNudge({ enabled: !nudge.enabled })}
                      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer"
                      style={{
                        backgroundColor: nudge.enabled ? 'var(--accent)' : 'var(--bg-elevated)',
                        borderColor: nudge.enabled ? 'var(--accent)' : 'var(--border-strong)',
                      }}
                      title={nudge.enabled ? 'Išjungti periodinius priminimus' : 'Įjungti periodinius priminimus'}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full transition-transform ${
                          nudge.enabled ? 'translate-x-5.5' : 'translate-x-1'
                        }`}
                        style={{
                          backgroundColor: nudge.enabled ? 'var(--accent-contrast)' : 'var(--text-muted)',
                        }}
                      />
                    </button>
                  </div>

                  {nudge.enabled && (
                    <div className="space-y-2.5 pt-1 border-t" style={{ borderColor: 'var(--border)' }}>
                      <div className="space-y-1">
                        <span className="block text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                          Apie ką priminti
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: 'important', label: 'Tik „Būtina“ ir „Labai skubu“' },
                              { id: 'all', label: 'Visos nepadarytos užduotys' },
                            ] as { id: PeriodicReminderFilter; label: string }[]
                          ).map((opt) => {
                            const active = nudge.filter === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateNudge({ filter: opt.id })}
                                className="px-2.5 py-1.5 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer"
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <span className="block text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            Kas kiek laiko
                          </span>
                          <div className="grid grid-cols-4 gap-1">
                            {([1, 2, 3, 4] as const).map((hrs) => {
                              const active = nudge.intervalHours === hrs;
                              return (
                                <button
                                  key={hrs}
                                  type="button"
                                  onClick={() => updateNudge({ intervalHours: hrs })}
                                  className="py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors"
                                  style={{
                                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-elevated)',
                                    borderColor: active ? 'var(--accent)' : 'var(--border)',
                                    color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                                  }}
                                >
                                  {hrs} val.
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <span className="block text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                            Dienos langas (nuo – iki)
                          </span>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={nudge.startHour}
                              onChange={(e) => updateNudge({ startHour: Number(e.target.value) })}
                              className="input-field !py-1.5 !px-2 text-xs flex-1"
                              aria-label="Pradžios valanda"
                            >
                              {Array.from({ length: 16 }, (_, idx) => idx + 6).map((h) => (
                                <option key={h} value={h}>
                                  {String(h).padStart(2, '0')}:00
                                </option>
                              ))}
                            </select>
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              –
                            </span>
                            <select
                              value={nudge.endHour}
                              onChange={(e) => updateNudge({ endHour: Number(e.target.value) })}
                              className="input-field !py-1.5 !px-2 text-xs flex-1"
                              aria-label="Pabaigos valanda"
                            >
                              {Array.from({ length: 18 }, (_, idx) => idx + 6)
                                .filter((h) => h >= nudge.startHour)
                                .map((h) => (
                                  <option key={h} value={h}>
                                    {String(h).padStart(2, '0')}:00
                                  </option>
                                ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          Laikai: <strong style={{ color: 'var(--text)' }}>{slotLabels.join(', ')}</strong>
                        </p>
                        {mySubs.length > 0 && (
                          <button
                            type="button"
                            onClick={() => void handleSendSampleNudge()}
                            disabled={nudgeTestBusy}
                            className="btn-ghost !py-1 !px-2.5 !text-[11px]"
                          >
                            <Send className="w-3 h-3" />
                            {nudgeTestBusy ? 'Siunčiama...' : 'Išbandyti paprastą pranešimą'}
                          </button>
                        )}
                      </div>

                      {nudgeFeedback && (
                        <p
                          className="text-xs font-medium"
                          style={{ color: nudgeFeedback.type === 'ok' ? 'var(--rest)' : 'var(--danger)' }}
                        >
                          {nudgeFeedback.text}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>

          <section className="space-y-3.5 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--accent)' }}>
                <Palette className="w-4 h-4" />
                3. Spalvinė tema (10 paletių)
              </h3>
              <div className="inline-flex rounded-xl p-0.5 border gap-0.5" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}>
                <button
                  type="button"
                  onClick={() => onChangeColorMode('dark')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: colorMode === 'dark' ? 'var(--accent)' : 'transparent',
                    color: colorMode === 'dark' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  <Moon className="w-3 h-3" />
                  Naktis
                </button>
                <button
                  type="button"
                  onClick={() => onChangeColorMode('light')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: colorMode === 'light' ? 'var(--accent)' : 'transparent',
                    color: colorMode === 'light' ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  <Sun className="w-3 h-3" />
                  Diena
                </button>
              </div>
            </div>

            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Kiekviena iš 10 temų turi savo unikalų <strong>Nakties</strong> ir <strong>Dienos</strong> režimą.
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {THEMES.map((t) => {
                const active = theme === t.id;
                const preview = colorMode === 'dark' ? t.darkPreview : t.lightPreview;
                const swatches = colorMode === 'dark' ? t.darkSwatches : t.lightSwatches;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectTheme(t.id)}
                    className="group p-2.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-soft)',
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      boxShadow: active ? '0 0 0 1px var(--accent)' : 'none',
                    }}
                  >
                    <div
                      className="h-8 rounded-xl mb-2 px-2 flex items-center justify-between border"
                      style={{
                        background: preview,
                        borderColor: colorMode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="h-3 w-7 rounded-md block shadow-sm" style={{ backgroundColor: swatches[1] }} />
                        <span className="h-3 w-7 rounded-md block shadow-sm" style={{ backgroundColor: swatches[2] }} />
                      </div>
                      {active && (
                        <span
                          className="w-4.5 h-4.5 rounded-full flex items-center justify-center"
                          style={{ backgroundColor: swatches[1], color: colorMode === 'dark' ? '#09101c' : '#ffffff' }}
                        >
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-xs sm:text-sm leading-tight truncate">{t.name}</p>
                    <p className="text-[10.5px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                      {t.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-sm font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              4. Duomenų valdymas
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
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
                    Ar tikrai norite pradėti nuo švaraus 2027 m. lapo?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => setConfirmClear(false)} className="btn-ghost !py-1.5 !px-3 !text-xs">
                      Atšaukti
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearDemoData();
                        setConfirmClear(false);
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
                  setConfirmClear(false);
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
            </div>

            {pendingImport && (
              <div
                className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent)' }}
              >
                <div className="text-xs sm:text-sm space-y-0.5">
                  <p className="font-semibold">Atkurti duomenis iš kopijos?</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Failo turinys: {pendingImport.summary}. Dabartiniai vietiniai įrašai bus pakeisti.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => setPendingImport(null)} className="btn-ghost !py-1.5 !px-3 !text-xs">
                    Atšaukti
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onImportData(pendingImport.data);
                      setPendingImport(null);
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
        </div>
      </div>
    </div>,
    document.body
  );
}
