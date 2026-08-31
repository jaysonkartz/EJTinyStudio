"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import type { CountryMap, Product, ProductGroup } from "@/app/types/product";
import { OrderReviewData } from "@/app/types/common";
import ProductImage from "@/app/components/ProductImage";
import { IMAGE_PLACEHOLDER } from "@/app/lib/image";

// ============================================================================
// TYPES
// ============================================================================

export type OrderCartItem = {
  product: Product;
  quantity: number;
};

export type UseOrderReturn = {
  selectedProducts: OrderCartItem[];
  updateQuantity: (cartKey: string, newQuantity: number) => void;
  clearOrder: () => void;
  replaceCartItem: (
    cartKey: string,
    newProduct: Product,
    quantity: number
  ) => void;
  addToOrder: (product: Product) => void;
  replaceOrder: (data: {
    selectedProducts: OrderCartItem[];
    customerName: string;
    customerPhone: string;
    customerAddress: string;
  }) => void;
  isOrderPanelOpen: boolean;
  setIsOrderPanelOpen: (isOpen: boolean) => void;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  isSubmitting: boolean;
  setCustomerName: (name: string) => void;
  setCustomerPhone: (phone: string) => void;
  setCustomerAddress: (address: string) => void;
  submitOrder: (
    session: any,
    isEnglish: boolean,
    sendWhatsAppNotification: any,
    reviewData?: OrderReviewData
  ) => Promise<boolean>;
  countryMap: Record<string, { name: string; chineseName: string }>;
};

type CartContextValue = UseOrderReturn & {
  cartCount: number;
};

// ============================================================================
// UTILITIES
// ============================================================================

export const getCartKey = (product: Product) => {
  return `${product.id}-${product.Country ?? ""}-${product.weight ?? ""}`;
};

// ============================================================================
// CONTEXT
// ============================================================================

const CartContext = createContext<CartContextValue | null>(null);

// ============================================================================
// PROVIDER
// ============================================================================

export function CartProvider({ children }: { children: ReactNode }) {
  const [selectedProducts, setSelectedProducts] = useState<OrderCartItem[]>([]);
  const [isOrderPanelOpen, setIsOrderPanelOpen] = useState(false);
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");
  const [customerAddress, setCustomerAddress] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countryMap, setCountryMap] = useState<Record<string, { name: string; chineseName: string }>>({});

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("sandy_pos_draft_order");
      if (saved) {
        const data = JSON.parse(saved);
        setSelectedProducts(data.selectedProducts || []);
        setCustomerName(data.customerName);
        setCustomerPhone(data.customerPhone);
        setCustomerAddress(data.customerAddress);
      }
    } catch (error) {
      console.error("Failed to load cart from localStorage:", error);
    }
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      window.localStorage.setItem(
        "sandy_pos_draft_order",
        JSON.stringify({
          selectedProducts,
          customerName,
          customerPhone,
          customerAddress,
        })
      );
    } catch (error) {
      console.error("Failed to save cart to localStorage:", error);
    }
  }, [selectedProducts, customerName, customerPhone, customerAddress]);

  const addToOrder = useCallback((product: Product) => {
    setSelectedProducts((prev) => {
      const cartKey = getCartKey(product);
      const existing = prev.find((item) => getCartKey(item.product) === cartKey);

      if (existing) {
        return prev.map((item) =>
          getCartKey(item.product) === cartKey
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prev, { product, quantity: 1 }];
    });
  }, []);

  const updateQuantity = useCallback((cartKey: string, newQuantity: number) => {
    setSelectedProducts((prev) => {
      if (newQuantity <= 0) {
        return prev.filter((item) => getCartKey(item.product) !== cartKey);
      }

      return prev.map((item) =>
        getCartKey(item.product) === cartKey
          ? { ...item, quantity: newQuantity }
          : item
      );
    });
  }, []);

  const clearOrder = useCallback(() => {
    setSelectedProducts([]);
    setCustomerName("");
    setCustomerPhone("");
    setCustomerAddress("");
  }, []);

  const replaceCartItem = useCallback(
    (cartKey: string, newProduct: Product, quantity: number) => {
      setSelectedProducts((prev) => {
        return prev
          .filter((item) => getCartKey(item.product) !== cartKey)
          .concat([{ product: newProduct, quantity }]);
      });
    },
    []
  );

  const replaceOrder = useCallback(
    (data: {
      selectedProducts: OrderCartItem[];
      customerName: string;
      customerPhone: string;
      customerAddress: string;
    }) => {
      setSelectedProducts(data.selectedProducts);
      setCustomerName(data.customerName);
      setCustomerPhone(data.customerPhone);
      setCustomerAddress(data.customerAddress);
    },
    []
  );

  const submitOrder = useCallback(
    async (
      session: any,
      isEnglish: boolean,
      sendWhatsAppNotification: any,
      reviewData?: OrderReviewData
    ): Promise<boolean> => {
      setIsSubmitting(true);
      try {
        // Implementation would go here
        // This is a placeholder - the actual implementation would handle
        // creating the order in the database
        console.log("Submitting order:", {
          selectedProducts,
          customerName,
          customerPhone,
          customerAddress,
          reviewData,
          session,
          isEnglish,
        });
        return true;
      } catch (error) {
        console.error("Order submission failed:", error);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [selectedProducts, customerName, customerPhone, customerAddress]
  );

  const cartCount = useMemo(() => {
    return selectedProducts.reduce((sum, item) => sum + item.quantity, 0);
  }, [selectedProducts]);

  const value: CartContextValue = {
    selectedProducts,
    updateQuantity,
    clearOrder,
    replaceCartItem,
    addToOrder,
    replaceOrder,
    isOrderPanelOpen,
    setIsOrderPanelOpen,
    customerName,
    customerPhone,
    customerAddress,
    isSubmitting,
    setCustomerName,
    setCustomerPhone,
    setCustomerAddress,
    submitOrder,
    countryMap,
    cartCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// ============================================================================
// HOOKS
// ============================================================================

export function useOrder(): UseOrderReturn {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useOrder must be used within CartProvider");
  }

  const {
    selectedProducts,
    updateQuantity,
    clearOrder,
    replaceCartItem,
    addToOrder,
    replaceOrder,
    isOrderPanelOpen,
    setIsOrderPanelOpen,
    customerName,
    customerPhone,
    customerAddress,
    isSubmitting,
    setCustomerName,
    setCustomerPhone,
    setCustomerAddress,
    submitOrder,
    countryMap,
  } = context;

  return {
    selectedProducts,
    updateQuantity,
    clearOrder,
    replaceCartItem,
    addToOrder,
    replaceOrder,
    isOrderPanelOpen,
    setIsOrderPanelOpen,
    customerName,
    customerPhone,
    customerAddress,
    isSubmitting,
    setCustomerName,
    setCustomerPhone,
    setCustomerAddress,
    submitOrder,
    countryMap,
  };
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  return {
    cartCount: context.cartCount,
  };
}

// ============================================================================
// PRODUCT CARD COMPONENT
// ============================================================================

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
  countryMap: Record<string, { name: string; chineseName: string }>;
  reorderedProductIds?: number[];
  isLoggingIn?: boolean;
  /** Eager-load above-the-fold hero image (LCP). */
  priority?: boolean;
  /** Load early without full priority (covers more of the first viewport). */
  eager?: boolean;
  onOptionChange: (
    title: string,
    type: "variation" | "countryId" | "weight",
    value: string
  ) => void;
  onAddToOrder: (product: Product) => void;
  onUpdateQuantity: (cartKey: string, newQuantity: number) => void;
  onCustomerService: () => void;
  onOpenPhotoEditor: (product: Product) => void;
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
  reorderedProductIds = [],
  isLoggingIn = false,
  priority = false,
  eager = false,
  onOptionChange,
  onAddToOrder,
  onUpdateQuantity,
  onCustomerService,
  onOpenPhotoEditor,
  onOpenSignupModal,
}: ProductCardProps) => {
  const [selectedImage, setSelectedImage] = useState(0);

  const normalizedRole = String(userRole || "").toLowerCase();

  const canViewPrice =
    isSessionValid &&
    (normalizedRole === "admin" || normalizedRole === "user");

  const canOrder =
    isSessionValid &&
    (normalizedRole === "admin" || normalizedRole === "user");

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

  const cartKey = getCartKey(currentProduct);

  // Temporary fallback for pages that still build the quantity map
  // with the older id-country-weight key.
  const legacyCartKey = `${currentProduct.id}-${currentProduct.Country ?? ""}-${currentProduct.weight ?? ""}`;

  const quantity =
    currentQuantityByProductId[cartKey] ??
    currentQuantityByProductId[legacyCartKey] ??
    0;

  const displayName = isEnglish
    ? currentProduct.Product
    : currentProduct.Product_CH || currentProduct.Product;

  const productImages =
    currentProduct.product_images?.length
      ? currentProduct.product_images
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((img) => img.image_url)
          .filter(Boolean)
      : currentProduct.image_url
      ? [currentProduct.image_url]
      : ["/product-placeholder.svg"];

  const allVariations = Array.from(
    new Set(
      group.products
        .map((p) =>
          isEnglish ? p.Variation : p.Variation_CH || p.Variation
        )
        .filter(Boolean)
    )
  );

  const allCountries = Array.from(
    new Set(group.products.map((p) => p.Country).filter(Boolean))
  );

  const allWeights = Array.from(
    new Set(group.products.map((p) => p.weight).filter(Boolean))
  );

  console.log("ProductCard auth debug:", {
    isSessionValid,
    userRole,
  });

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white">
      {/* IMAGE */}
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        <ProductImage
          alt={displayName}
          className="object-cover"
          eager={eager}
          priority={priority}
          slot="productCard"
          src={productImages[selectedImage] || IMAGE_PLACEHOLDER}
        />
      </div>

      {/* THUMBNAILS */}
      <div className="h-20 p-2">
        {productImages.length > 1 && (
          <div className="flex gap-2 overflow-x-auto">
            {productImages.map((img, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setSelectedImage(index)}
                className={`relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${
                  selectedImage === index
                    ? "border-blue-500"
                    : "border-gray-200"
                }`}
              >
                <ProductImage
                  alt={`${displayName} ${index + 1}`}
                  className="object-cover"
                  slot="productCardThumb"
                  src={img || IMAGE_PLACEHOLDER}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CONTENT */}
      <div className="flex flex-1 flex-col p-3">
        {/* TITLE */}
        <h3 className="line-clamp-2 min-h-[3.5rem] text-base font-semibold leading-6 text-gray-900">
          {displayName}
        </h3>

        {/* PRICE */}
        {canViewPrice ? (
          <div className="mt-3">
<div className="mt-3 flex items-baseline gap-1">
  <span className="text-2xl font-bold tracking-tight text-gray-900">
    ${Number(currentProduct.price || 0).toFixed(2)}
  </span>

  <span className="text-sm font-semibold text-gray-500">
    /{currentProduct.uom || currentProduct.UOM || "kg"}
  </span>
</div>
          </div>
        ) : (
          <div className="mt-3 text-sm font-medium text-gray-500">
            {isEnglish
              ? "Login / approval required to view price"
              : "登录并通过审核后查看价格"}
          </div>
        )}

        {/* OPTIONS */}
        <div className="mt-4 space-y-3">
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
        <div className="mt-4 space-y-2 text-sm">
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

        {/* BUTTON */}
        <div className="mt-auto pt-4">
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
                onClick={() =>
                  onUpdateQuantity(cartKey, quantity - 1)
                }
                className="text-xl font-bold"
              >
                -
              </button>

              <span className="font-semibold">{quantity}</span>

              <button
                type="button"
                onClick={() =>
                  onUpdateQuantity(cartKey, quantity + 1)
                }
                className="text-xl font-bold"
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// DEFAULT EXPORT
// ============================================================================

export default CartProvider;
