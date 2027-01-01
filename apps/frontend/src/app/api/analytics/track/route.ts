import { NextResponse } from "next/server";
import { getAnalyticsData, saveAnalyticsData } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { path: pagePath, visitorId, referrer, device } = body;

    if (!pagePath) {
      return NextResponse.json({ error: "Path is required" }, { status: 400 });
    }

    if (
      pagePath.startsWith("/admin") ||
      pagePath.startsWith("/api") ||
      pagePath.includes("_next") ||
      pagePath.includes("favicon")
    ) {
      return NextResponse.json({ ignored: true });
    }

    const data = await getAnalyticsData();
    if (!data.daily) data.daily = {};
    if (!data.pages) data.pages = {};
    if (!data.recent) data.recent = [];

    const today = new Date().toISOString().slice(0, 10);

    const todayEntry = data.daily[today] ?? {
      visitors: 0,
      pageviews: 0,
      visitorIds: [] as string[],
    };
    data.daily[today] = todayEntry;

    todayEntry.pageviews = (todayEntry.pageviews || 0) + 1;

    const cleanVid = String(visitorId || "v_real_" + Date.now().toString(36));
    if (!Array.isArray(todayEntry.visitorIds)) todayEntry.visitorIds = [];
    if (!todayEntry.visitorIds.includes(cleanVid)) {
      todayEntry.visitorIds.push(cleanVid);
      todayEntry.visitors = (todayEntry.visitors || 0) + 1;
    }

    data.pages[pagePath] = (data.pages[pagePath] || 0) + 1;

    data.recent.unshift({
      path: pagePath,
      visitorId: cleanVid,
      device: device === "Mobile" || device === "Tablet" ? device : "Desktop",
      timestamp: new Date().toISOString(),
      referrer: referrer || "Direct",
    });

    if (data.recent.length > 500) {
      data.recent = data.recent.slice(0, 500);
    }

    await saveAnalyticsData(data);

    return NextResponse.json({
      success: true,
      realTodayVisitors: todayEntry.visitors,
      realTodayPageviews: todayEntry.pageviews,
    });
  } catch {
    return NextResponse.json({ error: "Failed to record pageview" }, { status: 500 });
  }
}
