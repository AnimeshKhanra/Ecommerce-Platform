"use client";

import { useEffect, useState } from "react";

import type { Product } from "@/types/product.types";
import { getRelatedProducts } from "@/services/product.service";

import ProductGrid from "./ProductGrid";

interface RelatedProductsProps {
  categoryId: string;
  currentProductId: string;
}

export default function RelatedProducts({
  categoryId,
  currentProductId,
}: RelatedProductsProps) {
  return (
    <RelatedProductsContent
      key={JSON.stringify([
        categoryId,
        currentProductId,
      ])}
      categoryId={categoryId}
      currentProductId={currentProductId}
    />
  );
}

function RelatedProductsContent({
  categoryId,
  currentProductId,
}: RelatedProductsProps) {
  const [products, setProducts] =
    useState<Product[]>([]);

  // Fetch related products
  useEffect(() => {
    let isActive = true;

    const fetchRelatedProducts = async () => {
      try {
        const data = await getRelatedProducts(
          categoryId,
          5
        );

        if (!isActive) return;

        const filtered = data.filter(
          (product: Product) =>
            product.id !== currentProductId
        );

        setProducts(filtered.slice(0, 4));
      } catch (error) {
        if (!isActive) return;

        console.error(
          "Failed to fetch related products:",
          error
        );
      }
    };

    void fetchRelatedProducts();

    return () => {
      isActive = false;
    };
  }, [categoryId, currentProductId]);

  // Hide section when no related products exist
  if (!products.length) {
    return null;
  }

  return (
    <section className="mt-16">
      <h2 className="text-3xl font-bold mb-8">
        Related Products
      </h2>

      <ProductGrid
        products={products}
        isLoading={false}
      />
    </section>
  );
}
