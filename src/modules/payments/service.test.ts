import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentEvent, PaymentProvider } from "./provider";

/**
 * Webhook idempotency (finding V2) and amount checks (V3) at the service level.
 * The Postgres side (apply_gateway_payment) is covered in supabase/tests/rls.test.ts.
 */
type Result = { data?: unknown; error: { code?: string; message: string } | null };
const calls: string[] = [];
let insertResult: Result;
let existingRow: Result;
let rpcResult: Result;

function query(table: string) {
  const chain = {
    insert: () => {
      calls.push(`${table}.insert`);
      return Promise.resolve(insertResult);
    },
    select: () => chain,
    update: (v: Record<string, unknown>) => {
      calls.push(`${table}.update:${Object.keys(v).sort().join(",")}`);
      return chain;
    },
    eq: () => chain,
    single: () => Promise.resolve(existingRow),
    then: (resolve: (v: Result) => void) => resolve({ error: null }),
  };
  return chain;
}

vi.mock("@/lib/supabase/admin", () => ({
  createServiceClient: () => ({
    from: query,
    rpc: (name: string, args: Record<string, unknown>) => {
      calls.push(`rpc:${name}:${args.p_amount_paise}`);
      return Promise.resolve(rpcResult);
    },
  }),
}));
vi.mock("@/lib/env", () => ({ serverEnv: () => ({}) }));

const { handlePaymentWebhook } = await import("./service");

const provider = (event: PaymentEvent): PaymentProvider => ({
  name: "razorpay",
  createPaymentLink: vi.fn(),
  verifyWebhook: () => true,
  parseWebhook: () => event,
});
const paid: PaymentEvent = {
  kind: "paid",
  eventId: "evt_1",
  eventType: "payment_link.paid",
  providerRef: "plink_1",
  orderId: null,
  amountPaise: 40000,
};

beforeEach(() => {
  calls.length = 0;
  insertResult = { error: null };
  existingRow = { data: { processed_at: null }, error: null };
  rpcResult = { data: "order-1", error: null };
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("handlePaymentWebhook", () => {
  it("applies a new event with its amount and marks it processed", async () => {
    await expect(handlePaymentWebhook(provider(paid), "{}", "evt_1")).resolves.toEqual({ status: "processed" });
    expect(calls).toEqual([
      "payment_events.insert",
      "rpc:apply_gateway_payment:40000",
      "payment_events.update:error,processed_at",
    ]);
  });

  it("skips an event that was already processed", async () => {
    insertResult = { error: { code: "23505", message: "duplicate" } };
    existingRow = { data: { processed_at: "2026-12-12T00:00:00Z" }, error: null };
    await expect(handlePaymentWebhook(provider(paid), "{}", "evt_1")).resolves.toEqual({ status: "duplicate" });
    expect(calls).toEqual(["payment_events.insert"]);
  });

  it("retries an event whose first attempt failed (V2)", async () => {
    insertResult = { error: { code: "23505", message: "duplicate" } };
    await expect(handlePaymentWebhook(provider(paid), "{}", "evt_1")).resolves.toEqual({ status: "processed" });
    expect(calls).toContain("rpc:apply_gateway_payment:40000");
  });

  it("records the error and throws so the provider retries (V3 amount mismatch)", async () => {
    rpcResult = { error: { message: "amount_mismatch" } };
    await expect(handlePaymentWebhook(provider(paid), "{}", "evt_1")).rejects.toMatchObject({
      message: "amount_mismatch",
    });
    expect(calls.at(-1)).toBe("payment_events.update:error");
  });
});
