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
