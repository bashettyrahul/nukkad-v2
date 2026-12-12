import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, apiData, apiHandler, readJson } from "./api";
import { redact } from "./log";
import { safeNextPath } from "./safe-next";
import { upiIntentUrl } from "./upi";

describe("safeNextPath (V9)", () => {
  it("keeps allowed same-site paths", () => {
    expect(safeNextPath("/dashboard/orders?tab=new")).toBe("/dashboard/orders?tab=new");
    expect(safeNextPath("/onboarding")).toBe("/onboarding");
  });
  it("rejects other hosts and tricks", () => {
    for (const bad of [
      "//evil.com",
      "/\\evil.com",
      "/\\/evil.com",
      "https://evil.com",
      "/%5Cevil",
      "/login",
      "",
      null,
      "/dash\nboard",
    ]) {
      expect(safeNextPath(bad), String(bad)).toBe("/dashboard");
    }
    expect(safeNextPath("/dashboardx")).toBe("/dashboard");
  });
});

describe("upiIntentUrl", () => {
  it("builds a upi://pay link with the amount in rupees", () => {
    const url = upiIntentUrl({
      vpa: "rida@okaxis",
      payeeName: "Rida's Kitchen",
      amountPaise: 40050,
      note: "Order AB12",
    });
    expect(url.startsWith("upi://pay?")).toBe(true);
    const p = new URLSearchParams(url.slice("upi://pay?".length));
    expect(Object.fromEntries(p)).toEqual({
      pa: "rida@okaxis",
      pn: "Rida's Kitchen",
      am: "400.50",
      cu: "INR",
      tn: "Order AB12",
    });
  });
});

describe("log redaction", () => {
  it("masks personal data", () => {
    expect(
      redact({ phone: "+919812345678", detail: "call +91 98123 45678", nested: { email: "a@b.c" }, count: 2 }),
    ).toEqual({
      phone: "[redacted]",
      detail: "call [phone]",
      nested: { email: "[redacted]" },
      count: 2,
    });
  });
});

describe("api envelope", () => {
  it("wraps data and maps ApiError to its status", async () => {
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const ok = apiHandler("t", async () => apiData({ a: 1 }));
    const res = await ok(new Request("http://x"), {});
    expect(await res.json()).toEqual({ data: { a: 1 } });
    expect(res.headers.get("x-request-id")).toBeTruthy();

    const denied = apiHandler("t", async () => {
      throw new ApiError("forbidden", "No");
    });
    const r2 = await denied(new Request("http://x"), {});
    expect(r2.status).toBe(403);
    expect(await r2.json()).toEqual({ error: { code: "forbidden", message: "No" } });

    const boom = apiHandler("t", async () => {
      throw new Error("db down");
    });
    const r3 = await boom(new Request("http://x"), {});
    expect(r3.status).toBe(500);
    expect((await r3.json()).error.code).toBe("internal");
  });

  it("returns field errors for invalid bodies", async () => {
    const req = new Request("http://x", { method: "POST", body: JSON.stringify({ n: "x" }) });
    await expect(readJson(req, z.object({ n: z.number() }))).rejects.toMatchObject({
      code: "validation_failed",
      fields: { n: [expect.any(String)] },
    });
  });
});
