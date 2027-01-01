"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { formatCents } from "@looksbay/shared";
import { Alert, Button, Card, Skeleton, toast } from "@looksbay/ui";
import { apiClient, ApiError } from "@/lib/api-client";

interface OrderPreview {
  id: string;
  number: string;
  status: string;
  totalCents: number;
  template: { title: string };
}

export default function MockCheckoutPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const router = useRouter();
  const [order, setOrder] = useState<OrderPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiClient<OrderPreview>(`/api/v1/me/orders/${encodeURIComponent(orderId)}`)
      .then((res) => setOrder(res))
      .catch((err) => setError(err instanceof ApiError ? err.message : "Order not found"))
      .finally(() => setLoading(false));
  }, [orderId]);

  const simulateOutcome = async (outcome: "succeeded" | "failed" | "expired") => {
    setProcessing(true);
    try {
      const res = await apiClient<{ redirectUrl: string }>(
        "/api/v1/mock-checkout/complete",
        {
          method: "POST",
          body: JSON.stringify({ orderId, outcome }),
        }
      );
      toast.success(`Simulated ${outcome} webhook`);
      router.push(res.redirectUrl);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Failed to simulate payment");
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-[#f5f5f7] px-4 py-14">
      <Card className="w-full max-w-md p-8 shadow-card space-y-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#0077ed]">
          <ShieldCheck size={16} />
          Development Mock Payment Gateway
        </div>

        {loading ? (
          <Skeleton className="h-36 w-full" />
        ) : error || !order ? (
          <Alert variant="destructive">{error || "Order not found"}</Alert>
        ) : (
          <>
            <div>
              <h1 className="text-2xl font-black text-[#1d1d1f]">{order.template.title}</h1>
              <p className="mt-1 text-xs text-[#59595e]">Order {order.number}</p>
            </div>

            <div className="rounded-xl bg-[#f5f5f7] p-4 flex items-center justify-between">
              <span className="text-sm text-[#59595e]">Amount Due</span>
              <span className="text-2xl font-black text-[#1d1d1f]">
                {formatCents(order.totalCents)}
              </span>
            </div>

            <p className="text-xs text-[#59595e]">
              Trigger a signed webhook event against{" "}
              <code className="rounded bg-black/5 px-1">/api/v1/webhooks/mock</code> to test order fulfillment.
            </p>

            <div className="space-y-2.5">
              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={processing}
                onClick={() => simulateOutcome("succeeded")}
              >
                {processing ? "Processing..." : "Simulate Successful Payment"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={processing}
                onClick={() => simulateOutcome("failed")}
              >
                Simulate Payment Failed
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full text-red-600"
                disabled={processing}
                onClick={() => simulateOutcome("expired")}
              >
                Simulate Session Expired
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
