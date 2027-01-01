"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";
import { Button, Card } from "@looksbay/ui";

function CancelInner() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-md p-8 text-center shadow-card space-y-5">
        <div className="mx-auto grid size-14 place-items-center rounded-full bg-red-50 text-red-600">
          <XCircle size={28} />
        </div>
        <h1 className="text-2xl font-black text-[#1d1d1f]">Checkout Cancelled</h1>
        <p className="text-sm text-[#59595e]">
          No payment was charged{orderId ? ` for order ${orderId}` : ""}. You can return to the template marketplace anytime.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/templates">
            <Button size="lg">Browse Templates</Button>
          </Link>
          <Link href="/dashboard/orders">
            <Button variant="outline" size="lg">
              My Orders
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function CheckoutCancelPage() {
  return (
    <Suspense fallback={<div className="min-h-[75vh] bg-[#f5f5f7]" />}>
      <CancelInner />
    </Suspense>
  );
}
