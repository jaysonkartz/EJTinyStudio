"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/app/lib/supabaseClient";
import { Edit3, Save, X, Camera, Image as ImageIcon, Plus } from "lucide-react";
import ProductPhotoEditor from "./ProductPhotoEditor";
import ProductImage from "./ProductImage";
import VariantManager from "./VariantManager";
import { ProductVariant } from "@/app/types/product";

interface Product {
  id: number;
  Product: string;
  Product_CH?: string;
  Category: string;
  "Item Code": string;
  price: number;
  UOM: string;
  Country: string;
  Country_CH?: string;
  Variation?: string;
  weight?: string;
  stock_quantity?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
}

interface CategoryOption {
  id: number | string;
  name: string;
  name_ch?: string | null;
}

interface CountryOption {
  id: number | string;
  country: string;
  chineseName?: string | null;
}

interface EditProductModalProps {
  product: Product | null;
  onClose: () => void;
  onUpdate: (productId: number, updatedData: Partial<Product>) => Promise<void>;
  onCreate?: (
    newProduct: Partial<Product>,
    imageFile?: File | null,
  ) => Promise<void>;
  onRefetchProducts: () => Promise<void>;
}

const EMPTY_PRODUCT: Product = {
  id: 0,
  Product: "",
  Product_CH: "",
  Category: "",
  "Item Code": "",
  price: 0,
  UOM: "",
  Country: "",
  Variation: "",
  weight: "",
  stock_quantity: 0,
  created_at: "",
  updated_at: "",
  variants: [],
};

export default function EditProductModal({
  product,
  onClose,
  onUpdate,
  onCreate,
  onRefetchProducts,
}: EditProductModalProps) {
  const isCreateMode = product === null;
  const [editedProduct, setEditedProduct] = useState<Product>(() => ({
    ...(product ?? EMPTY_PRODUCT),
  }));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPhotoEditorOpen, setIsPhotoEditorOpen] = useState(false);
  const [currentImageUrl, setCurrentImageUrl] = useState(
    product?.image_url || "",
  );
  const [newProductImage, setNewProductImage] = useState<File | null>(null);
  const [newProductImagePreview, setNewProductImagePreview] = useState("");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [variants, setVariants] = useState<ProductVariant[]>(
    product?.variants || [],
  );
  const [categoryOptions, setCategoryOptions] = useState<CategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [countryOptions, setCountryOptions] = useState<CountryOption[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesError, setCountriesError] = useState<string | null>(null);
  const [showAddCountry, setShowAddCountry] = useState(false);
  const [newCountryName, setNewCountryName] = useState("");
  const [newCountryChineseName, setNewCountryChineseName] = useState("");
  const [isAddingCountry, setIsAddingCountry] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);
        setCategoriesError(null);

        const { data, error: fetchError } = await supabase
          .from("categories")
          .select("id, name, name_ch")
          .order("name", { ascending: true });

        if (fetchError) throw fetchError;
        if (isMounted) setCategoryOptions((data as CategoryOption[]) || []);
      } catch (err) {
        if (isMounted) {
          setCategoriesError(
            err instanceof Error ? err.message : "Failed to load categories",
          );
        }
      } finally {
        if (isMounted) setCategoriesLoading(false);
      }
    };

    fetchCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  const fetchCountries = useCallback(async () => {
    try {
      setCountriesLoading(true);
      setCountriesError(null);

      const { data, error: fetchError } = await supabase
        .from("countries")
        .select("id, country, chineseName")
        .eq("is_active", true)
        .order("country", { ascending: true });

      if (fetchError) throw fetchError;
      setCountryOptions((data as CountryOption[]) || []);
    } catch (err) {
      setCountriesError(
        err instanceof Error ? err.message : "Failed to load countries",
      );
    } finally {
      setCountriesLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCountries();
  }, [fetchCountries]);

  const handleAddCountry = async () => {
    const countryName = newCountryName.trim();
    const chineseName = newCountryChineseName.trim();

    if (!countryName) {
      setCountriesError("Country name (English) is required.");
      return;
    }

    try {
      setIsAddingCountry(true);
      setCountriesError(null);

      const { data: existingCountry, error: duplicateError } = await supabase
        .from("countries")
        .select("id, country, chineseName, is_active")
        .ilike("country", countryName)
        .maybeSingle();

      if (duplicateError) throw duplicateError;

      let savedCountry: CountryOption;

      if (existingCountry?.is_active) {
        savedCountry = existingCountry as CountryOption;
      } else if (existingCountry) {
        const { data: reactivatedCountry, error: reactivateError } =
          await supabase
            .from("countries")
            .update({
              chineseName: chineseName || existingCountry.chineseName || null,
              is_active: true,
            })
            .eq("id", existingCountry.id)
            .select("id, country, chineseName")
            .single();

        if (reactivateError) throw reactivateError;
        savedCountry = reactivatedCountry as CountryOption;
      } else {
        const { data: insertedCountry, error: insertError } = await supabase
          .from("countries")
          .insert({
            country: countryName,
            chineseName: chineseName || null,
            is_active: true,
          })
          .select("id, country, chineseName")
          .single();

        if (insertError) throw insertError;
        savedCountry = insertedCountry as CountryOption;
      }

      await fetchCountries();
      setEditedProduct((current) => ({
        ...current,
        Country: String(savedCountry.id),
        Country_CH: savedCountry.chineseName || "",
      }));
      setNewCountryName("");
      setNewCountryChineseName("");
      setShowAddCountry(false);
    } catch (err) {
      setCountriesError(
        err instanceof Error ? err.message : "Failed to add country",
      );
    } finally {
      setIsAddingCountry(false);
    }
  };

  useEffect(() => {
    if (!product?.id) return;

    const fetchVariants = async () => {
      try {
        const { data, error } = await supabase
          .from("product_variants")
          .select("*")
          .eq("product_id", product.id)
          .order("created_at", { ascending: true });

        if (error) throw error;
        setVariants(data || []);
      } catch (err) {
        console.error("Error fetching variants:", err);
      }
    };

    fetchVariants();
  }, [product?.id]);

  useEffect(() => {
    return () => {
      if (newProductImagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(newProductImagePreview);
      }
    };
  }, [newProductImagePreview]);

  const handleNewProductImage = (file?: File) => {
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be 10 MB or smaller.");
      return;
    }

    setError(null);
    setNewProductImage(file);
    setNewProductImagePreview(URL.createObjectURL(file));
  };

  const removeNewProductImage = () => {
    setNewProductImage(null);
    setNewProductImagePreview("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      if (isCreateMode) {
        if (!onCreate)
          throw new Error("Create product handler is not configured");
        await onCreate(editedProduct, newProductImage);
      } else {
        await onUpdate(product.id, editedProduct);
        await onRefetchProducts();
        onClose();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isCreateMode
            ? "Failed to create product"
            : "Failed to update product",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageUpdate = useCallback((imageUrl: string) => {
    setCurrentImageUrl(imageUrl);
    setEditedProduct((prev) => ({ ...prev, image_url: imageUrl }));
  }, []);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-lg"
          initial={{ opacity: 0, y: -20 }}
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-bold">
              {isCreateMode ? "Add New Product" : "Edit Product"}
            </h2>
            <button
              className="text-gray-400 transition-colors hover:text-gray-600"
              type="button"
              onClick={onClose}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="rounded-lg border p-4">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <ImageIcon className="h-5 w-5" />
                  Product Image
                </h3>
                {!isCreateMode && (
                  <button
                    className="flex items-center gap-2 rounded-md bg-blue-500 px-3 py-2 text-white transition-colors hover:bg-blue-600"
                    type="button"
                    onClick={() => setIsPhotoEditorOpen(true)}
                  >
                    <Camera className="h-4 w-4" />
                    {currentImageUrl ? "Edit Photo" : "Add Photo"}
                  </button>
                )}
                {isCreateMode && (
                  <button
                    className="flex items-center gap-2 rounded-md bg-blue-500 px-3 py-2 text-white transition-colors hover:bg-blue-600"
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <Camera className="h-4 w-4" />
                    {newProductImage ? "Change Photo" : "Add Photo"}
                  </button>
                )}
              </div>

              {isCreateMode && (
                <input
                  ref={imageInputRef}
                  accept="image/*"
                  className="hidden"
                  type="file"
                  onChange={(e) => handleNewProductImage(e.target.files?.[0])}
                />
              )}

              {(isCreateMode ? newProductImagePreview : currentImageUrl) ? (
                <div className="relative inline-block">
                  {isCreateMode ? (
                    <img
                      alt={editedProduct.Product}
                      className="h-32 w-32 rounded-lg border object-cover"
                      src={newProductImagePreview}
                      width={128}
                    />
                  ) : (
                    <ProductImage
                      alt={editedProduct.Product}
                      className="h-32 w-32 rounded-lg border object-cover"
                      slot="cartThumb"
                      src={currentImageUrl}
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black bg-opacity-0 transition-all hover:bg-opacity-20">
                    <Edit3 className="h-6 w-6 text-white opacity-0 transition-opacity hover:opacity-100" />
                  </div>
                  {isCreateMode && newProductImage && (
                    <button
                      className="mt-2 block text-sm text-red-600 hover:text-red-700"
                      type="button"
                      onClick={removeNewProductImage}
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded-lg border-2 border-dashed border-gray-300">
                  <div className="text-center">
                    <ImageIcon className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                    <p className="text-sm text-gray-500">No image</p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-product-name"
                >
                  Product Name (English)
                </label>
                <input
                  required
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-product-name"
                  type="text"
                  value={editedProduct.Product}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      Product: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-product-name-ch"
                >
                  Product Name (Chinese)
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-product-name-ch"
                  type="text"
                  value={editedProduct.Product_CH || ""}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      Product_CH: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-item-code"
                >
                  Item Code
                </label>
                <input
                  required
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-item-code"
                  type="text"
                  value={editedProduct["Item Code"]}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      "Item Code": e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-category"
                >
                  Category
                </label>
                <select
                  required
                  className="w-full rounded-md border border-gray-300 bg-white p-3 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                  disabled={categoriesLoading}
                  id="edit-category"
                  value={String(editedProduct.Category ?? "")}
                  onChange={(e) =>
                    setEditedProduct((current) => ({
                      ...current,
                      Category: e.target.value,
                    }))
                  }
                >
                  <option value="">
                    {categoriesLoading
                      ? "Loading categories..."
                      : "Select a category"}
                  </option>

                  {editedProduct.Category &&
                    !categoryOptions.some(
                      (category) =>
                        String(category.id) === String(editedProduct.Category),
                    ) && (
                      <option value={String(editedProduct.Category)}>
                        {editedProduct.Category} (current value)
                      </option>
                    )}

                  {categoryOptions.map((category) => (
                    <option
                      key={String(category.id)}
                      value={String(category.id)}
                    >
                      {category.name}
                      {category.name_ch ? ` / ${category.name_ch}` : ""}
                    </option>
                  ))}
                </select>

                {categoriesError && (
                  <p className="mt-1 text-sm text-red-600">
                    Unable to load categories: {categoriesError}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-price"
                >
                  Price
                </label>
                <input
                  required
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-price"
                  min="0"
                  step="0.01"
                  type="number"
                  value={editedProduct.price}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      price: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-uom"
                >
                  Unit of Measure
                </label>
                <input
                  required
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-uom"
                  type="text"
                  value={editedProduct.UOM}
                  onChange={(e) =>
                    setEditedProduct({ ...editedProduct, UOM: e.target.value })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-country"
                >
                  Country of Origin
                </label>
                <div className="flex gap-2">
                  <select
                    required
                    className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white p-3 text-gray-900 focus:border-transparent focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100"
                    disabled={countriesLoading}
                    id="edit-country"
                    value={String(editedProduct.Country ?? "")}
                    onChange={(e) => {
                      const selectedCountry = countryOptions.find(
                        (country) => String(country.id) === e.target.value,
                      );
                      setEditedProduct((current) => ({
                        ...current,
                        Country: e.target.value,
                        Country_CH: selectedCountry?.chineseName || "",
                      }));
                    }}
                  >
                    <option value="">
                      {countriesLoading
                        ? "Loading origins..."
                        : "Select an origin"}
                    </option>

                    {countryOptions.map((country) => (
                      <option
                        key={String(country.id)}
                        value={String(country.id)}
                      >
                        {country.country}
                        {country.chineseName ? ` / ${country.chineseName}` : ""}
                      </option>
                    ))}
                  </select>

                  <button
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-blue-600 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
                    type="button"
                    onClick={() => {
                      setCountriesError(null);
                      setShowAddCountry((current) => !current);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    New
                  </button>
                </div>

                {showAddCountry && (
                  <div className="mt-3 space-y-3 rounded-md border border-blue-200 bg-blue-50 p-3">
                    <input
                      className="w-full rounded-md border border-gray-300 bg-white p-2"
                      placeholder="Country name (English)"
                      type="text"
                      value={newCountryName}
                      onChange={(e) => setNewCountryName(e.target.value)}
                    />
                    <input
                      className="w-full rounded-md border border-gray-300 bg-white p-2"
                      placeholder="Country name (Chinese, optional)"
                      type="text"
                      value={newCountryChineseName}
                      onChange={(e) => setNewCountryChineseName(e.target.value)}
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700"
                        disabled={isAddingCountry}
                        type="button"
                        onClick={() => setShowAddCountry(false)}
                      >
                        Cancel
                      </button>
                      <button
                        className="rounded-md bg-blue-600 px-3 py-2 text-sm text-white disabled:bg-gray-300"
                        disabled={isAddingCountry || !newCountryName.trim()}
                        type="button"
                        onClick={handleAddCountry}
                      >
                        {isAddingCountry ? "Adding..." : "Add Country"}
                      </button>
                    </div>
                  </div>
                )}

                {countriesError && (
                  <p className="mt-1 text-sm text-red-600">
                    Unable to load origins: {countriesError}
                  </p>
                )}
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-variation"
                >
                  Variation
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-variation"
                  type="text"
                  value={editedProduct.Variation || ""}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      Variation: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-weight"
                >
                  Weight
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-weight"
                  type="text"
                  value={editedProduct.weight || ""}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      weight: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-sm font-medium text-gray-700"
                  htmlFor="edit-stock"
                >
                  Stock Quantity
                </label>
                <input
                  className="w-full rounded-md border border-gray-300 p-3 focus:border-transparent focus:ring-2 focus:ring-blue-500"
                  id="edit-stock"
                  min="0"
                  type="number"
                  value={editedProduct.stock_quantity || 0}
                  onChange={(e) =>
                    setEditedProduct({
                      ...editedProduct,
                      stock_quantity: Number(e.target.value),
                    })
                  }
                />
              </div>
            </div>

            {!isCreateMode && (
              <div className="rounded-lg border p-4">
                <VariantManager
                  productId={product.id}
                  variants={variants}
                  onRefetchProducts={onRefetchProducts}
                  onVariantsChange={setVariants}
                />
              </div>
            )}

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            <div className="flex justify-end space-x-3 border-t pt-4">
              <button
                className="rounded-md border border-gray-300 px-4 py-2 text-gray-700 transition-colors hover:bg-gray-50"
                disabled={isLoading}
                type="button"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                disabled={isLoading}
                type="submit"
              >
                {isLoading ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    {isCreateMode
                      ? newProductImage
                        ? "Create Product & Upload Photo"
                        : "Create Product"
                      : "Save Changes"}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>

      {!isCreateMode && product && (
        <ProductPhotoEditor
          currentImageUrl={currentImageUrl}
          isOpen={isPhotoEditorOpen}
          productId={product.id}
          productName={product.Product}
          onClose={() => {
            setIsPhotoEditorOpen(false);
          }}
          onImageUpdate={handleImageUpdate}
          onRefetchProducts={onRefetchProducts}
        />
      )}
    </>
  );
}
