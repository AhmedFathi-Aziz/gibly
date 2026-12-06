import { describe, expect, it } from "vitest";
import { getAuthTrustedOrigins } from "../lib/auth/origins";

describe("auth trusted origins", () => {
  it("allows the local Next.js origins only in development", () => {
    expect(
      getAuthTrustedOrigins("http://127.0.0.1:8787", {
        NEXTJS_ENV: "development",
      }),
    ).toEqual([
      "http://127.0.0.1:8787",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ]);

    expect(
      getAuthTrustedOrigins("https://gibly.example", {
        NEXTJS_ENV: "production",
      }),
    ).toEqual(["https://gibly.example"]);
  });
});
