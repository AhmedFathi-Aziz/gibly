import { describe, expect, it } from "vitest";
import {
  canTransitionOrderStatus,
  getNextOrderStatuses,
} from "../lib/orders/status";

describe("order status transitions", () => {
  it("requires payment before purchasing and preserves the shipment sequence", () => {
    expect(canTransitionOrderStatus("awaiting_payment", "purchasing")).toBe(
      true,
    );
    expect(canTransitionOrderStatus("awaiting_payment", "shipped")).toBe(false);
    expect(canTransitionOrderStatus("out_for_delivery", "delivered")).toBe(
      true,
    );
    expect(canTransitionOrderStatus("delivered", "in_transit")).toBe(false);
  });

  it("returns only valid next statuses", () => {
    expect(getNextOrderStatuses("shipped")).toEqual(["in_transit"]);
  });
});
