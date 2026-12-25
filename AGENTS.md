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
  1. Run `npm test && npm run build` and confirm 0 errors.
  2. **Automatically commit and push directly to `main`** (`git add ... && git commit -m "..." && git push origin main`).
  3. Do **NOT** create branches or ask whether to open a Pull Request unless Tomas explicitly asks for one.
  4. Never commit `.env.local`, `.vercel`, `.firebase`, or `firebase-debug.log`.

## 3. Critical Notification & Alarm Rules
- Tomas uses MacroDroid on his Samsung phone to trigger a loud 1-minute alarm **only** when a notification from `Aiškumas 2027` contains the `⏰` emoji.
- Keep `⏰` strictly on exact-time scheduled task reminders (`api/check-reminders.js`).
- **NEVER** include `⏰` in partner messages, cheers, voice-generated `send_partner_ping` actions, or periodic gentle reminders — those must stay calm standard phone notifications.
- Never re-trigger local foreground `⏰` task notifications when opening the app (avoid duplicate alarms).

## 4. Quick Project Map (Save Exploration Tokens)
- `src/App.tsx` — root shell, lazy-loaded tabs & modals, legacy-domain migration banner, floating Voice Assistant button.
- `src/types.ts` — all core TypeScript types (`AppData`, `DailyTask`, `PersonRole`, `ViewMode`, `VisibilityScope`, etc.).
- `src/hooks/useAppState.ts` — app state, theme/colorMode, `?kambarys=&role=` URL migration/join, localStorage + Firestore real-time sync.
- `src/lib/` — `firebase.ts` (Firestore room sync), `storage.ts` (local persistence & scope labels), `dates2027.ts`, `pushNotifications.ts` (Web Push + same-origin `/api/send-push`), `voiceAssistant.ts` (Gemini client + 503 retries + action executor), `demoData.ts`.
- `src/sections/TodaySection.tsx` — Today tab orchestrator (date header, partner pings, reminders, undo toast) composing focused sub-cards in `src/sections/today/`:
  - `todayHelpers.ts` (quotes, slots, pace options, image compression, chime)
  - `useTodayBentoLayout.tsx` (desktop 2D Bento/Masonry layout & card edit toolbar)
  - `TodayTasksCard.tsx` (Rytas/Diena/Vakaras tasks, drag-drop, inline add/edit, weekly import)
  - `TodayProgressCard.tsx` (progress ring)
  - `TodayFocusCard.tsx` (max 3 daily focuses)
  - `TodayHabitsCard.tsx` (habits & water tracker)
  - `TodayVisionCard.tsx` (vision board photos)
  - `TodayQuoteCard.tsx` (daily quote & insight)
  - `TodayEveningCard.tsx` (evening review & move undone to tomorrow)
- Other lazy-loaded sections: `WeekSection.tsx`, `MonthsSection.tsx`, `MountainSection.tsx`, `DiscoverySection.tsx`, `ListsSection.tsx`.
- `src/components/` — `Layout.tsx`, `TodayExpandedModal.tsx`, `SyncSettingsModal.tsx`, `VoiceAssistantModal.tsx` (with safe quick-apply mode), `QuickSearchModal.tsx`, `ScopeBadge.tsx`.
- `api/` — Vercel serverless ESM functions: `voice-assistant.js` (Gemini with 503 retries, model fallbacks & `⏰` ping guard), `check-reminders.js` (exact `⏰` reminders, gentle nudges & auto-pruning 404/410 expired Push endpoints), `send-push.js` (Web Push dispatch).
- `firestore.rules` — strict 4-field schema, UTF-8 byte cap, JSON object framing, non-deletable/non-listable `/rooms/{roomCode}`.
- `tests/` — fast zero-dependency `node --test` suites (`npm test`).
