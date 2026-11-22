<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules (Nukkad)

Read `docs/ARCHITECTURE.md` before changing code. In short:

- Routes in `src/app` stay thin; business logic goes in `src/modules/<domain>/` using only
  `schemas.ts`, `queries.ts`, `actions.ts`, `service.ts`, `tags.ts`, `components/`, `internal/`.
- Never import another module's `internal/`, and never use `lib/supabase/admin` outside `src/modules`.
- Money is integer paise; phones are E.164; images are stored as paths.
- Every new table needs RLS policies and a test in `supabase/tests/rls.test.ts`.
- Never edit a merged migration; add a new one.
- Run `npm run check` before opening a PR.
