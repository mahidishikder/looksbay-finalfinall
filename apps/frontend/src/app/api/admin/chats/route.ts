import { NextResponse } from "next/server";
import { getChatSessions, deleteChatSession } from "@/lib/db";
import { getServerSession } from "@/lib/server-session";

async function requireAdmin() {
  const session = await getServerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return null;
}

export async function GET() {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;
    const sessions = await getChatSessions();
    return NextResponse.json({ sessions });
  } catch (error: unknown) {
    console.error("Admin chats GET error:", error);
    return NextResponse.json({ error: "Failed to fetch chat sessions" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const authError = await requireAdmin();
    if (authError) return authError;
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    await deleteChatSession(sessionId);
    return NextResponse.json({ success: true, message: "Chat session deleted" });
  } catch (error: unknown) {
    console.error("Admin chat DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete chat session" }, { status: 500 });
  }
}
