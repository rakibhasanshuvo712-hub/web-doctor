import { and, eq, gt } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site.config";
import { getDb, isDatabaseConfigured } from "@/db";
import { purgeExpiredLeads } from "@/db/cleanup";
import { leads } from "@/db/schema";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const leadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "অনুগ্রহ করে আপনার নাম লিখুন।")
    .max(100, "নামটি অনেক বড়।"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।")
    .max(180),
  phone: z
    .string()
    .trim()
    .max(30, "ফোন নম্বরটি অনেক বড়।")
    .optional()
    .or(z.literal("")),
  checkedUrl: z
    .string()
    .trim()
    .url("সঠিক URL পাওয়া যায়নি।")
    .max(500),
  overallScore: z.number().int().min(0).max(100),
  scores: z.record(z.string(), z.number().nullable()).optional(),
  consent: z.literal(true, {
    message: "রিপোর্ট পেতে আপনার সম্মতি প্রয়োজন।",
  }),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(
    `lead:${ip}`,
    siteConfig.limits.leadsPerIpPerHour,
    60 * 60 * 1000
  );

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনেকবার অনুরোধ পাঠানো হয়েছে। একটু পর আবার চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "ফর্মের তথ্যগুলো আবার যাচাই করুন।" },
      { status: 400 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "ডাটাবেস এখনও সেটআপ করা হয়নি (DATABASE_URL নেই)। অনুগ্রহ করে সরাসরি WhatsApp বা Facebook-এ যোগাযোগ করুন।",
      },
      { status: 503 }
    );
  }

  const { name, email, phone, checkedUrl, overallScore, scores } = parsed.data;
  const cleanPhone = phone && phone.length > 0 ? phone : null;

  try {
    const db = getDb();
    // Opportunistically delete expired leads older than 30 days
    await purgeExpiredLeads().catch(() => undefined);
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

    const existing = await db
      .select({ id: leads.id })
      .from(leads)
      .where(
        and(
          eq(leads.email, email),
          eq(leads.checkedUrl, checkedUrl),
          gt(leads.createdAt, tenMinutesAgo)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        {
          ok: true,
          duplicate: true,
          message: "আপনার অনুরোধটি ইতিমধ্যে আমাদের কাছে আছে। ধন্যবাদ!",
        },
        { status: 200 }
      );
    }

    await db.insert(leads).values({
      name,
      email,
      phone: cleanPhone,
      checkedUrl,
      overallScore,
      scoresJson: scores ? JSON.stringify(scores) : null,
    });

    return NextResponse.json(
      {
        ok: true,
        message: "ধন্যবাদ! আপনার রিপোর্টের অনুরোধ সংরক্ষিত হয়েছে। আমরা দ্রুত যোগাযোগ করব।",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "তথ্য সংরক্ষণ করা যায়নি। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন অথবা WhatsApp-এ মেসেজ করুন।",
      },
      { status: 500 }
    );
  }
}
