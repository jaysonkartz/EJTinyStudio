"use client";

import { useState, useEffect, useCallback } from "react";
import {
  motion,
  AnimatePresence as FramerAnimatePresence,
} from "framer-motion";
import { supabase } from "@/app/lib/supabaseClient";
import ProductImage from "@/app/components/ProductImage";
import { useCountries } from "@/app/hooks/useCountries";
import { useTranslations } from "next-intl";
import { useLanguage } from "@/app/context/LanguageContext";
import { Plus, Edit3, Trash2, Save, X, Image as ImageIcon } from "lucide-react";

const AnimatePresence = FramerAnimatePresence as unknown as React.FC<
  React.PropsWithChildren<Record<string, unknown>>
>;

interface ProductVariant {
  id: number;
  Variation: string;
  Variation_CH?: string;
  price: number;
  weight?: string;
  stock_quantity: number;
  image_url?: string;
  Product: string;
  Product_CH?: string;
  "Item Code": string;
  Category: number;
  Country: number | string;
  UOM: string;
}

interface VariantExtractorProps {
  productId: number;
  productName: string;
  onVariantsChange?: (variants: ProductVariant[]) => void;
}

export default function VariantExtractor({
  productId: _productId,
  productName,
  onVariantsChange,
}: VariantExtractorProps) {
  const t = useTranslations("Admin.variants");
  const { isEnglish } = useLanguage();
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(
    null,
  );
  const [isAddingVariant, setIsAddingVariant] = useState(false);
  const {
    countryMap,
    loading: countriesLoading,
    error: countriesError,
  } = useCountries();

  const fetchVariants = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("Product", productName)
        .order("Variation", { ascending: true });

      if (error) throw error;

      setVariants(data || []);
      onVariantsChange?.(data || []);
    } catch (err) {
      console.error("Error fetching variants:", err);
      setError(err instanceof Error ? err.message : "Failed to load variants");
    } finally {
      setIsLoading(false);
    }
  }, [productName, onVariantsChange]);

  useEffect(() => {
    fetchVariants();
  }, [fetchVariants]);

  const handleUpdateVariant = useCallback(
    async (variantId: number, updatedData: Partial<ProductVariant>) => {
      try {
        const { data, error } = await supabase
          .from("products")
          .update({
            ...updatedData,
            updated_at: new Date().toISOString(),
          })
          .eq("id", variantId)
          .select()
          .single();

        if (error) {
          console.error("Supabase error:", error);

          if (error.code === "42501") {
            alert(
              "Permission denied. Please contact your administrator to update database permissions.",
            );
          } else {
            alert(`Failed to update variant: ${error.message}`);
          }
          return;
        }

        setVariants((prev) => prev.map((v) => (v.id === variantId ? data : v)));
        setEditingVariant(null);
      } catch (err) {
        console.error("Error updating variant:", err);
        alert("Failed to update variant. Please try again.");
      }
    },
    [],
  );

  const handleDeleteVariant = useCallback(async (variantId: number) => {
    if (!confirm("Are you sure you want to delete this variant?")) return;

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", variantId);

      if (error) {
        console.error("Supabase error:", error);

        if (error.code === "42501") {
          alert(
            "Permission denied. Please contact your administrator to update database permissions.",
          );
        } else {
          alert(`Failed to delete variant: ${error.message}`);
        }
        return;
      }

      setVariants((prev) => prev.filter((v) => v.id !== variantId));
    } catch (err) {
      console.error("Error deleting variant:", err);
      alert("Failed to delete variant. Please try again.");
    }
  }, []);

  const handleAddVariant = useCallback(
    async (variantData: Omit<ProductVariant, "id">) => {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          alert(
            "You must be logged in to add variants. Please sign in and try again.",
          );
          return;
        }

        const insertData = {
          Product: variantData.Product,
          Product_CH: variantData.Product_CH || null,
          Variation: variantData.Variation,
          Variation_CH: variantData.Variation_CH || null,
          price: variantData.price,
          weight: variantData.weight || null,
          stock_quantity: variantData.stock_quantity,
          UOM: variantData.UOM,
          Category: variantData.Category,
          Country: variantData.Country,
          "Item Code": variantData["Item Code"] || null,
          image_url: variantData.image_url || null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        console.warn("Inserting variant data:", insertData);

        const { data, error } = await supabase
          .from("products")
          .insert([insertData])
          .select()
          .single();

        if (error) {
          console.error("Supabase error:", error);

          if (error.code === "42501") {
            alert(
              "Permission denied. Please contact your administrator to update database permissions for adding product variants.",
            );
          } else if (error.code === "23502") {
            alert(
              "Database constraint error. The ID sequence may be broken. Please contact your administrator to fix the database sequence.",
            );
          } else if (error.code === "23505") {
            alert(
              "Duplicate entry. A product with this variation already exists.",
            );
          } else {
            alert(`Failed to add variant: ${error.message}`);
          }
          return;
        }

        console.warn("Successfully added variant:", data);
        setVariants((prev) => [...prev, data]);
        setIsAddingVariant(false);
      } catch (err) {
        console.error("Error adding variant:", err);
        alert("Failed to add variant. Please try again.");
      }
    },
    [],
  );

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-md">
        <p className="text-red-600 text-sm">{error}</p>
        <button
          className="mt-2 px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600"
          onClick={fetchVariants}
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-4 overflow-hidden">
      <div className="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center min-[360px]:justify-between">
        <h3 className="text-base font-semibold sm:text-lg">
          {t("listTitle", { count: variants.length })}
        </h3>
        <button
          className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-500 px-3 py-2 text-white transition-colors hover:bg-blue-600 min-[360px]:w-auto"
          onClick={() => setIsAddingVariant(true)}
        >
          <Plus className="w-4 h-4" />
          {t("add")}
        </button>
      </div>

      <div className="space-y-3">
        <AnimatePresence>
          {variants.map((variant) => (
            <motion.div
              key={variant.id}
              animate={{ opacity: 1, y: 0 }}
              className="min-w-0 overflow-hidden rounded-lg border bg-gray-50 p-3 sm:p-4"
              exit={{ opacity: 0, y: -10 }}
              initial={{ opacity: 0, y: -10 }}
            >
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="relative">
                    {variant.image_url ? (
                      <ProductImage
                        alt={variant.Variation}
                        className="h-16 w-16 rounded-lg border object-cover"
                        slot="variantThumb"
                        src={variant.image_url}
                      />
                    ) : (
                      <div className="w-16 h-16 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                        <ImageIcon className="w-6 h-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="break-words font-medium">
                      {isEnglish
                        ? variant.Variation
                        : variant.Variation_CH || variant.Variation}
                    </h4>
                    {variant.Variation_CH && (
                      <p className="text-sm text-gray-600">
                        {variant.Variation_CH}
                      </p>
                    )}
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-gray-600 sm:text-sm">
                      <span>
                        {t("price")}: ${variant.price.toFixed(2)}
                      </span>
                      <span>
                        {t("stock")}: {variant.stock_quantity}
                      </span>
                      {variant.weight && (
                        <span>
                          {t("weight")}: {variant.weight}
                        </span>
                      )}
                      <span>
                        {t("uom")}: {variant.UOM}
                      </span>
                      <span>
                        {t("origin")}:{" "}
                        {(isEnglish
                          ? countryMap[String(variant.Country)]?.name
                          : countryMap[String(variant.Country)]?.chineseName ||
                            countryMap[String(variant.Country)]?.name) ||
                          t("notSet")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
                    title={t("edit")}
                    onClick={() => setEditingVariant(variant)}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                    title={t("delete")}
                    onClick={() => handleDeleteVariant(variant.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {variants.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <p>{t("none")}</p>
            <p className="text-sm">{t("noneHint")}</p>
          </div>
        )}
      </div>

      {isAddingVariant && (
        <AddVariantModal
          countriesError={countriesError}
          countriesLoading={countriesLoading}
          countryMap={countryMap}
          productName={productName}
          onClose={() => setIsAddingVariant(false)}
          onSave={handleAddVariant}
        />
      )}

      {editingVariant && (
        <EditVariantModal
          countriesError={countriesError}
          countriesLoading={countriesLoading}
          countryMap={countryMap}
          variant={editingVariant}
          onClose={() => setEditingVariant(null)}
          onSave={(updatedData) =>
            handleUpdateVariant(editingVariant.id, updatedData)
          }
        />
      )}
    </div>
  );
}

interface AddVariantModalProps {
  productName: string;
  countryMap: Record<string, { name: string; chineseName: string }>;
  countriesLoading: boolean;
  countriesError: string | null;
  onClose: () => void;
  onSave: (variantData: Omit<ProductVariant, "id">) => void;
}

function AddVariantModal({
  productName,
  countryMap,
  countriesLoading,
  countriesError,
  onClose,
  onSave,
}: AddVariantModalProps) {
  const t = useTranslations("Admin.variants");
  const [variantData, setVariantData] = useState({
    Product: productName,
    Product_CH: "",
    Variation: "",
    Variation_CH: "",
    price: 0,
    weight: "",
    stock_quantity: 0,
    UOM: "kg",
    Category: 1,
    Country: "",
    "Item Code": "",
    image_url: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(variantData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: -20 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{t("addTitle")}</h3>
          <button
            className="text-gray-400 hover:text-gray-600 transition-colors"
            onClick={onClose}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("variationEnglish")}
            </label>
            <input
              required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData.Variation}
              onChange={(e) =>
                setVariantData({ ...variantData, Variation: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("variationChinese")}
            </label>
            <input
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData.Variation_CH}
              onChange={(e) =>
                setVariantData({ ...variantData, Variation_CH: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("price")} *
              </label>
              <input
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="0.01"
                type="number"
                value={variantData.price}
                onChange={(e) =>
                  setVariantData({
                    ...variantData,
                    price: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("stockQuantity")}
              </label>
              <input
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                type="number"
                value={variantData.stock_quantity}
                onChange={(e) =>
                  setVariantData({
                    ...variantData,
                    stock_quantity: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("weight")}
              </label>
              <input
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={variantData.weight}
                onChange={(e) =>
                  setVariantData({ ...variantData, weight: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {t("uom")} *
              </label>
              <select
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={variantData.UOM}
                onChange={(e) =>
                  setVariantData({ ...variantData, UOM: e.target.value })
                }
              >
                <option value="kg">kg</option>
                <option value="bag">bag</option>
                <option value="ctn">ctn</option>
                <option value="pcs">pcs</option>
                <option value="box">box</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("originRequired")}
            </label>
            <select
              required
              className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
              disabled={countriesLoading}
              value={String(variantData.Country)}
              onChange={(e) =>
                setVariantData({ ...variantData, Country: e.target.value })
              }
            >
              <option value="">
                {countriesLoading ? t("loadingOrigins") : t("selectOrigin")}
              </option>
              {Object.entries(countryMap)
                .sort(([, a], [, b]) => a.name.localeCompare(b.name))
                .map(([countryId, country]) => (
                  <option key={countryId} value={countryId}>
                    {country.name}
                    {country.chineseName ? ` / ${country.chineseName}` : ""}
                  </option>
                ))}
            </select>
            {countriesError && (
              <p className="mt-1 text-sm text-red-600">
                {t("loadOriginsFailed", { error: countriesError })}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("itemCode")}
            </label>
            <input
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData["Item Code"]}
              onChange={(e) =>
                setVariantData({ ...variantData, "Item Code": e.target.value })
              }
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              type="button"
              onClick={onClose}
            >
              {t("cancel")}
            </button>
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
              type="submit"
            >
              <Save className="w-4 h-4" />
              {t("add")}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

interface EditVariantModalProps {
  variant: ProductVariant;
  countryMap: Record<string, { name: string; chineseName: string }>;
  countriesLoading: boolean;
  countriesError: string | null;
  onClose: () => void;
  onSave: (updatedData: Partial<ProductVariant>) => void;
}

function EditVariantModal({
  variant,
  countryMap,
  countriesLoading,
  countriesError,
  onClose,
  onSave,
}: EditVariantModalProps) {
  const t = useTranslations("Admin.variants");
  const [variantData, setVariantData] = useState({
    Variation: variant.Variation,
    Variation_CH: variant.Variation_CH || "",
    price: variant.price,
    weight: variant.weight || "",
    stock_quantity: variant.stock_quantity,
    UOM: variant.UOM,
    Country: String(variant.Country ?? ""),
    "Item Code": variant["Item Code"],
    image_url: variant.image_url || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(variantData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-6 rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto"
        initial={{ opacity: 0, y: -20 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{t("editTitle")}</h3>
          <button
            className="text-gray-400 hover:text-gray-600 transition-colors"
            onClick={onClose}
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Variation Name (English) *
            </label>
            <input
              required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData.Variation}
              onChange={(e) =>
                setVariantData({ ...variantData, Variation: e.target.value })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Variation Name (Chinese)
            </label>
            <input
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData.Variation_CH}
              onChange={(e) =>
                setVariantData({ ...variantData, Variation_CH: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price *
              </label>
              <input
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                step="0.01"
                type="number"
                value={variantData.price}
                onChange={(e) =>
                  setVariantData({
                    ...variantData,
                    price: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Stock Quantity *
              </label>
              <input
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                min="0"
                type="number"
                value={variantData.stock_quantity}
                onChange={(e) =>
                  setVariantData({
                    ...variantData,
                    stock_quantity: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Weight
              </label>
              <input
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={variantData.weight}
                onChange={(e) =>
                  setVariantData({ ...variantData, weight: e.target.value })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                UOM *
              </label>
              <select
                required
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={variantData.UOM}
                onChange={(e) =>
                  setVariantData({ ...variantData, UOM: e.target.value })
                }
              >
                <option value="kg">kg</option>
                <option value="bag">bag</option>
                <option value="ctn">ctn</option>
                <option value="pcs">pcs</option>
                <option value="box">box</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Origin *
            </label>
            <select
              required
              className="w-full p-2 border border-gray-300 rounded-md bg-white focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
              disabled={countriesLoading}
              value={variantData.Country}
              onChange={(e) =>
                setVariantData({ ...variantData, Country: e.target.value })
              }
            >
              <option value="">
                {countriesLoading ? "Loading origins..." : "Select an origin"}
              </option>
              {Object.entries(countryMap)
                .sort(([, a], [, b]) => a.name.localeCompare(b.name))
                .map(([countryId, country]) => (
                  <option key={countryId} value={countryId}>
                    {country.name}
                    {country.chineseName ? ` / ${country.chineseName}` : ""}
                  </option>
                ))}
            </select>
            {countriesError && (
              <p className="mt-1 text-sm text-red-600">
                Unable to load origins: {countriesError}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Item Code
            </label>
            <input
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              value={variantData["Item Code"]}
              onChange={(e) =>
                setVariantData({ ...variantData, "Item Code": e.target.value })
              }
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              type="button"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
              type="submit"
            >
              <Save className="w-4 h-4" />
              Save Changes
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
