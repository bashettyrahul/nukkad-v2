/**
 * Where to send a user after sign-in. Only same-site paths under an allowlist are accepted,
 * so a crafted `?next=` cannot redirect to another site (finding V9: `/\evil.com` and
 * `//evil.com` are both treated by browsers as other hosts).
 */
const ALLOWED_PREFIXES = ["/dashboard", "/onboarding", "/admin"] as const;
export const DEFAULT_NEXT = "/dashboard";

export function safeNextPath(input: string | null | undefined): string {
  if (!input || input.length > 512) return DEFAULT_NEXT;
  // Reject anything a browser could read as a host or scheme: backslashes, control chars, "//".
  if (!input.startsWith("/") || input.startsWith("//") || /[\\\u0000-\u001f]/.test(input)) return DEFAULT_NEXT;
  let url: URL;
  try {
    url = new URL(input, "https://nukkad.invalid");
  } catch {
    return DEFAULT_NEXT;
  }
  if (url.origin !== "https://nukkad.invalid") return DEFAULT_NEXT;
  const ok = ALLOWED_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
  return ok ? `${url.pathname}${url.search}` : DEFAULT_NEXT;
}
