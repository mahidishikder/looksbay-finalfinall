"use client";

import { useEffect, useState } from "react";
import { Button, Card, toast } from "@looksbay/ui";
import { LoadingState } from "@/components/state-views";

interface AgencyInquiry {
  id: string;
  name: string;
  email: string;
  whatsapp?: string;
  project: string;
  budget: string;
  status: string;
  message: string;
  createdAt: string;
}

interface AgencyStats {
  todayVisitors: number;
  todayPageviews: number;
  totalVisitors: number;
  totalPageviews: number;
}

export default function AdminAgencyDeskPage() {
  const [loading, setLoading] = useState(true);
  const [inquiries, setInquiries] = useState<AgencyInquiry[]>([]);
  const [stats, setStats] = useState<AgencyStats | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [inqRes, statRes] = await Promise.all([
        fetch("/api/contact"),
        fetch("/api/analytics/stats?range=7d"),
      ]);
      const inqJson = (await inqRes.json()) as { inquiries?: AgencyInquiry[] };
      const statJson = (await statRes.json()) as AgencyStats;
      setInquiries(inqJson.inquiries ?? []);
      setStats(statJson);
    } catch {
      toast.error("Failed to load agency metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (loading) return <LoadingState rows={3} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1d1d1f]">
            Agency Desk (Unified Legacy Tools)
          </h1>
          <p className="text-sm text-[#59595e]">
            Studio inquiries and traffic from the agency pages, secured under the unified Admin role.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={loadData}>
          Refresh
        </Button>
      </div>

      {stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-[#59595e]">Today Visitors</p>
            <p className="text-2xl font-black">{stats.todayVisitors ?? 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#59595e]">Today Pageviews</p>
            <p className="text-2xl font-black">{stats.todayPageviews ?? 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#59595e]">Total Visitors</p>
            <p className="text-2xl font-black">{stats.totalVisitors ?? 0}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[#59595e]">Total Pageviews</p>
            <p className="text-2xl font-black">{stats.totalPageviews ?? 0}</p>
          </Card>
        </div>
      ) : null}

      <Card className="p-6 space-y-4">
        <h2 className="text-base font-extrabold text-[#1d1d1f]">
          Agency Project Inquiries ({inquiries.length})
        </h2>
        {inquiries.length === 0 ? (
          <p className="text-sm text-[#59595e]">No inquiries submitted yet.</p>
        ) : (
          <div className="divide-y divide-black/6">
            {inquiries.slice(0, 20).map((inq) => (
              <div key={inq.id} className="py-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <strong>
                    {inq.name} ({inq.email})
                  </strong>
                  <span className="text-xs text-[#59595e]">
                    {inq.project} · {inq.budget} · {inq.status}
                  </span>
                </div>
                <p className="text-xs text-[#515154]">{inq.message}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
