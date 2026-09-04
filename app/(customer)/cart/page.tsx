"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import {
  useOrder,
  type OrderCartItem,
} from "@/app/hooks/useOrder";

import { getCartKey } from "@/app/context/CartContext";
import ProductImage from "@/app/components/ProductImage";
import { IMAGE_PLACEHOLDER } from "@/app/lib/image";
import { supabase } from "@/app/lib/supabaseClient";
import type { Product } from "@/app/types/product";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";

type CountryRow = {
  id: number;
  country: string;
  chineseName?: string | null;
  is_active?: boolean;
};

type CountryMap = Record<
  string,
  {
    name: string;
    chineseName?: string;
  }
>;

const normalizeText = (
  value?: string | number | null
): string => {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "");
};

export default function CartPage() {
  const t = useTranslations("Cart");
  const { isEnglish } = useLanguage();
  const {
    selectedProducts,
    updateQuantity,
    clearOrder,
    replaceCartItem,
    setIsOrderPanelOpen,
  } = useOrder();

  const [removingItem, setRemovingItem] = useState<
    string | number | null
  >(null);

  const [availableProducts, setAvailableProducts] = useState<
    Product[]
  >([]);

  const [countryMap, setCountryMap] =
    useState<CountryMap>({});

  const [isLoadingOptions, setIsLoadingOptions] =
    useState(true);

  /*
   * Load products and countries so the cart can locate
   * matching product records for another variation/origin.
   */
  useEffect(() => {
    let isMounted = true;

    const loadCartOptions = async () => {
      try {
        setIsLoadingOptions(true);

        const [productsResult, countriesResult] =
          await Promise.all([
            supabase.from("products").select(`
              *,
              product_images (
                id,
                product_id,
                image_url,
                public_id,
                sort_order,
                is_cover
              )
            `),

            supabase
              .from("countries")
              .select(
                "id, country, chineseName, is_active"
              )
              .eq("is_active", true)
              .order("country"),
          ]);

        if (productsResult.error) {
          throw productsResult.error;
        }

        if (countriesResult.error) {
          throw countriesResult.error;
        }

        if (!isMounted) {
          return;
        }

        const normalizedProducts = (
          productsResult.data || []
        ).map((product) => ({
          ...product,

          product_images: [
            ...(product.product_images || []),
          ].sort((firstImage, secondImage) => {
            if (
              firstImage.is_cover !== secondImage.is_cover
            ) {
              return firstImage.is_cover ? -1 : 1;
            }

            return (
              Number(firstImage.sort_order || 0) -
              Number(secondImage.sort_order || 0)
            );
          }),
        })) as Product[];

        const mappedCountries =
          (
            countriesResult.data as CountryRow[] | null
          )?.reduce<CountryMap>((result, country) => {
            result[String(country.id)] = {
              name: country.country,
              chineseName: country.chineseName || "",
            };

            return result;
          }, {}) || {};

        setAvailableProducts(normalizedProducts);
        setCountryMap(mappedCountries);
      } catch (error) {
        console.error(
          "Failed to load cart product options:",
          error
        );
      } finally {
        if (isMounted) {
          setIsLoadingOptions(false);
        }
      }
    };

    loadCartOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  /*
   * Open the existing order review/cart popup.
   * Do not submit the order from this page.
   */
  const handleCheckout = () => {
    setIsOrderPanelOpen(true);
  };

  const getCartTotal = useCallback(
    () =>
      selectedProducts.reduce(
        (total, { product, quantity }) =>
          total +
          Number(product.price || 0) * quantity,
        0
      ),
    [selectedProducts]
  );

  const totalItemCount = useMemo(
    () =>
      selectedProducts.reduce(
        (total, item) => total + item.quantity,
        0
      ),
    [selectedProducts]
  );

  const getVariationLabel = (
    line: OrderCartItem
  ): string => {
    return (
      (isEnglish ? line.product.Variation : line.product.Variation_CH) ||
      line.product.Variation ||
      ""
    );
  };

  const getCountryDisplayName = useCallback(
    (
      countryId?: string | number | null,
      fallbackChineseName?: string | null
    ): string => {
      if (
        countryId === undefined ||
        countryId === null ||
        countryId === ""
      ) {
        return fallbackChineseName || "-";
      }

      const countryKey = String(countryId);

      return (
        (isEnglish
          ? countryMap[countryKey]?.name
          : countryMap[countryKey]?.chineseName) ||
        countryMap[countryKey]?.name ||
        fallbackChineseName ||
        countryKey
      );
    },
    [countryMap, isEnglish]
  );

  const getOriginLabel = (
    line: OrderCartItem
  ): string => {
    return getCountryDisplayName(
      line.product.Country,
      line.product.Country_CH
    );
  };

  const resolveCartItemKey = (
    line: OrderCartItem
  ): string => {
    return getCartKey(line.product);
  };

  /*
   * Variation options:
   * same product + same country + same weight,
   * while allowing Variation to differ.
   */
  const getVariationOptions = useCallback(
    (currentProduct: Product): Product[] => {
      const currentProductName = normalizeText(
        currentProduct.Product
      );

      const currentCountry = normalizeText(
        currentProduct.Country
      );

      const currentWeight = normalizeText(
        currentProduct.weight
      );

      const matchingProducts = availableProducts.filter(
        (candidate) => {
          const candidateProductName = normalizeText(
            candidate.Product
          );

          const candidateCountry = normalizeText(
            candidate.Country
          );

          const candidateWeight = normalizeText(
            candidate.weight
          );

          const sameProductName =
            candidateProductName === currentProductName;

          const sameCountry =
            candidateCountry === currentCountry;

          const sameWeight =
            !currentWeight ||
            !candidateWeight ||
            candidateWeight === currentWeight;

          return (
            sameProductName && sameCountry && sameWeight
          );
        }
      );

      const uniqueVariations = new Map<string, Product>();

      matchingProducts.forEach((product) => {
        const variationKey = normalizeText(
          product.Variation
        );

        if (
          variationKey &&
          !uniqueVariations.has(variationKey)
        ) {
          uniqueVariations.set(variationKey, product);
        }
      });

      const currentVariationKey = normalizeText(
        currentProduct.Variation
      );

      if (
        currentVariationKey &&
        !uniqueVariations.has(currentVariationKey)
      ) {
        uniqueVariations.set(
          currentVariationKey,
          currentProduct
        );
      }

      return Array.from(
        uniqueVariations.values()
      ).sort((first, second) =>
        String(first.Variation || "").localeCompare(
          String(second.Variation || "")
        )
      );
    },
    [availableProducts]
  );

  /*
   * Origin options:
   * same product + same variation + same weight,
   * while allowing Country to differ.
   */
  const getOriginOptions = useCallback(
    (currentProduct: Product): Product[] => {
      const currentProductName = normalizeText(
        currentProduct.Product
      );

      const currentVariation = normalizeText(
        currentProduct.Variation
      );

      const currentWeight = normalizeText(
        currentProduct.weight
      );

      const matchingProducts = availableProducts.filter(
        (candidate) => {
          const candidateProductName = normalizeText(
            candidate.Product
          );

          const candidateVariation = normalizeText(
            candidate.Variation
          );

          const candidateWeight = normalizeText(
            candidate.weight
          );

          const sameProductName =
            candidateProductName === currentProductName;

          const sameVariation =
            !currentVariation ||
            !candidateVariation ||
            candidateVariation === currentVariation;

          const sameWeight =
            !currentWeight ||
            !candidateWeight ||
            candidateWeight === currentWeight;

          return (
            sameProductName &&
            sameVariation &&
            sameWeight
          );
        }
      );

      const uniqueCountries = new Map<string, Product>();

      matchingProducts.forEach((product) => {
        const countryId = String(
          product.Country ?? ""
        );

        if (
          countryId &&
          !uniqueCountries.has(countryId)
        ) {
          uniqueCountries.set(countryId, product);
        }
      });

      const currentCountryId = String(
        currentProduct.Country ?? ""
      );

      if (
        currentCountryId &&
        !uniqueCountries.has(currentCountryId)
      ) {
        uniqueCountries.set(
          currentCountryId,
          currentProduct
        );
      }

      return Array.from(
        uniqueCountries.values()
      ).sort((first, second) => {
        const firstCountry = getCountryDisplayName(
          first.Country,
          first.Country_CH
        );

        const secondCountry = getCountryDisplayName(
          second.Country,
          second.Country_CH
        );

        return firstCountry.localeCompare(secondCountry);
      });
    },
    [availableProducts, getCountryDisplayName]
  );

  const handleVariationChange = (
    currentProduct: Product,
    quantity: number,
    newVariation: string
  ) => {
    const variationOptions =
      getVariationOptions(currentProduct);

    const replacementProduct = variationOptions.find(
      (option) =>
        normalizeText(option.Variation) ===
        normalizeText(newVariation)
    );

    if (!replacementProduct) {
      console.error(
        "Replacement variation product not found:",
        {
          product: currentProduct.Product,
          country: currentProduct.Country,
          weight: currentProduct.weight,
          requestedVariation: newVariation,
        }
      );

      return;
    }

    replaceCartItem(
      getCartKey(currentProduct),
      replacementProduct,
      quantity
    );
  };

  const handleOriginChange = (
    currentProduct: Product,
    quantity: number,
    newCountryId: string
  ) => {
    const originOptions =
      getOriginOptions(currentProduct);

    const replacementProduct = originOptions.find(
      (option) =>
        String(option.Country ?? "") ===
        String(newCountryId)
    );

    if (!replacementProduct) {
      console.error(
        "Replacement origin product not found:",
        {
          product: currentProduct.Product,
          variation: currentProduct.Variation,
          weight: currentProduct.weight,
          requestedCountry: newCountryId,
        }
      );

      return;
    }

    replaceCartItem(
      getCartKey(currentProduct),
      replacementProduct,
      quantity
    );
  };

  const handleRemoveCartItem = async (
    line: OrderCartItem
  ) => {
    const itemKey = resolveCartItemKey(line);

    setRemovingItem(itemKey);

    try {
      await new Promise((resolve) =>
        setTimeout(resolve, 300)
      );

      updateQuantity(itemKey, 0);
    } finally {
      setRemovingItem(null);
    }
  };

  if (!selectedProducts.length) {
    return (
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center p-4">
        <div className="text-center">
          <ShoppingBag className="mx-auto mb-4 h-24 w-24 text-gray-300" />

          <h1 className="mb-4 text-3xl font-bold text-gray-600">
            {t("emptyTitle")}
          </h1>

          <p className="mb-6 text-gray-500">
            {t("emptyDescription")}
          </p>

          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-white transition-colors hover:bg-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("continueShopping")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-6xl p-4 pb-28">
      {/* HEADER */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold text-gray-800 sm:text-4xl">
          {t("title")}
        </h1>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <span className="text-gray-600">
            {totalItemCount}{" "}
            {totalItemCount === 1 ? t("item") : t("items")}
          </span>

          <button
            type="button"
            className="rounded-lg px-4 py-2 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
            onClick={clearOrder}
          >
            {t("clear")}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* CART ITEMS */}
        <div className="space-y-4 lg:col-span-2">
          {selectedProducts.map(
            ({ product, quantity }) => {
              const line: OrderCartItem = {
                product,
                quantity,
              };

              const itemKey =
                resolveCartItemKey(line);

              const isRemoving =
                removingItem === itemKey;

              const maxQuantity = Number(
                product.stock_quantity ?? 999
              );

              const variationOptions =
                getVariationOptions(product);

              const originOptions =
                getOriginOptions(product);

              const currentVariation = String(
                product.Variation ?? ""
              );

              const currentCountryId = String(
                product.Country ?? ""
              );

              const productImage =
                product.image_url ||
                product.product_images?.[0]
                  ?.image_url ||
                IMAGE_PLACEHOLDER;

              return (
                <div
                  key={itemKey}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="p-4 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row">
                      {/* PRODUCT IMAGE */}
                      <div className="flex flex-shrink-0 justify-center sm:block">
                        <ProductImage
                          alt={product.Product}
                          className="h-32 w-32 rounded-lg object-cover sm:h-24 sm:w-24"
                          slot="cartThumb"
                          src={productImage}
                        />
                      </div>

                      {/* PRODUCT DETAILS */}
                      <div className="min-w-0 flex-1">
                        <h3 className="mb-3 break-words text-xl font-semibold text-gray-800">
                          {isEnglish ? product.Product : product.Product_CH || product.Product}
                        </h3>

                        <div className="mb-4 space-y-3 text-sm text-gray-600">
                          {/* VARIATION */}
                          {getVariationLabel(line) && (
                            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                              <label
                                htmlFor={`variation-${itemKey}`}
                                className="shrink-0"
                              >
                                {t("variation")}:
                              </label>

                              {isLoadingOptions ? (
                                <span className="font-medium text-gray-800">
                                  {getVariationLabel(line)}
                                </span>
                              ) : variationOptions.length >
                                1 ? (
                                <select
                                  id={`variation-${itemKey}`}
                                  value={currentVariation}
                                  disabled={isRemoving}
                                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-medium text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[180px]"
                                  onChange={(event) =>
                                    handleVariationChange(
                                      product,
                                      quantity,
                                      event.target.value
                                    )
                                  }
                                >
                                  {variationOptions.map(
                                    (option) => {
                                      const variation =
                                        String(
                                          option.Variation ??
                                            ""
                                        );

                                      return (
                                        <option
                                          key={`${option.id}-${variation}`}
                                          value={variation}
                                        >
                                          {isEnglish ? variation : option.Variation_CH || variation}
                                        </option>
                                      );
                                    }
                                  )}
                                </select>
                              ) : (
                                <span className="font-medium text-gray-800">
                                  {getVariationLabel(line)}
                                </span>
                              )}
                            </div>
                          )}

                          {/* ORIGIN */}
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
                            <label
                              htmlFor={`origin-${itemKey}`}
                              className="shrink-0"
                            >
                              {t("origin")}:
                            </label>

                            {isLoadingOptions ? (
                              <span className="font-medium text-gray-800">
                                {getOriginLabel(line)}
                              </span>
                            ) : originOptions.length >
                              1 ? (
                              <select
                                id={`origin-${itemKey}`}
                                value={currentCountryId}
                                disabled={isRemoving}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-medium text-gray-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[160px]"
                                onChange={(event) =>
                                  handleOriginChange(
                                    product,
                                    quantity,
                                    event.target.value
                                  )
                                }
                              >
                                {originOptions.map(
                                  (option) => {
                                    const countryId =
                                      String(
                                        option.Country ??
                                          ""
                                      );

                                    return (
                                      <option
                                        key={`${option.id}-${countryId}`}
                                        value={countryId}
                                      >
                                        {getCountryDisplayName(
                                          option.Country,
                                          option.Country_CH
                                        )}
                                      </option>
                                    );
                                  }
                                )}
                              </select>
                            ) : (
                              <span className="font-medium text-gray-800">
                                {getOriginLabel(line)}
                              </span>
                            )}
                          </div>

                          {/* WEIGHT */}
                          {product.weight && (
                            <div className="flex gap-2">
                              <span>{t("weight")}:</span>

                              <span className="font-medium text-gray-800">
                                {product.weight}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* PRICE */}
                        <div className="mb-5 break-words text-2xl font-bold text-blue-600">
                          $
                          {Number(
                            product.price || 0
                          ).toFixed(2)}
                          /
                          {product.uom ||
                            product.UOM ||
                            "kg"}
                        </div>

                        {/* QUANTITY */}
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                            <span className="font-medium text-gray-600">
                              {t("quantity")}:
                            </span>

                            <div className="flex w-fit max-w-full items-center overflow-hidden rounded-lg border border-gray-300">
                              <button
                                type="button"
                                className="flex h-11 w-11 shrink-0 items-center justify-center transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={
                                  quantity <= 1 ||
                                  isRemoving
                                }
                                aria-label={t("decreaseQuantity")}
                                onClick={() =>
                                  updateQuantity(
                                    itemKey,
                                    Math.max(
                                      0,
                                      quantity - 1
                                    )
                                  )
                                }
                              >
                                <Minus className="h-4 w-4" />
                              </button>

                              <span className="flex h-11 min-w-[3rem] items-center justify-center border-x border-gray-300 px-3 text-center font-medium">
                                {quantity}
                              </span>

                              <button
                                type="button"
                                className="flex h-11 w-11 shrink-0 items-center justify-center transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                                disabled={
                                  quantity >=
                                    maxQuantity ||
                                  isRemoving
                                }
                                aria-label={t("increaseQuantity")}
                                onClick={() =>
                                  updateQuantity(
                                    itemKey,
                                    Math.min(
                                      maxQuantity,
                                      quantity + 1
                                    )
                                  )
                                }
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>

                            <span className="text-xs text-gray-500 sm:text-sm">
                              {t("max")}: {maxQuantity}
                            </span>
                          </div>

                          <button
                            type="button"
                            className="self-end rounded-lg p-2 text-red-500 transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                            disabled={isRemoving}
                            title={t("removeItem")}
                            aria-label={`${t("removeItem")} ${product.Product}`}
                            onClick={() =>
                              handleRemoveCartItem(line)
                            }
                          >
                            {isRemoving ? (
                              <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                              <Trash2 className="h-5 w-5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* ITEM TOTAL */}
                    <div className="mt-4 border-t border-gray-100 pt-4">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-gray-600">
                          {t("itemTotal")}:
                        </span>

                        <span className="text-xl font-bold text-gray-800">
                          $
                          {(
                            Number(
                              product.price || 0
                            ) * quantity
                          ).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }
          )}
        </div>

        {/* ORDER SUMMARY */}
        <div className="lg:col-span-1">
          <div className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 lg:sticky lg:top-4">
            <h2 className="mb-6 text-2xl font-bold text-gray-800">
              {t("summary")}
            </h2>

            <div className="mb-6 space-y-3">
              <div className="max-h-48 space-y-3 overflow-auto pr-1">
                {selectedProducts.map(
                  ({ product, quantity }) => {
                    const line: OrderCartItem = {
                      product,
                      quantity,
                    };

                    return (
                      <div
                        key={`summary-${resolveCartItemKey(
                          line
                        )}`}
                        className="text-sm text-gray-700"
                      >
                        <div className="flex justify-between gap-3">
                          <span className="min-w-0 flex-1 break-words">
                            {isEnglish ? product.Product : product.Product_CH || product.Product}
                          </span>

                          <span className="shrink-0">
                            x{quantity}
                          </span>
                        </div>

                        <p className="mt-1 break-words text-xs text-gray-500">
                          {getVariationLabel(line)
                            ? `${t("variation")}: ${getVariationLabel(
                                line
                              )} | `
                            : ""}

                          {t("origin")}: {getOriginLabel(line)}

                          {product.weight
                            ? ` | ${t("weight")}: ${product.weight}`
                            : ""}
                        </p>
                      </div>
                    );
                  }
                )}
              </div>

              <div className="flex justify-between gap-4 text-gray-600">
                <span>
                  {t("subtotal")} ({totalItemCount}{" "}
                  {totalItemCount === 1
                    ? t("item")
                    : t("items")}
                  )
                </span>

                <span className="shrink-0">
                  ${getCartTotal().toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-gray-600">
                <span>{t("shipping")}</span>

                <span className="text-green-600">
                  {t("free")}
                </span>
              </div>

              <div className="border-t border-gray-200 pt-3">
                <div className="flex justify-between text-lg font-bold text-gray-800">
                  <span>{t("total")}</span>

                  <span>
                    ${getCartTotal().toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* OPEN ORDER REVIEW POPUP */}
            <button
              type="button"
              className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={selectedProducts.length === 0}
              onClick={handleCheckout}
            >
              {t("checkout")}
            </button>

            <div className="mt-4 text-center">
              <Link
                href="/"
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                {t("continueShopping")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
