import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { LEAD_RETENTION_DAYS, purgeExpiredLeads } from "@/db/cleanup";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }

  try {
    const deletedCount = await purgeExpiredLeads();
    return NextResponse.json({
      ok: true,
      retentionDays: LEAD_RETENTION_DAYS,
      deletedCount,
      ranAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { error: "Cleanup failed." },
      { status: 500 }
    );
  }
}
