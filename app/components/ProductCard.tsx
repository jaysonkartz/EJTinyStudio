"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CountryMap, Product, ProductGroup } from "@/app/types/product";
import ProductImage from "@/app/components/ProductImage";
import { IMAGE_PLACEHOLDER } from "@/app/lib/image";
import { Info, X } from "lucide-react";

interface ProductCardProps {
  group: ProductGroup;
  isEnglish: boolean;
  isSessionValid: boolean;
  userRole: string;
  selectedOptions: {
    [groupKey: string]: {
      variation?: string;
      countryId?: string;
      weight?: string;
    };
  };
  currentQuantityByProductId: Record<string, number>;
  countryMap: CountryMap;
  isLoggingIn?: boolean;
  /** Eager-load above-the-fold hero image (LCP). */
  priority?: boolean;
  /** Load early without full priority (covers more of the first viewport). */
  eager?: boolean;
  onOptionChange: (
    title: string,
    type: "variation" | "countryId" | "weight",
    value: string,
  ) => void;
  onAddToOrder: (product: Product) => void;
  onUpdateQuantity: (cartKey: string, newQuantity: number) => void;
  onOpenSignupModal: () => void;
}

export const ProductCard = ({
  group,
  isEnglish,
  isSessionValid,
  userRole,
  selectedOptions,
  currentQuantityByProductId,
  countryMap,
  isLoggingIn = false,
  priority = false,
  eager = false,
  onOptionChange,
  onAddToOrder,
  onUpdateQuantity,
  onOpenSignupModal,
}: ProductCardProps) => {
  const [selectedImage, setSelectedImage] = useState(0);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const imageGalleryRef = useRef<HTMLDivElement>(null);

  const normalizedRole = String(userRole || "").toLowerCase();

  const canViewPrice =
    isSessionValid && (normalizedRole === "admin" || normalizedRole === "user");

  const canOrder =
    isSessionValid && (normalizedRole === "admin" || normalizedRole === "user");

  const selected = selectedOptions[group.groupKey] || {};

  const currentProduct = useMemo(() => {
    return (
      group.products.find((p) => {
        const variationMatch = selected.variation
          ? (isEnglish ? p.Variation : p.Variation_CH || p.Variation) ===
            selected.variation
          : true;

        const countryMatch = selected.countryId
          ? String(p.Country) === selected.countryId
          : true;

        const weightMatch = selected.weight
          ? p.weight === selected.weight
          : true;

        return variationMatch && countryMatch && weightMatch;
      }) || group.products[0]
    );
  }, [group.products, selected, isEnglish]);

  const cartKey = `${currentProduct.id}-${currentProduct.Country ?? ""}-${currentProduct.weight ?? ""}`;

  const quantity = currentQuantityByProductId[cartKey] || 0;

  const displayName = isEnglish
    ? currentProduct.Product
    : currentProduct.Product_CH || currentProduct.Product;

  const description = isEnglish
    ? currentProduct.Description || currentProduct.description
    : currentProduct.Description_CH ||
      currentProduct.description_ch ||
      currentProduct.Description ||
      currentProduct.description;

  const displayVariation = isEnglish
    ? currentProduct.Variation
    : currentProduct.Variation_CH || currentProduct.Variation;

  const displayCountry = isEnglish
    ? countryMap[String(currentProduct.Country)]?.name ||
      String(currentProduct.Country || "-")
    : countryMap[String(currentProduct.Country)]?.chineseName ||
      currentProduct.Country_CH ||
      String(currentProduct.Country || "-");

  const productImages = currentProduct.product_images?.length
    ? currentProduct.product_images
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => img.image_url)
        .filter(Boolean)
    : currentProduct.image_url
      ? [currentProduct.image_url]
      : ["/product-placeholder.svg"];

  useEffect(() => {
    setSelectedImage(0);
    imageGalleryRef.current?.scrollTo({ left: 0, behavior: "auto" });
  }, [currentProduct.id]);

  // Page owns vertical scroll (touch-pan-y). Horizontal swipes are handled in JS.
  useEffect(() => {
    const gallery = imageGalleryRef.current;
    if (!gallery || productImages.length <= 1) return;

    let startX = 0;
    let startY = 0;
    let startScrollLeft = 0;
    let axis: "x" | "y" | null = null;
    let tracking = false;

    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (!touch) return;
      startX = touch.clientX;
      startY = touch.clientY;
      startScrollLeft = gallery.scrollLeft;
      axis = null;
      tracking = true;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking) return;
      const touch = event.touches[0];
      if (!touch) return;

      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      }

      if (axis === "x") {
        event.preventDefault();
        gallery.scrollLeft = startScrollLeft - dx;
      }
    };

    const onTouchEnd = () => {
      if (axis === "x") {
        const width = gallery.clientWidth;
        if (width > 0) {
          const index = Math.round(gallery.scrollLeft / width);
          const clamped = Math.max(
            0,
            Math.min(index, productImages.length - 1),
          );
          gallery.scrollTo({ left: clamped * width, behavior: "smooth" });
        }
      }
      tracking = false;
      axis = null;
    };

    gallery.addEventListener("touchstart", onTouchStart, { passive: true });
    gallery.addEventListener("touchmove", onTouchMove, { passive: false });
    gallery.addEventListener("touchend", onTouchEnd, { passive: true });
    gallery.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      gallery.removeEventListener("touchstart", onTouchStart);
      gallery.removeEventListener("touchmove", onTouchMove);
      gallery.removeEventListener("touchend", onTouchEnd);
      gallery.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [productImages.length]);

  const allVariations = Array.from(
    new Set(
      group.products
        .map((p) => (isEnglish ? p.Variation : p.Variation_CH || p.Variation))
        .filter(Boolean),
    ),
  );

  const allCountries = Array.from(
    new Set(group.products.map((p) => p.Country).filter(Boolean)),
  );

  const allWeights = Array.from(
    new Set(group.products.map((p) => p.weight).filter(Boolean)),
  );

  return (
    <>
      <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white">
        {/* SWIPEABLE IMAGE GALLERY */}
        <div className="grid aspect-square w-full place-items-center bg-gray-100 text-sm text-gray-500">
  {isEnglish ? "No Image" : "暂无图片"}
</div>
        {/* <div className="relative aspect-square overflow-hidden bg-gray-100">
          <div
            ref={imageGalleryRef}
            className={`flex h-full w-full scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
              productImages.length > 1
                ? "snap-x snap-mandatory touch-pan-y overflow-x-auto overscroll-x-contain"
                : "overflow-hidden"
            }`}
            onScroll={(event) => {
              const gallery = event.currentTarget;
              if (gallery.clientWidth === 0) return;

              const nextImage = Math.round(
                gallery.scrollLeft / gallery.clientWidth,
              );
              setSelectedImage(
                Math.max(0, Math.min(nextImage, productImages.length - 1)),
              );
            }}
          >
            {productImages.map((image, index) => (
              <div
                key={`${image}-${index}`}
                className="relative h-full w-full shrink-0 snap-center snap-always"
              >
                <ProductImage
                  alt={`${displayName} ${index + 1}`}
                  className="object-cover"
                  eager={eager && index === 0}
                  priority={priority && index === 0}
                  slot="productCard"
                  src={image || IMAGE_PLACEHOLDER}
                />
              </div>
            ))}
          </div>

          {productImages.length > 1 && (
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-1.5 backdrop-blur-sm">
              {productImages.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`${isEnglish ? "Show image" : "显示图片"} ${index + 1}`}
                  aria-current={selectedImage === index ? "true" : undefined}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    selectedImage === index
                      ? "w-5 bg-white"
                      : "w-2 bg-white/60 hover:bg-white/90"
                  }`}
                  onClick={() => {
                    const gallery = imageGalleryRef.current;
                    if (!gallery) return;

                    gallery.scrollTo({
                      left: index * gallery.clientWidth,
                      behavior: "smooth",
                    });
                    setSelectedImage(index);
                  }}
                />
              ))}
            </div>
          )}
        </div> */}

        {/* CONTENT */}
        <div className="flex flex-1 flex-col p-3">
          {/* TITLE */}
          <h3 className="line-clamp-2 text-base font-semibold leading-5 text-gray-900">
            {displayName}
          </h3>

          {/* PRICE */}
          {canViewPrice ? (
            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="text-2xl font-bold tracking-tight text-gray-900">
                ${Number(currentProduct.price || 0).toFixed(2)}
              </span>
            </div>
          ) : (
            <div className="mt-1.5 text-sm font-medium text-gray-500">
              {isEnglish
                ? "Login / approval required to view price"
                : "登录并通过审核后查看价格"}
            </div>
          )}

          {/* OPTIONS */}
          <div className="mt-2 space-y-2">
            {allVariations.length > 1 && (
              <select
                value={selected.variation || ""}
                onChange={(e) =>
                  onOptionChange(group.groupKey, "variation", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                {allVariations.map((variation) => (
                  <option key={variation} value={variation}>
                    {variation}
                  </option>
                ))}
              </select>
            )}

            {allCountries.length > 1 && (
              <select
                value={selected.countryId || ""}
                onChange={(e) =>
                  onOptionChange(group.groupKey, "countryId", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                {allCountries.map((country) => (
                  <option key={country} value={country}>
                    {isEnglish
                      ? countryMap[country]?.name || country
                      : countryMap[country]?.chineseName || country}
                  </option>
                ))}
              </select>
            )}

            {allWeights.length > 1 && (
              <select
                value={selected.weight || ""}
                onChange={(e) =>
                  onOptionChange(group.groupKey, "weight", e.target.value)
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                {allWeights.map((weight) => (
                  <option key={weight} value={weight}>
                    {weight}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* INFO */}
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400">
                {isEnglish ? "ORIGIN" : "产地"}
              </span>

              <span className="font-medium text-gray-700">
                {isEnglish
                  ? countryMap[String(currentProduct.Country)]?.name ||
                    String(currentProduct.Country || "-")
                  : countryMap[String(currentProduct.Country)]?.chineseName ||
                    currentProduct.Country_CH ||
                    String(currentProduct.Country || "-")}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-400">
                {isEnglish ? "WEIGHT" : "重量"}
              </span>

              <span className="font-medium text-gray-700">
                {currentProduct.weight}
              </span>
            </div>
          </div>

          {/* BOTTOM ACTIONS */}
          <div className="mt-auto space-y-2 pt-2">
            <button
              type="button"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-600 px-3 py-2 text-sm font-semibold text-blue-600 transition-colors hover:bg-blue-50"
              onClick={() => setIsDetailsOpen(true)}
            >
              <Info className="h-4 w-4" />
              {isEnglish ? "Product Details" : "产品详情"}
            </button>

            {!canOrder ? (
              <button
                type="button"
                onClick={onOpenSignupModal}
                disabled={isLoggingIn}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isLoggingIn
                  ? isEnglish
                    ? "Loading..."
                    : "处理中..."
                  : isEnglish
                    ? "Sign in to order"
                    : "登录后下单"}
              </button>
            ) : quantity <= 0 ? (
              <button
                type="button"
                onClick={() => onAddToOrder(currentProduct)}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white"
              >
                {isEnglish ? "Add to Cart" : "加入购物车"}
              </button>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-gray-300 px-3 py-2">
                <button
                  type="button"
                  onClick={() => onUpdateQuantity(cartKey, quantity - 1)}
                  className="text-xl font-bold"
                >
                  -
                </button>

                <input
                  type="number"
                  min={1}
                  value={quantity}
                  className="w-16 rounded-md border border-gray-300 px-2 py-1 text-center font-semibold"
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => {
                    const newQuantity = Number(event.target.value);

                    if (Number.isInteger(newQuantity) && newQuantity >= 1) {
                      onUpdateQuantity(cartKey, newQuantity);
                    }
                  }}
                />

                <button
                  type="button"
                  onClick={() => onUpdateQuantity(cartKey, quantity + 1)}
                  className="text-xl font-bold"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isDetailsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`product-details-${currentProduct.id}`}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsDetailsOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-5 py-4">
              <h2
                id={`product-details-${currentProduct.id}`}
                className="text-lg font-semibold text-gray-900"
              >
                {isEnglish ? "Product Details" : "产品详情"}
              </h2>
              <button
                type="button"
                aria-label={
                  isEnglish ? "Close product details" : "关闭产品详情"
                }
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                onClick={() => setIsDetailsOpen(false)}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-5">
              {/* <div className="relative aspect-video overflow-hidden rounded-xl bg-gray-100">
                <ProductImage
                  alt={displayName}
                  className="object-contain"
                  slot="productCard"
                  src={
                    productImages[selectedImage] ||
                    productImages[0] ||
                    IMAGE_PLACEHOLDER
                  }
                /> 
                
              </div>*/}
              <div className="grid aspect-video w-full place-items-center rounded-xl bg-gray-100 text-sm text-gray-500">
                {isEnglish ? "No Image" : "暂无图片"}
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  {displayName}
                </h3>
                {canViewPrice && (
                  <p className="mt-1 text-xl font-bold text-blue-600">
                    ${Number(currentProduct.price || 0).toFixed(2)}
                  </p>
                )}
              </div>

              <section>
                <h4 className="text-sm font-semibold text-gray-900">
                  {isEnglish ? "Description" : "产品说明"}
                </h4>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                  {description ||
                    (isEnglish
                      ? "No product description is available."
                      : "暂无产品说明。")}
                </p>
              </section>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-gray-50 p-4 text-sm">
                <div>
                  <dt className="text-gray-500">
                    {isEnglish ? "Item Code" : "产品编号"}
                  </dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {currentProduct["Item Code"] || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">
                    {isEnglish ? "Variation" : "规格"}
                  </dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {displayVariation || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">
                    {isEnglish ? "Origin" : "产地"}
                  </dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {displayCountry}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">
                    {isEnglish ? "Weight" : "重量"}
                  </dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {currentProduct.weight || "-"}
                  </dd>
                </div>
                <div>
                  <dt className="text-gray-500">
                    {isEnglish ? "Unit" : "单位"}
                  </dt>
                  <dd className="mt-1 font-medium text-gray-900">
                    {currentProduct.UOM || currentProduct.uom || "-"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
