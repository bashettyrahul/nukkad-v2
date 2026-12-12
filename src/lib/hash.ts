import { createHash } from "node:crypto";

/** Hex SHA-256. Used to key rate limits and idempotency records without storing raw IPs or bodies. */
export function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}
