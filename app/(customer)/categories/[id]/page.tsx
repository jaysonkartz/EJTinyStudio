"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/lib/supabaseClient";
import ProductImage from "@/app/components/ProductImage";

interface Product {
  id: number;
  title: string;
  price: number;
  imageUrl: string;
  public_id?: string | null;
}

interface Category {
  id: number;
  name: string;
  imageUrl: string;
  public_id?: string | null;
}

export default function CategoryPage({ params }: { params: { id: string } }) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const { data: categoryData, error: categoryError } = await supabase
          .from("categories")
          .select("*")
          .eq("id", params.id)
          .single();

        if (categoryError) throw categoryError;
        setCategory(categoryData);

        const { data: productsData, error: productsError } = await supabase
          .from("products")
          .select("*")
          .eq("category_id", params.id);

        if (productsError) throw productsError;
        setProducts(productsData || []);
      } catch (e) {
        setError(e instanceof Error ? e.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    }

    fetchData();
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-red-500">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      {category && (
        <div className="mb-8">
          <button
            className="mb-4 text-blue-500 hover:text-blue-700"
            onClick={() => router.back()}
          >
            ← Back to Categories
          </button>
          <div className="relative mb-4 h-[200px] w-[100px] overflow-hidden rounded-lg">
            <ProductImage
              alt={category.name}
              className="object-cover"
              publicId={category.public_id}
              slot="galleryHero"
              src={category.imageUrl}
            />
          </div>
          <h1 className="text-3xl font-bold mb-4">{category.name}</h1>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <div
            key={product.id}
            className="border rounded-lg overflow-hidden shadow-md"
          >
            <div className="relative h-[150px] w-full">
              <ProductImage
                alt={product.title}
                className="object-cover"
                publicId={product.public_id}
                slot="galleryHero"
                src={product.imageUrl}
              />
            </div>
            <div className="p-4">
              <h2 className="font-bold">{product.title}</h2>
              <p className="text-gray-600">${product.price}</p>
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-8">
          <p className="text-gray-500">No products found in this category</p>
        </div>
      )}
    </div>
  );
}
