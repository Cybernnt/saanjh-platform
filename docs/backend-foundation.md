# SAANJH Backend Foundation

This repo now includes a NestJS API foundation under `apps/api`.

## What is implemented

- Global API prefix: `/api/v1`
- Summary endpoint: `GET /api/v1`
- Health endpoint: `GET /api/v1/health`
- Product-aligned module catalog:
  - `GET /api/v1/modules`
  - `GET /api/v1/modules/:key`

## Why this shape

- It matches the product brief's planned API groups.
- It gives the team a stable surface for environment setup, deployment, and early integration work.
- It keeps the architecture realistic for a one-developer MVP by using a modular monolith rather than early microservices.

## Next backend priorities

1. Add auth session verification and user bootstrap.
2. Add profile draft persistence and media contracts.
3. Add verification case creation and admin review flows.
4. Add report intake and moderation case generation.
5. Add analytics event schema and overview queries.
