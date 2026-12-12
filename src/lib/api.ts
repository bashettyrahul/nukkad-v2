import { z } from "zod";
import { log } from "./log";

/**
 * /api/v1 response envelope and error handling (docs/API_SPECIFICATION.md).
 * Success: `{ "data": ... }`. Error: `{ "error": { "code", "message", "fields"? } }`.
 * Handlers throw `ApiError` for expected failures; anything else becomes a logged 500.
 */
export const API_ERROR_STATUS = {
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  validation_failed: 422,
  limit_reached: 402,
  invalid_transition: 409,
  rate_limited: 429,
  conflict: 409,
  internal: 500,
} as const;
export type ApiErrorCode = keyof typeof API_ERROR_STATUS;

export class ApiError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export function apiData<T>(data: T, init?: ResponseInit): Response {
  return Response.json({ data }, init);
}

export function apiError(code: ApiErrorCode, message: string, fields?: Record<string, string[]>, requestId?: string) {
  return Response.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status: API_ERROR_STATUS[code], headers: requestId ? { "x-request-id": requestId } : undefined },
  );
}

/** Parses a JSON body with a Zod schema, or throws a 422 with field errors. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("validation_failed", "Body must be JSON");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of parsed.error.issues)
      (fields[issue.path.map(String).join(".") || "_body"] ??= []).push(issue.message);
    throw new ApiError("validation_failed", "Please check the request", fields);
  }
  return parsed.data;
}

/** Wraps a route handler: request id, timing log, and the error envelope. */
export function apiHandler<Ctx>(name: string, handler: (request: Request, ctx: Ctx) => Promise<Response>) {
  return async (request: Request, ctx: Ctx): Promise<Response> => {
    const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
    const started = Date.now();
    try {
      const res = await handler(request, ctx);
      res.headers.set("x-request-id", requestId);
      log.info("api.request", { route: name, status: res.status, ms: Date.now() - started, requestId });
      return res;
    } catch (e) {
      if (e instanceof ApiError) {
        log.info("api.request", { route: name, status: API_ERROR_STATUS[e.code], code: e.code, requestId });
        return apiError(e.code, e.message, e.fields, requestId);
      }
      log.error("api.unhandled", { route: name, requestId, error: e });
      return apiError("internal", "Something went wrong", undefined, requestId);
    }
  };
}

/** Client IP from the platform's forwarding header (Vercel sets x-forwarded-for). */
export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
