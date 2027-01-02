"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, cn } from "@looksbay/ui";

export function DashCard({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-none",
        className
      )}
    >
      {children}
    </Card>
  );
}

/**
 * Smooth minimal sparkline chart matching top-left KPI card in shadcndashboard ecommerce dark mode.
 */
export function SparklineMiniChart({ data }: { data: { label: string; value: number }[] }) {
  const safeData =
    data.length >= 2
      ? data
      : [
          { label: "Start", value: 0 },
          { label: "Mid", value: data[0]?.value ?? 0 },
          { label: "Now", value: data[0]?.value ?? 0 },
        ];

  return (
    <div className="h-20 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 6, right: 4, bottom: 2, left: 4 }}>
          <defs>
            <linearGradient id="sparklineFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4fd1c5" stopOpacity={0.28} />
              <stop offset="100%" stopColor="#4fd1c5" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke="#4fd1c5"
            fill="url(#sparklineFill)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Dot-matrix vertical bar visualization matching Monthly Sales and Revenue Growth cards.
 */
export function DotMatrixBarChart({ values }: { values: number[] }) {
  let padded: number[] = [];
  if (values.length === 0) {
    padded = Array.from({ length: 12 }, () => 0);
  } else if (values.length <= 12) {
    padded = [...values];
    while (padded.length < 12) {
      padded.unshift(0);
    }
  } else {
    const bucketSize = values.length / 12;
    padded = Array.from({ length: 12 }, (_, idx) => {
      const start = Math.floor(idx * bucketSize);
      const end = Math.max(start + 1, Math.floor((idx + 1) * bucketSize));
      const slice = values.slice(start, end);
      return slice.length > 0 ? Math.max(...slice) : 0;
    });
  }
  const maxVal = Math.max(...padded, 1);
  const rows = 7;

  return (
    <div
      className="flex h-20 w-full items-end justify-between gap-1.5"
      aria-label="Dot matrix activity visualization"
      role="img"
    >
      {padded.map((val, colIdx) => {
        const activeDots = val > 0 ? Math.max(2, Math.round((val / maxVal) * rows)) : 1;
        const isPeak = val === maxVal && val > 0;
        return (
          <div key={colIdx} className="flex flex-1 flex-col-reverse items-center gap-1">
            {Array.from({ length: rows }).map((_, rowIdx) => {
              const isLit = rowIdx < activeDots;
              const isHighlight = isLit && (isPeak || (val > 0 && rowIdx >= activeDots - 2));
              return (
                <span
                  key={rowIdx}
                  className={`block h-1.5 w-full max-w-[10px] rounded-[2px] transition-colors ${
                    isHighlight
                      ? "bg-[#4fd1c5]"
                      : isLit
                        ? "bg-foreground/75"
                        : "bg-muted/60"
                  }`}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Radial tick-ring gauge matching the Customer Segmentation widget.
 */
export function RadialTickGauge({
  total,
  label = "Total",
  fillRatio = 0.72,
  icon,
}: {
  total: string | number;
  label?: string;
  fillRatio?: number;
  icon: React.ReactNode;
}) {
  const tickCount = 48;
  const activeCount = Math.max(1, Math.min(tickCount, Math.round(fillRatio * tickCount)));
  const radius = 64;
  const cx = 80;
  const cy = 80;

  return (
    <div className="relative mx-auto flex size-40 items-center justify-center">
      <svg viewBox="0 0 160 160" className="size-40 -rotate-90" aria-hidden="true">
        {Array.from({ length: tickCount }).map((_, idx) => {
          const angle = (idx / tickCount) * Math.PI * 2;
          const x1 = cx + Math.cos(angle) * (radius - 9);
          const y1 = cy + Math.sin(angle) * (radius - 9);
          const x2 = cx + Math.cos(angle) * radius;
          const y2 = cy + Math.sin(angle) * radius;
          const isActive = idx < activeCount;
          return (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? "var(--foreground)" : "var(--border)"}
              strokeOpacity={isActive ? 0.92 : 0.7}
              strokeWidth={2}
              strokeLinecap="round"
            />
          );
        })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="mb-1.5 grid size-8 place-items-center rounded-full border border-border bg-secondary text-muted-foreground">
          {icon}
        </div>
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <span className="font-mono text-xl font-bold tracking-tight text-foreground">{total}</span>
      </div>
    </div>
  );
}

/**
 * Stacked horizontal-dash bar visualization matching the User Activity widget.
 */
export function SegmentedActivityChart({
  bars,
}: {
  bars: { label: string; value: number }[];
}) {
  const safeBars =
    bars.length > 0
      ? bars.slice(-7)
      : [
          { label: "M", value: 0 },
          { label: "T", value: 0 },
          { label: "W", value: 0 },
          { label: "T", value: 0 },
          { label: "F", value: 0 },
          { label: "S", value: 0 },
          { label: "S", value: 0 },
        ];
  const maxVal = Math.max(...safeBars.map((b) => b.value), 1);
  const totalSlots = 12;

  return (
    <div className="grid grid-cols-7 items-end gap-2 pt-2">
      {safeBars.map((bar, idx) => {
        const lit =
          bar.value > 0
            ? Math.max(2, Math.round((bar.value / maxVal) * totalSlots))
            : 1;
        const isPeak = bar.value === maxVal && bar.value > 0;
        return (
          <div key={idx} className="flex flex-col items-center gap-2">
            <div className="flex h-28 w-full flex-col-reverse justify-start gap-1 px-1">
              {Array.from({ length: totalSlots }).map((_, sIdx) => {
                const isActive = sIdx < lit;
                return (
                  <span
                    key={sIdx}
                    className={`block h-1 w-full rounded-[1px] ${
                      isActive
                        ? isPeak || sIdx >= lit - 1
                          ? "bg-[#4fd1c5]"
                          : "bg-foreground/80"
                        : "bg-muted/55"
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">{bar.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Dual-series spline chart matching the Order Overview centerpiece widget.
 */
export function OrderOverviewChart({
  data,
  primaryLabel,
  secondaryLabel,
  valuePrefix = "$",
}: {
  data: { date: string; primary: number; secondary: number }[];
  primaryLabel: string;
  secondaryLabel: string;
  valuePrefix?: string;
}) {
  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={22}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tickMargin={4}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            tickFormatter={(v: number) =>
              v === 0 ? "0" : `${valuePrefix}${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`
            }
          />
          <Tooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1, strokeDasharray: "4 4" }}
            contentStyle={{
              backgroundColor: "var(--popover)",
              borderColor: "var(--border)",
              borderRadius: "0.75rem",
              color: "var(--popover-foreground)",
              fontSize: "12px",
            }}
            formatter={(val, name) => [
              `${valuePrefix}${Number(val ?? 0).toLocaleString()}`,
              name === "primary" ? primaryLabel : secondaryLabel,
            ]}
          />
          <Line
            type="monotone"
            dataKey="primary"
            name="primary"
            stroke="var(--foreground)"
            strokeWidth={1.75}
            dot={false}
            activeDot={{ r: 4, fill: "var(--foreground)", strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="secondary"
            name="secondary"
            stroke="var(--muted-foreground)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            activeDot={{ r: 4, fill: "var(--muted-foreground)", strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Horizontal segmented allocation bar matching the Total Assets card.
 */
export function DistributionBar({
  segments,
}: {
  segments: { label: string; valueLabel: string; percent: number; colorClass: string }[];
}) {
  return (
    <div className="space-y-4">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted gap-0.5">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className={`h-full ${seg.colorClass}`}
            style={{ width: `${Math.max(4, seg.percent)}%` }}
          />
        ))}
      </div>

      <div className="space-y-2.5">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className={`size-2 rounded-full ${seg.colorClass}`} />
              <span>{seg.label}</span>
            </span>
            <span className="font-mono font-semibold text-foreground">
              {seg.valueLabel}{" "}
              <span className="font-normal text-muted-foreground">({seg.percent}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
