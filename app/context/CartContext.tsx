"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "@/app/lib/supabaseClient";
import {
  OrderDetails,
  OrderReviewData,
  isAuthenticatedSession,
} from "@/app/types/common";
import { STORAGE_KEYS } from "@/app/constants/app-constants";
import type { Product } from "@/app/types/product";

export type OrderCartItem = {
  product: Product;
  quantity: number;
};

export type UseOrderReturn = {
  selectedProducts: OrderCartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  isSubmitting: boolean;
  isOrderPanelOpen: boolean;

  setIsOrderPanelOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;

  setCustomerName: (name: string) => void;
  setCustomerPhone: (phone: string) => void;
  setCustomerAddress: (address: string) => void;

  addToOrder: (product: Product) => void;

  updateQuantity: (
    cartKey: string,
    newQuantity: number
  ) => void;

  replaceCartItem: (
    oldCartKey: string,
    newProduct: Product,
    quantity: number
  ) => void;

  clearOrder: () => void;

  replaceOrder: (payload: {
    selectedProducts: OrderCartItem[];
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
  }) => void;

  submitOrder: (
    session: Session | null,
    isEnglish: boolean,
    sendWhatsAppNotification: (
      orderDetails: OrderDetails
    ) => void,
    reviewData?: OrderReviewData
  ) => Promise<boolean>;
};

type CartContextType = UseOrderReturn;

const OrderContext =
  createContext<CartContextType | undefined>(
    undefined
  );

const STORAGE_KEY =
  STORAGE_KEYS.PENDING_ORDER;

type StoredOrder = {
  selectedProducts: OrderCartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
};

const readStored = (): StoredOrder | null => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw =
      localStorage.getItem(STORAGE_KEY);

    return raw
      ? (JSON.parse(raw) as StoredOrder)
      : null;
  } catch {
    return null;
  }
};

const writeStored = (
  data: StoredOrder
) => {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(data)
  );
};

const clearStored = () => {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
};

export const getCartKey = (
  product: Product
) =>
  `${product.id}-${product.Country ?? ""}-${
    product.weight ?? ""
  }`;

export default function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {


  const [selectedProducts, setSelectedProducts] =
  useState<OrderCartItem[]>([]);

const [customerName, setCustomerName] = useState("");
const [customerPhone, setCustomerPhone] = useState("");
const [customerAddress, setCustomerAddress] = useState("");

const [hasHydrated, setHasHydrated] = useState(false);
  const [
    isSubmitting,
    setIsSubmitting,
  ] = useState(false);

  const [
    isOrderPanelOpen,
    setIsOrderPanelOpen,
  ] = useState(false);

  useEffect(() => {
    const stored = readStored();
  
    if (stored) {
      setSelectedProducts(stored.selectedProducts ?? []);
      setCustomerName(stored.customerName ?? "");
      setCustomerPhone(stored.customerPhone ?? "");
      setCustomerAddress(stored.customerAddress ?? "");
    }
  
    setHasHydrated(true);
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
  
    const timeout = window.setTimeout(() => {
      writeStored({
        selectedProducts,
        customerName,
        customerPhone,
        customerAddress,
      });
    }, 120);
  
    return () => window.clearTimeout(timeout);
  }, [
    hasHydrated,
    selectedProducts,
    customerName,
    customerPhone,
    customerAddress,
  ]);

  const addToOrder = useCallback(
    (product: Product) => {
      const cartKey =
        getCartKey(product);

      setSelectedProducts((prev) => {
        const existingProduct =
          prev.find(
            (item) =>
              getCartKey(
                item.product
              ) === cartKey
          );

        if (existingProduct) {
          return prev.map((item) =>
            getCartKey(
              item.product
            ) === cartKey
              ? {
                  ...item,
                  quantity:
                    item.quantity + 1,
                }
              : item
          );
        }

        return [
          ...prev,
          {
            product,
            quantity: 1,
          },
        ];
      });
    },
    []
  );

  const updateQuantity =
    useCallback(
      (
        cartKey: string,
        newQuantity: number
      ) => {
        if (newQuantity < 1) {
          setSelectedProducts(
            (prev) =>
              prev.filter(
                (item) =>
                  getCartKey(
                    item.product
                  ) !== cartKey
              )
          );

          return;
        }

        setSelectedProducts(
          (prev) =>
            prev.map((item) =>
              getCartKey(
                item.product
              ) === cartKey
                ? {
                    ...item,
                    quantity:
                      newQuantity,
                  }
                : item
            )
        );
      },
      []
    );

  const replaceCartItem =
    useCallback(
      (
        oldCartKey: string,
        newProduct: Product,
        quantity: number
      ) => {
        setSelectedProducts(
          (prev) => {
            const newCartKey =
              getCartKey(
                newProduct
              );

            const safeQuantity =
              Math.max(
                1,
                Number(quantity) || 1
              );

            /*
             * User selected the same product.
             * No replacement is needed.
             */
            if (
              oldCartKey ===
              newCartKey
            ) {
              return prev;
            }

            /*
             * Check whether the target product/origin
             * already exists in the cart.
             */
            const targetExists =
              prev.some(
                (item) =>
                  getCartKey(
                    item.product
                  ) ===
                  newCartKey
              );

            /*
             * If the target product already exists,
             * remove the old item and merge quantities.
             */
            if (targetExists) {
              return prev
                .filter(
                  (item) =>
                    getCartKey(
                      item.product
                    ) !==
                    oldCartKey
                )
                .map((item) =>
                  getCartKey(
                    item.product
                  ) ===
                  newCartKey
                    ? {
                        ...item,
                        quantity:
                          item.quantity +
                          safeQuantity,
                      }
                    : item
                );
            }

            /*
             * Otherwise replace the old product
             * in the same position.
             */
            return prev.map(
              (item) =>
                getCartKey(
                  item.product
                ) === oldCartKey
                  ? {
                      product:
                        newProduct,
                      quantity:
                        safeQuantity,
                    }
                  : item
            );
          }
        );
      },
      []
    );

  const clearOrder =
    useCallback(() => {
      setSelectedProducts([]);
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
      clearStored();
    }, []);

  const replaceOrder =
    useCallback(
      (payload: {
        selectedProducts: OrderCartItem[];
        customerName?: string;
        customerPhone?: string;
        customerAddress?: string;
      }) => {
        const nextProducts =
          payload.selectedProducts ||
          [];

        const nextCustomerName =
          payload.customerName || "";

        const nextCustomerPhone =
          payload.customerPhone || "";

        const nextCustomerAddress =
          payload.customerAddress ||
          "";

        setSelectedProducts(
          nextProducts
        );

        setCustomerName(
          nextCustomerName
        );

        setCustomerPhone(
          nextCustomerPhone
        );

        setCustomerAddress(
          nextCustomerAddress
        );

        writeStored({
          selectedProducts:
            nextProducts,
          customerName:
            nextCustomerName,
          customerPhone:
            nextCustomerPhone,
          customerAddress:
            nextCustomerAddress,
        });
      },
      []
    );

  const submitOrder =
    useCallback(
      async (
        session: Session | null,
        isEnglish: boolean,
        sendWhatsAppNotification: (
          orderDetails: OrderDetails
        ) => void,
        reviewData?: OrderReviewData
      ): Promise<boolean> => {
        if (
          !isAuthenticatedSession(
            session
          )
        ) {
          alert(
            isEnglish
              ? "Please log in to submit an order"
              : "请登录以提交订单"
          );

          return false;
        }

        if (
          selectedProducts.length ===
          0
        ) {
          alert(
            isEnglish
              ? "Please add at least one product to the order"
              : "请至少添加一个产品到订单"
          );

          return false;
        }

        if (
          !customerName ||
          !customerPhone ||
          !customerAddress
        ) {
          alert(
            isEnglish
              ? "Please provide customer name, Mobile number, and address"
              : "请提供客户姓名、电话号码和地址"
          );

          return false;
        }

        setIsSubmitting(true);

        try {
          const totalAmount =
            selectedProducts.reduce(
              (
                sum,
                item
              ) =>
                sum +
                Number(
                  item.product
                    .price || 0
                ) *
                  item.quantity,
              0
            );

          let uploadedFileUrls: string[] =
            [];

          if (
            reviewData?.uploadedFiles &&
            reviewData
              .uploadedFiles
              .length > 0
          ) {
            const uploadPromises =
              reviewData.uploadedFiles.map(
                async (
                  file
                ) => {
                  const fileExt =
                    file.name
                      .split(".")
                      .pop();

                  const fileName =
                    `${Date.now()}-${Math.random()
                      .toString(36)
                      .substring(
                        2
                      )}.${fileExt}`;

                  const filePath =
                    `orders/${session.user.id}/${fileName}`;

                  const {
                    error:
                      uploadError,
                  } =
                    await supabase.storage
                      .from(
                        "order-files"
                      )
                      .upload(
                        filePath,
                        file
                      );

                  if (
                    uploadError
                  ) {
                    console.error(
                      "Order file upload failed:",
                      uploadError
                    );

                    return null;
                  }

                  const {
                    data: {
                      publicUrl,
                    },
                  } =
                    supabase.storage
                      .from(
                        "order-files"
                      )
                      .getPublicUrl(
                        filePath
                      );

                  return publicUrl;
                }
              );

            const uploadResults =
              await Promise.all(
                uploadPromises
              );

            uploadedFileUrls =
              uploadResults.filter(
                (
                  url
                ): url is string =>
                  Boolean(url)
              );
          }

          const {
            data: order,
            error:
              orderError,
          } = await supabase
            .from("orders")
            .insert([
              {
                status:
                  "pending",
                total_amount:
                  totalAmount,
                user_id:
                  session.user.id,
                customer_name:
                  customerName,
                customer_phone:
                  customerPhone,
                customer_address:
                  customerAddress,
                remarks:
                  reviewData?.remarks ||
                  null,
                purchase_order:
                  reviewData
                    ?.purchaseOrder ||
                  null,
                uploaded_files:
                  uploadedFileUrls.length >
                  0
                    ? uploadedFileUrls
                    : null,
              },
            ])
            .select()
            .single();

          if (orderError) {
            throw orderError;
          }

          const orderItems = selectedProducts.map((item) => ({
            order_id: order.id,
            product_id: item.product.id,
          
            quantity: item.quantity,
            price: item.product.price,
            total_price: Number(item.product.price || 0) * item.quantity,
          
            product_name: isEnglish
              ? item.product.Product
              : item.product.Product_CH || item.product.Product,
          
            product_code: item.product["Item Code"] || "N/A",
          
            // NEW
            variation: item.product.Variation ?? null,
            variation_ch: item.product.Variation_CH ?? null,
          
            country: item.product.Country ?? null,
            country_ch: item.product.Country_CH ?? null,
          
            weight: item.product.weight ?? null,
          
            created_at: new Date().toISOString(),
          }));

          const {
            error:
              itemsError,
          } = await supabase
            .from("order_items")
            .insert(orderItems);

          if (itemsError) {
            throw itemsError;
          }

          sendWhatsAppNotification({
            orderId: order.id,
            customerName,
            totalAmount,
          
            items: selectedProducts.map((item) => ({
              productName: isEnglish
                ? item.product.Product
                : item.product.Product_CH ||
                  item.product.Product,
          
              variation: isEnglish
                ? item.product.Variation
                : item.product.Variation_CH ||
                  item.product.Variation,
          
              country: isEnglish
                ? item.product.Country
                : item.product.Country_CH ||
                  item.product.Country,
          
              weight: item.product.weight,
          
              quantity: item.quantity,
              price: Number(item.product.price || 0),
            })),
          });

          clearOrder();

          alert(
            isEnglish
              ? "Order submitted successfully!"
              : "订单提交成功！"
          );

          return true;
        } catch (error: any) {
          console.error("Error submitting order:", {
            message: error?.message,
            details: error?.details,
            hint: error?.hint,
            code: error?.code,
            fullError: error,
          });
        
          alert(
            isEnglish
              ? `Error submitting order: ${
                  error?.message || "Unknown database error"
                }`
              : `提交订单时出错：${
                  error?.message || "未知数据库错误"
                }`
          );
        
          return false;
        }finally {
          setIsSubmitting(
            false
          );
        }
      },
      [
        selectedProducts,
        customerName,
        customerPhone,
        customerAddress,
        clearOrder,
      ]
    );

  const value: CartContextType =
    useMemo(
      () => ({
        selectedProducts,
        customerName,
        customerPhone,
        customerAddress,
        isSubmitting,
        isOrderPanelOpen,
        setIsOrderPanelOpen,
        setCustomerName,
        setCustomerPhone,
        setCustomerAddress,
        addToOrder,
        updateQuantity,
        replaceCartItem,
        clearOrder,
        replaceOrder,
        submitOrder,
      }),
      [
        selectedProducts,
        customerName,
        customerPhone,
        customerAddress,
        isSubmitting,
        isOrderPanelOpen,
        addToOrder,
        updateQuantity,
        replaceCartItem,
        clearOrder,
        replaceOrder,
        submitOrder,
      ]
    );

  return (
    <OrderContext.Provider
      value={value}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrder(): UseOrderReturn {
  const context =
    useContext(OrderContext);

  if (!context) {
    throw new Error(
      "useOrder must be used within a CartProvider"
    );
  }

  return context;
}

type CartNavContext = {
  cartCount: number;
  isOrderPanelOpen: boolean;

  setIsOrderPanelOpen: React.Dispatch<
    React.SetStateAction<boolean>
  >;
};

export function useCart(): CartNavContext {
  const ctx =
    useContext(OrderContext);

  if (!ctx) {
    throw new Error(
      "useCart must be used within a CartProvider"
    );
  }

  const cartCount = useMemo(
    () =>
      ctx.selectedProducts.reduce(
        (
          sum,
          item
        ) =>
          sum +
          item.quantity,
        0
      ),
    [ctx.selectedProducts]
  );

  return {
    cartCount,
    isOrderPanelOpen:
      ctx.isOrderPanelOpen,
    setIsOrderPanelOpen:
      ctx.setIsOrderPanelOpen,
  };
}