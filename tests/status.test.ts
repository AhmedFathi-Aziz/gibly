import { describe, expect, it } from "vitest";
import { formatStatus } from "../lib/status";

describe("formatStatus", () => {
  it("formats underscore-based statuses", () => {
    expect(formatStatus("awaiting_customer_approval")).toBe(
      "Awaiting Customer Approval",
    );
  });

  it("translates known statuses into Arabic when requested", () => {
    expect(formatStatus("request_submitted", "ar")).toBe("تم استلام الطلب");
  });
});
