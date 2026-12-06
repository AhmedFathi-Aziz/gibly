import { describe, expect, it } from "vitest";
import { canEditQuotation } from "../lib/admin/quotation-state";

describe("canEditQuotation", () => {
  it("allows draft and sent quotations", () => {
    expect(canEditQuotation("draft", false)).toBe(true);
    expect(canEditQuotation("sent", false)).toBe(true);
  });

  it("only allows recovering accepted quotations that have no order", () => {
    expect(canEditQuotation("accepted", false)).toBe(true);
    expect(canEditQuotation("accepted", true)).toBe(false);
  });

  it("does not allow modifying a rejected quotation", () => {
    expect(canEditQuotation("rejected", false)).toBe(false);
  });
});
