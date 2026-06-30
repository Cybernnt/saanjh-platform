# SAANJH API

Initial NestJS backend foundation for the SAANJH MVP.

## Available now

- `GET /api/v1` summary surface
- `GET /api/v1/health` health payload
- `GET /api/v1/modules` module catalog aligned to the product brief
- `GET /api/v1/modules/:key` per-module roadmap details
- `GET /api/v1/waitlist/stats` public early-access counters
- `POST /api/v1/waitlist` waitlist intake with duplicate detection
- `GET /api/v1/admin/overview` admin overview cards and alerts
- `GET /api/v1/admin/verifications` admin verification queue
- `GET /api/v1/admin/reports` admin moderation queue

## Commands

- `pnpm --filter api start:dev`
- `pnpm --filter api build`
- `pnpm --filter api start:prod`

## Local persistence

- Waitlist submissions are stored in `apps/api/storage/waitlist.entries.json`
- Override the storage location with `WAITLIST_STORE_PATH`
