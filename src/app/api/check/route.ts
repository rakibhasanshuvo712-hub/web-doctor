import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site.config";
import { runWebsiteCheck } from "@/lib/checker";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { assertSafeUrl, normalizeUrlInput } from "@/lib/ssrf";

export const runtime = "nodejs";
export const maxDuration = 60;

const requestSchema = z.object({
  url: z.string().trim().min(1, "অনুগ্রহ করে একটি ওয়েবসাইটের URL লিখুন।").max(500),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(
    `check:${ip}`,
    siteConfig.limits.checksPerIpPerHour,
    60 * 60 * 1000
  );

  if (!rl.allowed) {
    const minutes = Math.max(1, Math.ceil(rl.retryAfterSeconds / 60));
    return NextResponse.json(
      {
        error: `আপনি ঘণ্টায় সর্বোচ্চ ${siteConfig.limits.checksPerIpPerHour}টি ওয়েবসাইট চেক করতে পারবেন। অনুগ্রহ করে প্রায় ${minutes} মিনিট পর আবার চেষ্টা করুন।`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "অনুরোধটি সঠিক ফরম্যাটে নেই।" },
      { status: 400 }
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক URL দিন।" },
      { status: 400 }
    );
  }

  let normalizedUrl: string;
  try {
    normalizedUrl = normalizeUrlInput(parsed.data.url);
    await assertSafeUrl(normalizedUrl);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "সঠিক ওয়েবসাইটের ঠিকানা দিন, যেমন: example.com",
      },
      { status: 400 }
    );
  }

  try {
    const report = await runWebsiteCheck(normalizedUrl);
    return NextResponse.json(report, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-RateLimit-Remaining": String(rl.remaining),
      },
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "এই মুহূর্তে ওয়েবসাইটটি পরীক্ষা করা যায়নি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।",
      },
      { status: 500 }
    );
  }
}
