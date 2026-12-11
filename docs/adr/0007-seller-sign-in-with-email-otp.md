# ADR 0007: Seller sign-in with email OTP code and magic link; phone OTP later

- Status: accepted
- Date: 2026-12-11
- Deciders: Roy

## Context

v2 has magic links only. Magic links often fail inside WhatsApp and Instagram in-app browsers (the link
opens in a different browser from the one waiting for the session). The MVP already offers an email OTP code.

## Decision

- Supabase Auth email sign-in shows a 6-digit code and also includes the link; either works.
- Phone OTP is added once an SMS provider is chosen and its cost per OTP is known.
- Mobile uses the same OTP flow and stores tokens in `expo-secure-store`.
- MVP accounts keep working after migration: same email, same Supabase Auth users if the project is reused,
  otherwise an auth import (decided in the migration plan).

## Consequences

- Auth email templates must include the `{{ .Token }}` code.
- Rate limits on OTP requests per email and per IP.
