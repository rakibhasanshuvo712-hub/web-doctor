import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { purgeExpiredLeads } from "@/db/cleanup";
import { leads } from "@/db/schema";
import { isAuthenticatedAdmin } from "@/lib/auth";

export const runtime = "nodejs";

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value == null ? "" : String(value);
  // Protect against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const authed = await isAuthenticatedAdmin();
  if (!authed) {
    return NextResponse.json({ error: "অনুমতি নেই। লগইন করুন।" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL সেট করা নেই।", leads: [] },
      { status: 503 }
    );
  }

  try {
    // Always purge leads older than 30 days before displaying/exporting
    await purgeExpiredLeads().catch(() => undefined);

    const db = getDb();
    const rows = await db
      .select({
        id: leads.id,
        name: leads.name,
        email: leads.email,
        phone: leads.phone,
        checkedUrl: leads.checkedUrl,
        overallScore: leads.overallScore,
        scoresJson: leads.scoresJson,
        createdAt: leads.createdAt,
      })
      .from(leads)
      .orderBy(desc(leads.createdAt))
      .limit(500);

    const url = new URL(request.url);
    if (url.searchParams.get("format") === "csv") {
      const header = ["Date", "Name", "Email", "Phone", "Checked URL", "Score"];
      const lines = [
        header.map(escapeCsvCell).join(","),
        ...rows.map((row) =>
          [
            row.createdAt instanceof Date
              ? row.createdAt.toISOString()
              : String(row.createdAt),
            row.name,
            row.email,
            row.phone ?? "",
            row.checkedUrl,
            row.overallScore,
          ]
            .map(escapeCsvCell)
            .join(",")
        ),
      ];
      return new NextResponse("\uFEFF" + lines.join("\r\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="sitesastho-leads-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    return NextResponse.json(
      { leads: rows },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "লিড তালিকা লোড করা যায়নি।" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const authed = await isAuthenticatedAdmin();
  if (!authed) {
    return NextResponse.json({ error: "অনুমতি নেই। লগইন করুন।" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL সেট করা নেই।" },
      { status: 503 }
    );
  }

  const url = new URL(request.url);
  const deleteAll = url.searchParams.get("all") === "true";
  const idParam = url.searchParams.get("id");

  try {
    const db = getDb();

    if (deleteAll) {
      const deleted = await db.delete(leads).returning({ id: leads.id });
      return NextResponse.json(
        { ok: true, deletedCount: deleted.length },
        { status: 200 }
      );
    }

    if (!idParam || !/^\d+$/.test(idParam)) {
      return NextResponse.json(
        { error: "সঠিক লিড ID পাওয়া যায়নি।" },
        { status: 400 }
      );
    }

    const numericId = Number.parseInt(idParam, 10);
    const deleted = await db
      .delete(leads)
      .where(eq(leads.id, numericId))
      .returning({ id: leads.id });

    if (deleted.length === 0) {
      return NextResponse.json(
        { error: "এই লিডটি খুঁজে পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, deletedId: numericId }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "লিড ডিলিট করা যায়নি। আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
