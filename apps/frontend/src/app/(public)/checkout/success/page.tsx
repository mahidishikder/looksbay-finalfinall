"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, FileText } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Button, Card, Skeleton } from "@looksbay/ui";
import { apiClient } from "@/lib/api-client";

interface OrderStatusPayload {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  template: { title: string; slug: string; deliveryType: "DOWNLOAD" | "TRANSFER" };
  license: { id: string; key: string } | null;
}

function SuccessInner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const [order, setOrder] = useState<OrderStatusPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const res = await apiClient<OrderStatusPayload>(
          `/api/v1/me/orders/${encodeURIComponent(orderId)}`
        );
        if (!active) return;
        setOrder(res);
        if (res.status === "PENDING") {
          timer = window.setTimeout(poll, 1500);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not check order status");
      }
    };

    poll();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [orderId]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-lg p-8 text-center shadow-card space-y-5">
        {!orderId ? (
          <p className="text-sm text-[#59595e]">Missing order identifier.</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : !order ? (
          <Skeleton className="h-44 w-full" />
        ) : order.status === "PAID" ? (
          <>
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={30} />
            </div>
            <h1 className="text-2xl font-black text-[#1d1d1f]">Order Confirmed!</h1>
            <p className="text-sm text-[#59595e]">
              Order <strong>{order.number}</strong> for{" "}
              <strong>{order.template.title}</strong> ({formatCents(order.totalCents)}) is paid.
            </p>
            {order.license ? (
              <div className="rounded-xl bg-[#f5f5f7] p-4 text-xs">
                <p className="text-[#59595e]">License Key</p>
                <p className="mt-1 font-mono text-sm font-bold text-[#1d1d1f]">
                  {order.license.key}
                </p>
              </div>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link href="/dashboard/purchases">
                <Button size="lg">
                  {order.template.deliveryType === "DOWNLOAD"
                    ? "Download Template"
                    : "Submit Transfer Email"}
                </Button>
              </Link>
              <Link href={`/dashboard/orders/${order.id}`}>
                <Button variant="outline" size="lg">
                  <FileText size={15} />
                  View Order &amp; Invoice
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-amber-600">
              <Clock size={28} />
            </div>
            <h1 className="text-2xl font-black text-[#1d1d1f]">
              {order.status === "PENDING" ? "Confirming Payment..." : `Order ${order.status}`}
            </h1>
            <p className="text-sm text-[#59595e]">
              {order.status === "PENDING"
                ? "Waiting for payment confirmation webhook from the provider. This page updates automatically."
                : "This order was not completed."}
            </p>
            <Link href="/dashboard/orders">
              <Button variant="outline">View My Orders</Button>
            </Link>
          </>
        )}
      </Card>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-[#f5f5f7]" />}>
      <SuccessInner />
    </Suspense>
  );
}
