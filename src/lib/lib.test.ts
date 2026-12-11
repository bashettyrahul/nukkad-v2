import { describe, expect, it } from "vitest";
import { formatINR, rupeesToPaise } from "./money";
import { e164ToWaNumber, toIndianE164 } from "./phone";
import { slugify } from "./slug";

describe("money", () => {
  it("parses rupee input into integer paise", () => {
    expect(rupeesToPaise("299")).toBe(29900);
    expect(rupeesToPaise("299.5")).toBe(29950);
    expect(rupeesToPaise("₹1,299.99")).toBe(129999);
    expect(rupeesToPaise("abc")).toBeNull();
    expect(rupeesToPaise("1.999")).toBeNull();
    expect(rupeesToPaise("-5")).toBeNull();
  });
  it("formats paise as Indian rupees", () => {
    expect(formatINR(12345600)).toBe("₹1,23,456");
    expect(formatINR(29950)).toBe("₹299.5");
  });
});

describe("phone", () => {
  it("normalises Indian mobile numbers", () => {
    expect(toIndianE164("98765 43210")).toBe("+919876543210");
    expect(toIndianE164("+91-98765-43210")).toBe("+919876543210");
    expect(toIndianE164("098765 43210")).toBe("+919876543210");
    expect(toIndianE164("12345 67890")).toBeNull(); // must start 6-9
    expect(toIndianE164("98765")).toBeNull();
    expect(e164ToWaNumber("+919876543210")).toBe("919876543210");
  });
});

describe("slug", () => {
  it("makes URL-safe slugs", () => {
    expect(slugify("Paneer Butter Masala!")).toBe("paneer-butter-masala");
    expect(slugify("  Café — Crème  ")).toBe("cafe-creme");
  });
});

describe("time", async () => {
  const { startOfDayIST, timeAgo, greetingIST } = await import("./time");
  it("starts the day at IST midnight", () => {
    // 2026-11-24 01:00 IST is 2026-11-23 19:30 UTC
    expect(startOfDayIST(new Date("2026-11-23T19:30:00Z")).toISOString()).toBe("2026-11-23T18:30:00.000Z");
  });
  it("formats relative times", () => {
    const now = new Date("2026-11-24T10:00:00Z");
    expect(timeAgo("2026-11-24T09:52:00Z", now)).toBe("8 mins ago");
    expect(timeAgo("2026-11-24T07:00:00Z", now)).toBe("3 hrs ago");
    expect(timeAgo("2026-11-24T09:59:50Z", now)).toBe("just now");
  });
  it("greets by IST hour", () => {
    expect(greetingIST(new Date("2026-11-24T03:00:00Z"))).toBe("Good morning"); // 08:30 IST
    expect(greetingIST(new Date("2026-11-24T14:00:00Z"))).toBe("Good evening"); // 19:30 IST
  });
});

describe("formatPhone", async () => {
  const { formatPhone } = await import("./phone");
  it("groups Indian numbers", () => expect(formatPhone("+919876543210")).toBe("+91 98765 43210"));
  it("leaves others alone", () => expect(formatPhone("+447700900123")).toBe("+447700900123"));
});

describe("qrSvg", async () => {
  const { qrSvg } = await import("./qr");
  it("renders an svg", async () => {
    const svg = await qrSvg("https://nukkad.app/homebakery");
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("#1c1410");
  });
});
