import { NextResponse } from "next/server";
import { getSiteSettings, saveSiteSettings } from "@/lib/db";

export async function GET() {
  try {
    const settings = await getSiteSettings();
    const { gmailAppPassword, ...publicSafeSettings } = settings || {};
    return NextResponse.json({
      settings: {
        ...publicSafeSettings,
        hasGmailPassword: Boolean(gmailAppPassword),
        gmailAppPassword: "",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const existing = await getSiteSettings();
    const merged = {
      ...existing,
      ...body,
      gmailAppPassword:
        typeof body?.gmailAppPassword === "string" && body.gmailAppPassword.trim() !== ""
          ? body.gmailAppPassword
          : existing?.gmailAppPassword || "",
    };
    delete merged.hasGmailPassword;
    await saveSiteSettings(merged);
    const { gmailAppPassword, ...safe } = merged;
    return NextResponse.json({
      message: "Settings saved successfully",
      settings: { ...safe, hasGmailPassword: Boolean(gmailAppPassword), gmailAppPassword: "" },
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
