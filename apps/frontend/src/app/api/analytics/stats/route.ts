import { NextResponse } from "next/server";
import {
  getAnalyticsData,
  getInquiriesList,
  getChatSessions,
  type AnalyticsDailyStats,
  type AnalyticsRecentVisit,
  type ChatSession,
  type InquiryRecord,
} from "@/lib/db";
import { getServerSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function toDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function normalizeReferrer(ref?: string): string {
  if (!ref || ref === "Direct") return "Direct";
  const lower = ref.toLowerCase();
  if (lower.includes("google.")) return "Google";
  if (lower.includes("bing.") || lower.includes("yahoo.") || lower.includes("duckduckgo.")) return "Search";
  if (lower.includes("instagram.") || lower.includes("facebook.") || lower.includes("linkedin.") || lower.includes("t.co") || lower.includes("twitter.") || lower.includes("x.com")) return "Social";
  if (lower.includes("whatsapp.") || lower.includes("wa.me")) return "WhatsApp";
  if (lower.includes("localhost") || lower.includes("looksbay")) return "Internal";
  try {
    return new URL(ref).hostname.replace(/^www\./, "");
  } catch {
    return "Other";
  }
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const range = (searchParams.get("range") || "7d").toLowerCase();
    const customStart = searchParams.get("start");
    const customEnd = searchParams.get("end");

    const [data, inquiries, chats] = await Promise.all([
      getAnalyticsData(),
      getInquiriesList(),
      getChatSessions(),
    ]);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    let startDate = addDays(today, -6);
    let endDate = new Date(today);
    let groupByMonth = false;

    if (range === "today" || range === "1d") {
      startDate = new Date(today);
      endDate = new Date(today);
    } else if (range === "3d") {
      startDate = addDays(today, -2);
    } else if (range === "7d") {
      startDate = addDays(today, -6);
    } else if (range === "30d") {
      startDate = addDays(today, -29);
    } else if (range === "1y" || range === "365d") {
      startDate = addDays(today, -364);
      groupByMonth = true;
    } else if (range === "custom" && customStart && customEnd) {
      const s = new Date(customStart + "T00:00:00Z");
      const e = new Date(customEnd + "T00:00:00Z");
      if (!isNaN(s.getTime()) && !isNaN(e.getTime()) && s <= e) {
        startDate = s;
        endDate = e;
        const diffDays = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
        if (diffDays > 90) groupByMonth = true;
      }
    }

    const totalDays = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1);
    const prevEnd = addDays(startDate, -1);
    const prevStart = addDays(prevEnd, -(totalDays - 1));

    const startKey = toDateKey(startDate);
    const endKey = toDateKey(endDate);
    const prevStartKey = toDateKey(prevStart);
    const prevEndKey = toDateKey(prevEnd);

    // Count inquiries & chats per day
    const inqByDay: Record<string, number> = {};
    let rangeInquiries = 0;
    let prevInquiries = 0;
    for (const inq of inquiries) {
      if (!inq?.createdAt) continue;
      const k = String(inq.createdAt).slice(0, 10);
      inqByDay[k] = (inqByDay[k] || 0) + 1;
      if (k >= startKey && k <= endKey) rangeInquiries++;
      else if (k >= prevStartKey && k <= prevEndKey) prevInquiries++;
    }

    const chatByDay: Record<string, number> = {};
    let rangeChats = 0;
    let prevChats = 0;
    for (const ch of chats) {
      if (!ch?.createdAt) continue;
      const k = String(ch.createdAt).slice(0, 10);
      chatByDay[k] = (chatByDay[k] || 0) + 1;
      if (k >= startKey && k <= endKey) rangeChats++;
      else if (k >= prevStartKey && k <= prevEndKey) prevChats++;
    }

    // Aggregate visitor & pageview series
    let rangeVisitors = 0;
    let rangePageviews = 0;
    let prevVisitors = 0;
    let prevPageviews = 0;

    const uniqueIdsInRange = new Set<string>();
    const prevUniqueIds = new Set<string>();
    const hasIds = Object.values(data.daily || {}).some(
      (d: AnalyticsDailyStats) => Array.isArray(d?.visitorIds) && d.visitorIds.length > 0
    );

    const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const seriesMap: Record<
      string,
      { date: string; label: string; visitors: number; pageviews: number; inquiries: number; chats: number }
    > = {};

    for (let i = 0; i < totalDays; i++) {
      const cur = addDays(startDate, i);
      const k = toDateKey(cur);
      const dStats = data.daily?.[k] || { visitors: 0, pageviews: 0, visitorIds: [] };
      const v = Number(dStats.visitors) || 0;
      const pv = Number(dStats.pageviews) || 0;
      const inq = inqByDay[k] || 0;
      const ch = chatByDay[k] || 0;

      rangePageviews += pv;
      if (Array.isArray(dStats.visitorIds)) {
        dStats.visitorIds.forEach((id: string) => uniqueIdsInRange.add(id));
      }
      rangeVisitors += v;

      const bucketKey = groupByMonth ? k.slice(0, 7) : k;
      const label = groupByMonth
        ? `${monthShort[cur.getUTCMonth()]} ${String(cur.getUTCFullYear()).slice(2)}`
        : `${monthShort[cur.getUTCMonth()]} ${cur.getUTCDate()}`;

      if (!seriesMap[bucketKey]) {
        seriesMap[bucketKey] = {
          date: bucketKey,
          label,
          visitors: 0,
          pageviews: 0,
          inquiries: 0,
          chats: 0,
        };
      }
      seriesMap[bucketKey].visitors += v;
      seriesMap[bucketKey].pageviews += pv;
      seriesMap[bucketKey].inquiries += inq;
      seriesMap[bucketKey].chats += ch;
    }

    for (let i = 0; i < totalDays; i++) {
      const k = toDateKey(addDays(prevStart, i));
      const dStats = data.daily?.[k] || { visitors: 0, pageviews: 0, visitorIds: [] };
      prevPageviews += Number(dStats.pageviews) || 0;
      prevVisitors += Number(dStats.visitors) || 0;
      if (Array.isArray(dStats.visitorIds)) {
        dStats.visitorIds.forEach((id: string) => prevUniqueIds.add(id));
      }
    }

    if (hasIds && uniqueIdsInRange.size > 0) {
      rangeVisitors = uniqueIdsInRange.size;
    }
    if (hasIds && prevUniqueIds.size > 0) {
      prevVisitors = prevUniqueIds.size;
    }

    const series = Object.values(seriesMap).sort((a, b) => a.date.localeCompare(b.date));

    // All-time totals
    let totalVisitors = 0;
    let totalPageviews = 0;
    Object.values(data.daily || {}).forEach((d: AnalyticsDailyStats) => {
      totalVisitors += Number(d?.visitors) || 0;
      totalPageviews += Number(d?.pageviews) || 0;
    });

    const todayKey = toDateKey(today);
    const yesterdayKey = toDateKey(addDays(today, -1));
    const todayStats = data.daily?.[todayKey] || { visitors: 0, pageviews: 0 };
    const yesterdayStats = data.daily?.[yesterdayKey] || { visitors: 0, pageviews: 0 };

    // Filter recent visits for the selected range
    const allRecent = Array.isArray(data.recent) ? data.recent : [];
    const filteredRecent = allRecent.filter((v: AnalyticsRecentVisit) => {
      if (!v?.timestamp) return false;
      const k = String(v.timestamp).slice(0, 10);
      return k >= startKey && k <= endKey;
    });

    // Top pages (prefer range-specific from logs when rich, fallback to all-time totals)
    const rangePageCounts: Record<string, number> = {};
    const deviceCounts: Record<string, number> = { Desktop: 0, Mobile: 0, Tablet: 0 };
    const referrerCounts: Record<string, number> = {};

    filteredRecent.forEach((v: AnalyticsRecentVisit) => {
      if (v.path) rangePageCounts[v.path] = (rangePageCounts[v.path] || 0) + 1;
      const dev = v.device === "Mobile" || v.device === "Tablet" ? v.device : "Desktop";
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;
      const refLabel = normalizeReferrer(v.referrer);
      referrerCounts[refLabel] = (referrerCounts[refLabel] || 0) + 1;
    });

    const useAllTimePages = Object.keys(rangePageCounts).length === 0;
    const topPages = Object.entries(useAllTimePages ? data.pages || {} : rangePageCounts)
      .map(([pathname, views]) => ({ path: pathname, views: Number(views) || 0 }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    const referrers = Object.entries(referrerCounts)
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const devices = Object.entries(deviceCounts)
      .map(([name, count]) => ({ name, count }))
      .filter((d) => d.count > 0);

    // Recent messages (combined inquiries + latest chat sessions)
    const recentMessages = [
      ...inquiries
        .filter((i: InquiryRecord) => i?.createdAt && String(i.createdAt).slice(0, 10) >= startKey && String(i.createdAt).slice(0, 10) <= endKey)
        .map((i: InquiryRecord) => ({
          id: i.id,
          type: "inquiry" as const,
          name: i.name || "Unknown",
          contact: i.whatsapp || i.email || "",
          email: i.email || "",
          whatsapp: i.whatsapp || "",
          subject: i.project || "Inquiry",
          preview: i.message || "",
          status: i.status || "New",
          timestamp: i.createdAt ?? "",
        })),
      ...chats
        .filter((c: ChatSession) => c?.updatedAt && String(c.updatedAt).slice(0, 10) >= startKey && String(c.updatedAt).slice(0, 10) <= endKey)
        .map((c: ChatSession) => {
          const lastMsg = Array.isArray(c.messages) && c.messages.length > 0 ? c.messages[c.messages.length - 1] : null;
          return {
            id: c.id,
            type: "chat" as const,
            name: c.clientName || "Visitor",
            contact: c.clientContact || "",
            email: "",
            whatsapp: c.clientContact || "",
            subject: `Live Chat · ${c.developerName || "Team"}`,
            preview: lastMsg?.text || "",
            status: c.status === "resolved" ? "Resolved" : c.unreadForAdmin > 0 ? "Unread" : "Active",
            timestamp: c.updatedAt || c.createdAt,
          };
        }),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 20);

    // Legacy 7-day array kept for compatibility
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(today, -i);
      const k = toDateKey(d);
      const dayStats = data.daily?.[k] || { visitors: 0, pageviews: 0 };
      last7Days.push({
        date: k,
        day: daysOfWeek[d.getUTCDay()],
        visitors: dayStats.visitors || 0,
        pageviews: dayStats.pageviews || 0,
      });
    }

    const stats = {
      range,
      startDate: startKey,
      endDate: endKey,
      totalDays,
      groupByMonth,
      todayVisitors: todayStats.visitors || 0,
      todayPageviews: todayStats.pageviews || 0,
      yesterdayVisitors: yesterdayStats.visitors || 0,
      totalVisitors,
      totalPageviews,
      summary: {
        visitors: rangeVisitors,
        pageviews: rangePageviews,
        inquiries: rangeInquiries,
        chats: rangeChats,
        visitorsChange: pctChange(rangeVisitors, prevVisitors),
        pageviewsChange: pctChange(rangePageviews, prevPageviews),
        inquiriesChange: pctChange(rangeInquiries, prevInquiries),
        chatsChange: pctChange(rangeChats, prevChats),
      },
      series,
      dailyTrend: last7Days,
      topPages,
      topPagesScope: useAllTimePages ? "all-time" : "range",
      devices,
      referrers,
      recentVisits: filteredRecent.slice(0, 80),
      recentMessages,
    };

    return NextResponse.json({
      ...stats,
      stats,
    });
  } catch (error) {
    console.error("Analytics stats error:", error);
    return NextResponse.json({
      range: "7d",
      todayVisitors: 0,
      todayPageviews: 0,
      yesterdayVisitors: 0,
      totalVisitors: 0,
      totalPageviews: 0,
      summary: {
        visitors: 0,
        pageviews: 0,
        inquiries: 0,
        chats: 0,
        visitorsChange: 0,
        pageviewsChange: 0,
        inquiriesChange: 0,
        chatsChange: 0,
      },
      series: [],
      dailyTrend: [],
      topPages: [],
      devices: [],
      referrers: [],
      recentVisits: [],
      recentMessages: [],
    });
  }
}
