# SAANJH Handover For Prakash

Last updated: 2026-06-30

## 0. Live deployment

Current production web app:

- `https://saanjh-member-web.netlify.app`

Verified production API health:

- `https://saanjh-member-web.netlify.app/api/v1/health`

Current GitHub repo:

- `https://github.com/Cybernnt/saanjh-platform`

Current Netlify site:

- Site name: `saanjh-member-web`
- Site id: `10013b45-b648-41c0-9d67-6b6404200ba4`
- Netlify admin: `https://app.netlify.com/projects/saanjh-member-web`

## 1. What this repo is

SAANJH is a real multi-surface product workspace, not just a static UI build.

Current app surfaces:

- `apps/member`: member-facing React app used both on web and inside the Android Capacitor shell
- `apps/api`: NestJS backend with auth exchange, profiles, matching, chat, reporting, verification, notifications, analytics, admin, waitlist, and AI endpoints
- `apps/admin`: admin dashboard for verification, moderation, and platform visibility
- `apps/marketing`: public landing/waitlist site
- `apps/ai-worker`: Cloudflare Worker that powers AI writing help
- `packages/tokens`: shared design tokens

Latest Android artifacts found locally:

- Release APK: `apps/member/android/app/build/outputs/apk/release/app-release.apk`
- Shared copy used for delivery: `tmp/releases/saanjh-member-v1.0.1.apk`

## 2. What is working now

- Supabase auth is wired into the member app.
- Google sign-in is implemented through Supabase OAuth.
- Phone OTP flow is implemented through Supabase auth SMS.
- The member profile flow is API-backed, not placeholder-only.
- Session exchange from Supabase to SAANJH backend session tokens is implemented.
- AI profile-coach flow is wired through the SAANJH API to a Cloudflare AI Worker.
- Admin and marketing surfaces call the shared backend API.
- Android build output already exists locally.

## 3. Core architecture

### Member auth flow

1. Member app signs in with Supabase.
2. Member app sends the Supabase access token to `POST /api/v1/auth/supabase/exchange`.
3. API validates that token against Supabase.
4. API issues its own SAANJH session token and returns the full app bootstrap payload.

### Persistence

- Main app state is persisted through Postgres using `DATABASE_URL`.
- Auth identity comes from Supabase Auth.
- Waitlist entries are also persisted in Postgres.
- The old JSON fallback behavior still exists only as a fallback path if the database is empty or unavailable.

### AI flow

1. Member app calls the API AI route.
2. API forwards to the Cloudflare Worker.
3. Cloudflare Worker calls Workers AI.

## 4. Important files

- Member app root: `apps/member`
- Member API client: `apps/member/src/api.ts`
- Member Supabase client: `apps/member/src/supabase.ts`
- Member main UI: `apps/member/src/App.tsx`
- API bootstrap: `apps/api/src/main.ts`
- API app module: `apps/api/src/app.module.ts`
- DB service: `apps/api/src/common/database/database.service.ts`
- Main platform persistence: `apps/api/src/common/platform/platform-data.service.ts`
- Supabase token validation: `apps/api/src/modules/auth/supabase-identity.service.ts`
- AI proxy service: `apps/api/src/modules/ai/ai.service.ts`
- AI worker entry: `apps/ai-worker/src/index.ts`

## 5. Environment variables

Do not commit live values. Real values currently live in local `.env.local` files and in the service dashboards.

### API: `apps/api/.env.local`

Required keys:

- `APP_NAME`
- `APP_VERSION`
- `NODE_ENV`
- `PORT`
- `MARKETING_URL`
- `ADMIN_URL`
- `MOBILE_SCHEME`
- `DATABASE_URL`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `CLOUDFLARE_AI_WORKER_URL`
- `CLOUDFLARE_AI_WORKER_TOKEN`

Example scaffold exists at `apps/api/.env.example`.

### Member app: `apps/member/.env.local`

Required keys:

- `VITE_API_BASE_URL`
- `VITE_ANDROID_API_BASE_URL`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_REDIRECT_URL`

Example scaffold exists at `apps/member/.env.example`.

### Admin app

Required keys:

- `VITE_API_BASE_URL`

Example scaffold exists at `apps/admin/.env.example`.

### Marketing app

Required keys:

- `NEXT_PUBLIC_API_BASE_URL`

Example scaffold exists at `apps/marketing/.env.example`.

## 6. Service inventory and access

### Supabase

Purpose:

- Auth provider
- Google OAuth
- Phone OTP through Supabase SMS configuration
- Project-level credentials used by the API and member app

Known project:

- Project ID: `jrrfrwgxjrgextbnvlqn`
- Project URL: `https://jrrfrwgxjrgextbnvlqn.supabase.co`

What Prakash needs:

- Project member access in Supabase
- Auth settings access
- Redirect URL management access
- Database access if the `DATABASE_URL` points to Supabase Postgres

Recommended handoff:

- Add Prakash as a member from the Supabase dashboard
- Rotate any secret values before broader sharing

### Cloudflare

Purpose:

- Hosts the AI worker
- Provides Workers AI model access

Known worker URL:

- `https://saanjh-ai-worker.muditanant.workers.dev`

What Prakash needs:

- Worker edit/deploy access
- Access to the token stored as `CLOUDFLARE_AI_WORKER_TOKEN`

### Netlify

Purpose:

- Best fit for always-on hosting of the frontend surfaces
- Currently hosting the live member web app and the serverless backend wrapper

Current account context already used locally:

- Account email: `muditnnt23@gmail.com`
- Team name seen in CLI: `dms makers`

What Prakash needs:

- Team or site-level access in Netlify
- Environment variable access for deployed web apps

### GitHub

Purpose:

- Source control and future CI/CD

Current repo state:

- Repo URL: `https://github.com/Cybernnt/saanjh-platform`
- Default branch: `main`
- Latest deployment-prep commit already pushed: `83b18b7`

What Prakash needs:

- Access to `Cybernnt/saanjh-platform`
- Permission to manage deployment branches if Netlify is connected to Git

### Twilio / SMS provider

Purpose:

- Phone OTP delivery, if Supabase phone auth is configured through Twilio

Important note:

- The app code calls Supabase phone OTP APIs directly.
- SMS provider configuration is managed in Supabase Auth settings, not in the member app code.

What Prakash should verify:

- Which SMS provider is active in Supabase Auth
- Whether the account is still using trial credits
- Whether production SMS registration requirements are complete

## 7. Local run commands

From repo root:

- Install everything: `pnpm install`
- Run member app: `pnpm --filter member dev`
- Run API: `pnpm --filter api start:dev`
- Run admin: `pnpm --filter admin dev`
- Run marketing: `pnpm --filter marketing dev`
- Run AI worker locally: `pnpm --filter ai-worker dev`

Useful default local ports:

- Member web: `http://127.0.0.1:3004`
- Member preview: `http://127.0.0.1:4175`
- Admin dev: `http://127.0.0.1:3005`
- Admin preview: `http://127.0.0.1:4174`
- Marketing dev: Next.js default
- API: `http://127.0.0.1:4000/api/v1`

## 8. Android build notes

Member Android shell lives at `apps/member/android`.

Standard flow:

1. Build web assets: `pnpm --filter member build`
2. Copy/sync into Android: `pnpm --filter member android:copy` or `pnpm --filter member android:sync`
3. Open Android Studio project: `pnpm --filter member android:open`
4. Build signed release from Android Studio if publishing

Important:

- Android release signing and Play Store release setup should be re-checked before public launch.
- The app currently uses `saanjh://auth/callback` as the native auth redirect.

## 9. Deployment reality check

### What is easy right now

- `apps/member` is already deployed on Netlify.
- `apps/admin` can be deployed as a static Vite site on Netlify.
- `apps/marketing` can also be deployed separately.

### What is already solved

- The member web app is live on Netlify.
- The backend is adapted into a Netlify function build artifact and is serving `/api/v1/*` from the same domain.
- The production `VITE_API_BASE_URL` now points to the live Netlify domain, not a local machine or Cloudflare tunnel.

### Important infrastructure note

- The original direct Supabase Postgres hostname was IPv6-only.
- For Netlify production, `DATABASE_URL` was switched to the Supabase Session Pooler IPv4 endpoint.
- Supabase project region confirmed in dashboard: `ap-south-1`
- Current production-safe host pattern: `aws-1-ap-south-1.pooler.supabase.com`

### Recommended next step for Prakash

Pick one of these before calling the product fully production-hosted:

1. Keep the current Netlify deploy path and harden it with monitoring, branch deploys, and CI.
2. If backend complexity grows beyond serverless comfort, move the NestJS API to Railway or another always-on Node host later.
3. Deploy `apps/admin` and `apps/marketing` to their own always-on hosts and point them at the same API.

## 10. Safe handoff checklist

Before handing the project to another operator:

1. Invite Prakash to GitHub.
2. Invite Prakash to Supabase.
3. Invite Prakash to Netlify.
4. Invite Prakash to Cloudflare.
5. Verify SMS provider ownership and billing.
6. Rotate any secrets that were stored only on this machine.
7. Recreate `.env.local` files securely on Prakash's machine.

## 11. Highest-priority next tasks

1. Connect the live Netlify site to `Cybernnt/saanjh-platform` for repeatable Git-based deploys.
2. Add CI for build validation.
3. Rotate secrets before broader team access.
4. Re-test Google OAuth redirect URLs in both web and Android builds after deployment changes.
5. Deploy `apps/admin` and `apps/marketing` as separate always-on surfaces if those flows are needed next.
