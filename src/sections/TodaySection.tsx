import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Bell,
  BellRing,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  GripVertical,
  Heart,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  Minus,
  Moon,
  Pencil,
  Plus,
  Quote,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Sunrise,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppData,
  DailyTask,
  EveningPace,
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
import {
  ALL_TODAY_CARDS,
  cloneDefaultLayout,
  isDefaultDesktopLayout,
  loadTodayDesktopLayout,
  packBentoCards,
  reorderCard,
  saveTodayDesktopLayout,
  shiftCard,
  TodayCardId,
  TodayCardSize,
  TodayDesktopLayout,
} from '../lib/todayLayout';
import { useMobileBackClose } from '../hooks/useMobileBackClose';
import { ScopeSelector, useScopeLabels } from '../components/ScopeBadge';
import { MiniCalendarPopover } from '../components/MiniCalendarPopover';
import { ExpandedCardId, TodayExpandedModal } from '../components/TodayExpandedModal';

interface TodaySectionProps {
  data: AppData;
  role: PersonRole;
  viewMode: ViewMode;
  onChangeViewMode: (m: ViewMode) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
}

const COLLAPSE_STORAGE_KEY = 'aiskumo-metai-2027:today-collapsed';

const TIME_SLOTS: {
  id: TimeSlotId;
  label: string;
  range: string;
  addPlaceholder: string;
  icon: typeof Sunrise;
  bgDark: string;
}[] = [
  {
    id: 'rytas',
    label: 'RYTAS',
    range: '06:00 – 12:00',
    addPlaceholder: 'Pridėti užduotį į Rytą...',
    icon: Sunrise,
    bgDark: 'var(--slot-rytas)',
  },
  {
    id: 'diena',
    label: 'DIENA',
    range: '12:00 – 18:00',
    addPlaceholder: 'Pridėti užduotį į Dieną...',
    icon: Sun,
    bgDark: 'var(--slot-diena)',
  },
  {
    id: 'vakaras',
    label: 'VAKARAS',
    range: '18:00 – 22:30',
    addPlaceholder: 'Pridėti užduotį į Vakarą...',
    icon: Moon,
    bgDark: 'var(--slot-vakaras)',
  },
];

const AUTO_QUOTES: { text: string; author: string }[] = [
  { text: 'Mažos pergalės kasdien kuria didelius pokyčius. Šiandien dėmesys ramybei.', author: 'Aiškumo Metai' },
  { text: 'Nebūtina padaryti visko šiandien – užtenka ramiai padaryti tai, kas iš tiesų svarbu.', author: 'Dienos priminimas' },
  { text: 'Aiškumas ateina ne tada, kai galvoji daugiau, o tada, kai žengi vieną konkretų žingsnį.', author: 'Dienos įkvėpimas' },
  { text: 'Tikras tempas yra tas, kurį gali išlaikyti su šypsena ir rytoj.', author: 'Ramus ritmas' },
  { text: 'Diena tampa prasminga tada, kai skiri laiko ir darbams, ir žmogui šalia.', author: 'Mūsų pusiausvyra' },
  { text: 'Net vienas užbaigtas svarbus darbas keičia visos dienos nuotaiką.', author: 'Dienos fokusas' },
  { text: 'Kantrybė ir nuoseklumas tyliai aplenkia skubėjimą.', author: '2027 · Nauja pradžia' },
  { text: 'Prieš imantis naujų tikslų, įvertink tai, ką jau šiandien padarei gerai.', author: 'Vakaro mintis' },
  { text: 'Geriausias planas yra toks, kuriame lieka vietos kvėpuoti.', author: 'Aiškumo Metai' },
  { text: 'Kiekvienas rytas – švarus lapas, be vakarykščios kaltės.', author: 'Nauja diena' },
  { text: 'Ne kiekis padarytų darbų, o jų prasmė kuria ramybę vakare.', author: 'Sąmoningas darbas' },
  { text: 'Kai abejoji, nuo ko pradėti – pasirink patį mažiausią žingsnį ir pradėk dabar.', author: 'Pirmas žingsnis' },
  { text: 'Poilsis nėra atlygis už pervargimą – jis yra tavo energijos pagrindas.', author: 'Poilsio kultūra' },
  { text: 'Tai, kam šiandien skiri dėmesį, tampa tavo rytojaus gyvenimu.', author: 'Dėmesio galia' },
  { text: 'Lėti, sąmoningi sprendimai dažniausiai būna patys tiksliausi.', author: 'Aiškus protas' },
  { text: 'Mažiau triukšmo, daugiau prasmės – štai tikroji prabanga.', author: 'Paprastumas' },
  { text: 'Sėkmė retai ateina iš vieno šuolio; ji gimsta iš tylios kasdienės disciplinos.', author: 'Nuoseklumas' },
  { text: 'Geras ryšys su artimu žmogumi prasideda nuo nepadalinto dėmesio.', author: 'Mūsų laikas' },
  { text: 'Jei kažkas šiandien nepavyko – tai tik duomenys rytojui, o ne nuosprendis.', author: 'Ramybės pamoka' },
  { text: 'Tavo energija yra ribota, todėl „ne“ smulkmenoms yra „taip“ dideliems tikslams.', author: 'Prioritetai' },
  { text: 'Kuo aiškiau žinai, ko nori, tuo lengviau atsisakyti to, ko nereikia.', author: 'Aiškumo Metai' },
  { text: 'Tikras augimas vyksta tada, kai veiki net tada, kai motyvacija ilsisi.', author: 'Įpročio jėga' },
  { text: 'Kiekviena gera savaitė prasideda nuo ramaus sekmadienio plano.', author: 'Ritmo menas' },
  { text: 'Nelygink savo pradžios su kito žmogaus viduriu – eik savo keliu.', author: 'Savas kelias' },
  { text: 'Dėkingumas paverčia tai, ką jau turime, į pakankamumą.', author: 'Širdies ramybė' },
  { text: 'Vienas valandos susikaupimas be telefono duoda daugiau nei pusdienis blaškymosi.', author: 'Gilus darbas' },
  { text: 'Švelnumas sau nesumažina ambicijų – jis leidžia nueiti toliau.', author: 'Vidinė atrama' },
  { text: 'Net 15 minučių sąmoningo judėjimo gali perrašyti visą dienos savijautą.', author: 'Kūno energija' },
  { text: 'Didžiausi pokyčiai dažnai prasideda nuo vieno mažo vakaro sprendimo.', author: 'Nauja pradžia' },
  { text: 'Nepamiršk pasidžiaugti procesu – ne tik finišo juosta.', author: 'Kelionės džiaugsmas' },
  { text: 'Tvarka aplinkoje tyliai sukuria tvarką galvoje.', author: 'Švari erdvė' },
  { text: 'Drąsa yra ne baimės nebuvimas, o žingsnis pirmyn nepaisant jos.', author: 'Vidinė stiprybė' },
  { text: 'Kartais produktyviausias sprendimas – uždaryti kompiuterį ir išeiti pasivaikščioti.', author: 'Gyvas ritmas' },
  { text: 'Kai daliniesi tikslais su artimu žmogumi, kelias tampa lengvesnis ir šiltesnis.', author: 'Dviese toliau' },
  { text: 'Smalsumas atveria duris ten, kur perfekcionizmas jas uždaro.', author: 'Kūrybinė laisvė' },
  { text: 'Geriau padaryta paprastai šiandien, nei tobulai – niekada.', author: 'Veiksmo principas' },
  { text: 'Kiekvienas vakaras yra proga paleisti įtampą ir padėkoti už patirtį.', author: 'Vakaro ramybė' },
  { text: 'Saugok savo rytą – jo tonas dažnai nustato visos dienos kryptį.', author: 'Ryto ritualas' },
  { text: 'Tikras pasitikėjimas savimi gimsta iš mažų pažadų, kuriuos pats sau ištesi.', author: 'Saviugda' },
  { text: 'Ne viskas, kas skubu, yra svarbu; sustok sekundei ir atskirk.', author: 'Išmintingas pasirinkimas' },
  { text: 'Tyla vidury dienos – trumpiausias kelias atgal į aiškumą.', author: 'Sąmoninga pauzė' },
  { text: 'Ką sėji šią žiemą, su džiaugsmu skinsi vasarą.', author: 'Metų ciklas' },
  { text: 'Leisk sau keisti planą, jei pasikeitė energija – lankstumas yra stiprybė.', author: 'Gyvas planas' },
  { text: 'Kiekvienas pokalbis iš širdies praturtina labiau nei dešimt skubių žinučių.', author: 'Tikras ryšys' },
  { text: 'Mažas žingsnis teisinga kryptimi visada vertesnis už greitą bėgimą bet kur.', author: 'Kryptis' },
  { text: 'Rūpestis savo miegu yra geriausia investicija į rytojaus nuotaiką.', author: 'Atsistatymas' },
  { text: 'Kai sumažini lūkesčius tobulumui, padidėja malonumas veikti.', author: 'Lengvumas' },
  { text: 'Prisimink, kodėl pradėjai – ir motyvacija pati sugrįš.', author: 'Prasmė' },
  { text: 'Šiandienos ramybė yra dovana, kurią gali sau padovanoti pats.', author: 'Čia ir dabar' },
  { text: 'Dideli metai susideda iš paprastų, gražiai nugyventų dienų.', author: 'Aiškumo Metai 2027' },
  { text: 'Kai matai visą kelią kaip mažus žingsnius, kalnas nebeatrodo toks aukštas.', author: 'Metų kalnas' },
  { text: 'Kiekviena gera diena – tai derinys tarp pastangų, dėkingumo ir poilsio.', author: 'Harmonija' },
];

const PACE_OPTIONS: { id: EveningPace; label: string }[] = [
  { id: 'ramiai', label: 'Ramiai' },
  { id: 'produktyviai', label: 'Produktyviai' },
  { id: 'intensyviai', label: 'Intensyviai' },
];

function getSeasonLabel(month: number): string {
  if (month === 12 || month <= 2) return 'Šią žiemą';
  if (month <= 5) return 'Šį pavasarį';
  if (month <= 8) return 'Šią vasarą';
  return 'Šį rudenį';
}

function getNextPriority(current?: TaskPriority): TaskPriority {
  if (!current || current === 'normal') return 'butina';
  if (current === 'butina') return 'skubu';
  return 'normal';
}

function compressVisionImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 680;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = reader.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function playGentleChime(urgent = false) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = urgent
      ? [
          { freq: 783.99, start: 0, dur: 0.22 },
          { freq: 1046.5, start: 0.2, dur: 0.26 },
          { freq: 1318.5, start: 0.42, dur: 0.34 },
          { freq: 783.99, start: 0.9, dur: 0.22 },
          { freq: 1046.5, start: 1.1, dur: 0.26 },
          { freq: 1318.5, start: 1.32, dur: 0.42 },
        ]
      : [
          { freq: 587.33, start: 0, dur: 0.22 },
          { freq: 880, start: 0.18, dur: 0.36 },
        ];
    const peakGain = urgent ? 0.34 : 0.18;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = urgent ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.start);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + n.start);
      gain.gain.exponentialRampToValueAtTime(peakGain, ctx.currentTime + n.start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + n.start);
      osc.stop(ctx.currentTime + n.start + n.dur + 0.04);
    }
  } catch {
    // ignore audio autoplay restrictions
  }
}

interface UndoToastState {
  message: string;
  remainingSec: number;
  restore: () => void;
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

  // Kompiuterio išdėstymo redagavimas (2D Bento dėliojimas be tuščių tarpų, S / M / L dydžiai + gyvas pertempimas)
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1280px)').matches : false
  );
  const [desktopLayout, setDesktopLayout] = useState<TodayDesktopLayout>(() => loadTodayDesktopLayout());
  const [layoutEditMode, setLayoutEditMode] = useState(false);
  const [dragCardId, setDragCardId] = useState<TodayCardId | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<TodayCardId | null>(null);

  const bentoContainerRef = useRef<HTMLDivElement | null>(null);
  const cardElRefs = useRef<Partial<Record<TodayCardId, HTMLElement | null>>>({});
  const [bentoWidth, setBentoWidth] = useState<number>(0);
  const [cardHeights, setCardHeights] = useState<Partial<Record<TodayCardId, number>>>({});
  const [bentoAnimated, setBentoAnimated] = useState<boolean>(false);
  const lastSwapRef = useRef<{ targetId: TodayCardId; x: number; y: number; time: number } | null>(null);

  const cardRefCallbacks = useMemo(() => {
    const map = {} as Record<TodayCardId, (el: HTMLElement | null) => void>;
    for (const card of ALL_TODAY_CARDS) {
      map[card.id] = (el: HTMLElement | null) => {
        cardElRefs.current[card.id] = el;
      };
    }
    return map;
  }, []);

  const visibleCardOrder = useMemo(
    () => desktopLayout.order.filter((id) => !desktopLayout.hidden.includes(id)),
    [desktopLayout.order, desktopLayout.hidden]
  );

  const measureBentoNow = useCallback(() => {
    if (!isDesktop) return;
    const container = bentoContainerRef.current;
    if (container) {
      const nextWidth = Math.round(container.clientWidth);
      if (nextWidth > 0) {
        setBentoWidth((prev) => (Math.abs(prev - nextWidth) >= 1 ? nextWidth : prev));
      }
    }
    setCardHeights((prev) => {
      let changed = false;
      let next: Partial<Record<TodayCardId, number>> | null = null;
      for (const card of ALL_TODAY_CARDS) {
        const el = cardElRefs.current[card.id];
        if (!el) continue;
        const h = Math.ceil(el.offsetHeight);
        if (h > 0 && Math.abs((prev[card.id] ?? 0) - h) >= 1) {
          if (!next) next = { ...prev };
          next[card.id] = h;
          changed = true;
        }
      }
      return changed && next ? next : prev;
    });
  }, [isDesktop]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1280px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => {
    if (!isDesktop) {
      setBentoAnimated(false);
      return;
    }
    measureBentoNow();
  }, [isDesktop, bentoWidth, desktopLayout, collapsed, layoutEditMode, measureBentoNow]);

  useEffect(() => {
    if (!isDesktop) return;
    const observer = new ResizeObserver(() => {
      measureBentoNow();
    });
    if (bentoContainerRef.current) observer.observe(bentoContainerRef.current);
    for (const card of ALL_TODAY_CARDS) {
      const el = cardElRefs.current[card.id];
      if (el) observer.observe(el);
    }
    let fontsCancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!fontsCancelled) measureBentoNow();
      });
    }
    return () => {
      fontsCancelled = true;
      observer.disconnect();
    };
  }, [isDesktop, measureBentoNow]);

  useEffect(() => {
    if (!isDesktop || bentoWidth <= 0 || bentoAnimated) return;
    const raf = window.requestAnimationFrame(() => setBentoAnimated(true));
    return () => window.cancelAnimationFrame(raf);
  }, [isDesktop, bentoWidth, bentoAnimated]);

  const bentoLayout = useMemo(
    () =>
      isDesktop && bentoWidth > 0
        ? packBentoCards({
            visibleOrder: visibleCardOrder,
            sizes: desktopLayout.sizes,
            heights: cardHeights,
            containerWidth: bentoWidth,
            columns: 3,
            gap: 20,
          })
        : { placements: {}, totalHeight: 0 },
    [isDesktop, bentoWidth, visibleCardOrder, desktopLayout.sizes, cardHeights]
  );

  useEffect(() => {
    saveTodayDesktopLayout(desktopLayout);
  }, [desktopLayout]);

  useEffect(() => {
    if (!layoutEditMode) {
      setDragCardId(null);
      setDragOverCardId(null);
      lastSwapRef.current = null;
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLayoutEditMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [layoutEditMode]);

  const handleSetCardSize = (cardId: TodayCardId, size: TodayCardSize) => {
    setDesktopLayout((prev) => ({
      ...prev,
      sizes: { ...prev.sizes, [cardId]: size },
    }));
  };

  const handleHideCard = (cardId: TodayCardId) => {
    setDesktopLayout((prev) => {
      const visibleCount = prev.order.filter((id) => !prev.hidden.includes(id)).length;
      if (visibleCount <= 1 || prev.hidden.includes(cardId)) return prev;
      return { ...prev, hidden: [...prev.hidden, cardId] };
    });
  };

  const handleShowCard = (cardId: TodayCardId) => {
    setDesktopLayout((prev) => ({
      ...prev,
      hidden: prev.hidden.filter((id) => id !== cardId),
    }));
  };

  const handleShiftCard = (cardId: TodayCardId, delta: -1 | 1) => {
    setDesktopLayout((prev) => ({
      ...prev,
      order: shiftCard(prev.order, cardId, delta, prev.hidden),
    }));
  };

  const handleDropCard = (draggedId: TodayCardId, targetId: TodayCardId) => {
    if (draggedId === targetId) return;
    setDesktopLayout((prev) => ({
      ...prev,
      order: reorderCard(prev.order, draggedId, targetId),
    }));
  };

  const handleResetDesktopLayout = () => {
    setDesktopLayout(cloneDefaultLayout());
  };

  const getEffectiveCardSize = (cardId: TodayCardId): TodayCardSize =>
    isDesktop ? desktopLayout.sizes[cardId] : 'M';

  const MOBILE_DEFAULT_ORDER: TodayCardId[] = [
    'timeFrames',
    'progress',
    'focuses',
    'habits',
    'vision',
    'quote',
    'evening',
  ];

  const getCardWrapperProps = (cardId: TodayCardId, extraSpacing = 'space-y-3') => {
    const size = getEffectiveCardSize(cardId);
    const isHiddenOnDesktop = isDesktop && desktopLayout.hidden.includes(cardId);
    const padClasses = isDesktop && size === 'S' ? 'p-3.5' : 'p-4 sm:p-5';
    const placement = isDesktop ? bentoLayout.placements[cardId] : undefined;
    const isPositioned = Boolean(isDesktop && bentoWidth > 0 && placement && !isHiddenOnDesktop);
    const orderIndex = isDesktop
      ? desktopLayout.order.indexOf(cardId)
      : MOBILE_DEFAULT_ORDER.indexOf(cardId);
    const isDragging = layoutEditMode && dragCardId === cardId;
    const isDropTarget = layoutEditMode && dragCardId !== null && dragCardId !== cardId && dragOverCardId === cardId;

    const style: React.CSSProperties = isPositioned && placement
      ? {
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${placement.width}px`,
          transform: `translate3d(${placement.left}px, ${placement.top}px, 0)`,
          zIndex: isDragging ? 30 : isDropTarget ? 25 : 1,
          willChange: layoutEditMode ? 'transform' : undefined,
          borderColor: isDropTarget
            ? 'var(--accent)'
            : layoutEditMode
              ? 'color-mix(in srgb, var(--accent) 44%, var(--border))'
              : undefined,
        }
      : {
          order: orderIndex >= 0 ? orderIndex : 0,
          borderColor: isDropTarget
            ? 'var(--accent)'
            : layoutEditMode && isDesktop
              ? 'color-mix(in srgb, var(--accent) 44%, var(--border))'
              : undefined,
        };

    return {
      ref: cardRefCallbacks[cardId],
      draggable: layoutEditMode && isDesktop,
      onDragStart: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode || !isDesktop) return;
        setDragCardId(cardId);
        lastSwapRef.current = null;
        e.dataTransfer.setData('application/x-today-card', cardId);
        e.dataTransfer.effectAllowed = 'move';
      },
      onDragOver: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode || !dragCardId || dragCardId === cardId) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOverCardId !== cardId) setDragOverCardId(cardId);

        const now = Date.now();
        const last = lastSwapRef.current;
        const canSwap =
          !last ||
          (last.targetId !== cardId && now - last.time > 140) ||
          (last.targetId === cardId &&
            now - last.time > 380 &&
            Math.hypot(e.clientX - last.x, e.clientY - last.y) > 24);

        if (canSwap) {
          handleDropCard(dragCardId, cardId);
          lastSwapRef.current = { targetId: cardId, x: e.clientX, y: e.clientY, time: now };
        }
      },
      onDragLeave: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode) return;
        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverCardId === cardId) {
          setDragOverCardId(null);
        }
      },
      onDrop: (e: React.DragEvent<HTMLElement>) => {
        if (!layoutEditMode) return;
        e.preventDefault();
        const droppedCard = (e.dataTransfer.getData('application/x-today-card') || dragCardId) as TodayCardId | null;
        if (droppedCard && droppedCard !== cardId && lastSwapRef.current?.targetId !== cardId) {
          handleDropCard(droppedCard, cardId);
        }
        setDragCardId(null);
        setDragOverCardId(null);
        lastSwapRef.current = null;
      },
      onDragEnd: () => {
        setDragCardId(null);
        setDragOverCardId(null);
        lastSwapRef.current = null;
      },
      style,
      className: `card ${padClasses} ${extraSpacing} min-w-0 ${
        isPositioned
          ? bentoAnimated
            ? 'transition-[transform,border-color,box-shadow,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : 'transition-[border-color,box-shadow,opacity] duration-200'
          : 'transition-all duration-200'
      } ${isHiddenOnDesktop ? 'hidden' : ''} ${
        layoutEditMode && isDesktop ? 'cursor-grab active:cursor-grabbing border-dashed' : ''
      } ${isDragging ? 'opacity-50 ring-2 ring-[var(--accent)] shadow-2xl' : ''} ${
        isDropTarget ? 'ring-2 ring-[var(--accent)]' : ''
      }`,
    };
  };

  const renderCardEditToolbar = (cardId: TodayCardId) => {
    if (!layoutEditMode || !isDesktop) return null;
    const size = desktopLayout.sizes[cardId];
    const idx = visibleCardOrder.indexOf(cardId);
    const canHide = visibleCardOrder.length > 1;
    const sizeTitles: Record<TodayCardSize, string> = {
      S: 'Kompaktiška (1 stulpelis)',
      M: 'Standartinė (1 stulpelis)',
      L: 'Plati (2 stulpeliai)',
    };

    return (
      <div
        className="hidden xl:flex items-center justify-between gap-2 pb-2 mb-1 border-b"
        style={{ borderColor: 'var(--border)' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: 'var(--accent)' }}>
          <GripVertical className="w-3.5 h-3.5 shrink-0" />
          <span>Tempti</span>
          <div className="inline-flex items-center gap-0.5 ml-1">
            <button
              type="button"
              disabled={idx <= 0}
              onClick={() => handleShiftCard(cardId, -1)}
              className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Perkelti ankstyn"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <button
              type="button"
              disabled={idx < 0 || idx >= visibleCardOrder.length - 1}
              onClick={() => handleShiftCard(cardId, 1)}
              className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Perkelti tolyn"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5">
          <div
            className="inline-flex items-center rounded-lg p-0.5 border gap-0.5"
            style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
            title="Pasirinkti kortelės dydį"
          >
            {(['S', 'M', 'L'] as TodayCardSize[]).map((s) => {
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSetCardSize(cardId, s)}
                  title={sizeTitles[s]}
                  className="px-2 py-0.5 rounded-md text-[10.5px] font-extrabold cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-contrast)' : 'var(--text-muted)',
                  }}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {canHide && (
            <button
              type="button"
              onClick={() => handleHideCard(cardId)}
              className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title="Paslėpti kortelę šiame kompiuteryje"
              aria-label="Paslėpti kortelę"
            >
              <EyeOff className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    );
  };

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
  const [editDraft, setEditDraft] = useState<{
    text: string;
    reminderTime: string;
    priority: TaskPriority;
    timeSlot: TimeSlotId;
    scope: VisibilityScope;
  } | null>(null);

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

  const ringR = 50;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (progressPct / 100) * ringCirc;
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

      {/* Gautos gyvos žinutės / priminimai nuo partnerio */}
      {incomingPings.length > 0 && (
        <div className="space-y-2 animate-fade-in">
          {incomingPings.slice(0, 3).map((ping) => (
            <div key={ping.id} className="flex justify-center">
              <div
                className="w-full sm:w-auto inline-flex flex-wrap items-center justify-between sm:justify-center gap-2.5 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm"
                style={{
                  backgroundColor: 'var(--shared-soft)',
                  borderColor: 'var(--shared)',
                  color: 'var(--text)',
                }}
              >
                <span className="inline-flex items-center gap-2">
                  <BellRing className="w-4 h-4 shrink-0" style={{ color: 'var(--shared)' }} />
                  <span>
                    <strong style={{ color: 'var(--shared)' }}>{partnerName}</strong>: {ping.message}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => handleMarkPingSeen(ping.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
                  style={{ backgroundColor: 'var(--shared)', color: 'var(--shared-contrast)' }}
                >
                  <Check className="w-3.5 h-3.5" />
                  Mačiau
                </button>
              </div>
            </div>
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
        {/* DIENOS PLANAS (Rytas / Diena / Vakaras + pertempimas pele) */}
        <section {...getCardWrapperProps('timeFrames', 'space-y-3.5')}>
          {renderCardEditToolbar('timeFrames')}
          <div className="flex items-center justify-between gap-2">
            {renderCardHeaderButton('timeFrames', 'Dienos planas')}
            <button
              type="button"
              onClick={() => toggleCollapse('timeFrames')}
              className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title={collapsed.timeFrames ? 'Išskleisti kortelę' : 'Sutraukti kortelę'}
            >
              {collapsed.timeFrames ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            </button>
          </div>

          {!collapsed.timeFrames && (
            <>
              <div className={getEffectiveCardSize('timeFrames') === 'S' ? 'space-y-2' : 'space-y-3'}>
                {TIME_SLOTS.map((slot) => {
                  const SlotIcon = slot.icon;
                  const slotCollapsed = Boolean(collapsed[`slot-${slot.id}`]);
                  const slotTasks = visibleTasks.filter((t) => (t.timeSlot ?? 'diena') === slot.id);
                  const isCompactPlan = getEffectiveCardSize('timeFrames') === 'S';

                  const isDropTarget = dragTaskId !== null && dragOverSlot === slot.id;

                  return (
                    <div
                      key={slot.id}
                      onDragOver={(e) => {
                        if (!dragTaskId) return;
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        if (dragOverSlot !== slot.id) setDragOverSlot(slot.id);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node | null) && dragOverSlot === slot.id) {
                          setDragOverSlot(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedId = e.dataTransfer.getData('text/plain') || dragTaskId;
                        if (droppedId) handleMoveTaskToSlot(droppedId, slot.id);
                        setDragTaskId(null);
                        setDragOverSlot(null);
                      }}
                      className={`rounded-2xl border overflow-hidden transition-all ${
                        isCompactPlan ? 'p-2.5 space-y-1.5' : 'p-3.5 space-y-2.5'
                      } ${
                        isDropTarget ? 'border-dashed ring-2 ring-[var(--accent-soft)]' : ''
                      }`}
                      style={{
                        background: slot.bgDark,
                        borderColor: isDropTarget ? 'var(--accent)' : 'var(--border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <SlotIcon
                            className="w-4 h-4 shrink-0"
                            style={{ color: slot.id === 'vakaras' ? 'var(--shared)' : 'var(--accent)' }}
                          />
                          <span className="text-[13px] font-extrabold tracking-[0.09em] truncate" style={{ color: 'var(--text)' }}>
                            {slot.label}{' '}
                            <span className="font-semibold text-xs" style={{ color: 'var(--text-muted)' }}>
                              ({slot.range})
                            </span>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCollapse(`slot-${slot.id}`)}
                          className="w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
                          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                          title={slotCollapsed ? 'Išskleisti rėmą' : 'Sutraukti rėmą'}
                        >
                          {slotCollapsed ? <Plus className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                        </button>
                      </div>

                      {!slotCollapsed && (
                        <div className="space-y-1.5">
                          {slotTasks.map((task) => {
                            const isShared = task.scope === 'bendras';
                            const isEditing = editingTaskId === task.id && editDraft;

                            if (isEditing) {
                              return (
                                <form
                                  key={task.id}
                                  onSubmit={saveEditTask}
                                  className="p-3 rounded-xl border space-y-2.5 animate-fade-in"
                                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)' }}
                                >
                                  <input
                                    type="text"
                                    value={editDraft.text}
                                    onChange={(e) => setEditDraft({ ...editDraft, text: e.target.value })}
                                    className="input-field !py-1.5 text-xs"
                                    autoFocus
                                  />
                                  <div className="grid grid-cols-2 gap-2">
                                    <label className="text-[10px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                                      Priminimo laikas 🔔
                                      <input
                                        type="time"
                                        value={editDraft.reminderTime}
                                        onChange={(e) => setEditDraft({ ...editDraft, reminderTime: e.target.value })}
                                        className="input-field !py-1 !px-2 text-xs"
                                      />
                                    </label>
                                    <label className="text-[10px] space-y-1" style={{ color: 'var(--text-muted)' }}>
                                      Laiko langas
                                      <select
                                        value={editDraft.timeSlot}
                                        onChange={(e) => setEditDraft({ ...editDraft, timeSlot: e.target.value as TimeSlotId })}
                                        className="input-field !py-1 !px-2 text-xs"
                                      >
                                        <option value="rytas">Rytas</option>
                                        <option value="diena">Diena</option>
                                        <option value="vakaras">Vakaras</option>
                                      </select>
                                    </label>
                                  </div>
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-1">
                                      {(
                                        [
                                          { id: 'normal', label: 'Įprasta' },
                                          { id: 'butina', label: 'Būtina' },
                                          { id: 'skubu', label: 'Labai skubu' },
                                        ] as { id: TaskPriority; label: string }[]
                                      ).map((p) => (
                                        <button
                                          key={p.id}
                                          type="button"
                                          onClick={() => setEditDraft({ ...editDraft, priority: p.id })}
                                          className="px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                                          style={{
                                            backgroundColor:
                                              editDraft.priority === p.id
                                                ? p.id === 'skubu'
                                                  ? 'var(--danger-soft)'
                                                  : p.id === 'butina'
                                                    ? 'var(--accent-soft)'
                                                    : 'var(--surface-hover)'
                                                : 'transparent',
                                            borderColor:
                                              editDraft.priority === p.id
                                                ? p.id === 'skubu'
                                                  ? 'var(--danger)'
                                                  : p.id === 'butina'
                                                    ? 'var(--accent)'
                                                    : 'var(--border-strong)'
                                                : 'var(--border)',
                                            color:
                                              editDraft.priority === p.id
                                                ? p.id === 'skubu'
                                                  ? 'var(--danger)'
                                                  : p.id === 'butina'
                                                    ? 'var(--accent)'
                                                    : 'var(--text)'
                                                : 'var(--text-muted)',
                                          }}
                                        >
                                          {p.label}
                                        </button>
                                      ))}
                                    </div>
                                    <ScopeSelector value={editDraft.scope} onChange={(s) => setEditDraft({ ...editDraft, scope: s })} compact />
                                  </div>
                                  <div className="flex items-center justify-between pt-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleDeleteTask(task);
                                        setEditingTaskId(null);
                                        setEditDraft(null);
                                      }}
                                      className="inline-flex items-center gap-1 text-xs cursor-pointer"
                                      style={{ color: 'var(--danger)' }}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Ištrinti
                                    </button>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingTaskId(null);
                                          setEditDraft(null);
                                        }}
                                        className="btn-ghost !py-1 !px-2.5 text-xs"
                                      >
                                        Atšaukti
                                      </button>
                                      <button type="submit" className="btn-primary !py-1 !px-3 text-xs">
                                        Išsaugoti
                                      </button>
                                    </div>
                                  </div>
                                </form>
                              );
                            }

                            return (
                              <div
                                key={task.id}
                                draggable={!layoutEditMode}
                                onDragStart={(e) => {
                                  if (layoutEditMode) return;
                                  e.stopPropagation();
                                  setDragTaskId(task.id);
                                  e.dataTransfer.setData('text/plain', task.id);
                                  e.dataTransfer.effectAllowed = 'move';
                                }}
                                onDragEnd={() => {
                                  setDragTaskId(null);
                                  setDragOverSlot(null);
                                }}
                                className={`group flex flex-wrap sm:flex-nowrap items-start gap-x-2 gap-y-1.5 py-2.5 sm:py-1.5 px-2.5 sm:px-2 rounded-xl transition-all hover:bg-[var(--surface-hover)] active:bg-[var(--surface-hover)] min-w-0 ${
                                  dragTaskId === task.id ? 'opacity-45 scale-[0.99]' : ''
                                }`}
                              >
                                <span
                                  className="mt-1 opacity-25 group-hover:opacity-75 cursor-grab active:cursor-grabbing shrink-0 hidden sm:inline-flex"
                                  style={{ color: 'var(--text-subtle)' }}
                                  title="Nutempti į kitą paros laiką (Rytas / Diena / Vakaras)"
                                >
                                  <GripVertical className="w-3 h-3" />
                                </span>

                                {/* Spalvinė AŠ / MŪSŲ žyma */}
                                <button
                                  type="button"
                                  onClick={() => handleToggleTask(task)}
                                  className="mt-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide shrink-0 cursor-pointer"
                                  style={{
                                    backgroundColor: isShared ? 'var(--shared-soft)' : 'var(--accent-soft)',
                                    borderColor: isShared
                                      ? 'color-mix(in srgb, var(--shared) 45%, transparent)'
                                      : 'color-mix(in srgb, var(--accent) 45%, transparent)',
                                    color: isShared ? 'var(--shared)' : 'var(--accent)',
                                  }}
                                  title="Spustelėkite pažymėti kaip atliktą"
                                >
                                  {isShared ? scopeLabels.bendras : scopeLabels.as}
                                </button>

                                {/* Užduoties tekstas – aiškiai telpa iki 2 eilučių be žodžių nukirpimo */}
                                <button
                                  type="button"
                                  onClick={() => handleToggleTask(task)}
                                  className={`flex-1 min-w-[110px] sm:min-w-0 text-left leading-snug cursor-pointer break-words ${
                                    isCompactPlan ? 'text-xs line-clamp-1' : 'text-sm sm:text-[13px] line-clamp-2'
                                  } ${
                                    task.done ? 'line-through opacity-55' : 'font-medium'
                                  }`}
                                  title={task.text}
                                >
                                  {task.text}
                                </button>

                                {/* Dešinės pusės veiksmai: priminimas + skubumas/būsena + pieštukas – viskas gražiai telpa viduje */}
                                <div className="flex items-center gap-1.5 shrink-0 ml-auto mt-0.5">
                                  {task.reminderTime && (
                                    <button
                                      type="button"
                                      onClick={() => startEditTask(task)}
                                      className="inline-flex items-center gap-1 text-[11px] sm:text-[10.5px] tabular-nums cursor-pointer opacity-85 hover:opacity-100"
                                      style={{ color: 'var(--text-muted)' }}
                                      title={`Priminimas ${task.reminderTime} · Keisti`}
                                    >
                                      <Bell className="w-3 h-3" />
                                      <span>{task.reminderTime}</span>
                                    </button>
                                  )}

                                  {task.done ? (
                                    <button
                                      type="button"
                                      onClick={() => handleToggleTask(task)}
                                      className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer px-1.5 py-0.5 rounded-md hover:bg-[var(--rest-soft)]"
                                      style={{ color: 'var(--rest)' }}
                                      title="Spustelėkite atžymėti"
                                    >
                                      Atlikta
                                      <Check className="w-3 h-3" />
                                    </button>
                                  ) : task.priority === 'skubu' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleCyclePriority(task)}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer"
                                      style={{
                                        backgroundColor: 'var(--danger-soft)',
                                        borderColor: 'color-mix(in srgb, var(--danger) 55%, transparent)',
                                        color: 'var(--danger)',
                                      }}
                                      title="Spustelėkite pakeisti svarbumą"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                      Labai skubu
                                    </button>
                                  ) : task.priority === 'butina' ? (
                                    <button
                                      type="button"
                                      onClick={() => handleCyclePriority(task)}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer"
                                      style={{
                                        backgroundColor: 'var(--accent-soft)',
                                        borderColor: 'color-mix(in srgb, var(--accent) 48%, transparent)',
                                        color: 'var(--accent)',
                                      }}
                                      title="Spustelėkite pakeisti į Labai skubu arba Įprasta"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                      Būtina
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleCyclePriority(task)}
                                      className="opacity-0 group-hover:opacity-75 hover:!opacity-100 px-1.5 py-0.5 rounded-md border text-[10px] font-medium cursor-pointer transition-opacity"
                                      style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                                      title="Pažymėti kaip Būtina"
                                    >
                                      Būtina
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => startEditTask(task)}
                                    className="opacity-75 sm:opacity-60 group-hover:opacity-100 p-2 sm:p-1 rounded-lg cursor-pointer transition-opacity hover:bg-[var(--surface)]"
                                    style={{ color: 'var(--text-muted)' }}
                                    aria-label="Redaguoti užduotį"
                                    title="Redaguoti / priminimas"
                                  >
                                    <Edit3 className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                          {/* Švarus naujos užduoties pridėjimas: tik Pavadinimas + Įprasta/Būtina/Labai skubu + Priminimo laikrodis + Aš/Mūsų */}
                          {addingSlot === slot.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                addTask({
                                  text: slotTitle,
                                  timeSlot: slot.id,
                                  reminderTime: slotReminder,
                                  priority: slotPriority,
                                  scope: slotScope,
                                });
                                setSlotTitle('');
                                setSlotReminder('');
                                setSlotPriority('normal');
                                setAddingSlot(null);
                              }}
                              className="p-3 rounded-xl border space-y-2.5 mt-1 animate-fade-in"
                              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border-strong)' }}
                            >
                              <input
                                type="text"
                                value={slotTitle}
                                onChange={(e) => setSlotTitle(e.target.value)}
                                placeholder={slot.addPlaceholder}
                                className="input-field !py-1.5 text-xs"
                                autoFocus
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="inline-flex items-center gap-1">
                                  {(
                                    [
                                      { id: 'normal', label: 'Įprasta' },
                                      { id: 'butina', label: 'Būtina' },
                                      { id: 'skubu', label: 'Labai skubu' },
                                    ] as { id: TaskPriority; label: string }[]
                                  ).map((p) => (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => setSlotPriority(p.id)}
                                      className="px-2 py-1 rounded-lg border text-[10px] font-semibold cursor-pointer"
                                      style={{
                                        backgroundColor:
                                          slotPriority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger-soft)'
                                              : p.id === 'butina'
                                                ? 'var(--accent-soft)'
                                                : 'var(--surface-hover)'
                                            : 'transparent',
                                        borderColor:
                                          slotPriority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger)'
                                              : p.id === 'butina'
                                                ? 'var(--accent)'
                                                : 'var(--border-strong)'
                                            : 'var(--border)',
                                        color:
                                          slotPriority === p.id
                                            ? p.id === 'skubu'
                                              ? 'var(--danger)'
                                              : p.id === 'butina'
                                                ? 'var(--accent)'
                                                : 'var(--text)'
                                            : 'var(--text-muted)',
                                      }}
                                    >
                                      {p.label}
                                    </button>
                                  ))}
                                </div>

                                <label
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px]"
                                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                                  title="Priminimo laikrodis"
                                >
                                  <Bell className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />
                                  <input
                                    type="time"
                                    value={slotReminder}
                                    onChange={(e) => setSlotReminder(e.target.value)}
                                    className="bg-transparent outline-none text-xs w-[74px]"
                                    style={{ color: 'var(--text)' }}
                                  />
                                </label>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <ScopeSelector value={slotScope} onChange={setSlotScope} compact />
                                <div className="flex items-center gap-1.5">
                                  <button type="button" onClick={() => setAddingSlot(null)} className="btn-ghost !py-1 !px-2 text-xs">
                                    Atšaukti
                                  </button>
                                  <button type="submit" disabled={!slotTitle.trim()} className="btn-primary !py-1 !px-3 text-xs">
                                    Pridėti
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setAddingSlot(slot.id);
                                setSlotReminder('');
                                setSlotPriority('normal');
                                setSlotScope(viewMode === 'musu' ? 'bendras' : 'as');
                              }}
                              className="w-full text-left px-2.5 py-2.5 sm:px-2 sm:py-1 rounded-xl text-sm sm:text-xs font-medium sm:font-normal cursor-pointer transition-colors hover:text-[var(--text)] active:bg-[var(--surface-hover)]"
                              style={{ color: 'var(--text-subtle)' }}
                            >
                              + {slot.addPlaceholder}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Susieti darbai iš „Savaitės plano“ šiai dienai (rodomi tik jei yra dar neįtrauktų) */}
              {unlinkedWeekItems.length > 0 && (
                <div
                  className="p-3 rounded-2xl border space-y-2"
                  style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      <CalendarPlus className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                      Iš savaitės plano ({unlinkedWeekItems.length})
                    </span>
                    {unlinkedWeekItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => unlinkedWeekItems.forEach((item) => handleImportWeekItemToDay(item.id))}
                        className="text-[11px] font-semibold cursor-pointer hover:underline"
                        style={{ color: 'var(--accent)' }}
                      >
                        Įtraukti visus
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {unlinkedWeekItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleImportWeekItemToDay(item.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs cursor-pointer transition-colors hover:bg-[var(--surface-hover)] max-w-full"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          borderColor: item.scope === 'bendras' ? 'color-mix(in srgb, var(--shared) 45%, var(--border))' : 'var(--border)',
                          color: 'var(--text)',
                        }}
                        title="Įtraukti į šios dienos planą"
                      >
                        <Plus className="w-3 h-3 shrink-0" style={{ color: item.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }} />
                        <span className="truncate">{item.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ŠIANDIENOS PROGRESAS */}
        <section {...getCardWrapperProps('progress', getEffectiveCardSize('progress') === 'S' ? 'space-y-2' : 'space-y-3')}>
          {renderCardEditToolbar('progress')}
          <div className="flex items-center justify-between gap-2">
            {renderCardHeaderButton(
              'progress',
              <>
                Progresas · <span style={{ color: activeModeColor }}>{viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}</span>
              </>
            )}
            <button
              type="button"
              onClick={() => toggleCollapse('progress')}
              className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
              style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              title={collapsed.progress ? 'Išskleisti' : 'Sutraukti'}
            >
              {collapsed.progress ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
            </button>
          </div>

          {!collapsed.progress && (() => {
            const progressSize = getEffectiveCardSize('progress');
            if (progressSize === 'S') {
              const miniR = 24;
              const miniCirc = 2 * Math.PI * miniR;
              const miniOffset = miniCirc - (progressPct / 100) * miniCirc;
              return (
                <div className="flex items-center gap-3.5 py-0.5">
                  <div className="relative w-16 h-16 shrink-0">
                    <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
                      <circle cx="32" cy="32" r={miniR} fill="none" stroke="var(--border-strong)" strokeWidth="6" />
                      <circle
                        cx="32"
                        cy="32"
                        r={miniR}
                        fill="none"
                        stroke={activeModeColor}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={miniCirc}
                        strokeDashoffset={miniOffset}
                        style={{ transition: 'stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-sm font-extrabold tabular-nums leading-none" style={{ color: activeModeColor }}>
                        {progressPct}%
                      </span>
                    </div>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold leading-snug">
                      {progressTotalCount === 0
                        ? 'Dar nėra užduočių'
                        : `${progressDoneCount} iš ${progressTotalCount} atlikta`}
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {progressTotalCount === 0
                        ? `„${viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}“ sąrašas tuščias`
                        : progressTotalCount - progressDoneCount === 0
                          ? 'Viskas atlikta!'
                          : `Liko: ${progressTotalCount - progressDoneCount}`}
                    </p>
                  </div>
                </div>
              );
            }

            return (
              <div
                className={`flex items-center justify-center py-2 ${
                  progressSize === 'L' ? 'flex-row gap-6 px-3' : 'flex-col space-y-3'
                }`}
              >
                <div className="relative w-32 h-32 shrink-0">
                  <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={ringR} fill="none" stroke="var(--border-strong)" strokeWidth="8" />
                    <circle
                      cx="60"
                      cy="60"
                      r={ringR}
                      fill="none"
                      stroke={activeModeColor}
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                      style={{
                        transition: 'stroke-dashoffset 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                        filter: `drop-shadow(0 0 10px ${viewMode === 'musu' ? 'var(--shared-glow)' : 'var(--accent-glow)'})`,
                      }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold tabular-nums leading-none" style={{ color: activeModeColor }}>
                      {progressPct}%
                    </span>
                    <span className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      baigta
                    </span>
                  </div>
                </div>
                <div className={progressSize === 'L' ? 'space-y-2 text-left' : 'text-center'}>
                  <p className="text-xs sm:text-sm font-medium">
                    {progressTotalCount === 0
                      ? viewMode === 'musu'
                        ? `Dar nėra „${scopeLabels.bendras}“ užduočių šiai dienai`
                        : `Dar nėra „${scopeLabels.as}“ užduočių šiai dienai`
                      : `${progressDoneCount} iš ${progressTotalCount} „${viewMode === 'musu' ? scopeLabels.bendras : scopeLabels.as}“ užduočių įvykdyta`}
                  </p>
                  {progressSize === 'L' && (
                    <div className="flex flex-wrap gap-2 text-xs">
                      <span
                        className="px-2.5 py-1 rounded-xl border font-semibold tabular-nums"
                        style={{ backgroundColor: 'var(--rest-soft)', borderColor: 'var(--rest)', color: 'var(--rest)' }}
                      >
                        Atlikta: {progressDoneCount}
                      </span>
                      <span
                        className="px-2.5 py-1 rounded-xl border font-semibold tabular-nums"
                        style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                      >
                        Liko: {Math.max(0, progressTotalCount - progressDoneCount)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </section>

        {/* DIENOS FOKUSAI (maks. 3) */}
        <section {...getCardWrapperProps('focuses', 'space-y-3')}>
          {renderCardEditToolbar('focuses')}
          <div className="flex items-center justify-between gap-2">
              {renderCardHeaderButton('focuses', 'Dienos fokusai', <Target className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--shared)' }} />)}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  {log.focuses.filter((f) => f.done).length}/{Math.max(3, log.focuses.length)}
                </span>
                <button
                  type="button"
                  onClick={() => toggleCollapse('focuses')}
                  className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {collapsed.focuses ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {!collapsed.focuses && (
              <div className="space-y-2">
                {log.focuses.map((focus, idx) => (
                  <div
                    key={focus.id}
                    className="group flex items-center gap-2.5 py-1.5 px-2 rounded-xl hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonLog((prev) => ({
                          ...prev,
                          focuses: prev.focuses.map((f) => (f.id === focus.id ? { ...f, done: !f.done } : f)),
                        }))
                      }
                      className="flex-1 flex items-center gap-2 text-left text-xs sm:text-sm cursor-pointer min-w-0"
                    >
                      <span className="text-xs font-semibold tabular-nums shrink-0" style={{ color: 'var(--text-subtle)' }}>
                        {idx + 1}.
                      </span>
                      <span className={`truncate ${focus.done ? 'line-through opacity-55' : 'font-medium'}`}>{focus.text}</span>
                    </button>
                    {focus.done && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--rest)' }} />}
                    <button
                      type="button"
                      onClick={() =>
                        updatePersonLog((prev) => ({
                          ...prev,
                          focuses: prev.focuses.filter((f) => f.id !== focus.id),
                        }))
                      }
                      className="opacity-0 group-hover:opacity-75 hover:!opacity-100 p-1 cursor-pointer transition-opacity shrink-0"
                      style={{ color: 'var(--danger)' }}
                      aria-label="Pašalinti fokusą"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {log.focuses.length < 3 &&
                  (focusFormOpen ? (
                    <form onSubmit={handleAddFocus} className="flex gap-2 pt-1 animate-fade-in">
                      <input
                        type="text"
                        value={focusInput}
                        onChange={(e) => setFocusInput(e.target.value)}
                        placeholder="Svarbiausias dienos žingsnis..."
                        className="input-field !py-1.5 text-xs"
                        autoFocus
                      />
                      <button type="submit" disabled={!focusInput.trim()} className="btn-primary !py-1.5 !px-3 text-xs shrink-0">
                        Pridėti
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFocusFormOpen(true)}
                      className="w-full text-left px-2 py-1 text-xs cursor-pointer transition-colors hover:text-[var(--text)]"
                      style={{ color: 'var(--text-subtle)' }}
                    >
                      + Pridėti dienos fokusą...
                    </button>
                  ))}
              </div>
            )}
          </section>

          {/* ĮPROČIŲ FORMAVIMAS */}
          <section {...getCardWrapperProps('habits', 'space-y-3')}>
            {renderCardEditToolbar('habits')}
            <div className="flex items-center justify-between gap-2">
              {renderCardHeaderButton('habits', 'Įpročių formavimas', <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--rest)' }} />)}
              <button
                type="button"
                onClick={() => toggleCollapse('habits')}
                className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {collapsed.habits ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              </button>
            </div>

            {!collapsed.habits && (
              getEffectiveCardSize('habits') === 'S' ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {visibleHabits.map((habit) => {
                      const targetL = habit.waterTargetL ?? 2;
                      const done = habit.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[habit.id]);
                      return (
                        <button
                          key={habit.id}
                          type="button"
                          onClick={() => (habit.isWater ? handleStepWater(targetL) : handleToggleHabit(habit.id))}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-medium cursor-pointer transition-colors max-w-full"
                          style={{
                            backgroundColor: done ? 'var(--rest-soft)' : 'var(--surface-soft)',
                            borderColor: done ? 'var(--rest)' : 'var(--border)',
                            color: done ? 'var(--rest)' : 'var(--text)',
                          }}
                          title={habit.isWater ? `${habit.title} · ${waterLiters}L (+0.25L)` : habit.title}
                        >
                          {done && <Check className="w-3 h-3 shrink-0" />}
                          <span className="truncate">
                            {habit.title}
                            {habit.isWater ? ` ${waterLiters}L` : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-subtle)' }}>
                    Atlikta: {habitsCompletedCount} / {visibleHabits.length}
                  </p>
                </div>
              ) : (
              <div className="space-y-2">
                <div className={getEffectiveCardSize('habits') === 'L' ? 'grid grid-cols-1 xl:grid-cols-2 gap-x-3 gap-y-1.5' : 'space-y-2'}>
                {visibleHabits.map((habit) => {
                  const targetL = habit.waterTargetL ?? 2;
                  const done = habit.isWater ? waterLiters >= targetL : Boolean(habitsDoneMap[habit.id]);
                  const isShared = habit.scope === 'bendras';
                  return (
                    <div
                      key={habit.id}
                      className="group flex items-center justify-between gap-2 py-1.5 px-2 rounded-xl hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => (habit.isWater ? handleStepWater(targetL) : handleToggleHabit(habit.id))}
                        className="flex-1 flex items-center gap-2.5 text-left cursor-pointer min-w-0"
                      >
                        <span
                          className="w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors"
                          style={{
                            backgroundColor: done ? 'var(--rest)' : 'transparent',
                            borderColor: done ? 'var(--rest)' : 'var(--border-strong)',
                            color: done ? 'var(--accent-contrast)' : 'var(--text-muted)',
                          }}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </span>
                        <span className="text-xs sm:text-[13px] truncate">
                          {habit.title}
                          {habit.isWater && (
                            <span className="ml-1.5 font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
                              · {waterLiters}L
                            </span>
                          )}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isShared && (
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--shared)' }} title={scopeLabels.bendras} />
                        )}
                        {habit.isWater ? (
                          <button
                            type="button"
                            onClick={() => handleStepWater(targetL)}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer hover:bg-[var(--surface-soft)]"
                            style={{ color: '#60a5fa' }}
                            title="Pridėti +0.25L"
                          >
                            <Droplets className="w-3.5 h-3.5" />
                            +0.25
                          </button>
                        ) : habit.streakDays ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums" style={{ color: '#f59e0b' }}>
                            <Flame className="w-3 h-3" />
                            {habit.streakDays} d.
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateData((prev) => ({
                              ...prev,
                              habits: (prev.habits ?? []).filter((h) => h.id !== habit.id),
                            }))
                          }
                          className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-0.5 cursor-pointer transition-opacity"
                          style={{ color: 'var(--danger)' }}
                          aria-label="Pašalinti įprotį"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                </div>

                {habitFormOpen ? (
                  <form onSubmit={handleAddHabit} className="space-y-2 pt-1 animate-fade-in">
                    <input
                      type="text"
                      value={habitInput}
                      onChange={(e) => setHabitInput(e.target.value)}
                      placeholder="Naujas įprotis (pvz., 15 min. tempimo)..."
                      className="input-field !py-1.5 text-xs"
                      autoFocus
                    />
                    <div className="flex items-center justify-between gap-2">
                      <ScopeSelector value={habitScope} onChange={setHabitScope} compact />
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => setHabitFormOpen(false)} className="btn-ghost !py-1 !px-2 text-xs">
                          Atšaukti
                        </button>
                        <button type="submit" disabled={!habitInput.trim()} className="btn-primary !py-1 !px-3 text-xs">
                          Pridėti
                        </button>
                      </div>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-between pt-1 px-2 text-xs" style={{ color: 'var(--text-subtle)' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setHabitScope(viewMode === 'musu' ? 'bendras' : 'as');
                        setHabitFormOpen(true);
                      }}
                      className="cursor-pointer hover:text-[var(--text)] transition-colors"
                    >
                      + Pridėti įprotį...
                    </button>
                    <span className="tabular-nums">
                      (Įpročiai: {habitsCompletedCount} iš {visibleHabits.length})
                    </span>
                  </div>
                )}
              </div>
              )
            )}
          </section>

          {/* MANO / MŪSŲ VIZIJŲ LENTA (apibraukta antraštė -> atveria 85% langą su pilnu nuotraukų tvarkymu ir trynimu!) */}
          <section {...getCardWrapperProps('vision', 'space-y-3')}>
            {renderCardEditToolbar('vision')}
            <div className="flex items-center justify-between gap-2">
              {renderCardHeaderButton('vision', viewMode === 'musu' ? `${scopeLabels.bendras} vizijų lenta` : 'Mano vizijų lenta')}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setVisionFormOpen((o) => !o)}
                  className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--accent)' }}
                  title="Greitai įkelti nuotrauką"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleCollapse('vision')}
                  className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {collapsed.vision ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {!collapsed.vision && (
              <>
                {getEffectiveCardSize('vision') !== 'S' && (
                  <p className="text-[11px] -mt-1" style={{ color: 'var(--text-subtle)' }}>
                    {getSeasonLabel(selectedMonth)} · Spustelėkite antraštę pilnam valdymui
                  </p>
                )}

                {visionFormOpen && (
                  <form
                    onSubmit={handleAddVisionPhoto}
                    className="space-y-2 p-2.5 rounded-xl border animate-fade-in"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const dataUrl = await compressVisionImage(f);
                          setVisionUrl(dataUrl);
                          if (!visionCaption.trim()) setVisionCaption(f.name.replace(/\.[^.]+$/, ''));
                        } catch {
                          // ignore
                        }
                      }}
                      className="input-field !py-1 text-[11px]"
                    />
                    <input
                      type="text"
                      value={visionCaption}
                      onChange={(e) => setVisionCaption(e.target.value)}
                      placeholder="Trumpas pavadinimas..."
                      className="input-field !py-1.5 text-xs"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button type="button" onClick={() => setVisionFormOpen(false)} className="btn-ghost !py-1 !px-2 text-xs">
                        Atšaukti
                      </button>
                      <button type="submit" disabled={!visionUrl} className="btn-primary !py-1 !px-3 text-xs">
                        Įkelti
                      </button>
                    </div>
                  </form>
                )}

                {visionEntries.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setExpandedCard('vision')}
                    className="w-full py-6 rounded-xl border border-dashed text-xs text-center cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
                  >
                    + Įkelkite pirmą vizijos nuotrauką
                  </button>
                ) : getEffectiveCardSize('vision') === 'S' ? (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {visionEntries.slice(0, 4).map(({ photo }) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => setVisionLightbox(photo)}
                        className="shrink-0 w-14 h-14 rounded-xl overflow-hidden border p-0.5 bg-white/95 cursor-pointer transition-transform hover:scale-105 shadow-sm"
                        style={{ borderColor: photo.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }}
                        title={photo.caption}
                      >
                        <img src={photo.imageUrl} alt={photo.caption} className="w-full h-full object-cover rounded-lg block" />
                      </button>
                    ))}
                    {visionEntries.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setExpandedCard('vision')}
                        className="shrink-0 w-14 h-14 rounded-xl border text-xs font-bold flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)]"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                        title="Atidaryti visas vizijų nuotraukas"
                      >
                        +{visionEntries.length - 4}
                      </button>
                    )}
                  </div>
                ) : (
                  <div
                    className={`grid gap-2 ${
                      getEffectiveCardSize('vision') === 'L' && visionEntries.length >= 4 ? 'grid-cols-4' : 'grid-cols-3'
                    }`}
                  >
                    {(getEffectiveCardSize('vision') === 'L' ? visionEntries : visionEntries.slice(0, 3)).map(({ month, photo }) => (
                      <div
                        key={photo.id}
                        className="group relative rounded-xl overflow-hidden border bg-white/95 text-[#141414] p-1 pb-1.5 text-center transition-transform duration-200 hover:-translate-y-0.5 shadow-md"
                        style={{ borderColor: photo.scope === 'bendras' ? 'var(--shared)' : 'var(--accent)' }}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleQuickDeleteVisionPhoto(month, photo.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 absolute top-1 right-1 z-20 w-5 h-5 rounded-full flex items-center justify-center cursor-pointer transition-opacity shadow"
                          style={{ backgroundColor: 'rgba(18, 22, 32, 0.88)', color: '#fff' }}
                          title="Ištrinti nuotrauką"
                          aria-label="Ištrinti nuotrauką"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisionLightbox(photo)}
                          className="block w-full text-center cursor-pointer"
                        >
                          <img
                            src={photo.imageUrl}
                            alt={photo.caption}
                            className="w-full aspect-square object-cover rounded-lg block"
                          />
                          <p className="text-[10px] font-semibold leading-tight mt-1 line-clamp-2 px-0.5">{photo.caption}</p>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* DIENOS CITATA IR MINTIS */}
          <section {...getCardWrapperProps('quote', 'space-y-3')}>
            {renderCardEditToolbar('quote')}
            <div className="flex items-center justify-between gap-2">
              {renderCardHeaderButton('quote', 'Dienos citata ir mintis', <Quote className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />)}
              <button
                type="button"
                onClick={() => toggleCollapse('quote')}
                className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {collapsed.quote ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              </button>
            </div>

            {!collapsed.quote && (
              getEffectiveCardSize('quote') === 'S' ? (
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
                        onClick={() => setQuoteIdx((i) => i - 1)}
                        className="p-0.5 rounded hover:text-[var(--accent)] cursor-pointer"
                        title="Ankstesnė citata"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuoteIdx((i) => i + 1)}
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
                    onClick={() => setQuoteFormOpen((o) => !o)}
                    className="text-[11px] font-medium cursor-pointer hover:underline"
                    style={{ color: 'var(--accent)' }}
                  >
                    + Savo mintis
                  </button>
                </div>

                {quoteFormOpen && (
                  <form
                    onSubmit={handleAddCustomQuote}
                    className="space-y-2 p-2.5 rounded-xl border animate-fade-in"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-strong)' }}
                  >
                    <textarea
                      rows={2}
                      value={quoteDraft}
                      onChange={(e) => setQuoteDraft(e.target.value)}
                      placeholder="Įrašykite savo citatą arba mintį..."
                      className="input-field !py-1.5 text-xs resize-none"
                      autoFocus
                    />
                    <input
                      type="text"
                      value={quoteAuthorDraft}
                      onChange={(e) => setQuoteAuthorDraft(e.target.value)}
                      placeholder="Autorius arba šaltinis (nebūtina)"
                      className="input-field !py-1 text-xs"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <ScopeSelector value={quoteScope} onChange={setQuoteScope} compact />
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
                    className={`font-sans not-italic font-semibold leading-relaxed tracking-[-0.01em] ${
                      getEffectiveCardSize('quote') === 'S' ? 'text-sm' : 'text-[15px] sm:text-base'
                    }`}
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
                      value={log.dailyInsight ?? ''}
                      onChange={(e) => updatePersonLog((prev) => ({ ...prev, dailyInsight: e.target.value }))}
                      placeholder="Šiandienos įžvalga: pvz., judėti ramiai..."
                      className="w-full bg-transparent outline-none text-[13px] font-medium"
                      style={{ color: 'var(--text)' }}
                    />
                  </label>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setQuoteIdx((i) => i - 1)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer transition-colors hover:text-[var(--accent)]"
                      style={{ color: 'var(--text-muted)' }}
                      title="Grįžti prie ankstesnės citatos"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Ankstesnė
                    </button>
                    <span className="text-[10.5px] tabular-nums" style={{ color: 'var(--text-subtle)' }}>
                      {safeQuoteIndex + 1} / {quotePool.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuoteIdx((i) => i + 1)}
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
              )
            )}
          </section>

          {/* VAKARINĖ DIENOS APŽVALGA */}
          <section {...getCardWrapperProps('evening', 'space-y-3')}>
            {renderCardEditToolbar('evening')}
            <div className="flex items-center justify-between gap-2">
              {renderCardHeaderButton('evening', 'Vakarinė apžvalga', <Moon className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />)}
              <button
                type="button"
                onClick={() => toggleCollapse('evening')}
                className="w-6 h-6 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--surface-hover)] shrink-0"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {collapsed.evening ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
              </button>
            </div>

            {!collapsed.evening && (
              getEffectiveCardSize('evening') === 'S' ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1">
                    {PACE_OPTIONS.map((opt) => {
                      const active = log.eveningPace === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePersonLog((prev) => ({ ...prev, eveningPace: opt.id }))}
                          className="py-1 px-1 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors truncate"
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
                  <button
                    type="button"
                    onClick={() => updatePersonLog((prev) => ({ ...prev, eveningCompleted: !prev.eveningCompleted }))}
                    className="w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                    style={{
                      backgroundColor: log.eveningCompleted ? 'var(--rest-soft)' : 'var(--surface-soft)',
                      borderColor: log.eveningCompleted ? 'var(--rest)' : 'var(--border-strong)',
                      color: log.eveningCompleted ? 'var(--rest)' : 'var(--text)',
                    }}
                  >
                    <Check className="w-3 h-3" />
                    {log.eveningCompleted ? 'Užbaigta' : 'Užbaigti apžvalgą'}
                  </button>
                </div>
              ) : (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Kaip praėjo diena?
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {PACE_OPTIONS.map((opt) => {
                      const active = log.eveningPace === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updatePersonLog((prev) => ({ ...prev, eveningPace: opt.id }))}
                          className="py-1.5 px-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors truncate"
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

                <div className="space-y-1">
                  <label className="flex items-center gap-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    <Pencil className="w-3 h-3" style={{ color: 'var(--accent)' }} />
                    Kas šiandien pavyko geriausiai?
                  </label>
                  <textarea
                    rows={getEffectiveCardSize('evening') === 'S' ? 1 : 2}
                    value={log.eveningBestWin ?? ''}
                    onChange={(e) => updatePersonLog((prev) => ({ ...prev, eveningBestWin: e.target.value }))}
                    placeholder="Trumpai užfiksuokite dienos pergalę..."
                    className="input-field !py-2 text-xs resize-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span style={{ color: 'var(--text-muted)' }}>
                    Neįvykdytos užduotys: <strong style={{ color: 'var(--text)' }}>{undoneTasksCount}</strong>
                  </span>
                  {undoneTasksCount > 0 && selectedDate < MAX_DATE_KEY && (
                    <button
                      type="button"
                      onClick={handleMoveUndoneToTomorrow}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Perkelti į rytojų
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => updatePersonLog((prev) => ({ ...prev, eveningCompleted: !prev.eveningCompleted }))}
                  className="w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                  style={{
                    backgroundColor: log.eveningCompleted ? 'var(--rest-soft)' : 'var(--surface-soft)',
                    borderColor: log.eveningCompleted ? 'var(--rest)' : 'var(--border-strong)',
                    color: log.eveningCompleted ? 'var(--rest)' : 'var(--text)',
                  }}
                >
                  <Check className="w-3.5 h-3.5" />
                  {log.eveningCompleted ? 'Dienos apžvalga užbaigta' : 'Užbaigti dienos apžvalgą'}
                </button>
              </div>
              )
            )}
          </section>
      </div>

      {/* Didelis 85–90% ekrano langas paspaudus bet kurios kortelės antraštę */}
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
