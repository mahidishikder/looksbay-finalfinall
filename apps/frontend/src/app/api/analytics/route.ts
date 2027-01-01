import { NextResponse } from "next/server";
import { getAnalyticsData } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const data = await getAnalyticsData();
    const daily = data.daily ?? {};

    const todayKey = new Date().toISOString().slice(0, 10);
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().slice(0, 10);

    const todayStats = daily[todayKey] || { visitors: 0, pageviews: 0 };
    const yesterdayStats = daily[yesterdayKey] || { visitors: 0, pageviews: 0 };

    let totalVisitors = 0;
    let totalPageviews = 0;
    const dailyKeys = Object.keys(daily);

    dailyKeys.forEach((k) => {
      totalVisitors += daily[k]?.visitors || 0;
      totalPageviews += daily[k]?.pageviews || 0;
    });

    const last7Days = [];
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = d.toISOString().slice(0, 10);
      const dayStats = daily[k] || { visitors: 0, pageviews: 0 };
      last7Days.push({
        date: k,
        day: daysOfWeek[d.getDay()],
        visitors: dayStats.visitors || 0,
        pageviews: dayStats.pageviews || 0,
      });
    }

    const topPages = Object.entries(data.pages || {})
      .map(([pathname, views]) => ({ path: pathname, views: Number(views) || 0 }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10);

    const stats = {
      todayVisitors: todayStats.visitors || 0,
      todayPageviews: todayStats.pageviews || 0,
      yesterdayVisitors: yesterdayStats.visitors || 0,
      totalVisitors,
      totalPageviews,
      dailyTrend: last7Days,
      topPages,
      recentVisits: (data.recent || []).slice(0, 30),
    };

    return NextResponse.json({
      ...stats,
      stats,
    });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    const emptyStats = {
      todayVisitors: 0,
      todayPageviews: 0,
      yesterdayVisitors: 0,
      totalVisitors: 0,
      totalPageviews: 0,
      dailyTrend: [],
      topPages: [],
      recentVisits: [],
    };
    return NextResponse.json({
      ...emptyStats,
      stats: emptyStats,
    });
  }
}
