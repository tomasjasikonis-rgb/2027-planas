# Project Rules — „Aiškumo Metai 2027“ (`2027-planas`)

## 1. Communication & Language
- Always reply to Tomas in natural, grammatically correct **Lithuanian** (`lietuvių kalba`), concisely and without heavy technical jargon.
- All user-facing UI text in the app must stay 100% Lithuanian.
- When giving Tomas manual steps to click or configure, always write them strictly in sequential A-to-Z numbered order.

## 2. Single Unified URL & Git Workflow
- **Sole active production URL (Frontend + API):** `https://2027-planas.vercel.app`
  - Connected directly to GitHub `main` — Vercel automatically deploys both the Vite PWA frontend and `api/*` serverless functions on every push to `main`.
  - All production env vars (`VITE_FIREBASE_*`, `GEMINI_API_KEY`, `VAPID_*`, `PUSH_API_SECRET`, `VITE_PUSH_API_SECRET`, `VITE_VAPID_PUBLIC_KEY`) are configured in Vercel.
  - Do **NOT** tell Tomas to manually run `npx vercel --prod` unless Vercel auto-deploy fails or is blocked.
- **Legacy Firebase Hosting mirror (`planeris-a8e96.web.app`):**
  - `.github/workflows/deploy-firebase.yml` is manual (`workflow_dispatch`) only; the old domain shows a 1-click migration banner carrying `?kambarys=&role=` to `https://2027-planas.vercel.app`.
- **Required workflow after any code change:**
  1. Run `npm run check` (`npm test && npm run build`) and confirm 0 errors.
  2. **Automatically commit and push directly to `main`** (`git add ... && git commit -m "..." && git push origin main`).
  3. Do **NOT** create branches or ask whether to open a Pull Request unless Tomas explicitly asks for one.
  4. Never commit `.env.local`, `.vercel`, `.firebase`, or `firebase-debug.log`.

## 3. Critical Notification & Alarm Rules
- Tomas uses MacroDroid on his Samsung phone to trigger a loud 1-minute alarm **only** when a notification from `Aiškumas 2027` contains the `⏰` emoji.
- Keep `⏰` strictly on exact-time scheduled task reminders (`api/check-reminders.js`).
- **NEVER** include `⏰` in partner messages, cheers, voice-generated `send_partner_ping` actions, or periodic gentle reminders — those must stay calm standard phone notifications.
- Never re-trigger local foreground `⏰` task notifications when opening the app (avoid duplicate alarms).

## 4. Quick Project Map (Save Exploration Tokens)
- `src/main.tsx` — root mount wrapped in `ErrorBoundary`, Service Worker registration + PWA update event.
- `src/App.tsx` — root shell, `PwaUpdateBanner`, legacy-domain migration banner, lazy-loaded tabs & modals, floating Voice Assistant button.
- `src/types.ts` — all core TypeScript types (`AppData`, `DailyTask`, `PersonRole`, `ViewMode`, `VisibilityScope`, etc.).
- `src/hooks/useAppState.ts` — app state, theme/colorMode, `?kambarys=&role=` URL migration, automatic localStorage backup before clear/import, Firestore real-time sync.
- `src/lib/` — `firebase.ts` (Firestore room sync + crypto room-code generator), `storage.ts` (local persistence & automatic local backup), `dates2027.ts`, `pushNotifications.ts` (Web Push + same-origin `/api/send-push`), `voiceAssistant.ts` (Gemini client + 503 retries + action executor), `demoData.ts`.
- `src/sections/TodaySection.tsx` + `src/sections/today/`:
  - `todayHelpers.ts`, `useTodayBentoLayout.tsx`, `TodayHeaderAndPings.tsx`, `TodayTasksCard.tsx`, `TodayProgressCard.tsx`, `TodayFocusCard.tsx`, `TodayHabitsCard.tsx`, `TodayVisionCard.tsx`, `TodayQuoteCard.tsx`, `TodayEveningCard.tsx`.
- `src/sections/MonthsSection.tsx` + `src/sections/months/` (`monthHelpers.ts`, `MonthIntentionsAndFocuses.tsx`, `MonthVisionSection.tsx`).
- `src/sections/MountainSection.tsx` + `src/sections/mountain/` (`mountainHelpers.ts`, `YearMatrixViews.tsx`, `YearEventModal.tsx`).
- Other lazy-loaded sections: `WeekSection.tsx`, `DiscoverySection.tsx`, `ListsSection.tsx`.
- `src/components/`:
  - `Layout.tsx`, `ErrorBoundary.tsx`, `PwaUpdateBanner.tsx`, `QuickSearchModal.tsx`, `ScopeBadge.tsx`, `VoiceAssistantModal.tsx` (safe quick-apply mode).
  - `SyncSettingsModal.tsx` + `src/components/sync-settings/` (`PushAndRemindersPanel.tsx`, `ThemePickerSection.tsx`, `DataManagementSection.tsx`).
  - `TodayExpandedModal.tsx` + `src/components/today-expanded/` (`ExpandedVisionPanel.tsx`, `ExpandedTasksAndProgressPanels.tsx`, `ExpandedFocusAndHabitsPanels.tsx`, `ExpandedQuoteAndEveningPanels.tsx`).
- `api/` — Vercel serverless ESM functions: `_shared.js` (CORS, secret auth, Push host validation, VAPID config), `voice-assistant.js` (Gemini with 503 retries, model fallbacks & `⏰` guard), `check-reminders.js` (exact `⏰` reminders, gentle nudges & auto-pruning 404/410 Push endpoints), `send-push.js`.
- `firestore.rules` — strict 4-field schema, UTF-8 byte cap, JSON object framing, non-deletable/non-listable `/rooms/{roomCode}`.
- `tests/` — fast zero-dependency `node --test` suites (`npm test` / `npm run check`) covering APIs, `⏰` safety, `dates2027`, and `voiceAssistant` action execution.
