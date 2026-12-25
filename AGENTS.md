# Project Rules — „Aiškumo Metai 2027“ (`2027-planas`)

## 1. Communication & Language
- Always reply to Tomas in natural, grammatically correct **Lithuanian** (`lietuvių kalba`), concisely and without heavy technical jargon.
- All user-facing UI text in the app must stay 100% Lithuanian.
- When giving Tomas manual steps to click or configure, always write them strictly in sequential A-to-Z numbered order.

## 2. Deployment & Git Workflow (Unified)
- **Primary unified URL (Frontend + API):** `https://2027-planas.vercel.app`
  - Connected directly to GitHub `main` — Vercel automatically deploys both the Vite PWA frontend and `api/*` serverless functions on every push to `main`.
  - All production env vars (`VITE_FIREBASE_*`, `GEMINI_API_KEY`, `VAPID_*`, `PUSH_API_SECRET`, `VITE_PUSH_API_SECRET`, `VITE_VAPID_PUBLIC_KEY`) are configured in Vercel.
  - Do **NOT** tell Tomas to manually run `npx vercel --prod` unless Vercel auto-deploy fails or is blocked.
- **Secondary mirror URL (Frontend only):** `https://planeris-a8e96.web.app`
  - Auto-deployed from `main` via `.github/workflows/deploy-firebase.yml` (kept active for existing PWA installs).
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
- `src/App.tsx` — root shell, active section switching (lazy-loaded tabs & modals), floating Voice Assistant button.
- `src/types.ts` — all core TypeScript types (`AppData`, `DayTask`, `PersonRole`, `ViewMode`, `VisibilityScope`, etc.).
- `src/hooks/useAppState.ts` — app state, theme/colorMode, `?kambarys=` URL join, localStorage + Firestore real-time sync.
- `src/lib/` — `firebase.ts` (Firestore room sync), `storage.ts` (local persistence & scope labels), `dates2027.ts`, `pushNotifications.ts` (Web Push + same-origin `/api/send-push`), `voiceAssistant.ts` (Gemini voice client + 503 retries + action executor), `demoData.ts`.
- `src/sections/` — `TodaySection.tsx` (default tab, eager), `WeekSection.tsx`, `MonthsSection.tsx`, `MountainSection.tsx`, `DiscoverySection.tsx`, `ListsSection.tsx` (all others lazy-loaded).
- `src/components/` — `Layout.tsx`, `TodayExpandedModal.tsx`, `SyncSettingsModal.tsx`, `VoiceAssistantModal.tsx`, `QuickSearchModal.tsx`, `ScopeBadge.tsx`.
- `api/` — Vercel serverless ESM functions: `voice-assistant.js` (Gemini with 503 retries + model fallbacks), `check-reminders.js` (exact `⏰` reminders + gentle periodic nudges), `send-push.js` (Web Push dispatch).
- `tests/` — fast zero-dependency `node --test` suites (`npm test`) verifying `api/` rules, `⏰` safety, and retry/fallback behavior.
