
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";

import api from "@/lib/axios";

import type { Order } from "@/types/order.types";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

import OrderCard from "@/components/orders/OrderCard";
import EmptyState from "@/components/common/EmptyState";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuthStore } from "@/store/auth.store";

export default function OrdersPage() {
  return (
    <ProtectedRoute>
      <OrdersContent />
    </ProtectedRoute>
  );
}

function OrdersContent() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] =
    useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    const fetchOrders = async () => {
      try {
        const res = await api.get<{
          data: Order[];
        }>("/orders", {
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setOrders(res.data.data);
        }
      } catch (error: unknown) {
        if (
          controller.signal.aborted ||
          axios.isCancel(error)
        ) {
          return;
        }

        // Invalid or expired authentication
        if (
          axios.isAxiosError(error) &&
          error.response?.status === 401
        ) {
          useAuthStore.getState().clearSession();
          router.replace("/login?redirect=/orders");
          return;
        }

        setError(
          "Failed to load your order history."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchOrders();

    return () => {
      controller.abort();
    };
  }, [router]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 md:px-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-lg" />

          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>

        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-32 w-full"
            />
          ))}
        </div>
      </div>
    );
  }

  // Request failure
  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-600"
        >
          {error}
        </div>
      </div>
    );
  }

  // No orders
  if (!orders.length) {
    return (
      <EmptyState
        title="No Orders Yet"
        description="You haven't placed any orders."
        buttonText="Shop Now"
        buttonLink="/products"
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      {/* Header */}
      <div className="mb-8 flex items-center gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              Order History
            </h1>

            <Badge variant="secondary">
              {orders.length}{" "}
              {orders.length === 1
                ? "order"
                : "orders"}
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground">
            Track and review your past purchases
          </p>
        </div>
      </div>

      {/* Orders */}
      <div className="space-y-4">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
          />
        ))}
      </div>
    </div>
  );
}
