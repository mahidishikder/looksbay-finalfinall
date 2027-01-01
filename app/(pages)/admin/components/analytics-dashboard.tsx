"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Users,
  Eye,
  Inbox,
  MessageSquare,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Calendar,
  Search,
  Monitor,
  Smartphone,
  Tablet,
  Globe,
  MessageCircle,
  Mail,
  ArrowUpRight,
} from "lucide-react";

type RangeKey = "today" | "3d" | "7d" | "30d" | "1y" | "custom";

interface SeriesPoint {
  date: string;
  label: string;
  visitors: number;
  pageviews: number;
  inquiries: number;
  chats: number;
}

interface AnalyticsPayload {
  range: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  groupByMonth: boolean;
  todayVisitors: number;
  todayPageviews: number;
  totalVisitors: number;
  totalPageviews: number;
  summary: {
    visitors: number;
    pageviews: number;
    inquiries: number;
    chats: number;
    visitorsChange: number | null;
    pageviewsChange: number | null;
    inquiriesChange: number | null;
    chatsChange: number | null;
  };
  series: SeriesPoint[];
  topPages: { path: string; views: number }[];
  topPagesScope: string;
  devices: { name: string; count: number }[];
  referrers: { source: string; count: number }[];
  recentVisits: {
    path: string;
    visitorId?: string;
    device?: string;
    timestamp: string;
    referrer?: string;
  }[];
  recentMessages: {
    id: string;
    type: "inquiry" | "chat";
    name: string;
    contact: string;
    email: string;
    whatsapp: string;
    subject: string;
    preview: string;
    status: string;
    timestamp: string;
  }[];
}

const RANGE_OPTIONS: { id: RangeKey; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "3d", label: "3 Days" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "1y", label: "1 Year" },
  { id: "custom", label: "Custom" },
];

function shortVisitorTag(vid?: string): string {
  if (!vid) return "Visitor";
  const cleaned = vid.replace(/^v_/, "").slice(-4).toUpperCase();
  return `#${cleaned}`;
}

function cleanReferrer(ref?: string): string {
  if (!ref || ref === "Direct") return "Direct";
  try {
    return new URL(ref).hostname.replace(/^www\./, "");
  } catch {
    return ref.slice(0, 24);
  }
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const mx = (p0.x + p1.x) / 2;
    d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

function GrowthBadge({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined) return null;
  const isPositive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
        isPositive
          ? "bg-emerald-50 text-emerald-700"
          : "bg-rose-50 text-rose-600"
      }`}
    >
      {isPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
      <span>{isPositive ? `+${value}%` : `${value}%`}</span>
    </span>
  );
}

export default function AnalyticsDashboard({
  onNavigateTab,
}: {
  onNavigateTab?: (tab: "inquiries" | "chats") => void;
}) {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const weekAgoStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  }, []);

  const [range, setRange] = useState<RangeKey>("7d");
  const [customStart, setCustomStart] = useState(weekAgoStr);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [appliedCustom, setAppliedCustom] = useState<{ start: string; end: string }>({
    start: weekAgoStr,
    end: todayStr,
  });

  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeMetric, setActiveMetric] = useState<"visitors" | "pageviews" | "messages">("visitors");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [visitQuery, setVisitQuery] = useState("");

  const fetchStats = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({ range });
        if (range === "custom") {
          params.set("start", appliedCustom.start);
          params.set("end", appliedCustom.end);
        }
        const res = await fetch(`/api/analytics/stats?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (e) {
        console.error("Failed to fetch analytics:", e);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range, appliedCustom]
  );

  useEffect(() => {
    fetchStats(false);
    const interval = setInterval(() => fetchStats(true), 15000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const series = data?.series || [];

  // SVG Chart Geometry
  const chartW = 760;
  const chartH = 240;
  const padL = 44;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const getValue = (p: SeriesPoint) => {
    if (activeMetric === "visitors") return p.visitors;
    if (activeMetric === "pageviews") return p.pageviews;
    return p.inquiries + p.chats;
  };

  const maxVal = Math.max(...series.map(getValue), 4);
  const niceMax = Math.ceil(maxVal / 4) * 4;

  const points = series.map((p, idx) => {
    const x =
      series.length <= 1
        ? padL + innerW / 2
        : padL + (idx / (series.length - 1)) * innerW;
    const y = padT + innerH - (getValue(p) / niceMax) * innerH;
    return { x, y, point: p };
  });

  const lineD = smoothPath(points);
  const areaD =
    points.length > 1
      ? `${lineD} L ${points[points.length - 1].x} ${padT + innerH} L ${points[0].x} ${padT + innerH} Z`
      : "";

  const metricColor =
    activeMetric === "visitors"
      ? { stroke: "#0077ED", fill: "#0077ED", label: "Unique Visitors" }
      : activeMetric === "pageviews"
        ? { stroke: "#7C3AED", fill: "#7C3AED", label: "Pageviews" }
        : { stroke: "#10B981", fill: "#10B981", label: "Messages (Leads + Chats)" };

  const xTickStep = Math.max(1, Math.ceil(series.length / 8));
  const hovered = hoverIdx !== null ? points[hoverIdx] : null;

  const filteredVisits = (data?.recentVisits || []).filter((v) => {
    if (!visitQuery.trim()) return true;
    const q = visitQuery.toLowerCase();
    return (
      (v.path || "").toLowerCase().includes(q) ||
      (v.referrer || "").toLowerCase().includes(q) ||
      (v.device || "").toLowerCase().includes(q) ||
      (v.visitorId || "").toLowerCase().includes(q)
    );
  });

  const maxPageViews = Math.max(...(data?.topPages || []).map((p) => p.views), 1);
  const totalDeviceHits = Math.max(
    (data?.devices || []).reduce((acc, d) => acc + d.count, 0),
    1
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Range Selector Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-bold tracking-[-0.025em] text-[#1D1D1F]">
              Analytics &amp; Growth Overview
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[#6E6E73]">
            {data
              ? `Showing real data from ${data.startDate} to ${data.endDate} (${data.totalDays} day${data.totalDays > 1 ? "s" : ""})`
              : "Loading verified visitor metrics..."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Apple-style Segmented Range Picker */}
          <div className="inline-flex flex-wrap items-center rounded-xl border border-black/[0.08] bg-white p-1 shadow-xs">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-all ${
                  range === opt.id
                    ? "bg-[#1D1D1F] text-white shadow-xs"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchStats(true)}
            disabled={refreshing}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-black/[0.08] bg-white px-3.5 text-[12px] font-semibold text-[#1D1D1F] shadow-xs transition hover:bg-[#F5F5F7]"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin text-[#0077ED]" : "text-[#6E6E73]"} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Custom Date Range Inline Picker */}
      {range === "custom" && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-black/[0.08] bg-white p-4 shadow-xs animate-fade-in">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1D1D1F] mr-1 self-center">
            <Calendar size={15} className="text-[#0077ED]" />
            <span>Custom Range</span>
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
              Start Date
            </label>
            <input
              type="date"
              value={customStart}
              max={customEnd}
              onChange={(e) => setCustomStart(e.target.value)}
              className="rounded-lg border border-black/[0.12] bg-[#F5F5F7] px-3 py-1.5 text-[13px] text-[#1D1D1F] focus:border-[#0077ED] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
              End Date
            </label>
            <input
              type="date"
              value={customEnd}
              min={customStart}
              max={todayStr}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="rounded-lg border border-black/[0.12] bg-[#F5F5F7] px-3 py-1.5 text-[13px] text-[#1D1D1F] focus:border-[#0077ED] focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setAppliedCustom({ start: customStart, end: customEnd })}
            className="h-[34px] rounded-lg bg-[#0077ED] px-4 text-[12px] font-semibold text-white transition hover:bg-[#0062C4]"
          >
            Apply Range
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-xs transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#6E6E73]">Unique Visitors</span>
            <span className="grid size-9 place-items-center rounded-xl bg-[#0077ED]/10 text-[#0077ED]">
              <Users size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
              {loading && !data ? "—" : data?.summary.visitors.toLocaleString()}
            </span>
            <GrowthBadge value={data?.summary.visitorsChange} />
          </div>
          <p className="mt-2.5 text-[12px] text-[#86868B]">
            All-time: <strong className="text-[#1D1D1F]">{data?.totalVisitors.toLocaleString() || 0}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-xs transition hover:shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#6E6E73]">Pageviews</span>
            <span className="grid size-9 place-items-center rounded-xl bg-violet-500/10 text-violet-600">
              <Eye size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
              {loading && !data ? "—" : data?.summary.pageviews.toLocaleString()}
            </span>
            <GrowthBadge value={data?.summary.pageviewsChange} />
          </div>
          <p className="mt-2.5 text-[12px] text-[#86868B]">
            All-time: <strong className="text-[#1D1D1F]">{data?.totalPageviews.toLocaleString() || 0}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab?.("inquiries")}
          className="rounded-2xl border border-black/[0.06] bg-white p-5 text-left shadow-xs transition hover:border-[#0077ED]/30 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#6E6E73]">Client Inquiries</span>
            <span className="grid size-9 place-items-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <Inbox size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
              {loading && !data ? "—" : data?.summary.inquiries.toLocaleString()}
            </span>
            <GrowthBadge value={data?.summary.inquiriesChange} />
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#0077ED]">
            <span>View messages</span>
            <ArrowUpRight size={12} />
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab?.("chats")}
          className="rounded-2xl border border-black/[0.06] bg-white p-5 text-left shadow-xs transition hover:border-[#0077ED]/30 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#6E6E73]">Live Chats</span>
            <span className="grid size-9 place-items-center rounded-xl bg-amber-500/10 text-amber-600">
              <MessageSquare size={17} />
            </span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <span className="text-[32px] font-bold leading-none tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
              {loading && !data ? "—" : data?.summary.chats.toLocaleString()}
            </span>
            <GrowthBadge value={data?.summary.chatsChange} />
          </div>
          <p className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-medium text-[#0077ED]">
            <span>Open live inbox</span>
            <ArrowUpRight size={12} />
          </p>
        </button>
      </div>

      {/* Main Interactive Day-by-Day Growth Chart */}
      <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[16px] font-bold tracking-tight text-[#1D1D1F]">
              {data?.groupByMonth ? "Monthly Growth Trend" : "Day-by-Day Growth Trend"}
            </h2>
            <p className="text-[12px] text-[#6E6E73]">
              Hover any point to inspect exact {metricColor.label.toLowerCase()}
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-[#F5F5F7] p-1">
            {[
              { id: "visitors", label: "Visitors" },
              { id: "pageviews", label: "Pageviews" },
              { id: "messages", label: "Messages" },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMetric(m.id as any)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition ${
                  activeMetric === m.id
                    ? "bg-white text-[#1D1D1F] shadow-xs"
                    : "text-[#6E6E73] hover:text-[#1D1D1F]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full overflow-x-auto">
          {points.length === 0 ? (
            <div className="flex h-[240px] items-center justify-center text-[13px] text-[#86868B]">
              No chart data recorded for this date range yet.
            </div>
          ) : (
            <div className="relative min-w-[560px]">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-[240px] w-full overflow-visible"
                onMouseLeave={() => setHoverIdx(null)}
              >
                <defs>
                  <linearGradient id="adminGrowthFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={metricColor.fill} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={metricColor.fill} stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + innerH - t * innerH;
                  const val = Math.round(niceMax * t);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        stroke="rgba(0,0,0,0.06)"
                        strokeDasharray={t === 0 ? undefined : "4 4"}
                      />
                      <text
                        x={padL - 10}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="#86868B"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* Area fill */}
                {areaD && <path d={areaD} fill="url(#adminGrowthFill)" />}

                {/* Smooth curve line */}
                {lineD && (
                  <path
                    d={lineD}
                    fill="none"
                    stroke={metricColor.stroke}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Hover guide line */}
                {hovered && (
                  <line
                    x1={hovered.x}
                    x2={hovered.x}
                    y1={padT}
                    y2={padT + innerH}
                    stroke={metricColor.stroke}
                    strokeOpacity="0.35"
                    strokeDasharray="3 3"
                  />
                )}

                {/* X-axis labels */}
                {points.map((pt, idx) =>
                  idx % xTickStep === 0 || idx === points.length - 1 ? (
                    <text
                      key={pt.point.date}
                      x={pt.x}
                      y={chartH - 10}
                      textAnchor="middle"
                      fontSize="11"
                      fill={hoverIdx === idx ? "#1D1D1F" : "#86868B"}
                      fontWeight={hoverIdx === idx ? "700" : "500"}
                    >
                      {pt.point.label}
                    </text>
                  ) : null
                )}

                {/* Interactive data points */}
                {points.map((pt, idx) => {
                  const isActive = hoverIdx === idx;
                  return (
                    <g key={pt.point.date}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 5.5 : points.length <= 14 ? 3.5 : 2}
                        fill="#FFFFFF"
                        stroke={metricColor.stroke}
                        strokeWidth={isActive ? 3 : 2}
                      />
                      <rect
                        x={pt.x - Math.max(12, innerW / Math.max(points.length * 2, 1))}
                        y={padT}
                        width={Math.max(24, innerW / Math.max(points.length, 1))}
                        height={innerH + 12}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(idx)}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Floating Tooltip */}
              {hovered && (
                <div
                  className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-xl border border-black/[0.08] bg-[#1D1D1F] px-3.5 py-2.5 text-[12px] text-white shadow-lg"
                  style={{
                    left: `${Math.min(88, Math.max(12, (hovered.x / chartW) * 100))}%`,
                  }}
                >
                  <p className="mb-1 text-[11px] font-semibold text-white/70">
                    {hovered.point.label} ({hovered.point.date})
                  </p>
                  <div className="space-y-0.5 tabular-nums">
                    <p>Visitors: <strong>{hovered.point.visitors}</strong></p>
                    <p>Pageviews: <strong>{hovered.point.pageviews}</strong></p>
                    <p>
                      Messages:{" "}
                      <strong>
                        {hovered.point.inquiries + hovered.point.chats}
                      </strong>{" "}
                      <span className="text-white/60 text-[11px]">
                        ({hovered.point.inquiries} inq · {hovered.point.chats} chat)
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Top Pages + Devices & Sources */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Top Pages */}
        <div className="rounded-2xl border border-black/[0.06] bg-white p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-bold text-[#1D1D1F]">Top Visited Pages</h3>
              <p className="text-[12px] text-[#6E6E73]">
                {data?.topPagesScope === "range"
                  ? "Pages opened in the selected date range"
                  : "All-time recorded pageviews"}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {data?.topPages && data.topPages.length > 0 ? (
              data.topPages.slice(0, 7).map((page) => {
                const pct = Math.max(4, Math.round((page.views / maxPageViews) * 100));
                return (
                  <div key={page.path} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="truncate font-mono text-[12px] font-medium text-[#1D1D1F] pr-3">
                        {page.path}
                      </span>
                      <span className="shrink-0 font-bold text-[#1D1D1F] tabular-nums">
                        {page.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F5F5F7]">
                      <div
                        className="h-full rounded-full bg-[#0077ED] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-[13px] text-[#86868B]">
                No page visits recorded in this period yet.
              </p>
            )}
          </div>
        </div>

        {/* Devices & Sources */}
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl border border-black/[0.06] bg-white p-5 shadow-xs">
            <h3 className="mb-3 text-[15px] font-bold text-[#1D1D1F]">Devices</h3>
            <div className="space-y-2.5">
              {data?.devices && data.devices.length > 0 ? (
                data.devices.map((d) => {
                  const pct = Math.round((d.count / totalDeviceHits) * 100);
                  const Icon =
                    d.name === "Mobile" ? Smartphone : d.name === "Tablet" ? Tablet : Monitor;
                  return (
                    <div key={d.name} className="flex items-center justify-between text-[13px]">
                      <span className="inline-flex items-center gap-2 text-[#515154]">
                        <Icon size={15} className="text-[#0077ED]" />
                        {d.name}
                      </span>
                      <span className="font-semibold text-[#1D1D1F] tabular-nums">
                        {pct}% <span className="text-[#86868B] font-normal">({d.count})</span>
                      </span>
                    </div>
                  );
                })
              ) : (
                <p className="text-[12px] text-[#86868B]">
                  Device tracking starts with new visits.
                </p>
              )}
            </div>
          </div>

          <div className="flex-1 rounded-2xl border border-black/[0.06] bg-white p-5 shadow-xs">
            <h3 className="mb-3 text-[15px] font-bold text-[#1D1D1F]">Traffic Sources</h3>
            <div className="space-y-2.5">
              {data?.referrers && data.referrers.length > 0 ? (
                data.referrers.map((r) => (
                  <div key={r.source} className="flex items-center justify-between text-[13px]">
                    <span className="inline-flex items-center gap-2 truncate text-[#515154]">
                      <Globe size={14} className="text-[#86868B] shrink-0" />
                      <span className="truncate">{r.source}</span>
                    </span>
                    <span className="font-semibold text-[#1D1D1F] tabular-nums">{r.count}</span>
                  </div>
                ))
              ) : (
                <p className="text-[12px] text-[#86868B]">No referrer data in this range.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Who Messaged + Who Opened Which Page */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* Recent Messages */}
        <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#1D1D1F]">Who Messaged You</h3>
              <p className="text-[12px] text-[#6E6E73]">Inquiries &amp; live chats in this range</p>
            </div>
            <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-[#515154]">
              {data?.recentMessages?.length || 0}
            </span>
          </div>

          <div className="max-h-[420px] divide-y divide-black/[0.05] overflow-y-auto">
            {data?.recentMessages && data.recentMessages.length > 0 ? (
              data.recentMessages.map((msg) => {
                const cleanWa = (msg.whatsapp || "").replace(/[^0-9]/g, "");
                return (
                  <div
                    key={`${msg.type}_${msg.id}`}
                    className="flex flex-col gap-2 px-6 py-4 transition hover:bg-[#FAFAFC]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-bold text-[#1D1D1F]">{msg.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              msg.type === "inquiry"
                                ? "bg-blue-50 text-[#0077ED]"
                                : "bg-violet-50 text-violet-700"
                            }`}
                          >
                            {msg.type === "inquiry" ? "Form Lead" : "Live Chat"}
                          </span>
                          <span className="text-[11px] text-[#86868B]">{msg.subject}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[13px] text-[#515154]">{msg.preview}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#86868B] tabular-nums">
                        {new Date(msg.timestamp).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {cleanWa && (
                        <a
                          href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(`Hi ${msg.name}! Looksbay Studio replying to your message.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/10 px-2.5 py-1 text-[11px] font-semibold text-[#128C7E] transition hover:bg-[#25D366] hover:text-white"
                        >
                          <MessageCircle size={12} />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {msg.email && (
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[11px] font-semibold text-[#1D1D1F] transition hover:bg-[#0077ED] hover:text-white"
                        >
                          <Mail size={12} />
                          <span>Email</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateTab?.(msg.type === "inquiry" ? "inquiries" : "chats")
                        }
                        className="text-[11px] font-semibold text-[#0077ED] hover:underline"
                      >
                        Open →
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="px-6 py-12 text-center text-[13px] text-[#86868B]">
                No messages recorded in this date range.
              </div>
            )}
          </div>
        </div>

        {/* Live Visitor Page Journey Log */}
        <div className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white shadow-xs">
          <div className="flex flex-col gap-3 border-b border-black/[0.06] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-[15px] font-bold text-[#1D1D1F]">Visitor Page Journey</h3>
              <p className="text-[12px] text-[#6E6E73]">Who opened the site &amp; which pages</p>
            </div>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#86868B]" />
              <input
                type="text"
                value={visitQuery}
                onChange={(e) => setVisitQuery(e.target.value)}
                placeholder="Filter page or source..."
                className="w-full rounded-lg border border-black/[0.08] bg-[#F5F5F7] py-1.5 pl-8 pr-3 text-[12px] text-[#1D1D1F] placeholder:text-[#86868B] focus:border-[#0077ED] focus:bg-white focus:outline-none sm:w-48"
              />
            </div>
          </div>

          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-left text-[12px]">
              <thead className="sticky top-0 bg-[#FAFAFC] text-[10px] font-bold uppercase tracking-wider text-[#86868B] border-b border-black/[0.05]">
                <tr>
                  <th className="px-5 py-2.5">Visitor</th>
                  <th className="px-3 py-2.5">Page</th>
                  <th className="px-3 py-2.5 hidden sm:table-cell">Device</th>
                  <th className="px-5 py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.04]">
                {filteredVisits.length > 0 ? (
                  filteredVisits.map((visit, idx) => {
                    const d = new Date(visit.timestamp);
                    const dateLabel = d.toLocaleDateString([], { month: "short", day: "numeric" });
                    const timeLabel = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
                    return (
                      <tr key={idx} className="transition hover:bg-[#FAFAFC]">
                        <td className="px-5 py-3 font-mono text-[11px] font-semibold text-[#515154]">
                          {shortVisitorTag(visit.visitorId)}
                        </td>
                        <td className="px-3 py-3">
                          <span className="block truncate max-w-[180px] font-mono text-[12px] font-semibold text-[#1D1D1F]">
                            {visit.path}
                          </span>
                          <span className="text-[11px] text-[#86868B]">
                            via {cleanReferrer(visit.referrer)}
                          </span>
                        </td>
                        <td className="px-3 py-3 hidden sm:table-cell">
                          <span className="rounded-full bg-[#F5F5F7] px-2 py-0.5 text-[11px] font-medium text-[#515154]">
                            {visit.device || "Desktop"}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right tabular-nums text-[#6E6E73]">
                          <span className="block text-[11px] font-semibold text-[#1D1D1F]">{timeLabel}</span>
                          <span className="text-[10px]">{dateLabel}</span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-[13px] text-[#86868B]">
                      No visitor page logs found for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
