import {
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  LayoutGrid,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AppData, PartnerPing, PersonRole, ViewMode } from '../../types';
import { addDays, formatLithuanianDate, MAX_DATE_KEY, MIN_DATE_KEY } from '../../lib/dates2027';
import {
  getPushEnvironmentInfo,
  isWebPushConfigured,
} from '../../lib/pushNotifications';
import { ALL_TODAY_CARDS, isDefaultDesktopLayout, TodayCardId, TodayDesktopLayout } from '../../lib/todayLayout';
import { MiniCalendarPopover } from '../../components/MiniCalendarPopover';
import { SwipeablePartnerPing } from '../../components/SwipeablePartnerPing';

interface TodayHeaderAndPingsProps {
  data: AppData;
  role: PersonRole;
  otherRole: PersonRole;
  viewMode: ViewMode;
  activeModeColor: string;
  scopeLabels: { as: string; bendras: string };
  selectedDate: string;
  defaultToday: string;
  onChangeDate: (date: string) => void;
  activeReminderBanner: { id: string; text: string; time: string } | null;
  onSnoozeActiveReminder: () => void;
  onDismissActiveReminder: () => void;
  incomingPings: PartnerPing[];
  partnerName: string;
  onMarkPingSeen: (pingId: string) => void;
  showPartnerBanner: boolean;
  partnerPct: number;
  partnerDone: number;
  partnerTasksCount: number;
  cheerSent: boolean;
  onSendCheer: () => void;
  onDismissPartnerBanner: () => void;
  pingFormOpen: boolean;
  pingDraft: string;
  pingSentNotice: string | null;
  devicePushEndpoint: string | null;
  pushBusy: boolean;
  pushNotice: { type: 'ok' | 'err'; text: string } | null;
  onTogglePingForm: () => void;
  onClosePingForm: () => void;
  onChangePingDraft: (val: string) => void;
  onSendPartnerPing: (text: string) => void;
  onEnableDevicePush: () => void;
  isDesktop: boolean;
  layoutEditMode: boolean;
  desktopLayout: TodayDesktopLayout;
  onToggleLayoutEditMode: () => void;
  onResetDesktopLayout: () => void;
  onShowCard: (cardId: TodayCardId) => void;
}

export function TodayHeaderAndPings({
  data,
  role,
  otherRole,
  viewMode,
  activeModeColor,
  scopeLabels,
  selectedDate,
  defaultToday,
  onChangeDate,
  activeReminderBanner,
  onSnoozeActiveReminder,
  onDismissActiveReminder,
  incomingPings,
  partnerName,
  onMarkPingSeen,
  showPartnerBanner,
  partnerPct,
  partnerDone,
  partnerTasksCount,
  cheerSent,
  onSendCheer,
  onDismissPartnerBanner,
  pingFormOpen,
  pingDraft,
  pingSentNotice,
  devicePushEndpoint,
  pushBusy,
  pushNotice,
  onTogglePingForm,
  onClosePingForm,
  onChangePingDraft,
  onSendPartnerPing,
  onEnableDevicePush,
  isDesktop,
  layoutEditMode,
  desktopLayout,
  onToggleLayoutEditMode,
  onResetDesktopLayout,
  onShowCard,
}: TodayHeaderAndPingsProps) {
  const mySubs = data.pushSubscriptions?.[role] ?? [];
  const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];
  const thisDeviceRegistered = Boolean(
    devicePushEndpoint && mySubs.some((s) => s.endpoint === devicePushEndpoint)
  );
  const pushEnv = getPushEnvironmentInfo();
  const pushConfigured = isWebPushConfigured();

  return (
    <>
      {/* Švelnus priminimo pranešimas, kai ateina užduoties priminimo laikas (su +10 min. Snausti) */}
      {activeReminderBanner && (
        <div className="flex justify-center animate-fade-in">
          <div
            className="inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--text)',
            }}
          >
            <BellRing className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>
              Priminimas <strong>{activeReminderBanner.time}</strong>: {activeReminderBanner.text}
            </span>
            <button
              type="button"
              onClick={onSnoozeActiveReminder}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', color: 'var(--text)' }}
              title="Atidėti priminimą 10 minučių"
            >
              <Clock className="w-3 h-3" />
              Snausti +10 min.
            </button>
            <button
              type="button"
              onClick={onDismissActiveReminder}
              className="p-1.5 rounded-lg cursor-pointer hover:bg-black/15"
              aria-label="Uždaryti priminimą"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Gautos gyvos žinutės / priminimai nuo partnerio */}
      {incomingPings.length > 0 && (
        <div className="space-y-2 animate-fade-in overflow-x-clip -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-0.5 -my-0.5">
          {incomingPings.slice(0, 3).map((ping) => (
            <SwipeablePartnerPing
              key={ping.id}
              ping={ping}
              partnerName={partnerName}
              onDismiss={onMarkPingSeen}
            />
          ))}
        </div>
      )}

      {/* Tylus partnerio motyvacinis pranešimas viršuje */}
      {showPartnerBanner && (
        <div className="flex justify-center animate-fade-in">
          <div
            className="inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 rounded-2xl border text-xs sm:text-[13px]"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--accent-soft) 55%, var(--surface))',
              borderColor: 'color-mix(in srgb, var(--accent) 32%, var(--border))',
            }}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>
              <strong>{partnerName}</strong> dienos progresas jau <strong>{partnerPct} %</strong> (atlikta {partnerDone} iš {partnerTasksCount} užduočių!)
            </span>
            <button
              type="button"
              onClick={onSendCheer}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer transition-all hover:brightness-110"
              style={{
                backgroundColor: cheerSent ? 'var(--rest-soft)' : 'var(--shared-soft)',
                borderColor: cheerSent ? 'var(--rest)' : 'var(--shared)',
                color: cheerSent ? 'var(--rest)' : 'var(--shared)',
              }}
            >
              <Heart className="w-3 h-3 fill-current" />
              {cheerSent ? 'Palaikymas išsiųstas' : 'Nusiųsti palaikymą'}
            </button>
            <button
              type="button"
              onClick={onDismissPartnerBanner}
              className="p-1 rounded-lg opacity-65 hover:opacity-100 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Uždaryti pranešimą"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Lygiuota dienos antraštė + Mini kalendorius + Grįžti į šiandieną + Greitas priminimas partneriui */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3.5 pb-1">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] uppercase tracking-[0.22em] font-semibold" style={{ color: activeModeColor }}>
              Šiandiena · {viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}
            </p>
            <button
              type="button"
              onClick={onTogglePingForm}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)] active:scale-95"
              style={{
                backgroundColor: pingSentNotice ? 'var(--rest-soft)' : 'var(--surface-soft)',
                borderColor: pingSentNotice ? 'var(--rest)' : 'var(--border)',
                color: pingSentNotice ? 'var(--rest)' : 'var(--text-muted)',
              }}
              title={`Nusiųsti greitą pranešimą (${partnerName})`}
            >
              <BellRing className="w-3 h-3" style={{ color: pingSentNotice ? 'var(--rest)' : 'var(--shared)' }} />
              {pingSentNotice ?? `Priminimas: ${partnerName}`}
            </button>
            <button
              type="button"
              onClick={onToggleLayoutEditMode}
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer transition-all hover:bg-[var(--surface-hover)] active:scale-95"
              style={{
                backgroundColor: layoutEditMode ? 'var(--accent)' : 'var(--surface-soft)',
                borderColor: layoutEditMode ? 'var(--accent)' : 'var(--border)',
                color: layoutEditMode ? 'var(--accent-contrast)' : 'var(--text-muted)',
              }}
              title="Keisti kortelių dydžius (S / M / L) ir vietą šiame kompiuteryje"
            >
              {layoutEditMode ? <Check className="w-3 h-3" /> : <LayoutGrid className="w-3 h-3" style={{ color: 'var(--accent)' }} />}
              {layoutEditMode ? 'Baigti redagavimą' : 'Redaguoti išdėstymą'}
            </button>
            {layoutEditMode && !isDefaultDesktopLayout(desktopLayout) && (
              <button
                type="button"
                onClick={onResetDesktopLayout}
                className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: 'var(--surface-soft)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-muted)',
                }}
                title="Grąžinti pradinį kortelių išdėstymą"
              >
                <RotateCcw className="w-3 h-3" />
                Atstatyti pradinį
              </button>
            )}
          </div>
          <h2 className="font-sans text-2xl sm:text-[30px] font-extrabold tracking-[-0.025em] leading-tight mt-1">
            {formatLithuanianDate(selectedDate)}
          </h2>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onChangeDate(addDays(selectedDate, -1))}
            disabled={selectedDate <= MIN_DATE_KEY}
            className="h-11 w-11 sm:h-[38px] sm:w-[38px] rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-35 hover:bg-[var(--surface-hover)] active:scale-95 transition-all shrink-0"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
            aria-label="Ankstesnė diena"
            title="Ankstesnė diena (←)"
          >
            <ChevronLeft className="w-4.5 h-4.5 sm:w-4 sm:h-4" />
          </button>

          <MiniCalendarPopover selectedDate={selectedDate} onSelectDate={onChangeDate} data={data} />

          <button
            type="button"
            onClick={() => onChangeDate(addDays(selectedDate, 1))}
            disabled={selectedDate >= MAX_DATE_KEY}
            className="h-11 w-11 sm:h-[38px] sm:w-[38px] rounded-xl border flex items-center justify-center cursor-pointer disabled:opacity-35 hover:bg-[var(--surface-hover)] active:scale-95 transition-all shrink-0"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
            aria-label="Kita diena"
            title="Kita diena (→)"
          >
            <ChevronRight className="w-4.5 h-4.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={() => onChangeDate(defaultToday)}
            className="h-11 sm:h-[38px] px-3 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium cursor-pointer transition-all hover:bg-[var(--surface-hover)] active:scale-95 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: selectedDate === defaultToday ? 'var(--accent-soft)' : 'var(--bg-elevated)',
              borderColor: selectedDate === defaultToday ? 'var(--accent)' : 'var(--border)',
              color: selectedDate === defaultToday ? 'var(--accent)' : 'var(--text)',
            }}
            title="Grįžti į šiandieną (T)"
          >
            <span className="sm:hidden">Šiandien</span>
            <span className="hidden sm:inline">Grįžti į šiandieną</span>
          </button>
        </div>
      </div>

      {/* Greitas pranešimo / priminimo siuntimas partneriui */}
      {pingFormOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSendPartnerPing(pingDraft);
          }}
          className="card p-4 space-y-3 animate-fade-in"
          style={{ borderColor: 'var(--shared)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--shared)' }}>
                <BellRing className="w-3.5 h-3.5" />
                Nusiųsti pranešimą · {partnerName}
              </span>
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: partnerSubs.length > 0 ? 'var(--rest-soft)' : 'var(--surface-soft)',
                  color: partnerSubs.length > 0 ? 'var(--rest)' : 'var(--text-muted)',
                }}
              >
                {partnerSubs.length > 0
                  ? `Push aktyvus (${partnerSubs.map((s) => s.deviceLabel).join(', ')})`
                  : `${partnerName} dar neįjungė Push`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {pushConfigured && !thisDeviceRegistered && (
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={onEnableDevicePush}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
                  style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                >
                  {pushBusy ? 'Jungiama...' : 'Įjungti Push šiame įrenginyje'}
                </button>
              )}
              <button
                type="button"
                onClick={onClosePingForm}
                className="p-1 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Uždaryti"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {pushEnv.isIOS && !pushEnv.isStandalone && !thisDeviceRegistered && (
            <p className="text-xs" style={{ color: 'var(--accent)' }}>
              iPhone telefone tikriems Push pranešimams atidarykite programėlę per pradinio ekrano piktogramą (Safari → Dalintis → Pridėti prie pradinio ekrano).
            </p>
          )}
          {pushNotice && (
            <p className="text-xs font-medium" style={{ color: pushNotice.type === 'ok' ? 'var(--rest)' : 'var(--danger)' }}>
              {pushNotice.text}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {['Siunčiu palaikymą ❤️', 'Paskambink, kai galėsi 📞', 'Nepamiršk pirkinių 🛒', 'Grįžtu po 15 min. 🚗'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => onSendPartnerPing(preset)}
                className="px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer transition-colors hover:bg-[var(--surface-hover)] active:scale-95"
                style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                {preset}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={pingDraft}
              onChange={(e) => onChangePingDraft(e.target.value)}
              placeholder={`Parašykite trumpą priminimą (${partnerName})...`}
              className="input-field flex-1 text-sm"
              autoFocus
            />
            <button type="submit" disabled={!pingDraft.trim()} className="btn-primary shrink-0">
              <Send className="w-3.5 h-3.5" />
              Siųsti
            </button>
          </div>
        </form>
      )}

      {/* Kompiuterio išdėstymo redagavimo juosta */}
      {layoutEditMode && isDesktop && (
        <div
          className="hidden xl:flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border text-xs animate-fade-in"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--accent-soft) 55%, var(--surface))',
            borderColor: 'color-mix(in srgb, var(--accent) 40%, var(--border))',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <LayoutGrid className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <span>
              <strong>Išdėstymo redagavimas</strong> (tik šiame kompiuteryje): tempkite korteles arba rinkitės dydį{' '}
              <strong>S</strong> (kompaktiška), <strong>M</strong> (standartinė), <strong>L</strong> (plati) — kortelės pačios glaudžiai susiglaudžia be tarpų.
            </span>
          </div>
          {desktopLayout.hidden.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span style={{ color: 'var(--text-muted)' }}>Paslėptos:</span>
              {desktopLayout.hidden.map((hiddenId) => {
                const meta = ALL_TODAY_CARDS.find((c) => c.id === hiddenId);
                return (
                  <button
                    key={hiddenId}
                    type="button"
                    onClick={() => onShowCard(hiddenId)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold cursor-pointer hover:bg-[var(--surface-hover)]"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text)',
                    }}
                  >
                    <Eye className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                    {meta?.label ?? hiddenId}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
