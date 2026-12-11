# ADR 0005: React Native with Expo for the Android and iOS app

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy
- Supersedes: the "Flutter app" row in `docs/ARCHITECTURE.md` §7

## Context

The product needs web, Android and iOS. `ARCHITECTURE.md` named Flutter for a future native app. Flutter
would share no code with the TypeScript web app.

## Decision

- One React Native + Expo app (TypeScript) serves Android and iOS.
- Web and mobile share framework-free packages: `contracts` (Zod schemas and types for `/api/v1`), `domain`
  (money, phone, slug, order transitions, entitlement rules) and `api-client`.
- UI is not shared: web uses Tailwind/React DOM, mobile uses React Native primitives.
- Mobile work starts at Stage 9, after `/api/v1` is frozen in Stage 8. The backend is built for it from Stage 3.

## Consequences

- The repository becomes an npm-workspaces monorepo (`apps/web`, `apps/mobile`, `packages/*`) in Stage 3.
- Mobile calls `/api/v1` Route Handlers with a bearer token; it never calls Server Actions.
