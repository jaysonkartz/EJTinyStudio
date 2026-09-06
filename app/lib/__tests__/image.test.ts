import { describe, expect, it } from "vitest";
import {
  IMAGE_PLACEHOLDER,
  extractCloudinaryPublicId,
  getImageDeliverySrc,
} from "../image";

describe("extractCloudinaryPublicId", () => {
  it("parses a versioned Cloudinary URL", () => {
    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/demo/image/upload/v1730000000/products/42/abc.jpg",
      ),
    ).toBe("products/42/abc");
  });

  it("parses an unversioned Cloudinary URL", () => {
    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/demo/image/upload/products/42/abc.jpg",
      ),
    ).toBe("products/42/abc");
  });

  it("strips transformation segments before the public id", () => {
    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/demo/image/upload/c_fill,w_800/v12/products/42/abc.jpg",
      ),
    ).toBe("products/42/abc");
  });

  it("returns null for a local path", () => {
    expect(extractCloudinaryPublicId("/product-placeholder.svg")).toBeNull();
  });

  it("returns null for a blob URL", () => {
    expect(extractCloudinaryPublicId("blob:http://localhost/123")).toBeNull();
  });
});

describe("getImageDeliverySrc", () => {
  it("returns cloudinary from a versioned URL", () => {
    expect(
      getImageDeliverySrc(
        "https://res.cloudinary.com/demo/image/upload/v1/products/1/x.png",
      ),
    ).toEqual({ kind: "cloudinary", publicId: "products/1/x" });
  });

  it("returns blob delivery", () => {
    expect(getImageDeliverySrc("blob:http://localhost/123")).toEqual({
      kind: "blob",
      src: "blob:http://localhost/123",
    });
  });

  it("returns a local path", () => {
    expect(getImageDeliverySrc("/product-placeholder.svg")).toEqual({
      kind: "local",
      src: "/product-placeholder.svg",
    });
  });

  it("treats a bare public id as cloudinary", () => {
    expect(getImageDeliverySrc(null, "products/1/x")).toEqual({
      kind: "cloudinary",
      publicId: "products/1/x",
    });
  });

  it("falls back to the placeholder", () => {
    expect(getImageDeliverySrc(null, null)).toEqual({
      kind: "local",
      src: IMAGE_PLACEHOLDER,
    });
  });
});
