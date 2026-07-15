"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import {
  IMAGE_PLACEHOLDER,
  resolveImageSrc,
} from "@/app/lib/image";

interface ProductImageRow {
  id: number;
  product_id: number;
  image_url: string;
  public_id?: string | null;
  sort_order: number;
  is_cover: boolean;
}

interface Country {
  id: number;
  country: string;
  chineseName?: string | null;
  is_active?: boolean;
}

interface Product {
  id: number;
  title: string;
  price: number;
  heroImage?: string;
  imagesUrl: string;
  maxQuantity: number;
  category: number;
  Variation?: string;
  Variation_CH?: string;
  Country?: number | string;
  Country_CH?: string;
  weight?: string;
  UOM?: string;
  image_url?: string;
  public_id?: string | null;
  product_images?: ProductImageRow[];
}

interface ProductGroup {
  title: string;
  products: Product[];
}

interface SelectedOption {
  variation: string;
  origin: string;
}

export default function ProductsPage({
  params,
}: {
  params: { categoryId: string };
}) {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);

  const [quantities, setQuantities] = useState<
    Record<number, number>
  >({});

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOptions, setSelectedOptions] = useState<
    Record<string, SelectedOption>
  >({});

  const [globalVariation, setGlobalVariation] =
    useState<string>("All");

  const [globalOrigin, setGlobalOrigin] =
    useState<string>("All");

  const [selectedGalleryImage, setSelectedGalleryImage] =
    useState<Record<string, string>>({});

  const fetchProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        localStorage.setItem(
          "intendedCategory",
          params.categoryId
        );

        router.push("/login");
        return;
      }

      const [
        productsResult,
        countriesResult,
      ] = await Promise.all([
        supabase
          .from("products")
          .select(
            `
            *,
            product_images (
              id,
              product_id,
              image_url,
              public_id,
              sort_order,
              is_cover
            )
          `
          )
          .eq("category", params.categoryId),

          supabase
          .from("countries")
          .select("id, country, chineseName, is_active")
          .eq("is_active", true)
          .order("country")
      ]);

      if (productsResult.error) {
        throw productsResult.error;
      }

      if (countriesResult.error) {
        throw countriesResult.error;
      }

      const normalizedProducts: Product[] = (
        productsResult.data || []
      ).map((product: Product) => ({
        ...product,

        product_images: [
          ...(product.product_images || []),
        ].sort(
          (
            a: ProductImageRow,
            b: ProductImageRow
          ) => {
            if (a.is_cover !== b.is_cover) {
              return a.is_cover ? -1 : 1;
            }

            return (
              (a.sort_order ?? 0) -
              (b.sort_order ?? 0)
            );
          }
        ),
      }));

      setProducts(normalizedProducts);
      setCountries(countriesResult.data || []);

      const initialQuantities =
        normalizedProducts.reduce<Record<number, number>>(
          (acc, product) => {
            acc[product.id] = 0;
            return acc;
          },
          {}
        );

      setQuantities(initialQuantities);
    } catch (error) {
      console.error(
        "Error fetching products:",
        error
      );

      setError("Failed to load products");
    } finally {
      setIsLoading(false);
    }
  }, [params.categoryId, router]);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event: string) => {
        if (event === "SIGNED_OUT") {
          router.push("/");
        }
      }
    );

    fetchProducts();

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchProducts, router]);

  const getCountryName = useCallback(
    (countryId?: string | number | null): string => {
      if (
        countryId === undefined ||
        countryId === null ||
        countryId === ""
      ) {
        return "";
      }
  
      const matchedCountry = countries.find(
        (item) => String(item.id) === String(countryId)
      );
  
      return matchedCountry?.country || String(countryId);
    },
    [countries]
  );

  const productGroups: ProductGroup[] =
    useMemo(() => {
      const groups: Record<
        string,
        Product[]
      > = {};

      products.forEach((product) => {
        if (!groups[product.title]) {
          groups[product.title] = [];
        }

        groups[product.title].push(product);
      });

      return Object.entries(groups).map(
        ([title, groupedProducts]) => ({
          title,
          products: groupedProducts,
        })
      );
    }, [products]);

  const allVariations = useMemo(() => {
    const variationSet = new Set<string>();

    products.forEach((product) => {
      if (product.Variation) {
        variationSet.add(product.Variation);
      }
    });

    return [
      "All",
      ...Array.from(variationSet),
    ];
  }, [products]);

  const allOrigins = useMemo(() => {
    const originSet = new Set<string>();

    products.forEach((product) => {
      if (
        product.Country !==
          undefined &&
        product.Country !==
          null &&
        product.Country !== ""
      ) {
        originSet.add(
          String(product.Country)
        );
      }
    });

    return [
      "All",
      ...Array.from(originSet),
    ];
  }, [products]);

  const filteredProductGroups: ProductGroup[] =
    useMemo(() => {
      return productGroups
        .map((group) => {
          const filteredProducts =
            group.products.filter(
              (product) => {
                const matchVariation =
                  globalVariation === "All" ||
                  product.Variation ===
                    globalVariation;

                const matchOrigin =
                  globalOrigin === "All" ||
                  String(
                    product.Country
                  ) === globalOrigin;

                return (
                  matchVariation &&
                  matchOrigin
                );
              }
            );

          return {
            ...group,
            products: filteredProducts,
          };
        })
        .filter(
          (group) =>
            group.products.length > 0
        );
    }, [
      productGroups,
      globalVariation,
      globalOrigin,
    ]);

  const getVariations = (
    group: ProductGroup
  ): string[] => {
    return [
      ...new Set(
        group.products
          .filter(
            (product) =>
              globalOrigin === "All" ||
              String(
                product.Country
              ) === globalOrigin
          )
          .map(
            (product) =>
              product.Variation
          )
          .filter(
            (variation): variation is string =>
              Boolean(variation)
          )
      ),
    ];
  };

  const getOrigins = (
    group: ProductGroup
  ): string[] => {
    return [
      ...new Set(
        group.products
          .filter(
            (product) =>
              globalVariation === "All" ||
              product.Variation ===
                globalVariation
          )
          .map((product) =>
            product.Country !==
              undefined &&
            product.Country !==
              null
              ? String(
                  product.Country
                )
              : ""
          )
          .filter(Boolean)
      ),
    ];
  };

  const getSelectedProduct = (
    group: ProductGroup
  ): Product => {
    const selected =
      selectedOptions[group.title];

    return (
      group.products.find(
        (product) => {
          const variationMatch =
            !selected?.variation ||
            product.Variation ===
              selected.variation;

          const originMatch =
            !selected?.origin ||
            String(
              product.Country
            ) === selected.origin;

          return (
            variationMatch &&
            originMatch
          );
        }
      ) || group.products[0]
    );
  };

  const handleOptionChange = (
    title: string,
    type: "variation" | "origin",
    value: string
  ) => {
    setSelectedOptions((previous) => ({
      ...previous,

      [title]: {
        variation:
          previous[title]?.variation ||
          "",
        origin:
          previous[title]?.origin || "",

        [type]: value,
      },
    }));

    setSelectedGalleryImage(
      (previous) => {
        const updated = {
          ...previous,
        };

        delete updated[title];
        return updated;
      }
    );
  };

  const handleQuantityChange = (
    productId: number,
    newQuantity: number,
    maxQuantity: number
  ) => {
    const validQuantity = Math.max(
      0,
      Math.min(
        newQuantity,
        maxQuantity
      )
    );

    setQuantities((previous) => ({
      ...previous,
      [productId]: validQuantity,
    }));
  };

  const getGalleryImages = (
    product: Product
  ): string[] => {
    const imageList = (
      product.product_images || []
    )
      .map((image) => image.image_url)
      .filter(Boolean);

    if (imageList.length > 0) {
      return imageList;
    }

    if (product.image_url) {
      return [product.image_url];
    }

    if (product.heroImage) {
      return [product.heroImage];
    }

    return [];
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center text-red-500">
        {error}
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold">
          Products
        </h1>

        <button
          className="text-blue-500 hover:text-blue-700"
          type="button"
          onClick={() =>
            router.push("/")
          }
        >
          ← Back to Categories
        </button>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div>
          <label className="mr-2 font-medium">
            Variation:
          </label>

          <select
            className="rounded border px-2 py-1"
            value={globalVariation}
            onChange={(event) =>
              setGlobalVariation(
                event.target.value
              )
            }
          >
            {allVariations.map(
              (variation) => (
                <option
                  key={variation}
                  value={variation}
                >
                  {variation}
                </option>
              )
            )}
          </select>
        </div>

        <div>
          <label className="mr-2 font-medium">
            Origin:
          </label>

          <select
            className="rounded border px-2 py-1"
            value={globalOrigin}
            onChange={(event) =>
              setGlobalOrigin(
                event.target.value
              )
            }
          >
            {allOrigins.map((origin) => (
              <option
                key={origin}
                value={origin}
              >
                {origin === "All"
                  ? "All"
                  : getCountryName(origin)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredProductGroups.map(
          (group) => {
            const variations =
              getVariations(group);

            const origins =
              getOrigins(group);

            const selectedProduct =
              getSelectedProduct(group);

            const galleryImages =
              getGalleryImages(
                selectedProduct
              );

            const activeImage =
              selectedGalleryImage[
                group.title
              ] ||
              galleryImages[0] ||
              "";

            const currentQuantity =
              quantities[
                selectedProduct.id
              ] ?? 0;

            return (
              <div
                key={group.title}
                className="rounded-lg bg-white p-4 shadow-md"
              >
                <h3 className="text-lg font-semibold">
                  {group.title}
                </h3>

                {activeImage && (
                  <div className="my-2">
                    <img
                      alt={
                        selectedProduct.title
                      }
                      className="h-48 w-full rounded object-cover"
                      src={resolveImageSrc(
                        activeImage,
                        selectedProduct.public_id
                      )}
                      onError={(event) => {
                        event.currentTarget.src =
                          IMAGE_PLACEHOLDER;
                      }}
                    />
                  </div>
                )}

                {galleryImages.length >
                  1 && (
                  <div className="mb-3 flex gap-2 overflow-x-auto">
                    {galleryImages
                      .slice(0, 5)
                      .map(
                        (
                          image,
                          index
                        ) => (
                          <button
                            key={`${image}-${index}`}
                            className={`shrink-0 overflow-hidden rounded border-2 ${
                              activeImage ===
                              image
                                ? "border-blue-500"
                                : "border-gray-200"
                            }`}
                            type="button"
                            onClick={() =>
                              setSelectedGalleryImage(
                                (
                                  previous
                                ) => ({
                                  ...previous,
                                  [group.title]:
                                    image,
                                })
                              )
                            }
                          >
                            <img
                              alt={`${selectedProduct.title} ${
                                index + 1
                              }`}
                              className="h-14 w-14 object-cover"
                              src={resolveImageSrc(
                                image,
                                selectedProduct.public_id
                              )}
                              onError={(
                                event
                              ) => {
                                event.currentTarget.src =
                                  IMAGE_PLACEHOLDER;
                              }}
                            />
                          </button>
                        )
                      )}

                    {galleryImages.length >
                      5 && (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border bg-gray-50 text-xs text-gray-500">
                        +
                        {galleryImages.length -
                          5}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="mb-2 flex gap-2">
                    <div>
                      <label className="mr-1 text-sm">
                        Variation:
                      </label>

                      <select
                        className="rounded border px-2 py-1 text-sm"
                        value={
                          selectedOptions[
                            group.title
                          ]?.variation ||
                          variations[0] ||
                          "Default"
                        }
                        onChange={(
                          event
                        ) =>
                          handleOptionChange(
                            group.title,
                            "variation",
                            event.target
                              .value
                          )
                        }
                      >
                        {variations.length >
                        0 ? (
                          variations.map(
                            (
                              variation
                            ) => (
                              <option
                                key={
                                  variation
                                }
                                value={
                                  variation
                                }
                              >
                                {
                                  variation
                                }
                              </option>
                            )
                          )
                        ) : (
                          <option value="Default">
                            Default
                          </option>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="mr-1 text-sm">
                        Origin:
                      </label>

                      <select
                        className="rounded border px-2 py-1 text-sm"
                        value={
                          selectedOptions[
                            group.title
                          ]?.origin ||
                          origins[0] ||
                          "Default"
                        }
                        onChange={(
                          event
                        ) =>
                          handleOptionChange(
                            group.title,
                            "origin",
                            event.target
                              .value
                          )
                        }
                      >
                        {origins.length >
                        0 ? (
                          origins.map(
                            (origin) => (
                              <option
                                key={origin}
                                value={origin}
                              >
                                {getCountryName(
                                  origin
                                )}
                              </option>
                            )
                          )
                        ) : (
                          <option value="Default">
                            Default
                          </option>
                        )}
                      </select>
                    </div>
                  </div>

                  <div className="text-right font-semibold">
                    S$
                    {selectedProduct.price.toFixed(
                      2
                    )}
                    /kg
                  </div>

                  <div className="flex justify-between">
                    <span>
                      Availability:
                    </span>

                    <span>
                      {selectedProduct.maxQuantity >
                      0
                        ? "Yes"
                        : "No"}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>
                      Lead Time:
                    </span>

                    <span>
                      13 Days
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Origin:</span>

                    <span>
                      {getCountryName(
                        selectedProduct.Country
                      )}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>MOQ:</span>

                    <span>
                      9 kg/bag
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span>
                      Quantity:
                    </span>

                    <div className="flex items-center space-x-2">
                      <button
                        className="rounded bg-gray-100 px-2 py-0.5"
                        type="button"
                        onClick={() =>
                          handleQuantityChange(
                            selectedProduct.id,
                            currentQuantity -
                              1,
                            selectedProduct.maxQuantity
                          )
                        }
                      >
                        -
                      </button>

                      <span className="w-8 text-center">
                        {currentQuantity}
                      </span>

                      <button
                        className="rounded bg-gray-100 px-2 py-0.5"
                        type="button"
                        onClick={() =>
                          handleQuantityChange(
                            selectedProduct.id,
                            currentQuantity +
                              1,
                            selectedProduct.maxQuantity
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between">
                    <span>
                      Sub-Total:
                    </span>

                    <span>
                      {(
                        selectedProduct.price *
                        currentQuantity
                      ).toFixed(2)}
                    </span>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      className="flex-1 rounded bg-green-500 px-3 py-1 text-sm text-white"
                      type="button"
                    >
                      Make Offer
                    </button>

                    <button
                      className="flex-1 rounded bg-blue-500 px-3 py-1 text-sm text-white"
                      type="button"
                    >
                      Add to Cart
                    </button>
                  </div>

                  <button
                    className="flex w-full items-center justify-center space-x-2 rounded bg-green-600 px-3 py-1 text-sm text-white"
                    type="button"
                  >
                    <span>
                      Customer Service
                    </span>
                  </button>

                  <div className="mt-2">
                    <h4 className="font-semibold">
                      Description
                    </h4>

                    <p className="text-sm">
                      It is a long
                      established fact that a
                      reader will be
                      distracted by the
                      readable content of a
                      page when looking at
                      its layout.
                    </p>
                  </div>
                </div>
              </div>
            );
          }
        )}
      </div>
    </div>
  );
}