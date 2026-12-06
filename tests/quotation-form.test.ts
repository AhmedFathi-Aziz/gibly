import { describe, expect, it } from "vitest";
import { parseQuotationItems } from "../lib/admin/quotation-form";

describe("quotation item form parsing", () => {
  it("parses multiple user-friendly line items", () => {
    const formData = new FormData();
    formData.append("itemDescription", "Phone");
    formData.append("itemQuantity", "2");
    formData.append("itemUnitPriceMinor", "12500");
    formData.append("itemCurrencyCode", "aed");
    formData.append("itemRequestedProductId", "");
    formData.append("itemDescription", "Case");
    formData.append("itemQuantity", "1");
    formData.append("itemUnitPriceMinor", "300");
    formData.append("itemCurrencyCode", "AED");
    formData.append("itemRequestedProductId", "");

    expect(parseQuotationItems(formData)).toEqual([
      {
        description: "Phone",
        quantity: 2,
        unitPriceMinor: 12500,
        currencyCode: "AED",
        requestedProductId: undefined,
      },
      {
        description: "Case",
        quantity: 1,
        unitPriceMinor: 300,
        currencyCode: "AED",
        requestedProductId: undefined,
      },
    ]);
  });

  it("rejects incomplete line items", () => {
    const formData = new FormData();
    formData.append("itemDescription", "Phone");
    formData.append("itemQuantity", "2");

    expect(() => parseQuotationItems(formData)).toThrow(
      "بيانات الأصناف غير مكتملة.",
    );
  });
});
