import { Moon, Sun, Sunrise } from 'lucide-react';
import { EveningPace, TaskPriority, TimeSlotId } from '../../types';
import { TodayCardId } from '../../lib/todayLayout';

export const COLLAPSE_STORAGE_KEY = 'aiskumo-metai-2027:today-collapsed';

export const MOBILE_DEFAULT_ORDER: TodayCardId[] = [
  'timeFrames',
  'progress',
  'focuses',
  'habits',
  'vision',
  'quote',
  'evening',
];

export const TIME_SLOTS: {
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

export const AUTO_QUOTES: { text: string; author: string }[] = [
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

export const PACE_OPTIONS: { id: EveningPace; label: string }[] = [
  { id: 'ramiai', label: 'Ramiai' },
  { id: 'produktyviai', label: 'Produktyviai' },
  { id: 'intensyviai', label: 'Intensyviai' },
];

export interface UndoToastState {
  message: string;
  remainingSec: number;
  restore: () => void;
}

export function getSeasonLabel(month: number): string {
  if (month === 12 || month <= 2) return 'Šią žiemą';
  if (month <= 5) return 'Šį pavasarį';
  if (month <= 8) return 'Šią vasarą';
  return 'Šį rudenį';
}

export function getNextPriority(current?: TaskPriority): TaskPriority {
  if (!current || current === 'normal') return 'butina';
  if (current === 'butina') return 'skubu';
  return 'normal';
}

export function compressVisionImage(file: File): Promise<string> {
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

export function playGentleChime(urgent = false) {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
