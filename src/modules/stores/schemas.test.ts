import { describe, expect, it } from "vitest";
import { updateStoreSchema } from "./schemas";

const base = { name: "Home Bakery", category: "bakery", city: "Mira Road", whatsapp: "98765 43210", theme: "2" };

describe("updateStoreSchema", () => {
  it("normalises phone, theme and empty optional fields", () => {
    expect(updateStoreSchema.parse({ ...base, tagline: "", story: "", logoPath: "" })).toEqual({
      name: "Home Bakery",
      category: "bakery",
      city: "Mira Road",
      whatsapp: "+919876543210",
      tagline: "", // saved as null by updateStore
      story: null,
      theme: 2,
      logoPath: null,
    });
  });
  it("ignores a handle sent by the client (links stay stable)", () => {
    expect(updateStoreSchema.parse({ ...base, handle: "stolen" })).not.toHaveProperty("handle");
  });
  it("rejects an out-of-range banner colour", () => {
    expect(updateStoreSchema.safeParse({ ...base, theme: "99" }).success).toBe(false);
  });
  it("rejects a bad phone number", () => {
    expect(updateStoreSchema.safeParse({ ...base, whatsapp: "12345" }).success).toBe(false);
  });
});

describe("storeSettingsSchema", () => {
  it("needs a UPI ID to accept UPI and at least one way to pay", async () => {
    const { storeSettingsSchema } = await import("./schemas");
    expect(storeSettingsSchema.safeParse({ upiVpa: "rida@okaxis", acceptsUpi: true, acceptsCod: false }).success).toBe(
      true,
    );
    expect(storeSettingsSchema.safeParse({ upiVpa: null, acceptsUpi: true, acceptsCod: true }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ upiVpa: null, acceptsUpi: false, acceptsCod: false }).success).toBe(false);
    expect(storeSettingsSchema.safeParse({ upiVpa: "not a vpa", acceptsUpi: true, acceptsCod: true }).success).toBe(
      false,
    );
  });
});
