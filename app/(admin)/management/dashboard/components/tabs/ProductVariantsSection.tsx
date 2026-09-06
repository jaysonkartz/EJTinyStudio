"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Autocomplete, AutocompleteItem } from "@heroui/react";
import { Plus } from "lucide-react";
import { supabase } from "@/app/lib/supabaseClient";
import {
  getCloudinaryCloudName,
  getCloudinaryUploadPreset,
} from "@/app/lib/cloudinary";
import EditProductModal from "@/app/components/EditProductModal";
import VariantManager from "@/app/components/VariantManager";
import VariantExtractor from "@/app/components/VariantExtractor";
import { ProductVariant } from "@/app/types/product";
import type { Category, Product } from "../../types";
import { useTranslations } from "next-intl";

export type ProductVariantsSectionProps = {
  categories: Category[];
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
  fetchCategories: () => Promise<void>;
};

export function ProductVariantsSection({
  categories,
  setCategories,
  fetchCategories,
}: ProductVariantsSectionProps) {
  const t = useTranslations("Admin.variants");
  const [variantMap, setVariantMap] = useState<
    Record<number, ProductVariant[]>
  >({});
  const [loadedVariantProductIds, setLoadedVariantProductIds] = useState<
    Set<number>
  >(new Set());
  const [loadingVariantProductIds, setLoadingVariantProductIds] = useState<
    Set<number>
  >(new Set());
  const loadedVariantProductIdsRef = useRef<Set<number>>(new Set());

  const fetchVariantsByProductIds = useCallback(
    async (productIds: number[]) => {
      const ids = Array.from(
        new Set(productIds.filter((id) => Number.isFinite(id))),
      );
      if (ids.length === 0) return {} as Record<number, ProductVariant[]>;

      try {
        const { data, error: fetchError } = await supabase
          .from("product_variants")
          .select("*")
          .in("product_id", ids)
          .order("created_at", { ascending: true });

        if (fetchError) {
          if (fetchError.code === "PGRST116") {
            return {} as Record<number, ProductVariant[]>;
          }
          throw fetchError;
        }

        const grouped: Record<number, ProductVariant[]> = {};
        (data || []).forEach(
          (variant: ProductVariant & { product_id: number }) => {
            if (!grouped[variant.product_id]) {
              grouped[variant.product_id] = [];
            }
            grouped[variant.product_id].push(variant);
          },
        );

        return grouped;
      } catch {
        return {} as Record<number, ProductVariant[]>;
      }
    },
    [],
  );

  const ensureVariantsLoaded = useCallback(
    async (productIds: number[], options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      const toLoad = Array.from(
        new Set(
          productIds.filter(
            (id) =>
              Number.isFinite(id) &&
              !loadedVariantProductIdsRef.current.has(id),
          ),
        ),
      );
      if (toLoad.length === 0) return;

      if (!silent) {
        setLoadingVariantProductIds((prev) => {
          const next = new Set(prev);
          toLoad.forEach((id) => next.add(id));
          return next;
        });
      }

      try {
        const variantsByProductId = await fetchVariantsByProductIds(toLoad);
        setVariantMap((prev) => {
          const next = { ...prev };
          for (const [pid, list] of Object.entries(variantsByProductId)) {
            next[Number(pid)] = list;
          }
          return next;
        });
        setLoadedVariantProductIds((prev) => {
          const next = new Set(prev);
          toLoad.forEach((id) => next.add(id));
          return next;
        });
      } finally {
        if (!silent) {
          setLoadingVariantProductIds((prev) => {
            const next = new Set(prev);
            toLoad.forEach((id) => next.delete(id));
            return next;
          });
        }
      }
    },
    [fetchVariantsByProductIds],
  );

  const variantsForProduct = useCallback(
    (product: Product): ProductVariant[] => {
      const fromParent = product.variants;
      if (Array.isArray(fromParent) && fromParent.length > 0) return fromParent;
      return variantMap[product.id] ?? [];
    },
    [variantMap],
  );

  const clearVariantCache = useCallback(() => {
    setVariantMap({});
    setLoadedVariantProductIds(new Set());
    loadedVariantProductIdsRef.current = new Set();
  }, []);

  useEffect(() => {
    loadedVariantProductIdsRef.current = loadedVariantProductIds;
  }, [loadedVariantProductIds]);

  const [useNewVariantSystem, setUseNewVariantSystem] = useState(false);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [selectedProductForVariants, setSelectedProductForVariants] = useState<
    number | null
  >(null);

  type ModalProduct = NonNullable<
    React.ComponentProps<typeof EditProductModal>["product"]
  >;

  const handleProductCreate = useCallback(
    async (newProduct: Partial<ModalProduct>, imageFile?: File | null) => {
      const itemCode = newProduct["Item Code"]?.trim();

      if (!itemCode) {
        throw new Error("Item Code is required");
      }

      const { data: duplicate, error: duplicateError } = await supabase
        .from("products")
        .select("id")
        .eq("Item Code", itemCode)
        .maybeSingle();

      if (duplicateError) throw duplicateError;
      if (duplicate) {
        throw new Error(`Item Code ${itemCode} already exists`);
      }

      const {
        id: _id,
        variants: _variants,
        created_at: _createdAt,
        updated_at: _updatedAt,
        ...productData
      } = newProduct;

      const { data: createdProduct, error: insertError } = await supabase
        .from("products")
        .insert({
          ...productData,
          "Item Code": itemCode,
          Product: newProduct.Product?.trim(),
          Product_CH: newProduct.Product_CH?.trim() || null,
          Category: newProduct.Category?.trim(),
          Country: String(newProduct.Country ?? ""),
          Variation: newProduct.Variation?.trim() || null,
          weight: newProduct.weight?.trim() || null,
          UOM: newProduct.UOM?.trim() || null,
          price: Number(newProduct.price) || 0,
          stock_quantity: Number(newProduct.stock_quantity) || 0,
        })
        .select("id")
        .single();

      if (insertError) throw insertError;

      if (imageFile) {
        try {
          const cloudName = getCloudinaryCloudName();
          const uploadPreset = getCloudinaryUploadPreset();

          if (!cloudName || !uploadPreset) {
            throw new Error("Cloudinary configuration missing");
          }

          const formData = new FormData();
          formData.append("file", imageFile, imageFile.name);
          formData.append("upload_preset", uploadPreset);
          formData.append("folder", `products/${createdProduct.id}`);

          const uploadResponse = await fetch(
            `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
            { method: "POST", body: formData },
          );

          const uploadText = await uploadResponse.text();
          if (!uploadResponse.ok) {
            throw new Error(
              `Cloudinary upload failed: ${uploadResponse.status} - ${uploadText}`,
            );
          }

          const uploadedImage = JSON.parse(uploadText) as {
            secure_url?: string;
          };
          if (!uploadedImage.secure_url) {
            throw new Error("Cloudinary did not return an image URL");
          }

          const { error: imageRowError } = await supabase
            .from("product_images")
            .insert({
              product_id: createdProduct.id,
              image_url: uploadedImage.secure_url,
              sort_order: 0,
              is_cover: true,
            });

          if (imageRowError) throw imageRowError;

          const { error: coverError } = await supabase
            .from("products")
            .update({ image_url: uploadedImage.secure_url })
            .eq("id", createdProduct.id);

          if (coverError) throw coverError;
        } catch (imageError) {
          console.error(
            "Product created, but image upload failed:",
            imageError,
          );
          alert(
            `Product was created, but its photo could not be saved: ${
              imageError instanceof Error ? imageError.message : "Unknown error"
            }`,
          );
        }
      }

      await fetchCategories();
      clearVariantCache();
      setSelectedProductForVariants(createdProduct.id);
      setIsAddProductOpen(false);
    },
    [clearVariantCache, fetchCategories],
  );

  const handleUnusedProductUpdate = useCallback(async () => {
    throw new Error("Product update is unavailable in Add Product mode");
  }, []);

  const productVariantOptions = useMemo(() => {
    const uniqueProducts = new Map<
      string,
      Product & { categoryName: string }
    >();
    categories.forEach((category) => {
      category.products.forEach((product) => {
        const productNameKey = (product.Product || "").trim().toLowerCase();
        const categoryKey = (category.name || "").trim().toLowerCase();
        const dedupeKey = `${productNameKey}::${categoryKey}`;

        if (!uniqueProducts.has(dedupeKey)) {
          uniqueProducts.set(dedupeKey, {
            ...product,
            categoryName: category.name,
          });
        }
      });
    });
    return Array.from(uniqueProducts.values());
  }, [categories]);

  /** Avoid depending on `productVariantOptions` identity in effects — it churns whenever `categories` refreshes (e.g. customer offers) and must not retrigger variant UI logic. */
  const productVariantOptionsRef = useRef(productVariantOptions);
  productVariantOptionsRef.current = productVariantOptions;
  const productVariantOptionCount = productVariantOptions.length;

  useEffect(() => {
    if (selectedProductForVariants !== null || productVariantOptionCount === 0)
      return;
    const first = productVariantOptionsRef.current[0];
    if (!first) return;
    setSelectedProductForVariants(first.id);
  }, [productVariantOptionCount, selectedProductForVariants]);

  useEffect(() => {
    if (!selectedProductForVariants) return;
    void ensureVariantsLoaded([selectedProductForVariants]);
  }, [ensureVariantsLoaded, selectedProductForVariants]);

  const refetchProductsAfterVariantChange = useCallback(async () => {
    await fetchCategories();
    clearVariantCache();
    if (selectedProductForVariants != null) {
      await ensureVariantsLoaded([selectedProductForVariants]);
    }
  }, [
    clearVariantCache,
    ensureVariantsLoaded,
    fetchCategories,
    selectedProductForVariants,
  ]);

  return (
    <section
      aria-labelledby="product-variants-heading"
      className="min-w-0 max-w-full overflow-hidden rounded-xl bg-white p-4 shadow sm:p-6"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          className="text-xl font-bold text-gray-900 sm:text-2xl"
          id="product-variants-heading"
        >
          {t("title")}
        </h2>
        <div className="flex items-center gap-3">
          <button
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:w-auto"
            type="button"
            onClick={() => setIsAddProductOpen(true)}
          >
            <Plus className="h-4 w-4" />
            {t("addProduct")}
          </button>

          <label className="hidden items-center text-sm">
            <input
              checked={useNewVariantSystem}
              className="mr-2"
              type="checkbox"
              onChange={(e) => setUseNewVariantSystem(e.target.checked)}
            />
            {t("useNew")}
          </label>
        </div>
      </div>

      {isAddProductOpen && (
        <EditProductModal
          product={null}
          onClose={() => setIsAddProductOpen(false)}
          onCreate={handleProductCreate}
          onUpdate={handleUnusedProductUpdate}
          onRefetchProducts={fetchCategories}
        />
      )}

      <Autocomplete
        aria-label={t("selectAria")}
        className="w-full"
        classNames={{
          base: "w-full",
          popoverContent: "bg-white overflow-hidden",
          listboxWrapper: "p-0 overflow-hidden max-h-[280px]",
          listbox: "max-h-[280px] overflow-y-auto",
          selectorButton: "h-auto min-h-12",
        }}
        inputProps={{
          classNames: {
            inputWrapper: "min-h-12 h-auto py-2",
            input: "truncate",
          },
        }}
        items={productVariantOptions}
        listboxProps={{
          itemClasses: {
            base: "h-auto min-h-12 py-2 data-[hover=true]:bg-blue-50 data-[hover=true]:text-blue-700",
            wrapper: "h-auto",
            title: "whitespace-normal break-words leading-5",
          },
        }}
        placeholder={t("select")}
        selectedKey={
          selectedProductForVariants !== null
            ? String(selectedProductForVariants)
            : null
        }
        onSelectionChange={(key) => {
          if (!key) {
            setSelectedProductForVariants(null);
            return;
          }
          const newProductId = Number(key);
          if (Number.isNaN(newProductId)) return;
          setSelectedProductForVariants(newProductId);
        }}
      >
        {(item) => (
          <AutocompleteItem
            key={String(item.id)}
            className="h-auto py-2"
            textValue={`${item.Product} ${item.Variation || ""} ${item.countryName || ""} ${
              item.weight || ""
            } ${item.categoryName || ""}`}
          >
            {item.Product} {item.categoryName ? `(${item.categoryName})` : ""}
          </AutocompleteItem>
        )}
      </Autocomplete>
      {(() => {
        if (!selectedProductForVariants) return null;

        const selectedProductData = categories
          .flatMap((c: Category) => c.products)
          .find((p) => p.id === selectedProductForVariants);
        const isLoadingSelectedVariants = loadingVariantProductIds.has(
          selectedProductForVariants,
        );

        if (!selectedProductData) return null;

        return (
          <>
            {isLoadingSelectedVariants && (
              <div className="mt-2 mb-2 inline-flex items-center gap-2 text-sm text-blue-600">
                <span className="inline-block h-4 w-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
                {t("loading")}
              </div>
            )}

            <div className="mt-4">
              {useNewVariantSystem ? (
                <VariantManager
                  productId={selectedProductForVariants}
                  variants={variantsForProduct(selectedProductData)}
                  onRefetchProducts={refetchProductsAfterVariantChange}
                  onVariantsChange={(newVariants) => {
                    setCategories((prevCategories) =>
                      prevCategories.map((category) => ({
                        ...category,
                        products: category.products.map((p) =>
                          p.id === selectedProductForVariants
                            ? { ...p, variants: newVariants }
                            : p,
                        ),
                      })),
                    );
                  }}
                />
              ) : (
                <VariantExtractor
                  productId={selectedProductForVariants}
                  productName={selectedProductData.Product}
                  onVariantsChange={() => {
                    // Variants updated
                  }}
                />
              )}
            </div>
          </>
        );
      })()}
    </section>
  );
}
