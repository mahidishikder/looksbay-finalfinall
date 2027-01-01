import { NextResponse } from "next/server";
import { getSiteSettings, saveSiteSettings, type SiteSettings } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";

export async function GET() {
  try {
    const settings = await getSiteSettings();
    const { gmailAppPassword, resendApiKey, ...publicSafeSettings } = settings;
    return NextResponse.json({
      settings: {
        ...publicSafeSettings,
        hasGmailPassword: Boolean(gmailAppPassword),
        hasResendApiKey: Boolean(resendApiKey),
        gmailAppPassword: "",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json()) as Partial<SiteSettings>;
    const existing = await getSiteSettings();
    const merged: SiteSettings = {
      ...existing,
      ...body,
      gmailAppPassword:
        typeof body.gmailAppPassword === "string" && body.gmailAppPassword.trim() !== ""
          ? body.gmailAppPassword
          : existing.gmailAppPassword || "",
    };
    delete merged.hasGmailPassword;
    delete merged.hasResendApiKey;
    await saveSiteSettings(merged);
    const { gmailAppPassword, resendApiKey, ...safe } = merged;
    return NextResponse.json({
      message: "Settings saved successfully",
      settings: {
        ...safe,
        hasGmailPassword: Boolean(gmailAppPassword),
        hasResendApiKey: Boolean(resendApiKey),
        gmailAppPassword: "",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
