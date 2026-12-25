# Project Rules — „Aiškumo Metai 2027“ (`2027-planas`)

## 1. Communication & Language
- Always reply to Tomas in natural, grammatically correct **Lithuanian** (`lietuvių kalba`), concisely and without heavy technical jargon.
- All user-facing UI text in the app must stay 100% Lithuanian.
- When giving Tomas manual steps to click or configure, always write them strictly in sequential A-to-Z numbered order.

## 2. Single Unified URL & Git Workflow
- **Sole production URL (Frontend + API):** `https://2027-planas.vercel.app`
  - Connected directly to GitHub `main` — Vercel automatically deploys both the Vite PWA frontend and `api/*` serverless functions on every push to `main`.
  - All production env vars (`VITE_FIREBASE_*`, `GEMINI_API_KEY`, `VAPID_*`, `PUSH_API_SECRET`, `VITE_PUSH_API_SECRET`, `VITE_VAPID_PUBLIC_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`) are configured in Vercel.
  - Legacy Firebase Hosting (`planeris-a8e96.web.app`) has been retired; `firebase.json` retains only the Firestore rules reference.
  - Do **NOT** tell Tomas to manually run `npx vercel --prod` unless Vercel auto-deploy fails or is blocked.
- **Required workflow after any code change:**
  1. Run `npm run check` (`npm test && npm run build`) and confirm 0 errors.
  2. **Automatically commit and push directly to `main`** (`git add ... && git commit -m "..." && git push origin main`).
  3. Do **NOT** create branches or ask whether to open a Pull Request unless Tomas explicitly asks for one.
  4. Never commit `.env.local`, `.vercel`, `.firebase`, service-account keys, or `firebase-debug.log`.

## 3. Critical Notification & Alarm Rules
- Tomas uses MacroDroid on his Samsung phone to trigger a loud 1-minute alarm **only** when a notification from `Aiškumas 2027` contains the `⏰` emoji.
- Keep `⏰` strictly on exact-time scheduled task reminders (`api/check-reminders.js`, including matching recurring tasks).
- **NEVER** include `⏰` in partner messages, cheers, voice-generated `send_partner_ping` actions, or periodic gentle reminders — those must stay calm standard phone notifications.
- Never re-trigger local foreground `⏰` task notifications when opening the app (avoid duplicate alarms).

## 4. Quick Project Map (Save Exploration Tokens)
- `src/main.tsx` — root mount wrapped in `ErrorBoundary`, Service Worker registration + PWA update event.
- `src/App.tsx` — root shell, `PwaUpdateBanner`, Google Sign-In prompt banner, Voice Assistant floating Undo toast, lazy-loaded tabs & modals, floating Voice Assistant button.
- `src/types.ts` — all core TypeScript types (`AppData`, `DailyTask`, `RecurringTaskRule`, `RecurrenceFrequency`, `PersonRole`, `ViewMode`, `VisibilityScope`, `SyncStatus`, etc.).
- `src/hooks/useAppState.ts` — app state, theme/colorMode, Firebase Google Auth state, room ownership & partner email invites, automatic localStorage backup before clear/import, authenticated Firestore real-time sync.
- `src/lib/` — `firebase.ts` (Firebase Auth Google Sign-In + authenticated Firestore room sync + legacy room upgrade + crypto room-code generator), `recurringTasks.ts` (recurrence matching, virtual task materialization, deduplicated rollover-to-tomorrow), `storage.ts` (local persistence & automatic local backup), `dates2027.ts`, `pushNotifications.ts` (Web Push + same-origin `/api/send-push`), `voiceAssistant.ts` (Gemini client + 503 retries + action executor including `add_recurring_task`), `demoData.ts`.
- `src/sections/TodaySection.tsx` + `src/sections/today/`:
  - `todayHelpers.ts`, `useTodayBentoLayout.tsx`, `TodayHeaderAndPings.tsx`, `TodayTasksCard.tsx` (with quick rollover-to-tomorrow + recurrence creation), `RecurringTasksPanel.tsx`, `TodayProgressCard.tsx`, `TodayFocusCard.tsx`, `TodayHabitsCard.tsx`, `TodayVisionCard.tsx`, `TodayQuoteCard.tsx`, `TodayEveningCard.tsx`.
- `src/sections/MonthsSection.tsx` + `src/sections/months/` (`monthHelpers.ts`, `MonthIntentionsAndFocuses.tsx`, `MonthVisionSection.tsx`).
- `src/sections/MountainSection.tsx` + `src/sections/mountain/` (`mountainHelpers.ts`, `YearMatrixViews.tsx`, `YearEventModal.tsx`).
- Other lazy-loaded sections: `WeekSection.tsx`, `DiscoverySection.tsx`, `ListsSection.tsx`.
- `src/components/`:
  - `Layout.tsx`, `ErrorBoundary.tsx`, `PwaUpdateBanner.tsx`, `QuickSearchModal.tsx`, `ScopeBadge.tsx`, `VoiceAssistantModal.tsx` (safe quick-apply mode + Undo snapshot callback).
  - `SyncSettingsModal.tsx` + `src/components/sync-settings/` (`GoogleAuthPanel.tsx`, `PushAndRemindersPanel.tsx`, `ThemePickerSection.tsx`, `DataManagementSection.tsx`).
  - `TodayExpandedModal.tsx` + `src/components/today-expanded/` (`ExpandedVisionPanel.tsx`, `ExpandedTasksAndProgressPanels.tsx`, `ExpandedFocusAndHabitsPanels.tsx`, `ExpandedQuoteAndEveningPanels.tsx`).
- `api/` — Vercel serverless ESM functions: `_shared.js` (CORS, secret auth, Push host validation, VAPID config), `_firestoreAuth.js` (zero-dep GCP Service Account RS256 JWT OAuth2 token exchange for Firestore REST), `voice-assistant.js` (Gemini with 503 retries, model fallbacks, `add_recurring_task` & `⏰` guard), `check-reminders.js` (authenticated exact `⏰` reminders including recurring tasks, gentle nudges & auto-pruning 404/410 Push endpoints with `updateMask`), `send-push.js`.
- `firestore.rules` — Firebase Auth (`Google Sign-In`) + room membership (`ownerUid`, `memberUids`, `invitedEmails`), strict 7-field v2 schema, UTF-8 byte cap, JSON object framing, server-only `/reminderLogs`, non-deletable/non-listable `/rooms/{roomCode}`.
- `tests/` — fast zero-dependency `node --test` suites (`npm test` / `npm run check`) covering APIs, Service Account JWT auth, recurring tasks, rollover deduplication, `⏰` safety, `dates2027`, and `voiceAssistant` action execution.
