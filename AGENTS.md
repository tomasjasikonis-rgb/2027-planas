# Project Rules — „Aiškumo Metai 2027“ (`2027-planas`)

## 1. Communication & Language
- Always reply to Tomas in natural, grammatically correct **Lithuanian** (`lietuvių kalba`), concisely and without heavy technical jargon.
- All user-facing UI text in the app must stay 100% Lithuanian.
- When giving Tomas manual steps to click or configure, always write them strictly in sequential A-to-Z numbered order.

## 2. Automatic Git & Live Deployment Workflow
- After completing and verifying any code change (always run `npm run build` first and confirm 0 TypeScript/Vite errors, plus visual verification when UI changes):
  1. **Automatically commit and push directly to `main`** (`git add ... && git commit -m "..." && git push origin main`).
  2. Do **NOT** create branches or ask whether to open a Pull Request unless Tomas explicitly asks for one.
  3. Never commit `.env.local`, `.vercel`, `.firebase`, or `firebase-debug.log`.
- Pushing to `main` automatically runs GitHub Actions (`.github/workflows/deploy-firebase.yml`), which builds the production bundle with encrypted GitHub Secrets and deploys live to `https://planeris-a8e96.web.app` within ~1 minute.
- If you modified any serverless API files under `api/` (`api/check-reminders.js` or `api/send-push.js`), clearly inform Tomas that the background Push server on Vercel (`https://2027-planas.vercel.app`) also needs deployment (`npx --yes vercel --prod --yes` from his computer).

## 3. Critical Notification & Alarm Rules
- Tomas uses MacroDroid on his Samsung phone to trigger a loud 1-minute alarm **only** when a notification from `Aiškumas 2027` contains the `⏰` emoji.
- Keep `⏰` strictly on exact-time scheduled task reminders (`api/check-reminders.js`).
- **NEVER** include `⏰` in partner messages, cheers, or periodic gentle reminders — those must stay calm standard phone notifications.
- Never re-trigger local foreground `⏰` task notifications when opening the app (avoid duplicate alarms).
