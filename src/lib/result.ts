/**
 * Every Server Action returns an ActionResult instead of throwing,
 * so forms can show field errors without try/catch in the UI.
 */
export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const fail = (
  error: string,
  fieldErrors?: Record<string, string[]>,
): { ok: false; error: string; fieldErrors?: Record<string, string[]> } => ({
  ok: false,
  error,
  fieldErrors,
});

/** Initial state for useActionState. */
export const idle = null;
export type FormState<T = undefined> = ActionResult<T> | null;

/** Turns zod issues into { "buyer.phone": ["…"] } so nested form fields can show their own errors. */
export function issuesToFieldErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[]) {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "_form";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
