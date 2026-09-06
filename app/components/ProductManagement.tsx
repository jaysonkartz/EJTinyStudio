"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  motion,
  AnimatePresence as FramerAnimatePresence,
} from "framer-motion";
import { supabase } from "@/app/lib/supabaseClient";
import {
  Plus,
  Edit3,
  Trash2,
  Search,
  Camera,
  Image as ImageIcon,
  Eye,
  EyeOff,
} from "lucide-react";
import EditProductModal from "./EditProductModal";
import ProductPhotoEditor from "./ProductPhotoEditor";
import ProductImage from "./ProductImage";
import { ProductVariant } from "@/app/types/product";
import { useTranslations } from "next-intl";

const AnimatePresence = FramerAnimatePresence as unknown as React.FC<
  React.PropsWithChildren<Record<string, unknown>>
>;

interface Product {
  id: number;
  Product: string;
  Product_CH?: string;
  Category: string;
  "Item Code": string;
  price: number;
  UOM: string;
  Country: string;
  Variation?: string;
  weight?: string;
  stock_quantity?: number;
  image_url?: string;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
}

interface Category {
  id: number;
  name: string;
  name_ch?: string;
}

export default function ProductManagement() {
  const t = useTranslations("Admin.catalog");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [isPhotoEditorOpen, setIsPhotoEditorOpen] = useState(false);
  const [selectedProductForPhoto, setSelectedProductForPhoto] =
    useState<Product | null>(null);
  const [showImages, setShowImages] = useState(true);
  const latestFetchIdRef = useRef(0);

  const fetchProducts = useCallback(async () => {
    const fetchId = ++latestFetchIdRef.current;

    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from("products")
        .select(
          'id, Product, Product_CH, Category, "Item Code", price, UOM, Country, Variation, weight, stock_quantity, image_url, created_at, updated_at',
        )
        .order("created_at", { ascending: false });

      if (selectedCategory !== "all") {
        query = query.eq("Category", selectedCategory);
      }

      const { data: productsData, error } = await query;

      if (error) throw error;

      const safeProducts = productsData || [];

      const productIds = safeProducts.map((product) => product.id);
      let variantsByProductId: Record<number, ProductVariant[]> = {};

      if (productIds.length > 0) {
        const { data: variantsData } = await supabase
          .from("product_variants")
          .select("*")
          .in("product_id", productIds)
          .order("created_at", { ascending: true });

        const safeVariants = variantsData || [];

        variantsByProductId = safeVariants.reduce(
          (
            acc: Record<number, ProductVariant[]>,
            variant: ProductVariant & { product_id: number },
          ) => {
            if (!acc[variant.product_id]) {
              acc[variant.product_id] = [];
            }
            acc[variant.product_id].push(variant);
            return acc;
          },
          {},
        );
      }

      const productsWithVariants = safeProducts.map((product) => ({
        ...product,
        variants: variantsByProductId[product.id] || [],
      }));

      if (fetchId !== latestFetchIdRef.current) return;

      setProducts(productsWithVariants);
    } catch (err) {
      if (fetchId !== latestFetchIdRef.current) return;
      console.error("Error fetching products:", err);
      setError(err instanceof Error ? err.message : "Failed to load products");
    } finally {
      if (fetchId == latestFetchIdRef.current) {
        setLoading(false);
      }
    }
  }, [selectedCategory]);

  const fetchCategories = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, name_ch")
        .order("name");

      if (error) throw error;
      setCategories(data || []);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const filteredProducts = products.filter(
    (product) =>
      product.Product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.Product_CH &&
        product.Product_CH.toLowerCase().includes(searchTerm.toLowerCase())) ||
      product["Item Code"].toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.Category.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleProductUpdate = useCallback(
    async (productId: number, updatedData: Partial<Product>) => {
      const { error } = await supabase
        .from("products")
        .update({
          ...updatedData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", productId);

      if (error) throw error;

      setProducts((prev) =>
        prev.map((product) =>
          product.id === productId ? { ...product, ...updatedData } : product,
        ),
      );

      setEditingProduct(null);
    },
    [],
  );

  const handleProductCreate = useCallback(
    async (newProduct: Partial<Product>) => {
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
      if (duplicate) throw new Error(`Item Code ${itemCode} already exists`);

      const {
        variants: _variants,
        id: _id,
        created_at: _createdAt,
        updated_at: _updatedAt,
        ...insertData
      } = newProduct as Partial<Product>;

      const { error: insertError } = await supabase.from("products").insert({
        ...insertData,
        "Item Code": itemCode,
        Product: newProduct.Product?.trim(),
        Product_CH: newProduct.Product_CH?.trim() || null,
        Variation: newProduct.Variation?.trim() || null,
        weight: newProduct.weight?.trim() || null,
        price: Number(newProduct.price) || 0,
        stock_quantity: Number(newProduct.stock_quantity) || 0,
      });

      if (insertError) throw insertError;

      await fetchProducts();
      setIsAddingProduct(false);
    },
    [fetchProducts],
  );

  const handleProductDelete = useCallback(async (productId: number) => {
    if (!confirm("Are you sure you want to delete this product?")) return;

    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", productId);

      if (error) throw error;

      setProducts((prev) => prev.filter((product) => product.id !== productId));
    } catch (err) {
      console.error("Error deleting product:", err);
      alert("Failed to delete product");
    }
  }, []);

  const handlePhotoEditor = useCallback((product: Product) => {
    setSelectedProductForPhoto(product);
    setIsPhotoEditorOpen(true);
  }, []);

  const handleImageUpdate = useCallback(
    (imageUrl: string) => {
      if (selectedProductForPhoto) {
        setProducts((prev) =>
          prev.map((product) =>
            product.id === selectedProductForPhoto.id
              ? { ...product, image_url: imageUrl }
              : product,
          ),
        );
      }
    },
    [selectedProductForPhoto],
  );

  const getImageSource = (product: Product) => {
    if (product.image_url) {
      return product.image_url;
    }

    const categoryName = getCategoryName(product.Category);
    const staticImagePath = `/Img/${categoryName}/${product.Product}${product.Variation ? ` (${product.Variation})` : ""}.png`;

    return staticImagePath;
  };

  const getCategoryName = (category: string) => {
    const categoryMap: { [key: string]: string } = {
      "1": "Dried Chilli",
      "2": "Beans & Legumes",
      "3": "Nuts & Seeds",
      "4": "Herbs and Spices",
      "5": "Grains",
      "6": "Dried Seafood",
      "7": "Vegetables",
      "8": "Dried Mushroom & Fungus",
    };
    return categoryMap[category] || "Unknown Category";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("title")}</h1>
          <p className="text-gray-600">{t("description")}</p>
        </div>
        <button
          className="flex items-center gap-2 bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors"
          onClick={() => {
            setEditingProduct(null);
            setIsAddingProduct(true);
          }}
        >
          <Plus className="w-4 h-4" />
          {t("add")}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder={t("search")}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          <option value="all">{t("allCategories")}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id.toString()}>
              {category.name}
            </option>
          ))}
        </select>

        <button
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          onClick={() => setShowImages(!showImages)}
        >
          {showImages ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          {showImages ? t("hideImages") : t("showImages")}
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence>
          {filteredProducts.map((product) => (
            <motion.div
              key={product.id}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
              exit={{ opacity: 0, y: -20 }}
              initial={{ opacity: 0, y: 20 }}
            >
              {showImages && (
                <div className="relative h-48 bg-gray-100">
                  <ProductImage
                    alt={product.Product}
                    className="object-cover"
                    slot="adminCard"
                    src={getImageSource(product)}
                  />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <button
                      className="bg-blue-500 text-white p-1 rounded-full hover:bg-blue-600 transition-colors"
                      title="Edit photo"
                      onClick={() => handlePhotoEditor(product)}
                    >
                      <Camera className="w-3 h-3" />
                    </button>
                  </div>
                  {product.image_url && (
                    <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                      Custom
                    </div>
                  )}
                </div>
              )}

              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-semibold text-gray-900 truncate flex-1">
                    {product.Product}
                  </h3>
                  <div className="flex gap-1 ml-2">
                    <button
                      className="text-blue-500 hover:text-blue-700 transition-colors"
                      title="Edit product"
                      onClick={() => {
                        setEditingProduct(product);
                      }}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      className="text-red-500 hover:text-red-700 transition-colors"
                      title="Delete product"
                      onClick={() => handleProductDelete(product.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-gray-500 mb-2">
                  {product["Item Code"]}
                </p>
                <p className="text-sm text-gray-600 mb-2">
                  {getCategoryName(product.Category)}
                </p>

                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-gray-900">
                    ${product.price?.toFixed(2) || "0.00"}
                  </span>
                  <span className="text-sm text-gray-500">/{product.UOM}</span>
                </div>

                {product.stock_quantity !== undefined && (
                  <p className="text-sm text-gray-500 mt-1">
                    {t("stock", { count: product.stock_quantity })}
                  </p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredProducts.length === 0 && !loading && (
        <div className="text-center py-12">
          <ImageIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {t("noProducts")}
          </h3>
          <p className="text-gray-500">
            {searchTerm || selectedCategory !== "all"
              ? t("adjustSearch")
              : t("addFirst")}
          </p>
        </div>
      )}

      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => {
            setEditingProduct(null);
          }}
          onRefetchProducts={fetchProducts}
          onUpdate={handleProductUpdate}
        />
      )}

      {isAddingProduct && (
        <EditProductModal
          product={null}
          onClose={() => setIsAddingProduct(false)}
          onCreate={handleProductCreate}
          onRefetchProducts={fetchProducts}
          onUpdate={handleProductUpdate}
        />
      )}

      {selectedProductForPhoto && (
        <ProductPhotoEditor
          currentImageUrl={selectedProductForPhoto.image_url}
          isOpen={isPhotoEditorOpen}
          productId={selectedProductForPhoto.id}
          productName={selectedProductForPhoto.Product}
          onClose={() => {
            setSelectedProductForPhoto(null);
            setIsPhotoEditorOpen(false);
          }}
          onImageUpdate={handleImageUpdate}
          onRefetchProducts={fetchProducts}
        />
      )}
    </div>
  );
}
