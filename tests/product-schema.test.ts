import { describe, expect, it } from "vitest";
import { productRequestSchema } from "../lib/requests/product-schema";

const validProduct = {
  name: "Sample product",
  description: "A sample product description",
  quantity: "1",
};

describe("product request form parsing", () => {
  it("accepts an empty optional product URL", () => {
    const result = productRequestSchema.parse({
      ...validProduct,
      productUrl: "",
    });

    expect(result.productUrl).toBeUndefined();
  });

  it("trims and validates a provided product URL", () => {
    const result = productRequestSchema.parse({
      ...validProduct,
      productUrl: " https://example.com/product ",
    });

    expect(result.productUrl).toBe("https://example.com/product");
  });

  it("rejects a malformed non-empty product URL", () => {
    expect(() =>
      productRequestSchema.parse({
        ...validProduct,
        productUrl: "not a URL",
      }),
    ).toThrow();
  });
});
