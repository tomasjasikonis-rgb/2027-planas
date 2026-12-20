# Aiškumo Metai

Asmeninio ir bendro dviejų žmonių – Tomo ir Silvijos – gyvenimo planavimo, tikslų siekimo ir kasdienės buities PWA įrankis lietuvių kalba.

## Architektūra (3 sluoksniai)

1. **Asmeninis sluoksnis (`Tomas` arba `Silvija`)** – asmeniniai tikslai, dienos fokusas, savijauta, dienoraštis ir gyvenimo ratas (`visibility: 'private'`), su vieno paspaudimo jungikliu pasidalinti su partneriu.
2. **Bendras strateginis sluoksnis (`T+S`)** – bendri metų/mėnesio/savaitės tikslai, kelionės, Vizijų lenta ir 10 min. savaitės sinchronizacijos ritualas (`visibility: 'shared'`).
3. **Buitinis / operatyvinis sluoksnis** – pirkiniai su kiekių atpažinimu (`Pienas 2vnt`, `Obuoliai 1.5kg`), pasikartojantys buities darbai, kelionės, filmai/knygos ir pastabos.

## 4 pagrindinės skiltys

- **Šiandien** – 7 ir 30 d. ritmas (aktyvios ir poilsio dienos), Poilsio dienos jungiklis, maks. 3 susieti dienos fokusai ir 1 paspaudimo greitas pirkinys.
- **Horizontai** – sujungtas `Metai` → `Mėnuo` → `Savaitė` medis viename vaizde su savaitės sinchronizacijos ritualu ir pasikartojančiais buities darbais.
- **Sąrašai** – 1 eilutės greitas įvedimas, automatinis kiekių ir vienetų atpažinimas, inline kiekio ir pavadinimo redagavimas, skubumo žymos ir greitas atliktų išvalymas.
- **Atradimai** – dvigubas Gyvenimo ratas (8 sritys), 365 d. GitHub stiliaus ritmo šilumos žemėlapis, 12 mėnesių laiko juosta, Vizijų lentos koliažas ir dienoraštis su mėnesio retrospektyva.

## Paleidimas ir surinkimas

```bash
npm install
npm run dev
npm run build
npm run preview -- --host
```

## Firebase Firestore ir Storage

- Duomenys struktūruoti po `rooms/{roomId}/` subkolekcijomis (`meta`, `goals`, `dailyLogs`, `lists`, `journal`, `visionItems`, `rituals`) su realaus laiko `onSnapshot` prenumerata ir lauko lygio suliejimu.
- Saugumo taisyklės: `firestore.rules` ir `storage.rules` (avatarams iki 200 KB, vizijų lentai iki 500 KB).
- Be debesies konfigūracijos programėlė automatiškai veikia vietiniame režime (`localStorage`) su JSON eksportu ir importu.
