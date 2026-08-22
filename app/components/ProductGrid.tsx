import React, { memo, useMemo } from "react";
import type { Product, ProductGroup } from "@/app/types/product";
import { ProductCard } from "./ProductCard";

interface ProductGridProps {
  productGroups: ProductGroup[];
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
  selectedProducts: { product: Product; quantity: number }[];
  countryMap: { [key: string]: { name: string; chineseName: string } };
  isLoggingIn: boolean;
  reorderedProductIds?: number[];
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

const getCartKey = (product: Product) => {
  return `${product.id}-${product.Country ?? ""}-${product.weight ?? ""}`;
};

export const ProductGrid = memo<ProductGridProps>(
  ({
    productGroups,
    isEnglish,
    isSessionValid,
    userRole,
    selectedOptions,
    selectedProducts,
    countryMap,
    isLoggingIn,
    reorderedProductIds = [],
    onOptionChange,
    onAddToOrder,
    onUpdateQuantity,
    onCustomerService,
    onOpenPhotoEditor,
    onOpenSignupModal,
  }) => {
    const quantityByProductKey = useMemo(() => {
      const result: Record<string, number> = {};

      selectedProducts.forEach(({ product, quantity }) => {
        const cartKey = getCartKey(product);
        result[cartKey] = quantity;
      });

      return result;
    }, [selectedProducts]);

    const categoryDisplayGroups = useMemo(() => {
      const grouped: { categoryId: string; category: string; groups: ProductGroup[] }[] = [];
      const indexById = new Map<string, number>();

      productGroups.forEach((group) => {
        const categoryId = group.categoryId || group.category;
        const category = isEnglish
          ? group.category
          : group.category_ch || group.category;
        const existing = indexById.get(categoryId);

        if (existing === undefined) {
          indexById.set(categoryId, grouped.length);
          grouped.push({ categoryId, category, groups: [group] });
          return;
        }

        grouped[existing].groups.push(group);
      });

      return grouped;
    }, [productGroups, isEnglish]);

    const sections = useMemo(() => {
      let cardIndex = 0;
      return categoryDisplayGroups.map(({ categoryId, category, groups }) => ({
        categoryId,
        category,
        cards: groups.map((group) => {
          const index = cardIndex++;
          return {
            group,
            // Only a couple true priority fetches; eager covers the rest of the first viewport rows.
            priority: index < 2,
            eager: index < 12,
          };
        }),
      }));
    }, [categoryDisplayGroups]);

    return (
      <div className="space-y-8">
        {sections.map(({ categoryId, category, cards }) => (
          <section
            key={categoryId || category}
            className="scroll-mt-16 space-y-4 md:scroll-mt-28"
            id={categoryId ? `category-section-${categoryId}` : undefined}
          >
            <div className="border-b border-gray-200 pb-2">
              <h2 className="text-xl font-bold text-gray-800 sm:text-2xl">
                {category}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {cards.map(({ group, priority, eager }) => (
                <ProductCard
                  key={group.groupKey}
                  countryMap={countryMap}
                  currentQuantityByProductId={quantityByProductKey}
                  eager={eager}
                  group={group}
                  isEnglish={isEnglish}
                  isLoggingIn={isLoggingIn}
                  isSessionValid={isSessionValid}
                  priority={priority}
                  reorderedProductIds={reorderedProductIds}
                  selectedOptions={selectedOptions}
                  userRole={userRole}
                  onAddToOrder={onAddToOrder}
                  onCustomerService={onCustomerService}
                  onOpenPhotoEditor={onOpenPhotoEditor}
                  onOpenSignupModal={onOpenSignupModal}
                  onOptionChange={onOptionChange}
                  onUpdateQuantity={onUpdateQuantity}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    );
  }
);

ProductGrid.displayName = "ProductGrid";