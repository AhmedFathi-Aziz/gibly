export const orderStatusTransitions = {
  awaiting_payment: ["purchasing", "cancelled"],
  purchasing: ["purchased", "cancelled"],
  purchased: ["preparing_shipment", "cancelled"],
  preparing_shipment: ["shipped"],
  shipped: ["in_transit"],
  in_transit: ["customs_clearance", "out_for_delivery"],
  customs_clearance: ["in_transit", "out_for_delivery"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
} as const;

export type OrderStatus = keyof typeof orderStatusTransitions;
export type ShipmentStatus = Extract<
  OrderStatus,
  | "preparing_shipment"
  | "shipped"
  | "in_transit"
  | "customs_clearance"
  | "out_for_delivery"
  | "delivered"
>;

const shipmentStatuses: readonly ShipmentStatus[] = [
  "preparing_shipment",
  "shipped",
  "in_transit",
  "customs_clearance",
  "out_for_delivery",
  "delivered",
];

export function isOrderStatus(status: string): status is OrderStatus {
  return Object.prototype.hasOwnProperty.call(orderStatusTransitions, status);
}

export function isShipmentStatus(status: string): status is ShipmentStatus {
  return shipmentStatuses.some((shipmentStatus) => shipmentStatus === status);
}

export function getNextOrderStatuses(
  status: OrderStatus,
): readonly OrderStatus[] {
  return orderStatusTransitions[status];
}

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  nextStatus: OrderStatus,
) {
  return (
    currentStatus === nextStatus ||
    getNextOrderStatuses(currentStatus).includes(nextStatus)
  );
}
