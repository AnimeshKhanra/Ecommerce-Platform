
"use client";

import { useEffect, useState, useCallback } from "react";
import { ClipboardList } from "lucide-react";
import toast from "react-hot-toast";

import api from "@/lib/axios";
import type { Order } from "@/types/order.types";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

import AdminOrderTable from "@/components/orders/AdminOrderTable";
import EmptyState from "@/components/common/EmptyState";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Refresh orders after an order update
  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get<{ data: Order[] }>(
        "/admin/orders"
      );

      setOrders(res.data.data);
      setError(null);
    } catch (error) {
      console.error("Failed to refresh orders:", error);
      toast.error("Failed to refresh orders");
    }
  }, []);

  // Initial order fetching
  useEffect(() => {
    const controller = new AbortController();

    const loadOrders = async () => {
      try {
        const res = await api.get<{ data: Order[] }>(
          "/admin/orders",
          {
            signal: controller.signal,
          }
        );

        if (!controller.signal.aborted) {
          setOrders(res.data.data);
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        console.error("Failed to load orders:", error);

        setError("Failed to load customer orders.");
        toast.error("Failed to load orders");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void loadOrders();

    return () => {
      controller.abort();
    };
  }, []);

  // Loading skeleton
  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <Skeleton className="mb-6 h-8 w-56" />

        <Card>
          <CardHeader>
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>

          <CardContent className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-5 text-red-600"
        >
          {error}
        </div>
      </div>
    );
  }

  // No orders yet
  if (!orders.length) {
    return (
      <EmptyState
        title="No Orders"
        description="No customer orders found."
      />
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <ClipboardList className="size-5 text-primary" />
            </div>

            <div>
              <CardTitle className="text-2xl">
                Order Management
              </CardTitle>

              <CardDescription>
                View and manage customer orders
              </CardDescription>
            </div>

            <Badge variant="secondary" className="ml-1">
              {orders.length}
            </Badge>
          </div>
        </CardHeader>

        <Separator />

        <CardContent className="pt-6">
          <AdminOrderTable
            orders={orders}
            refreshOrders={fetchOrders}
          />
        </CardContent>
      </Card>
    </div>
  );
}
