import { describe, expect, it } from "vitest";
import { authUserIdSchema } from "../lib/auth/user-id";

describe("Better Auth user IDs", () => {
  it("accepts generated IDs that are not UUIDs", () => {
    expect(authUserIdSchema.parse("48AJdntNQEPZ92IPXjBLadU237bzArpF")).toBe(
      "48AJdntNQEPZ92IPXjBLadU237bzArpF",
    );
  });

  it("rejects empty and oversized IDs", () => {
    expect(authUserIdSchema.safeParse(" ").success).toBe(false);
    expect(authUserIdSchema.safeParse("x".repeat(129)).success).toBe(false);
  });
});
