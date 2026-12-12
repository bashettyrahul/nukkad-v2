import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api";
import { createTokenClient, createUserClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string | null };

/**
 * Data Access Layer for identity. Every protected page, query and action
 * starts here — never trust a user id that came from the client.
 * `cache` dedupes the lookup within one request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createUserClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  return { id: claims.sub, email: (claims.email as string | undefined) ?? null };
});

export async function requireUser(next = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  const supabase = await createUserClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) redirect("/dashboard");
  return user;
}

export type RequestAuth = { user: CurrentUser; supabase: UserClient };
type UserClient = Awaited<ReturnType<typeof createUserClient>> | ReturnType<typeof createTokenClient>;

/**
 * Identity for /api/v1 route handlers. Mobile and integrations send `Authorization: Bearer <token>`;
 * the web app sends its session cookie. The returned client acts as that user, so RLS applies.
 * Returns null when nobody is signed in or the token does not verify.
 */
export async function authenticateRequest(request: Request): Promise<RequestAuth | null> {
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ")) {
    const token = header.slice(7).trim();
    if (!token) return null;
    const supabase = createTokenClient(token);
    const { data, error } = await supabase.auth.getClaims(token);
    if (error || !data?.claims?.sub) return null;
    return { user: { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null }, supabase };
  }
  // Cookie sessions: refuse cross-site writes (CSRF), as Server Actions do. Bearer tokens are not
  // sent automatically by browsers, so they need no such check.
  if (!["GET", "HEAD"].includes(request.method) && !isSameOrigin(request)) return null;
  const user = await getCurrentUser();
  if (!user) return null;
  return { user, supabase: await createUserClient() };
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** Like authenticateRequest, but throws a 401 ApiError for /api/v1 handlers. */
export async function requireApiAuth(request: Request): Promise<RequestAuth> {
  const auth = await authenticateRequest(request);
  if (!auth) throw new ApiError("unauthenticated", "Sign in first");
  return auth;
}
