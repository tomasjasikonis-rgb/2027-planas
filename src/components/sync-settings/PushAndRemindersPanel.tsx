import { useState } from 'react';
import { Bell, BellOff, Clock, Send } from 'lucide-react';
import {
  AppData,
  PeriodicReminderFilter,
  PeriodicReminderSettings,
  PersonRole,
  PushSubscriptionRecord,
} from '../../types';
import {
  getPushEnvironmentInfo,
  isWebPushConfigured,
  sendWebPushNotification,
  subscribeCurrentDeviceToPush,
  unsubscribeCurrentDeviceFromPush,
} from '../../lib/pushNotifications';
import { getPeriodicReminderSettings, getRoleDisplayName } from '../../lib/storage';

interface PushAndRemindersPanelProps {
  data: AppData;
  role: PersonRole;
  devicePushEndpoint: string | null;
  onChangeDevicePushEndpoint: (ep: string | null) => void;
  onSavePushSubscription: (targetRole: PersonRole, sub: PushSubscriptionRecord) => void;
  onRemovePushEndpoints: (targetRole: PersonRole, endpoints: string[]) => void;
  onUpdatePeriodicReminder: (targetRole: PersonRole, settings: PeriodicReminderSettings) => void;
}

export function PushAndRemindersPanel({
  data,
  role,
  devicePushEndpoint,
  onChangeDevicePushEndpoint,
  onSavePushSubscription,
  onRemovePushEndpoints,
  onUpdatePeriodicReminder,
}: PushAndRemindersPanelProps) {
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [nudgeTestBusy, setNudgeTestBusy] = useState(false);
  const [nudgeFeedback, setNudgeFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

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
      onChangeDevicePushEndpoint(res.subscription.endpoint);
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
    onChangeDevicePushEndpoint(null);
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

  const nudge = getPeriodicReminderSettings(data, role);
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
    <>
      {/* Tikri telefono / naršyklės Push pranešimai */}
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

      {/* Periodiniai paprasti priminimai apie nepadarytus darbus (be žadintuvo) */}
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
    </>
  );
}
