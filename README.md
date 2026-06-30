# SAANJH

SAANJH is a multi-surface dating product workspace with a member experience, admin dashboard, marketing site, NestJS API, and Cloudflare AI worker.

## Apps

- `apps/member`: Vite + React member app plus Capacitor Android shell
- `apps/api`: NestJS API with auth, profiles, matching, chat, moderation, verification, waitlist, and AI proxy routes
- `apps/admin`: Vite + React admin dashboard
- `apps/marketing`: Next.js landing site
- `apps/ai-worker`: Cloudflare Worker for profile coaching and conversation assistance
- `packages/tokens`: shared SAANJH design tokens for color, typography, radius, and surfaces

## Workspace commands

- `pnpm install`
- `pnpm --filter member dev`
- `pnpm --filter api start:dev`
- `pnpm --filter marketing dev`
- `pnpm --filter admin dev`
- `pnpm --filter member build`
- `pnpm --filter api build`
- `pnpm --filter marketing build`
- `pnpm --filter admin build`

## Handover

- Prakash handover notes: `docs/prakash-handover.md`
- Backend foundation notes: `docs/backend-foundation.md`
