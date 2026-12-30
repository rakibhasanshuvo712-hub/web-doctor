import { NextResponse } from "next/server";
import { z } from "zod";
import { siteConfig } from "@/config/site.config";
import {
  createSessionToken,
  getAdminCookieOptions,
  isAdminConfigured,
  verifyAdminPassword,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const loginSchema = z.object({
  password: z.string().min(1, "পাসওয়ার্ড লিখুন।").max(200),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(
    `admin-login:${ip}`,
    siteConfig.limits.adminLoginsPerIpPer15Min,
    15 * 60 * 1000
  );

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "সার্ভারে ADMIN_PASSWORD সেট করা হয়নি।" },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য দিন।" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "পাসওয়ার্ড লিখুন।" },
      { status: 400 }
    );
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    return NextResponse.json(
      { error: "পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।" },
      { status: 401 }
    );
  }

  const token = createSessionToken();
  if (!token) {
    return NextResponse.json(
      { error: "সেশন তৈরি করা যায়নি।" },
      { status: 500 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({ ...getAdminCookieOptions(), value: token });
  return response;
}
