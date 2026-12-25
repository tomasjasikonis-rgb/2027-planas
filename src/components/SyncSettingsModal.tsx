import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  RefreshCw,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AppData,
  ColorMode,
  PeriodicReminderSettings,
  PersonRole,
  PushSubscriptionRecord,
  SyncStatus,
  ThemeId,
  VisibilityScope,
} from '../types';
import {
  type AuthUserInfo,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  type RoomSecurityMeta,
} from '../lib/firebase';
import { getCurrentDevicePushEndpoint } from '../lib/pushNotifications';
import { getScopeLabels } from '../lib/storage';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { GoogleAuthPanel } from './sync-settings/GoogleAuthPanel';
import { PushAndRemindersPanel } from './sync-settings/PushAndRemindersPanel';
import { ThemePickerSection } from './sync-settings/ThemePickerSection';
import { DataManagementSection } from './sync-settings/DataManagementSection';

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
  authUser: AuthUserInfo | null;
  authBusy: boolean;
  authError: string;
  needsStandaloneBrowser: boolean;
  onSignInGoogle: () => Promise<boolean>;
  onSignOutGoogle: () => Promise<void>;
  roomSecurityMeta: RoomSecurityMeta | null;
  isRoomOwner: boolean;
  onInvitePartnerEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveInvitedEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  syncStatus: SyncStatus;
  syncMessage: string;
  lastSyncedAt: string | null;
  onForceSync: () => void;
  onClearDemoData: () => void;
  onRestoreDemoData: () => void;
  onImportData: (imported: AppData) => void;
  localBackupMeta?: { savedAt: string; reason: string } | null;
  onRestoreLocalBackup?: () => boolean;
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
  authUser,
  authBusy,
  authError,
  needsStandaloneBrowser,
  onSignInGoogle,
  onSignOutGoogle,
  roomSecurityMeta,
  isRoomOwner,
  onInvitePartnerEmail,
  onRemoveInvitedEmail,
  syncStatus,
  syncMessage,
  lastSyncedAt,
  onForceSync,
  onClearDemoData,
  onRestoreDemoData,
  onImportData,
  localBackupMeta,
  onRestoreLocalBackup,
  onSavePushSubscription,
  onRemovePushEndpoints,
  onUpdatePeriodicReminder,
}: SyncSettingsModalProps) {
  const [roomInput, setRoomInput] = useState(roomCode);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ data: AppData; summary: string } | null>(null);
  const [devicePushEndpoint, setDevicePushEndpoint] = useState<string | null>(null);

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
                  backgroundColor:
                    syncStatus === 'synced'
                      ? 'var(--rest-soft)'
                      : syncStatus === 'error'
                        ? 'var(--danger-soft)'
                        : syncStatus === 'auth_required'
                          ? 'var(--accent-soft)'
                          : 'var(--surface-soft)',
                  color:
                    syncStatus === 'synced'
                      ? 'var(--rest)'
                      : syncStatus === 'error'
                        ? 'var(--danger)'
                        : syncStatus === 'auth_required'
                          ? 'var(--accent)'
                          : 'var(--text-muted)',
                }}
              >
                {syncStatus === 'synced' ? (
                  <><Cloud className="w-3.5 h-3.5" /> Sinchronizuota</>
                ) : syncStatus === 'connecting' ? (
                  <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Jungiamasi...</>
                ) : syncStatus === 'auth_required' ? (
                  <><CloudOff className="w-3.5 h-3.5" /> Reikia „Google“ prisijungimo</>
                ) : (
                  <><CloudOff className="w-3.5 h-3.5" /> Vietinis režimas</>
                )}
              </span>
            </div>

            <GoogleAuthPanel
              firebaseAvailable={firebaseAvailable}
              authUser={authUser}
              authBusy={authBusy}
              authError={authError}
              needsStandaloneBrowser={needsStandaloneBrowser}
              onSignInGoogle={onSignInGoogle}
              onSignOutGoogle={onSignOutGoogle}
              roomCode={roomCode}
              roomSecurityMeta={roomSecurityMeta}
              isRoomOwner={isRoomOwner}
              onInvitePartnerEmail={onInvitePartnerEmail}
              onRemoveInvitedEmail={onRemoveInvitedEmail}
            />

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
                  {firebaseAvailable && authUser && (
                    <button type="button" onClick={onForceSync} className="btn-ghost !py-1 !px-2.5 !text-xs">
                      <RefreshCw className="w-3.5 h-3.5" />
                      Sinchronizuoti
                    </button>
                  )}
                </div>
              </div>
            )}
            {syncMessage && <p className="text-xs" style={{ color: syncStatus === 'error' ? 'var(--danger)' : 'var(--text-muted)' }}>{syncMessage}</p>}

            <PushAndRemindersPanel
              data={data}
              role={role}
              devicePushEndpoint={devicePushEndpoint}
              onChangeDevicePushEndpoint={setDevicePushEndpoint}
              onSavePushSubscription={onSavePushSubscription}
              onRemovePushEndpoints={onRemovePushEndpoints}
              onUpdatePeriodicReminder={onUpdatePeriodicReminder}
            />
          </section>

          <ThemePickerSection
            theme={theme}
            onSelectTheme={onSelectTheme}
            colorMode={colorMode}
            onChangeColorMode={onChangeColorMode}
          />

          <DataManagementSection
            data={data}
            confirmClear={confirmClear}
            onSetConfirmClear={setConfirmClear}
            pendingImport={pendingImport}
            onSetPendingImport={setPendingImport}
            onClearDemoData={onClearDemoData}
            onRestoreDemoData={onRestoreDemoData}
            onImportData={onImportData}
            localBackupMeta={localBackupMeta}
            onRestoreLocalBackup={onRestoreLocalBackup}
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
