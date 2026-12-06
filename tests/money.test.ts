import { describe, expect, it } from "vitest";
import { formatMinorAmount } from "../lib/money";

describe("formatMinorAmount", () => {
  it("formats integer minor units without floating-point arithmetic", () => {
    expect(formatMinorAmount(123456, "EGP")).toBe("1234.56 EGP");
  });

  it("preserves negative values", () => {
    expect(formatMinorAmount(-100, "AED")).toBe("-1.00 AED");
  });
});
