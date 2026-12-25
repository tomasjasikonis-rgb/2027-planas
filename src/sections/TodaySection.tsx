import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Heart,
  LayoutGrid,
  Maximize2,
  Moon,
  Quote,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  AppData,
  DailyTask,
  MonthPhoto,
  PersonDayLog,
  PersonRole,
  TaskPriority,
  TimeSlotId,
  ViewMode,
  VisibilityScope,
} from '../types';
import {
  addDays,
  formatLithuanianDate,
  getDefault2027Today,
  getMondayWeekdayIndex,
  getWeekKeyForDate,
  MAX_DATE_KEY,
  MIN_DATE_KEY,
  parseDateKey,
} from '../lib/dates2027';
import { getDayRecord } from '../lib/rhythm';
import { createId, getRoleDisplayName } from '../lib/storage';
import { showLocalPhoneNotification } from '../lib/calendarExport';
import {
  getCurrentDevicePushEndpoint,
  getPushEnvironmentInfo,
  isWebPushConfigured,
  removePushEndpoints,
  sendWebPushNotification,
  subscribeCurrentDeviceToPush,
  upsertPushSubscription,
} from '../lib/pushNotifications';
import { ALL_TODAY_CARDS, isDefaultDesktopLayout } from '../lib/todayLayout';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { useScopeLabels } from '../components/ScopeBadge';
import { MiniCalendarPopover } from '../components/MiniCalendarPopover';
import type { ExpandedCardId } from '../components/TodayExpandedModal';
import { SwipeablePartnerPing } from '../components/SwipeablePartnerPing';
import {
  AUTO_QUOTES,
  COLLAPSE_STORAGE_KEY,
  compressVisionImage,
  getNextPriority,
  playGentleChime,
  UndoToastState,
} from './today/todayHelpers';
import { useTodayBentoLayout } from './today/useTodayBentoLayout';
import { TaskEditDraft, TodayTasksCard } from './today/TodayTasksCard';
import { TodayProgressCard } from './today/TodayProgressCard';
import { TodayFocusCard } from './today/TodayFocusCard';
import { TodayHabitsCard } from './today/TodayHabitsCard';
import { TodayVisionCard } from './today/TodayVisionCard';
import { TodayQuoteCard } from './today/TodayQuoteCard';
import { TodayEveningCard } from './today/TodayEveningCard';

const TodayExpandedModal = lazy(() =>
  import('../components/TodayExpandedModal').then((m) => ({ default: m.TodayExpandedModal }))
);

interface TodaySectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

export function TodaySection({
  data,
  role,
  viewMode,
  onChangeViewMode,
  selectedDate,
  onChangeDate,
  onUpdateData,
}: TodaySectionProps) {
  const scopeLabels = useScopeLabels();
  const defaultToday = getDefault2027Today();
  const dayRecord = getDayRecord(data, selectedDate);
  const log = dayRecord.byPerson[role];
  const { month: selectedMonth } = parseDateKey(selectedDate);
  const selectedWeekKey = getWeekKeyForDate(selectedDate);
  const selectedDayIndex = getMondayWeekdayIndex(selectedDate);

  // Didelis 85–90% išplėstinis kortelės langas (kaip Nustatymai)
  const [expandedCard, setExpandedCard] = useState<ExpandedCardId>(null);

  // Sutraukiamos kortelės ir laiko langai
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(COLLAPSE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, JSON.stringify(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  const toggleCollapse = (key: string) => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  // Kompiuterio išdėstymo redagavimas (2D Bento dėliojimas)
  const {
    isDesktop,
    desktopLayout,
    layoutEditMode,
    setLayoutEditMode,
    dragCardId,
    bentoAnimated,
    bentoContainerRef,
    bentoWidth,
    bentoLayout,
    handleShowCard,
    handleResetDesktopLayout,
    getEffectiveCardSize,
    getCardWrapperProps,
    renderCardEditToolbar,
  } = useTodayBentoLayout(collapsed);

  // Partnerio tylus motyvacinis pranešimas + tiesioginės žinutės (priminimai vienas kitam)
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [pingFormOpen, setPingFormOpen] = useState(false);
  const [pingDraft, setPingDraft] = useState('');
  const [pingSentNotice, setPingSentNotice] = useState<string | null>(null);
  const [devicePushEndpoint, setDevicePushEndpoint] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushNotice, setPushNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const notifiedPingsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    void getCurrentDevicePushEndpoint().then((ep) => setDevicePushEndpoint(ep));
  }, [pingFormOpen]);

  // Užduočių kūrimo ir redagavimo būsenos (be nereikalingo sukūrimo laiko – tik pavadinimas, skubumas, priminimas)
  const [addingSlot, setAddingSlot] = useState<TimeSlotId | null>(null);
  const [slotTitle, setSlotTitle] = useState('');
  const [slotReminder, setSlotReminder] = useState('');
  const [slotPriority, setSlotPriority] = useState<TaskPriority>('normal');
  const [slotScope, setSlotScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  // Užduočių pertempimas pele tarp Ryto / Dienos / Vakaro
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<TimeSlotId | null>(null);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<TaskEditDraft | null>(null);

  // Švelnus priminimo pranešimas pasiekus priminimo laiką
  const [activeReminderBanner, setActiveReminderBanner] = useState<{ id: string; text: string; time: string } | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());

  // Fokusai
  const [focusFormOpen, setFocusFormOpen] = useState(false);
  const [focusInput, setFocusInput] = useState('');

  // Įpročiai
  const [habitFormOpen, setHabitFormOpen] = useState(false);
  const [habitInput, setHabitInput] = useState('');
  const [habitScope, setHabitScope] = useState<VisibilityScope>('as');

  // Vizijų lenta
  const [visionFormOpen, setVisionFormOpen] = useState(false);
  const [visionCaption, setVisionCaption] = useState('');
  const [visionUrl, setVisionUrl] = useState('');
  const [visionLightbox, setVisionLightbox] = useState<MonthPhoto | null>(null);

  // Citatos ir mintys (kasdien parenkama vis kita pagal datą, galima grįžti atgal ← ir eiti tolyn →)
  const daySeedOffset = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < selectedDate.length; i++) hash = (hash * 31 + selectedDate.charCodeAt(i)) % 997;
    return hash;
  }, [selectedDate]);
  const [quoteIdx, setQuoteIdx] = useState<number>(0);

  useEffect(() => {
    setQuoteIdx(0);
  }, [selectedDate]);
  const [quoteFormOpen, setQuoteFormOpen] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [quoteAuthorDraft, setQuoteAuthorDraft] = useState('');
  const [quoteScope, setQuoteScope] = useState<VisibilityScope>(viewMode === 'musu' ? 'bendras' : 'as');

  // Undo (Atšaukti) juosta apačioje
  const [undoToast, setUndoToast] = useState<UndoToastState | null>(null);
  const undoIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const nextDefaultScope: VisibilityScope = viewMode === 'musu' ? 'bendras' : 'as';
    setSlotScope(nextDefaultScope);
    setQuoteScope(nextDefaultScope);
  }, [viewMode]);

  // Klaviatūros trumpiniai: ← / → keičia dienas, T grąžina į šiandieną (tik kai nerašoma teksto lauke)
  useEffect(() => {
    const onNavKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || expandedCard || visionLightbox) return;
      const active = document.activeElement as HTMLElement | null;
      const tag = active?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active?.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;

      if (e.key === 'ArrowLeft' && selectedDate > MIN_DATE_KEY) {
        e.preventDefault();
        onChangeDate(addDays(selectedDate, -1));
      } else if (e.key === 'ArrowRight' && selectedDate < MAX_DATE_KEY) {
        e.preventDefault();
        onChangeDate(addDays(selectedDate, 1));
      } else if ((e.key === 't' || e.key === 'T') && selectedDate !== defaultToday) {
        e.preventDefault();
        onChangeDate(defaultToday);
      }
    };
    window.addEventListener('keydown', onNavKey);
    return () => window.removeEventListener('keydown', onNavKey);
  }, [selectedDate, defaultToday, onChangeDate, expandedCard, visionLightbox]);

  const closeTopInlineForm = () => {
    if (visionLightbox) {
      setVisionLightbox(null);
    } else if (editingTaskId) {
      setEditingTaskId(null);
      setEditDraft(null);
    } else if (addingSlot) {
      setAddingSlot(null);
      setSlotTitle('');
      setSlotReminder('');
      setSlotPriority('normal');
    } else if (pingFormOpen) {
      setPingFormOpen(false);
      setPingDraft('');
    } else if (focusFormOpen) {
      setFocusFormOpen(false);
      setFocusInput('');
    } else if (habitFormOpen) {
      setHabitFormOpen(false);
      setHabitInput('');
    } else if (visionFormOpen) {
      setVisionFormOpen(false);
      setVisionCaption('');
      setVisionUrl('');
    } else if (quoteFormOpen) {
      setQuoteFormOpen(false);
      setQuoteDraft('');
      setQuoteAuthorDraft('');
    } else if (activeReminderBanner) {
      setActiveReminderBanner(null);
    }
  };

  const hasOpenInlineForm =
    Boolean(visionLightbox) ||
    Boolean(editingTaskId) ||
    Boolean(addingSlot) ||
    pingFormOpen ||
    focusFormOpen ||
    habitFormOpen ||
    visionFormOpen ||
    quoteFormOpen;

  // Android atgalinio mygtuko palaikymas visoms atidarytoms formoms (neišeina iš programėlės!)
  useMobileBackClose(hasOpenInlineForm && !expandedCard, closeTopInlineForm);

  useEffect(() => {
    const hasOpenOverlayOrForm = hasOpenInlineForm || Boolean(activeReminderBanner);

    if (!hasOpenOverlayOrForm || expandedCard) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      closeTopInlineForm();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    expandedCard,
    hasOpenInlineForm,
    visionLightbox,
    editingTaskId,
    addingSlot,
    pingFormOpen,
    focusFormOpen,
    habitFormOpen,
    visionFormOpen,
    quoteFormOpen,
    activeReminderBanner,
  ]);

  useEffect(() => {
    return () => {
      if (undoIntervalRef.current) window.clearInterval(undoIntervalRef.current);
    };
  }, []);

  // Tikriname TIKROS šiandienos priminimų laikrodį kas 10 sek. (tik mano asmeninėms + bendroms Mūsų užduotims).
  // Rodome tik vidinę programėlės juostą („Snausti +10 min.“), o sisteminį ⏰ Push pranešimą siunčia tik
  // serveris (api/check-reminders.js) griežtai 1 kartą – todėl atidarius programėlę žadintuvas niekada nebesikartos.
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date();
      const realTodayKey = getDefault2027Today();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayTasks = data.days[realTodayKey]?.tasks ?? [];
      for (const t of todayTasks) {
        const isMineOrShared = t.scope === 'bendras' || (t.scope === 'as' && t.owner === role);
        if (!t.done && isMineOrShared && t.reminderTime === hhmm) {
          const fireKey = `${realTodayKey}-${t.id}-${hhmm}`;
          if (!firedRemindersRef.current.has(fireKey)) {
            firedRemindersRef.current.add(fireKey);
            setActiveReminderBanner({ id: t.id, text: t.text, time: hhmm });
            const hasAnyPushForRole = (data.pushSubscriptions?.[role]?.length ?? 0) > 0;
            if (!hasAnyPushForRole) {
              playGentleChime(true);
            }
            break;
          }
        }
      }
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 10000);
    return () => window.clearInterval(timer);
  }, [data.days, data.pushSubscriptions, role]);

  const showUndoToast = (message: string, restore: () => void) => {
    if (undoIntervalRef.current) window.clearInterval(undoIntervalRef.current);
    setUndoToast({ message, remainingSec: 4, restore });
    undoIntervalRef.current = window.setInterval(() => {
      setUndoToast((prev) => {
        if (!prev || prev.remainingSec <= 1) {
          if (undoIntervalRef.current) window.clearInterval(undoIntervalRef.current);
          return null;
        }
        return { ...prev, remainingSec: prev.remainingSec - 1 };
      });
    }, 1000);
  };

  const updatePersonLog = (updater: (prev: PersonDayLog) => PersonDayLog) => {
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            byPerson: { ...currentRecord.byPerson, [role]: updater(currentRecord.byPerson[role]) },
          },
        },
      };
    });
  };

  // Matomos užduotys: „Aš“ -> tik mano, „Mūsų“ -> mano + bendros
  const visibleTasks = useMemo(() => {
    return dayRecord.tasks.filter((t) => {
      if (viewMode === 'as') return t.scope === 'as' && t.owner === role;
      return (t.scope === 'as' && t.owner === role) || t.scope === 'bendras';
    });
  }, [dayRecord.tasks, role, viewMode]);

  // Šiandienos progresas: „Mano“ skaičiuoja tik Mano užduotis, „Mūsų“ – tik Mūsų (bendras) užduotis
  const progressTasks = useMemo(() => {
    return dayRecord.tasks.filter((t) =>
      viewMode === 'as' ? t.scope === 'as' && t.owner === role : t.scope === 'bendras'
    );
  }, [dayRecord.tasks, role, viewMode]);
  const progressDoneCount = progressTasks.filter((t) => t.done).length;
  const progressTotalCount = progressTasks.length;
  const progressPct = progressTotalCount === 0 ? 0 : Math.round((progressDoneCount / progressTotalCount) * 100);
  const undoneTasksCount = visibleTasks.filter((t) => !t.done).length;

  // Partnerio tylus motyvacinis progresas
  const otherRole: PersonRole = role === 'as' ? 'partneris' : 'as';
  const partnerName = getRoleDisplayName(data, otherRole);
  const partnerTasks = useMemo(
    () => dayRecord.tasks.filter((t) => t.owner === otherRole && t.scope === 'as'),
    [dayRecord.tasks, otherRole]
  );
  const partnerDone = partnerTasks.filter((t) => t.done).length;
  const partnerPct = partnerTasks.length > 0 ? Math.round((partnerDone / partnerTasks.length) * 100) : 0;
  const cheerSent = Boolean(data.partnerCheersSent?.[selectedDate]);
  const showPartnerBanner = !bannerDismissed && partnerTasks.length > 0 && partnerPct >= 50;

  // Atvykę dar neperskaityti priminimai / žinutės nuo partnerio
  const incomingPings = useMemo(
    () =>
      (data.partnerPings ?? [])
        .filter((p) => p.to === role && !p.seenAt)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.partnerPings, role]
  );

  useEffect(() => {
    for (const ping of incomingPings) {
      if (!notifiedPingsRef.current.has(ping.id)) {
        notifiedPingsRef.current.add(ping.id);
        playGentleChime();
        showLocalPhoneNotification(`Žinutė nuo ${partnerName}`, ping.message);
      }
    }
  }, [incomingPings, partnerName]);

  const handleSendPartnerPing = (rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const myName = getRoleDisplayName(data, role);
    const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];

    onUpdateData((prev) => ({
      ...prev,
      partnerPings: [
        {
          id: createId('png'),
          from: role,
          to: otherRole,
          message: text,
          createdAt: new Date().toISOString(),
        },
        ...(prev.partnerPings ?? []).slice(0, 29),
      ],
    }));
    setPingDraft('');
    setPingFormOpen(false);
    setPingSentNotice(partnerSubs.length > 0 ? 'Išsiųsta į telefoną!' : 'Išsiųsta!');
    window.setTimeout(() => setPingSentNotice(null), 3200);

    if (partnerSubs.length > 0) {
      void sendWebPushNotification({
        subscriptions: partnerSubs,
        title: `${myName} · Aiškumo Metai`,
        body: text,
        url: '/',
        tag: 'partner-ping',
      }).then((res) => {
        if (res.expiredEndpoints.length > 0) {
          onUpdateData((prev) => ({
            ...prev,
            pushSubscriptions: removePushEndpoints(prev.pushSubscriptions, otherRole, res.expiredEndpoints),
          }));
        }
      });
    }
  };

  const handleEnableDevicePush = async () => {
    setPushBusy(true);
    setPushNotice(null);
    const res = await subscribeCurrentDeviceToPush();
    setPushBusy(false);
    if (res.ok) {
      setDevicePushEndpoint(res.subscription.endpoint);
      onUpdateData((prev) => ({
        ...prev,
        pushSubscriptions: upsertPushSubscription(prev.pushSubscriptions, role, res.subscription),
      }));
      setPushNotice({
        type: 'ok',
        text: `Tikri Push pranešimai įjungti (${res.subscription.deviceLabel})!`,
      });
    } else {
      setPushNotice({ type: 'err', text: res.error });
    }
  };

  const handleMarkPingSeen = (pingId: string) => {
    onUpdateData((prev) => ({
      ...prev,
      partnerPings: (prev.partnerPings ?? []).map((p) =>
        p.id === pingId ? { ...p, seenAt: new Date().toISOString() } : p
      ),
    }));
  };

  const handleSnoozeActiveReminder = () => {
    if (!activeReminderBanner) return;
    const now = new Date(Date.now() + 10 * 60 * 1000);
    const nextHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const targetId = activeReminderBanner.id;
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.map((t) => (t.id === targetId ? { ...t, reminderTime: nextHHMM } : t)),
          },
        },
      };
    });
    setActiveReminderBanner(null);
  };

  // Savaitės plano darbai šiai dienai, kurie dar neįtraukti į „Dienos planą“
  const unlinkedWeekItems = useMemo(() => {
    const linkedIds = new Set(dayRecord.tasks.map((t) => t.sourceWeeklyId).filter(Boolean));
    const existingTexts = new Set(dayRecord.tasks.map((t) => t.text.trim().toLowerCase()));
    return data.weeklyItems.filter((item) => {
      if (item.weekKey !== selectedWeekKey || item.dayIndex !== selectedDayIndex) return false;
      const visible =
        viewMode === 'as'
          ? item.scope === 'as' && item.owner === role
          : (item.scope === 'as' && item.owner === role) || item.scope === 'bendras';
      if (!visible) return false;
      return !linkedIds.has(item.id) && !existingTexts.has(item.title.trim().toLowerCase());
    });
  }, [data.weeklyItems, dayRecord.tasks, selectedWeekKey, selectedDayIndex, viewMode, role]);

  const inferSlotFromTime = (timeHint?: string): TimeSlotId => {
    const match = (timeHint ?? '').match(/(\d{1,2})/);
    if (!match) return 'diena';
    const hour = Number(match[1]);
    if (hour < 12) return 'rytas';
    if (hour >= 18) return 'vakaras';
    return 'diena';
  };

  const handleImportWeekItemToDay = (weekItemId: string) => {
    const item = data.weeklyItems.find((w) => w.id === weekItemId);
    if (!item) return;
    const slot = inferSlotFromTime(item.timeHint);
    const newTask: DailyTask = {
      id: createId('tsk'),
      text: item.title,
      done: item.done,
      scope: item.scope,
      owner: item.owner,
      timeSlot: slot,
      reminderTime: /^\d{2}:\d{2}$/.test(item.timeHint.trim()) ? item.timeHint.trim() : undefined,
      priority: 'normal',
      sourceWeeklyId: item.id,
    };
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: { ...prev.days, [selectedDate]: { ...rec, tasks: [...rec.tasks, newTask] } },
      };
    });
  };

  const handleMoveTaskToSlot = (taskId: string, targetSlot: TimeSlotId) => {
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      const target = rec.tasks.find((t) => t.id === taskId);
      if (!target || (target.timeSlot ?? 'diena') === targetSlot) return prev;
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.map((t) => (t.id === taskId ? { ...t, timeSlot: targetSlot } : t)),
          },
        },
      };
    });
  };

  // Užduočių veiksmai
  const addTask = (payload: {
    text: string;
    timeSlot: TimeSlotId;
    reminderTime?: string;
    priority?: TaskPriority;
    scope: VisibilityScope;
  }) => {
    const trimmed = payload.text.trim();
    if (!trimmed) return;
    const newTask: DailyTask = {
      id: createId('tsk'),
      text: trimmed,
      done: false,
      scope: payload.scope,
      owner: role,
      timeSlot: payload.timeSlot,
      reminderTime: payload.reminderTime?.trim() || undefined,
      priority: payload.priority ?? 'normal',
    };
    onUpdateData((prev) => {
      const currentRecord = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...currentRecord,
            tasks: [...currentRecord.tasks, newTask],
          },
        },
      };
    });
    if (payload.scope === 'bendras' && viewMode === 'as') {
      onChangeViewMode('musu');
    }
  };

  const handleToggleTask = (task: DailyTask) => {
    const prevTasks = dayRecord.tasks;
    const nextDone = !task.done;
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.map((t) => (t.id === task.id ? { ...t, done: nextDone } : t)),
          },
        },
      };
    });
    showUndoToast(
      nextDone ? `Atlikta · „${task.text}“` : `Grąžinta · „${task.text}“`,
      () => {
        onUpdateData((prev) => {
          const rec = getDayRecord(prev, selectedDate);
          return { ...prev, days: { ...prev.days, [selectedDate]: { ...rec, tasks: prevTasks } } };
        });
      }
    );
  };

  const handleCyclePriority = (task: DailyTask) => {
    const nextP = getNextPriority(task.priority);
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.map((t) => (t.id === task.id ? { ...t, priority: nextP } : t)),
          },
        },
      };
    });
  };

  const handleDeleteTask = (task: DailyTask) => {
    const prevTasks = dayRecord.tasks;
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.filter((t) => t.id !== task.id),
          },
        },
      };
    });
    showUndoToast(`Pašalinta · „${task.text}“`, () => {
      onUpdateData((prev) => {
        const rec = getDayRecord(prev, selectedDate);
        return { ...prev, days: { ...prev.days, [selectedDate]: { ...rec, tasks: prevTasks } } };
      });
    });
  };

  const startEditTask = (task: DailyTask) => {
    setEditingTaskId(task.id);
    setEditDraft({
      text: task.text,
      reminderTime: task.reminderTime ?? '',
      priority: task.priority ?? 'normal',
      timeSlot: task.timeSlot ?? 'diena',
      scope: task.scope,
    });
  };

  const saveEditTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTaskId || !editDraft || !editDraft.text.trim()) return;
    onUpdateData((prev) => {
      const rec = getDayRecord(prev, selectedDate);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: {
            ...rec,
            tasks: rec.tasks.map((t) =>
              t.id === editingTaskId
                ? {
                    ...t,
                    text: editDraft.text.trim(),
                    reminderTime: editDraft.reminderTime.trim() || undefined,
                    priority: editDraft.priority,
                    timeSlot: editDraft.timeSlot,
                    scope: editDraft.scope,
                  }
                : t
            ),
          },
        },
      };
    });
    if (editDraft.scope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setEditingTaskId(null);
    setEditDraft(null);
  };

  const handleMoveUndoneToTomorrow = () => {
    const undone = visibleTasks.filter((t) => !t.done);
    if (undone.length === 0 || selectedDate >= MAX_DATE_KEY) return;
    const tomorrowKey = addDays(selectedDate, 1);
    const undoneIds = new Set(undone.map((u) => u.id));
    const prevTodayTasks = dayRecord.tasks;
    const prevTomorrowTasks = getDayRecord(data, tomorrowKey).tasks;

    onUpdateData((prev) => {
      const recToday = getDayRecord(prev, selectedDate);
      const recTomorrow = getDayRecord(prev, tomorrowKey);
      return {
        ...prev,
        days: {
          ...prev.days,
          [selectedDate]: { ...recToday, tasks: recToday.tasks.filter((t) => !undoneIds.has(t.id)) },
          [tomorrowKey]: { ...recTomorrow, tasks: [...recTomorrow.tasks, ...undone] },
        },
      };
    });

    showUndoToast(`Perkelta į rytojų (${undone.length} užd.)`, () => {
      onUpdateData((prev) => {
        const recToday = getDayRecord(prev, selectedDate);
        const recTomorrow = getDayRecord(prev, tomorrowKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [selectedDate]: { ...recToday, tasks: prevTodayTasks },
            [tomorrowKey]: { ...recTomorrow, tasks: prevTomorrowTasks },
          },
        };
      });
    });
  };

  // Fokusai
  const handleAddFocus = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = focusInput.trim();
    if (!trimmed || log.focuses.length >= 3) return;
    updatePersonLog((prev) => ({
      ...prev,
      focuses: [...prev.focuses, { id: createId('foc'), text: trimmed, done: false, owner: role }],
    }));
    setFocusInput('');
    setFocusFormOpen(false);
  };

  // Įpročiai
  const visibleHabits = useMemo(() => {
    const list = data.habits ?? [];
    return list.filter((h) =>
      viewMode === 'as' ? h.scope === 'as' && h.owner === role : (h.scope === 'as' && h.owner === role) || h.scope === 'bendras'
    );
  }, [data.habits, role, viewMode]);

  const waterLiters = log.waterLiters ?? 0;
  const habitsDoneMap = log.habitsDone ?? {};
  const habitsCompletedCount = visibleHabits.filter((h) =>
    h.isWater ? waterLiters >= (h.waterTargetL ?? 2) : Boolean(habitsDoneMap[h.id])
  ).length;

  const handleToggleHabit = (habitId: string) => {
    updatePersonLog((prev) => {
      const current = prev.habitsDone ?? {};
      return { ...prev, habitsDone: { ...current, [habitId]: !current[habitId] } };
    });
  };

  const handleStepWater = (targetL: number) => {
    updatePersonLog((prev) => {
      const current = prev.waterLiters ?? 0;
      const next = current >= targetL ? 0 : Math.min(targetL, Math.round((current + 0.25) * 100) / 100);
      return { ...prev, waterLiters: next };
    });
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = habitInput.trim();
    if (!trimmed) return;
    onUpdateData((prev) => ({
      ...prev,
      habits: [...(prev.habits ?? []), { id: createId('hab'), title: trimmed, scope: habitScope, owner: role, streakDays: 1 }],
    }));
    if (habitScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setHabitInput('');
    setHabitFormOpen(false);
  };

  // Mini Vizijų lenta (su žinojimu, iš kurio mėnesio nuotrauka – kad būtų galima ištrinti tiesiai čia)
  const visionEntries = useMemo(() => {
    const pickFromMonth = (m: number) =>
      (data.months[m]?.photos ?? [])
        .filter(
          (p) =>
            !p.isNoteCard &&
            Boolean(p.imageUrl) &&
            (viewMode === 'as' ? p.scope === 'as' && p.owner === role : (p.scope === 'as' && p.owner === role) || p.scope === 'bendras')
        )
        .map((photo) => ({ month: m, photo }));

    let found = pickFromMonth(selectedMonth);
    if (found.length < 4) {
      const existingIds = new Set(found.map((f) => f.photo.id));
      for (let m = 1; m <= 12 && found.length < 4; m++) {
        if (m === selectedMonth) continue;
        for (const item of pickFromMonth(m)) {
          if (!existingIds.has(item.photo.id)) {
            found = [...found, item];
            existingIds.add(item.photo.id);
            if (found.length >= 4) break;
          }
        }
      }
    }
    return found.slice(0, 4);
  }, [data.months, role, selectedMonth, viewMode]);

  const handleQuickDeleteVisionPhoto = (month: number, photoId: string) => {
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
  };

  const handleAddVisionPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visionUrl.trim()) return;
    const scopeToUse: VisibilityScope = viewMode === 'musu' ? 'bendras' : 'as';
    const newPhoto: MonthPhoto = {
      id: createId('ph'),
      caption: visionCaption.trim() || 'Mūsų vizija',
      date: selectedDate,
      imageUrl: visionUrl.trim(),
      owner: role,
      scope: scopeToUse,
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
    setVisionCaption('');
    setVisionUrl('');
    setVisionFormOpen(false);
  };

  // Dienos citatos
  const visibleCustomQuotes = useMemo(
    () =>
      (data.customQuotes ?? []).filter((q) =>
        viewMode === 'as' ? q.scope === 'as' && q.owner === role : (q.scope === 'as' && q.owner === role) || q.scope === 'bendras'
      ),
    [data.customQuotes, role, viewMode]
  );

  const quotePool = useMemo(() => {
    const custom = visibleCustomQuotes.map((q) => ({
      id: q.id,
      text: q.text,
      author: q.author,
      scope: q.scope as VisibilityScope | 'auto',
    }));
    const auto = AUTO_QUOTES.map((q, idx) => ({
      id: `auto-${idx}`,
      text: q.text,
      author: q.author,
      scope: 'auto' as const,
    }));
    return [...custom, ...auto];
  }, [visibleCustomQuotes]);

  const safeQuoteIndex = quotePool.length > 0 ? ((quoteIdx + daySeedOffset) % quotePool.length + quotePool.length) % quotePool.length : 0;
  const activeQuote = quotePool[safeQuoteIndex] ?? quotePool[0];

  const handleAddCustomQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteDraft.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      customQuotes: [
        {
          id: createId('qt'),
          text: quoteDraft.trim(),
          author: quoteAuthorDraft.trim() || (quoteScope === 'bendras' ? `${scopeLabels.bendras} mintis` : `${scopeLabels.as} mintis`),
          scope: quoteScope,
          owner: role,
        },
        ...(prev.customQuotes ?? []),
      ],
    }));
    if (quoteScope === 'bendras' && viewMode === 'as') onChangeViewMode('musu');
    setQuoteDraft('');
    setQuoteAuthorDraft('');
    setQuoteFormOpen(false);
    setQuoteIdx(0);
  };

  const activeModeColor = viewMode === 'musu' ? 'var(--shared)' : 'var(--accent)';

  // Bendras apibrėžtos (apibrauktos) kortelės antraštės mygtukas -> atveria 85-90% langą
  const renderCardHeaderButton = (id: Exclude<ExpandedCardId, null>, label: React.ReactNode, icon?: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setExpandedCard(id)}
      className="group/hdr inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] font-extrabold uppercase tracking-[0.03em] cursor-pointer transition-all hover:bg-[var(--surface-hover)] hover:border-[var(--accent)] min-w-0 max-w-full"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--accent-soft) 62%, var(--bg-elevated))',
        borderColor: 'color-mix(in srgb, var(--accent) 48%, var(--border-strong))',
        color: 'var(--text)',
        boxShadow: 'inset 0 1px 0 var(--card-rim), 0 3px 12px -6px var(--accent-glow)',
      }}
      title="Spustelėkite atverti pilną valdymo langą"
    >
      {icon}
      <span className="truncate">{label}</span>
      <Maximize2 className="w-3 h-3 shrink-0 opacity-75 group-hover/hdr:opacity-100 transition-opacity" style={{ color: 'var(--accent)' }} />
    </button>
  );

  return (
    <div className="space-y-5">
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
              onClick={handleSnoozeActiveReminder}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)', color: 'var(--text)' }}
              title="Atidėti priminimą 10 minučių"
            >
              <Clock className="w-3 h-3" />
              Snausti +10 min.
            </button>
            <button
              type="button"
              onClick={() => setActiveReminderBanner(null)}
              className="p-1.5 rounded-lg cursor-pointer hover:bg-black/15"
              aria-label="Uždaryti priminimą"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Gautos gyvos žinutės / priminimai nuo partnerio (galima paspausti „Mačiau“ arba nustumti į šoną) */}
      {incomingPings.length > 0 && (
        <div className="space-y-2 animate-fade-in overflow-x-clip -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 py-0.5 -my-0.5">
          {incomingPings.slice(0, 3).map((ping) => (
            <SwipeablePartnerPing
              key={ping.id}
              ping={ping}
              partnerName={partnerName}
              onDismiss={handleMarkPingSeen}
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
              <strong>{partnerName}</strong> dienos progresas jau <strong>{partnerPct} %</strong> (atlikta {partnerDone} iš {partnerTasks.length} užduočių!)
            </span>
            <button
              type="button"
              onClick={() => {
                onUpdateData((prev) => ({
                  ...prev,
                  partnerCheersSent: { ...(prev.partnerCheersSent ?? {}), [selectedDate]: true },
                }));
                const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];
                if (partnerSubs.length > 0) {
                  const myName = getRoleDisplayName(data, role);
                  void sendWebPushNotification({
                    subscriptions: partnerSubs,
                    title: `${myName} siunčia palaikymą ❤️`,
                    body: 'Puikus šiandienos progresas!',
                    url: '/',
                    tag: 'partner-cheer',
                  });
                }
              }}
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
              onClick={() => setBannerDismissed(true)}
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
              onClick={() => setPingFormOpen((o) => !o)}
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
              onClick={() => setLayoutEditMode((m) => !m)}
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
                onClick={handleResetDesktopLayout}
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
      {pingFormOpen && (() => {
        const mySubs = data.pushSubscriptions?.[role] ?? [];
        const partnerSubs = data.pushSubscriptions?.[otherRole] ?? [];
        const thisDeviceRegistered = Boolean(
          devicePushEndpoint && mySubs.some((s) => s.endpoint === devicePushEndpoint)
        );
        const pushEnv = getPushEnvironmentInfo();
        const pushConfigured = isWebPushConfigured();
        return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPartnerPing(pingDraft);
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
                    onClick={() => void handleEnableDevicePush()}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer"
                    style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                  >
                    {pushBusy ? 'Jungiama...' : 'Įjungti Push šiame įrenginyje'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPingFormOpen(false)}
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
                  onClick={() => handleSendPartnerPing(preset)}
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
                onChange={(e) => setPingDraft(e.target.value)}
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
        );
      })()}

      {/* Kompiuterio išdėstymo redagavimo juosta (rodoma tik paspaudus „Redaguoti išdėstymą“) */}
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
                    onClick={() => handleShowCard(hiddenId)}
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

      {/* 2D „BENTO / MASONRY“ DARBALAUKIS (kompiuteryje kortelės glaudžiai prisiglaudžia be tarpų, telefone švarus 1 stulpelis) */}
      <div
        ref={bentoContainerRef}
        onDragOver={(e) => {
          if (layoutEditMode && dragCardId) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
          }
        }}
        className={
          isDesktop
            ? bentoWidth > 0
              ? `relative w-full ${bentoAnimated ? 'transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]' : ''}`
              : 'grid grid-cols-3 gap-5 items-start'
            : 'flex flex-col gap-5'
        }
        style={isDesktop && bentoWidth > 0 && bentoLayout.totalHeight > 0 ? { height: `${bentoLayout.totalHeight}px` } : undefined}
      >
        {/* DIENOS PLANAS */}
        <TodayTasksCard
          wrapperProps={getCardWrapperProps('timeFrames', 'space-y-3.5')}
          editToolbar={renderCardEditToolbar('timeFrames')}
          headerButton={renderCardHeaderButton('timeFrames', 'Dienos planas')}
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          cardSize={getEffectiveCardSize('timeFrames')}
          layoutEditMode={layoutEditMode}
          viewMode={viewMode}
          scopeLabels={scopeLabels}
          visibleTasks={visibleTasks}
          unlinkedWeekItems={unlinkedWeekItems}
          dragTaskId={dragTaskId}
          dragOverSlot={dragOverSlot}
          onSetDragTaskId={setDragTaskId}
          onSetDragOverSlot={setDragOverSlot}
          onMoveTaskToSlot={handleMoveTaskToSlot}
          editingTaskId={editingTaskId}
          editDraft={editDraft}
          onStartEditTask={startEditTask}
          onChangeEditDraft={setEditDraft}
          onCancelEditTask={() => {
            setEditingTaskId(null);
            setEditDraft(null);
          }}
          onSaveEditTask={saveEditTask}
          onToggleTask={handleToggleTask}
          onCyclePriority={handleCyclePriority}
          onDeleteTask={handleDeleteTask}
          addingSlot={addingSlot}
          slotTitle={slotTitle}
          slotReminder={slotReminder}
          slotPriority={slotPriority}
          slotScope={slotScope}
          onSetAddingSlot={setAddingSlot}
          onChangeSlotTitle={setSlotTitle}
          onChangeSlotReminder={setSlotReminder}
          onChangeSlotPriority={setSlotPriority}
          onChangeSlotScope={setSlotScope}
          onAddTask={addTask}
          onImportWeekItemToDay={handleImportWeekItemToDay}
        />

        {/* ŠIANDIENOS PROGRESAS */}
        <TodayProgressCard
          wrapperProps={getCardWrapperProps('progress', getEffectiveCardSize('progress') === 'S' ? 'space-y-2' : 'space-y-3')}
          editToolbar={renderCardEditToolbar('progress')}
          headerButton={renderCardHeaderButton(
            'progress',
            <>
              Progresas · <span style={{ color: activeModeColor }}>{viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}</span>
            </>
          )}
          collapsed={Boolean(collapsed.progress)}
          onToggleCollapse={() => toggleCollapse('progress')}
          cardSize={getEffectiveCardSize('progress')}
          viewMode={viewMode}
          activeModeColor={activeModeColor}
          scopeLabels={scopeLabels}
          progressPct={progressPct}
          progressDoneCount={progressDoneCount}
          progressTotalCount={progressTotalCount}
        />

        {/* DIENOS FOKUSAI (maks. 3) */}
        <TodayFocusCard
          wrapperProps={getCardWrapperProps('focuses', 'space-y-3')}
          editToolbar={renderCardEditToolbar('focuses')}
          headerButton={renderCardHeaderButton('focuses', 'Dienos fokusai', <Target className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--shared)' }} />)}
          collapsed={Boolean(collapsed.focuses)}
          onToggleCollapse={() => toggleCollapse('focuses')}
          focuses={log.focuses}
          focusFormOpen={focusFormOpen}
          focusInput={focusInput}
          onSetFocusFormOpen={setFocusFormOpen}
          onChangeFocusInput={setFocusInput}
          onAddFocus={handleAddFocus}
          onToggleFocus={(focusId) =>
            updatePersonLog((prev) => ({
              ...prev,
              focuses: prev.focuses.map((f) => (f.id === focusId ? { ...f, done: !f.done } : f)),
            }))
          }
          onDeleteFocus={(focusId) =>
            updatePersonLog((prev) => ({
              ...prev,
              focuses: prev.focuses.filter((f) => f.id !== focusId),
            }))
          }
        />

        {/* ĮPROČIŲ FORMAVIMAS */}
        <TodayHabitsCard
          wrapperProps={getCardWrapperProps('habits', 'space-y-3')}
          editToolbar={renderCardEditToolbar('habits')}
          headerButton={renderCardHeaderButton('habits', 'Įpročių formavimas', <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--rest)' }} />)}
          collapsed={Boolean(collapsed.habits)}
          onToggleCollapse={() => toggleCollapse('habits')}
          cardSize={getEffectiveCardSize('habits')}
          viewMode={viewMode}
          scopeLabels={scopeLabels}
          visibleHabits={visibleHabits}
          waterLiters={waterLiters}
          habitsDoneMap={habitsDoneMap}
          habitsCompletedCount={habitsCompletedCount}
          habitFormOpen={habitFormOpen}
          habitInput={habitInput}
          habitScope={habitScope}
          onSetHabitFormOpen={setHabitFormOpen}
          onChangeHabitInput={setHabitInput}
          onChangeHabitScope={setHabitScope}
          onStepWater={handleStepWater}
          onToggleHabit={handleToggleHabit}
          onDeleteHabit={(habitId) =>
            onUpdateData((prev) => ({
              ...prev,
              habits: (prev.habits ?? []).filter((h) => h.id !== habitId),
            }))
          }
          onAddHabit={handleAddHabit}
        />

        {/* MANO / MŪSŲ VIZIJŲ LENTA */}
        <TodayVisionCard
          wrapperProps={getCardWrapperProps('vision', 'space-y-3')}
          editToolbar={renderCardEditToolbar('vision')}
          headerButton={renderCardHeaderButton('vision', viewMode === 'musu' ? `${scopeLabels.bendras} vizijų lenta` : 'Mano vizijų lenta')}
          collapsed={Boolean(collapsed.vision)}
          onToggleCollapse={() => toggleCollapse('vision')}
          cardSize={getEffectiveCardSize('vision')}
          selectedMonth={selectedMonth}
          visionEntries={visionEntries}
          visionFormOpen={visionFormOpen}
          visionCaption={visionCaption}
          visionUrl={visionUrl}
          onToggleVisionForm={() => setVisionFormOpen((o) => !o)}
          onCloseVisionForm={() => setVisionFormOpen(false)}
          onChangeVisionCaption={setVisionCaption}
          onChangeVisionUrl={setVisionUrl}
          onAddVisionPhoto={handleAddVisionPhoto}
          onQuickDeleteVisionPhoto={handleQuickDeleteVisionPhoto}
          onOpenExpanded={() => setExpandedCard('vision')}
          onOpenLightbox={setVisionLightbox}
        />

        {/* DIENOS CITATA IR MINTIS */}
        <TodayQuoteCard
          wrapperProps={getCardWrapperProps('quote', 'space-y-3')}
          editToolbar={renderCardEditToolbar('quote')}
          headerButton={renderCardHeaderButton('quote', 'Dienos citata ir mintis', <Quote className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />)}
          collapsed={Boolean(collapsed.quote)}
          onToggleCollapse={() => toggleCollapse('quote')}
          cardSize={getEffectiveCardSize('quote')}
          viewMode={viewMode}
          onChangeViewMode={onChangeViewMode}
          activeModeColor={activeModeColor}
          scopeLabels={scopeLabels}
          activeQuote={activeQuote}
          safeQuoteIndex={safeQuoteIndex}
          quotePoolLength={quotePool.length}
          onPrevQuote={() => setQuoteIdx((i) => i - 1)}
          onNextQuote={() => setQuoteIdx((i) => i + 1)}
          quoteFormOpen={quoteFormOpen}
          quoteDraft={quoteDraft}
          quoteAuthorDraft={quoteAuthorDraft}
          quoteScope={quoteScope}
          onToggleQuoteForm={() => setQuoteFormOpen((o) => !o)}
          onChangeQuoteDraft={setQuoteDraft}
          onChangeQuoteAuthorDraft={setQuoteAuthorDraft}
          onChangeQuoteScope={setQuoteScope}
          onAddCustomQuote={handleAddCustomQuote}
          dailyInsight={log.dailyInsight ?? ''}
          onChangeDailyInsight={(val) => updatePersonLog((prev) => ({ ...prev, dailyInsight: val }))}
        />

        {/* VAKARINĖ DIENOS APŽVALGA */}
        <TodayEveningCard
          wrapperProps={getCardWrapperProps('evening', 'space-y-3')}
          editToolbar={renderCardEditToolbar('evening')}
          headerButton={renderCardHeaderButton('evening', 'Vakarinė apžvalga', <Moon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />)}
          collapsed={Boolean(collapsed.evening)}
          onToggleCollapse={() => toggleCollapse('evening')}
          cardSize={getEffectiveCardSize('evening')}
          log={log}
          selectedDate={selectedDate}
          undoneTasksCount={undoneTasksCount}
          onChangePace={(pace) => updatePersonLog((prev) => ({ ...prev, eveningPace: pace }))}
          onChangeBestWin={(text) => updatePersonLog((prev) => ({ ...prev, eveningBestWin: text }))}
          onToggleCompleted={() => updatePersonLog((prev) => ({ ...prev, eveningCompleted: !prev.eveningCompleted }))}
          onMoveUndoneToTomorrow={handleMoveUndoneToTomorrow}
        />
      </div>

      {/* Didelis 85–90% ekrano langas paspaudus bet kurios kortelės antraštę */}
      {expandedCard && (
        <Suspense fallback={null}>
          <TodayExpandedModal
            cardId={expandedCard}
            onClose={() => setExpandedCard(null)}
            data={data}
            role={role}
            viewMode={viewMode}
            onChangeViewMode={onChangeViewMode}
            selectedDate={selectedDate}
            selectedMonth={selectedMonth}
            log={log}
            visibleTasks={visibleTasks}
            allTodayTasks={dayRecord.tasks}
            autoQuotes={AUTO_QUOTES}
            onUpdateData={onUpdateData}
            onUpdatePersonLog={updatePersonLog}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            onCyclePriority={handleCyclePriority}
            onAddTask={addTask}
            onMoveUndoneToTomorrow={handleMoveUndoneToTomorrow}
            onCompressImage={compressVisionImage}
          />
        </Suspense>
      )}

      {/* Vizijos nuotraukos peržiūra */}
      {visionLightbox &&
        createPortal(
          <div
            className="fixed inset-0 z-[105] flex items-center justify-center p-4 animate-fade-in"
            style={{ backgroundColor: 'rgba(4, 5, 8, 0.88)', backdropFilter: 'blur(8px)' }}
            onClick={() => setVisionLightbox(null)}
          >
            <div className="card max-w-xl w-full overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <img src={visionLightbox.imageUrl} alt={visionLightbox.caption} className="w-full max-h-[68dvh] object-contain bg-black/50" />
              <div className="p-4 flex items-center justify-between gap-3">
                <p className="font-semibold text-sm">{visionLightbox.caption}</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setVisionLightbox(null);
                      setExpandedCard('vision');
                    }}
                    className="btn-ghost !py-1.5 !px-3 text-xs"
                  >
                    Tvarkyti visas
                  </button>
                  <button type="button" onClick={() => setVisionLightbox(null)} className="btn-ghost !p-2">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Plaukiojanti „Atšaukti (Undo)“ juosta apačioje */}
      {undoToast &&
        createPortal(
          <div className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[110] px-4 w-full max-w-md animate-fade-in">
            <div
              className="rounded-2xl border overflow-hidden shadow-2xl"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
            >
              <div className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="flex items-center gap-2 truncate">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                  <span className="truncate">{undoToast.message}</span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      undoToast.restore();
                      if (undoIntervalRef.current) window.clearInterval(undoIntervalRef.current);
                      setUndoToast(null);
                    }}
                    className="px-2.5 py-1 rounded-lg border font-semibold cursor-pointer hover:brightness-110"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent)',
                    }}
                  >
                    Atšaukti (Undo)
                  </button>
                  <span className="tabular-nums text-[11px]" style={{ color: 'var(--text-subtle)' }}>
                    {undoToast.remainingSec}s
                  </span>
                </div>
              </div>
              <div className="h-0.5 w-full" style={{ backgroundColor: 'var(--border)' }}>
                <div
                  className="h-full transition-all duration-1000 linear"
                  style={{ width: `${(undoToast.remainingSec / 4) * 100}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
