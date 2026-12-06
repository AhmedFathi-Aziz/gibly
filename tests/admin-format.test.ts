import { describe, expect, it } from "vitest";
import {
  formatAdminCountry,
  formatAdminNumber,
  formatAdminRole,
  formatAdminRevisionReason,
  formatAdminStatus,
} from "../lib/admin/format";

describe("admin Arabic labels", () => {
  it("translates known statuses, roles, and countries", () => {
    expect(formatAdminStatus("awaiting_customer_approval")).toBe(
      "بانتظار موافقة العميل",
    );
    expect(formatAdminRole("super_admin")).toBe("مدير عام");
    expect(formatAdminCountry("AE")).toBe("الإمارات");
  });

  it("keeps unknown status identifiers visible", () => {
    expect(formatAdminStatus("new_status")).toBe(
      "حالة غير معروفة (new_status)",
    );
  });

  it("translates legacy quotation revision reasons", () => {
    expect(formatAdminRevisionReason("Initial revision")).toBe(
      "إنشاء العرض لأول مرة",
    );
    expect(formatAdminRevisionReason("custom reason")).toBe("custom reason");
  });

  it("formats dashboard numbers with Western digits", () => {
    expect(formatAdminNumber(12345)).toBe("12,345");
  });
});
