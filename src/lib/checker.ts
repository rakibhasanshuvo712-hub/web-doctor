import { siteConfig } from "@/config/site.config";
import { generateBengaliSummary } from "./ai-summary";
import { safeFetch } from "./ssrf";
import type {
  CheckDetail,
  CheckResult,
  HealthReport,
  PageSpeedData,
  PageSpeedSuggestion,
} from "./types";

interface HtmlSnapshot {
  html: string;
  finalUrl: string;
  statusCode: number;
  redirectCount: number;
  ttfbMs: number;
  headers: Headers;
}

const AUDIT_BN_MAP: Record<string, { title: string; descriptionBn: string }> = {
  "render-blocking-resources": {
    title: "Render-blocking CSS/JS",
    descriptionBn: "পেজ লোড হওয়ার আগেই কিছু ফাইল আটকে রাখছে — এগুলো কমালে সাইট দ্রুত খুলবে।",
  },
  "unused-javascript": {
    title: "অব্যবহৃত JavaScript",
    descriptionBn: "দরকারের চেয়ে বেশি কোড লোড হচ্ছে, যা মোবাইল ফোন ধীর করে দেয়।",
  },
  "unused-css-rules": {
    title: "অব্যবহৃত CSS",
    descriptionBn: "অপ্রয়োজনীয় ডিজাইন ফাইল বাদ দিলে পেজ হালকা ও দ্রুত হবে।",
  },
  "offscreen-images": {
    title: "ছবির Lazy-loading",
    descriptionBn: "নিচের দিকের ছবিগুলো পরে লোড করলে প্রথম স্ক্রিন দ্রুত দেখা যাবে।",
  },
  "uses-optimized-images": {
    title: "ছবি কম্প্রেস করুন",
    descriptionBn: "বড় সাইজের ছবির কারণে মোবাইল ডেটা ও সময় বেশি লাগছে।",
  },
  "modern-image-formats": {
    title: "WebP/AVIF ছবি ব্যবহার",
    descriptionBn: "আধুনিক ফরম্যাটে ছবি দিলে মান ঠিক রেখেই সাইজ অনেক কমে যায়।",
  },
  "uses-responsive-images": {
    title: "সঠিক মাপের ছবি",
    descriptionBn: "মোবাইল স্ক্রিনের জন্য অতিরিক্ত বড় ছবি লোড হচ্ছে।",
  },
  "uses-text-compression": {
    title: "Text Compression (Gzip/Brotli)",
    descriptionBn: "সার্ভারে কমপ্রেশন চালু করলে পেজের ফাইল ছোট হয়ে দ্রুত আসে।",
  },
  "server-response-time": {
    title: "সার্ভারের জবাব দিতে দেরি",
    descriptionBn: "হোস্টিং বা ব্যাকএন্ড ধীর — ক্যাশিং বা ভালো হোস্টিং দরকার হতে পারে।",
  },
  "largest-contentful-paint-element": {
    title: "মূল কন্টেন্ট লোডে দেরি (LCP)",
    descriptionBn: "প্রথম বড় ছবি বা লেখা আসতে দেরি হলে ভিজিটর চলে যাওয়ার ঝুঁকি থাকে।",
  },
  "total-byte-weight": {
    title: "পেজের মোট ওজন বেশি",
    descriptionBn: "মোট ফাইল সাইজ কমালে দুর্বল নেটওয়ার্কেও সাইট সহজে খুলবে।",
  },
  "uses-long-cache-ttl": {
    title: "Browser Caching",
    descriptionBn: "ক্যাশ সেট করলে দ্বিতীয়বার ভিজিটে সাইট অনেক দ্রুত খুলবে।",
  },
  "unminified-javascript": {
    title: "JavaScript মিনিফাই করুন",
    descriptionBn: "কোড ছোট করে পাঠালে ডাউনলোড সময় কমে।",
  },
  "unminified-css": {
    title: "CSS মিনিফাই করুন",
    descriptionBn: "স্টাইল ফাইল ছোট করলে সাইট তাড়াতাড়ি তৈরি হয়।",
  },
};

function stripTags(input: string): string {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function extractMetaContent(html: string, nameOrProp: string): string | null {
  const metaTags = html.match(/<meta\s[^>]*>/gi) ?? [];
  const target = nameOrProp.toLowerCase();
  for (const tag of metaTags) {
    const nameMatch = tag.match(/\b(?:name|property)\s*=\s*["']([^"']+)["']/i);
    if (nameMatch && nameMatch[1].trim().toLowerCase() === target) {
      const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
      return contentMatch ? contentMatch[1].trim() : "";
    }
  }
  return null;
}

function hasFavicon(html: string): boolean {
  const linkTags = html.match(/<link\s[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const relMatch = tag.match(/\brel\s*=\s*["']([^"']+)["']/i);
    if (!relMatch) continue;
    const rel = relMatch[1].toLowerCase();
    if (
      rel.includes("icon") ||
      rel.includes("apple-touch-icon") ||
      rel.includes("shortcut icon")
    ) {
      return true;
    }
  }
  return false;
}

function evaluateAvailability(snapshot: HtmlSnapshot | null, fetchError?: string): CheckResult {
  if (!snapshot) {
    return {
      id: "availability",
      code: "CHK-01",
      title: "Page Availability",
      titleBn: "সাইট খুলছে কিনা",
      status: "fail",
      score: 0,
      metric: "Error",
      summary:
        fetchError ||
        "ওয়েবসাইটটি এই মুহূর্তে খোলা যায়নি বা সার্ভার আমাদের চেকার ব্লক করেছে।",
    };
  }

  const { statusCode, redirectCount } = snapshot;
  const details: CheckDetail[] = [
    {
      label: "HTTP Status",
      value: String(statusCode),
      ok: statusCode >= 200 && statusCode < 300,
    },
    {
      label: "Redirect সংখ্যা",
      value: `${redirectCount} বার`,
      ok: redirectCount <= 2,
    },
  ];

  if (statusCode >= 200 && statusCode < 300) {
    if (redirectCount > 2) {
      return {
        id: "availability",
        code: "CHK-01",
        title: "Page Availability",
        titleBn: "সাইট খুলছে কিনা",
        status: "warning",
        score: 75,
        metric: `${statusCode} OK`,
        summary: "সাইট খুলছে, কিন্তু একাধিকবার redirect হওয়ায় প্রথম লোডে সময় বেশি লাগছে।",
        details,
      };
    }
    return {
      id: "availability",
      code: "CHK-01",
      title: "Page Availability",
      titleBn: "সাইট খুলছে কিনা",
      status: "pass",
      score: 100,
      metric: `${statusCode} OK`,
      summary: "আপনার ওয়েবসাইট স্বাভাবিকভাবে লোড হচ্ছে — গ্রাহকরা সহজে প্রবেশ করতে পারবেন।",
      details,
    };
  }

  if (statusCode === 403 || statusCode === 429) {
    return {
      id: "availability",
      code: "CHK-01",
      title: "Page Availability",
      titleBn: "সাইট খুলছে কিনা",
      status: "warning",
      score: 50,
      metric: `${statusCode}`,
      summary:
        "সাইটটি অটোমেটেড বট ব্লক করছে (Firewall/Cloudflare)। সাধারণ গ্রাহকদের জন্য খোলা থাকতে পারে।",
      details,
    };
  }

  return {
    id: "availability",
    code: "CHK-01",
    title: "Page Availability",
    titleBn: "সাইট খুলছে কিনা",
    status: "fail",
    score: 20,
    metric: `${statusCode}`,
    summary: `সার্ভার ${statusCode} এরর দিয়েছে — সাইট ভিজিট করলে গ্রাহকরা পেজ দেখতে পাবেন না।`,
    details,
  };
}

function evaluateResponseTime(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot) {
    return {
      id: "response",
      code: "CHK-02",
      title: "Response Time (TTFB)",
      titleBn: "সার্ভার রেসপন্স সময়",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ সার্ভার থেকে রেসপন্স পাওয়া যায়নি।",
    };
  }

  const ms = snapshot.ttfbMs;
  const label = ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
  const details: CheckDetail[] = [
    { label: "আনুমানিক TTFB", value: label, ok: ms <= 800 },
  ];

  if (ms <= 600) {
    return {
      id: "response",
      code: "CHK-02",
      title: "Response Time (TTFB)",
      titleBn: "সার্ভার রেসপন্স সময়",
      status: "pass",
      score: 100,
      metric: label,
      summary: "সার্ভার খুব দ্রুত সাড়া দিচ্ছে — গ্রাহকদের অপেক্ষা করতে হবে না।",
      details,
    };
  }
  if (ms <= 1400) {
    return {
      id: "response",
      code: "CHK-02",
      title: "Response Time (TTFB)",
      titleBn: "সার্ভার রেসপন্স সময়",
      status: "warning",
      score: 65,
      metric: label,
      summary: "সার্ভারের জবাব কিছুটা ধীর — ক্যাশিং বা ভালো হোস্টিং হলে আরও দ্রুত হবে।",
      details,
    };
  }
  return {
    id: "response",
    code: "CHK-02",
    title: "Response Time (TTFB)",
    titleBn: "সার্ভার রেসপন্স সময়",
    status: "fail",
    score: 30,
    metric: label,
    summary: "সার্ভার সাড়া দিতে অনেক দেরি করছে — সাইট স্লো হলে গ্রাহকরা ফিরে যান।",
    details,
  };
}

async function evaluateHttps(targetUrl: string, snapshot: HtmlSnapshot | null): Promise<CheckResult> {
  const effectiveUrl = snapshot?.finalUrl ?? targetUrl;
  const isHttps = effectiveUrl.toLowerCase().startsWith("https://");

  if (!isHttps) {
    return {
      id: "https",
      code: "CHK-03",
      title: "HTTPS Security",
      titleBn: "নিরাপদ HTTPS সংযোগ",
      status: "fail",
      score: 0,
      metric: "HTTP (অনিরাপদ)",
      summary: "HTTPS নেই — ব্রাউজার গ্রাহককে 'Not Secure' সতর্কতা দেখাবে, এতে বিশ্বাস কমে।",
      details: [{ label: "SSL/HTTPS", value: "চালু নেই", ok: false }],
    };
  }

  let redirectsToHttps: boolean | null = null;
  try {
    const u = new URL(effectiveUrl);
    const httpUrl = `http://${u.host}${u.pathname}${u.search}`;
    const res = await safeFetch(httpUrl, {
      timeoutMs: 6000,
      maxRedirects: 3,
      method: "HEAD",
    });
    await res.response.body?.cancel().catch(() => undefined);
    redirectsToHttps = res.finalUrl.toLowerCase().startsWith("https://");
  } catch {
    redirectsToHttps = null;
  }

  if (redirectsToHttps === false) {
    return {
      id: "https",
      code: "CHK-03",
      title: "HTTPS Security",
      titleBn: "নিরাপদ HTTPS সংযোগ",
      status: "warning",
      score: 70,
      metric: "Redirect নেই",
      summary:
        "HTTPS আছে, কিন্তু কেউ http:// দিয়ে ঢুকলে অটোমেটিক নিরাপদ পেজে যাচ্ছে না।",
      details: [
        { label: "SSL/HTTPS", value: "চালু আছে", ok: true },
        { label: "HTTP → HTTPS Redirect", value: "হচ্ছে না", ok: false },
      ],
    };
  }

  return {
    id: "https",
    code: "CHK-03",
    title: "HTTPS Security",
    titleBn: "নিরাপদ HTTPS সংযোগ",
    status: "pass",
    score: 100,
    metric: "সুরক্ষিত",
    summary:
      redirectsToHttps === true
        ? "HTTPS চালু আছে এবং http:// থেকেও নিরাপদে redirect হচ্ছে।"
        : "আপনার সাইট নিরাপদ HTTPS সংযোগ ব্যবহার করছে — গ্রাহকের তথ্য সুরক্ষিত।",
    details: [
      { label: "SSL/HTTPS", value: "চালু আছে", ok: true },
      {
        label: "HTTP → HTTPS Redirect",
        value: redirectsToHttps === true ? "হচ্ছে" : "যাচাই করা যায়নি",
        ok: true,
      },
    ],
  };
}

function evaluateMobile(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot || !snapshot.html) {
    return {
      id: "mobile",
      code: "CHK-04",
      title: "Mobile Friendly",
      titleBn: "মোবাইলে ঠিকমতো দেখায় কিনা",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ পেজের HTML পড়া যায়নি।",
    };
  }

  const viewport = extractMetaContent(snapshot.html, "viewport");
  const hasWidthDevice =
    typeof viewport === "string" && viewport.toLowerCase().includes("width=device-width");

  if (viewport && hasWidthDevice) {
    return {
      id: "mobile",
      code: "CHK-04",
      title: "Mobile Friendly",
      titleBn: "মোবাইলে ঠিকমতো দেখায় কিনা",
      status: "pass",
      score: 100,
      metric: "Viewport OK",
      summary: "মোবাইল ভিউপোর্ট সেট করা আছে — ফোনে সাইট স্ক্রিনের মাপে সাজবে।",
      details: [{ label: "Viewport Meta", value: viewport.slice(0, 60), ok: true }],
    };
  }

  if (viewport) {
    return {
      id: "mobile",
      code: "CHK-04",
      title: "Mobile Friendly",
      titleBn: "মোবাইলে ঠিকমতো দেখায় কিনা",
      status: "warning",
      score: 60,
      metric: "অসম্পূর্ণ",
      summary: "Viewport ট্যাগ আছে কিন্তু 'width=device-width' নেই — কিছু ফোনে লেখা ছোট দেখাতে পারে।",
      details: [{ label: "Viewport Meta", value: viewport.slice(0, 60), ok: false }],
    };
  }

  return {
    id: "mobile",
    code: "CHK-04",
    title: "Mobile Friendly",
    titleBn: "মোবাইলে ঠিকমতো দেখায় কিনা",
    status: "fail",
    score: 15,
    metric: "নেই",
    summary:
      "বাংলাদেশের বেশিরভাগ ভিজিটর মোবাইল থেকে আসেন — Viewport না থাকায় সাইট ফোনে ভেঙে দেখাবে।",
    details: [{ label: "Viewport Meta", value: "পাওয়া যায়নি", ok: false }],
  };
}

function evaluateSeo(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot || !snapshot.html) {
    return {
      id: "seo",
      code: "CHK-05",
      title: "SEO Basics",
      titleBn: "গুগল সার্চের বেসিক (SEO)",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ পেজের HTML পড়া যায়নি।",
    };
  }

  const html = snapshot.html;
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const titleText = titleMatch ? stripTags(titleMatch[1]) : "";
  const description = extractMetaContent(html, "description") ?? "";
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const h1Text = h1Match ? stripTags(h1Match[1]) : "";
  const favicon = hasFavicon(html);

  const items: CheckDetail[] = [
    {
      label: "Title ট্যাগ",
      value: titleText ? `${titleText.slice(0, 32)}${titleText.length > 32 ? "…" : ""}` : "নেই",
      ok: titleText.length >= 5,
    },
    {
      label: "Meta Description",
      value: description
        ? `${description.length} অক্ষর`
        : "নেই",
      ok: description.length >= 40,
    },
    {
      label: "H1 হেডিং",
      value: h1Text ? `${h1Text.slice(0, 28)}${h1Text.length > 28 ? "…" : ""}` : "নেই",
      ok: h1Text.length >= 2,
    },
    {
      label: "Favicon (ট্যাব আইকন)",
      value: favicon ? "আছে" : "নেই",
      ok: favicon,
    },
  ];

  const passedCount = items.filter((i) => i.ok).length;
  const score = Math.round((passedCount / items.length) * 100);

  if (passedCount === 4) {
    return {
      id: "seo",
      code: "CHK-05",
      title: "SEO Basics",
      titleBn: "গুগল সার্চের বেসিক (SEO)",
      status: "pass",
      score,
      metric: "4/4 ঠিক",
      summary: "গুগলে আপনার সাইট সুন্দরভাবে দেখানোর জন্য প্রয়োজনীয় বেসিক ট্যাগগুলো ঠিক আছে।",
      details: items,
    };
  }

  if (passedCount >= 2) {
    return {
      id: "seo",
      code: "CHK-05",
      title: "SEO Basics",
      titleBn: "গুগল সার্চের বেসিক (SEO)",
      status: "warning",
      score,
      metric: `${passedCount}/4 ঠিক`,
      summary: "কিছু SEO তথ্য বাদ পড়েছে — এগুলো ঠিক করলে গুগল সার্চে বেশি গ্রাহক আপনাকে পাবেন।",
      details: items,
    };
  }

  return {
    id: "seo",
    code: "CHK-05",
    title: "SEO Basics",
    titleBn: "গুগল সার্চের বেসিক (SEO)",
    status: "fail",
    score,
    metric: `${passedCount}/4 ঠিক`,
    summary: "মূল SEO ট্যাগগুলো নেই — এতে গুগল সার্চে আপনার ব্যবসা খুঁজে পাওয়া কঠিন হবে।",
    details: items,
  };
}

function evaluateSecurityHeaders(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot) {
    return {
      id: "security",
      code: "CHK-06",
      title: "Security Headers",
      titleBn: "বেসিক নিরাপত্তা হেডার",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ সার্ভার হেডার পাওয়া যায়নি।",
    };
  }

  const xcto = snapshot.headers.get("x-content-type-options");
  const xfo = snapshot.headers.get("x-frame-options");
  const csp = snapshot.headers.get("content-security-policy");

  const hasXcto = Boolean(xcto && xcto.toLowerCase().includes("nosniff"));
  const hasXfo = Boolean(xfo) || Boolean(csp && csp.toLowerCase().includes("frame-ancestors"));

  const details: CheckDetail[] = [
    {
      label: "X-Content-Type-Options",
      value: hasXcto ? "nosniff" : "নেই",
      ok: hasXcto,
    },
    {
      label: "X-Frame-Options",
      value: xfo ? xfo : hasXfo ? "CSP frame-ancestors" : "নেই",
      ok: hasXfo,
    },
  ];

  if (hasXcto && hasXfo) {
    return {
      id: "security",
      code: "CHK-06",
      title: "Security Headers",
      titleBn: "বেসিক নিরাপত্তা হেডার",
      status: "pass",
      score: 100,
      metric: "2/2 আছে",
      summary: "জরুরি নিরাপত্তা হেডারগুলো সেট করা আছে — সাধারণ ব্রাউজার অ্যাটাকের ঝুঁকি কম।",
      details,
    };
  }

  if (hasXcto || hasXfo) {
    return {
      id: "security",
      code: "CHK-06",
      title: "Security Headers",
      titleBn: "বেসিক নিরাপত্তা হেডার",
      status: "warning",
      score: 65,
      metric: "1/2 আছে",
      summary: "একটি নিরাপত্তা হেডার নেই — এটি যোগ করলে সাইট আরও সুরক্ষিত থাকবে।",
      details,
    };
  }

  return {
    id: "security",
    code: "CHK-06",
    title: "Security Headers",
    titleBn: "বেসিক নিরাপত্তা হেডার",
    status: "warning",
    score: 35,
    metric: "0/2 আছে",
    summary:
      "নিরাপত্তা হেডার পাওয়া যায়নি — ক্লিকজ্যাকিং বা স্ক্রিপ্ট ঝুঁকি কমাতে এগুলো সেট করা উচিত।",
    details,
  };
}

async function fetchPageSpeed(
  targetUrl: string
): Promise<{ check: CheckResult; data: PageSpeedData | null }> {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();
  const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  endpoint.searchParams.set("url", targetUrl);
  endpoint.searchParams.set("strategy", "mobile");
  endpoint.searchParams.set("category", "performance");
  if (apiKey) {
    endpoint.searchParams.set("key", apiKey);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), siteConfig.limits.pageSpeedTimeoutMs);

  try {
    const res = await fetch(endpoint.toString(), {
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        data: null,
        check: {
          id: "pagespeed",
          code: "CHK-07",
          title: "Mobile Speed (PageSpeed)",
          titleBn: "মোবাইল স্পিড (Google PageSpeed)",
          status: "unavailable",
          score: null,
          metric: "মাপা যায়নি",
          summary:
            res.status === 429
              ? "এইটা মাপা যায়নি (Google PageSpeed-এর ফ্রি লিমিট শেষ হয়েছে, একটু পর চেষ্টা করুন)।"
              : "এইটা মাপা যায়নি — Google PageSpeed এই মুহূর্তে ফলাফল দিতে পারেনি।",
        },
      };
    }

    const json = (await res.json()) as {
      lighthouseResult?: {
        categories?: { performance?: { score?: number | null } };
        audits?: Record<
          string,
          {
            score?: number | null;
            title?: string;
            displayValue?: string;
            details?: { overallSavingsMs?: number };
          }
        >;
      };
    };

    const lh = json.lighthouseResult;
    const rawScore = lh?.categories?.performance?.score;
    if (typeof rawScore !== "number") {
      return {
        data: null,
        check: {
          id: "pagespeed",
          code: "CHK-07",
          title: "Mobile Speed (PageSpeed)",
          titleBn: "মোবাইল স্পিড (Google PageSpeed)",
          status: "unavailable",
          score: null,
          metric: "মাপা যায়নি",
          summary: "এইটা মাপা যায়নি — Google PageSpeed থেকে সম্পূর্ণ স্কোর পাওয়া যায়নি।",
        },
      };
    }

    const perfScore = Math.round(rawScore * 100);
    const audits = lh?.audits ?? {};
    const lcp = audits["largest-contentful-paint"]?.displayValue ?? "N/A";
    const cls = audits["cumulative-layout-shift"]?.displayValue ?? "N/A";
    const tbt = audits["total-blocking-time"]?.displayValue ?? "N/A";
    const fcp = audits["first-contentful-paint"]?.displayValue ?? "N/A";

    const suggestions: PageSpeedSuggestion[] = Object.entries(AUDIT_BN_MAP)
      .map(([id, info]) => {
        const audit = audits[id];
        if (!audit || typeof audit.score !== "number" || audit.score >= 0.9) return null;
        return {
          title: info.title,
          displayValue: audit.displayValue,
          descriptionBn: info.descriptionBn,
          savings: audit.details?.overallSavingsMs ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.savings - a.savings)
      .slice(0, 5)
      .map(({ title, displayValue, descriptionBn }) => ({
        title,
        displayValue,
        descriptionBn,
      }));

    const data: PageSpeedData = {
      performanceScore: perfScore,
      lcp,
      cls,
      tbt,
      fcp,
      suggestions,
    };

    const details: CheckDetail[] = [
      { label: "LCP (মূল কন্টেন্ট)", value: lcp, ok: (audits["largest-contentful-paint"]?.score ?? 1) >= 0.5 },
      { label: "CLS (লেআউট স্থিতি)", value: cls, ok: (audits["cumulative-layout-shift"]?.score ?? 1) >= 0.5 },
      { label: "TBT (ব্লকিং সময়)", value: tbt, ok: (audits["total-blocking-time"]?.score ?? 1) >= 0.5 },
    ];

    if (perfScore >= 85) {
      return {
        data,
        check: {
          id: "pagespeed",
          code: "CHK-07",
          title: "Mobile Speed (PageSpeed)",
          titleBn: "মোবাইল স্পিড (Google PageSpeed)",
          status: "pass",
          score: perfScore,
          metric: `${perfScore}/100`,
          summary: "মোবাইলে আপনার সাইট বেশ দ্রুত — ভিজিটররা বিরক্ত হবেন না।",
          details,
        },
      };
    }

    if (perfScore >= 50) {
      return {
        data,
        check: {
          id: "pagespeed",
          code: "CHK-07",
          title: "Mobile Speed (PageSpeed)",
          titleBn: "মোবাইল স্পিড (Google PageSpeed)",
          status: "warning",
          score: perfScore,
          metric: `${perfScore}/100`,
          summary: "স্পিড মাঝারি — আরেকটু অপ্টিমাইজ করলে বিক্রি ও র‍্যাঙ্কিং বাড়বে।",
          details,
        },
      };
    }

    return {
      data,
      check: {
        id: "pagespeed",
        code: "CHK-07",
        title: "Mobile Speed (PageSpeed)",
        titleBn: "মোবাইল স্পিড (Google PageSpeed)",
        status: "fail",
        score: perfScore,
        metric: `${perfScore}/100`,
        summary: "সাইট মোবাইলে অনেক স্লো — দেরিতে খুললে গ্রাহক না কিনেই চলে যান।",
        details,
      },
    };
  } catch {
    return {
      data: null,
      check: {
        id: "pagespeed",
        code: "CHK-07",
        title: "Mobile Speed (PageSpeed)",
        titleBn: "মোবাইল স্পিড (Google PageSpeed)",
        status: "unavailable",
        score: null,
        metric: "মাপা যায়নি",
        summary: "এইটা মাপা যায়নি (সময় শেষ হয়েছে বা নেটওয়ার্ক সমস্যা হয়েছে)।",
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchHtmlSnapshot(
  url: string
): Promise<{ snapshot: HtmlSnapshot | null; error?: string }> {
  try {
    const result = await safeFetch(url, {
      timeoutMs: siteConfig.limits.externalFetchTimeoutMs,
      maxRedirects: 5,
      method: "GET",
    });

    const contentType = result.response.headers.get("content-type") ?? "";
    let html = "";
    if (contentType.includes("text/html") || contentType.includes("application/xhtml")) {
      // Limit HTML reading to 512KB so huge pages never spike memory
      const reader = result.response.body?.getReader();
      if (reader) {
        const decoder = new TextDecoder("utf-8");
        let received = 0;
        const maxBytes = 512 * 1024;
        while (received < maxBytes) {
          const { done, value } = await reader.read();
          if (done) break;
          received += value.byteLength;
          html += decoder.decode(value, { stream: true });
        }
        await reader.cancel().catch(() => undefined);
      }
    } else {
      await result.response.body?.cancel().catch(() => undefined);
    }

    return {
      snapshot: {
        html,
        finalUrl: result.finalUrl,
        statusCode: result.response.status,
        redirectCount: result.redirectCount,
        ttfbMs: result.ttfbMs,
        headers: result.response.headers,
      },
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return {
        snapshot: null,
        error: "সাইটটি উত্তর দিতে অনেক দেরি করেছে (Timeout)। একটু পর আবার চেষ্টা করুন।",
      };
    }
    return {
      snapshot: null,
      error:
        err instanceof Error
          ? err.message
          : "ওয়েবসাইটে সংযোগ করা যায়নি। ঠিকানাটি সঠিক কিনা দেখুন।",
    };
  }
}

function getGradeAndVerdict(score: number): { gradeBn: string; verdictBn: string } {
  if (score >= 85) {
    return {
      gradeBn: "চমৎকার",
      verdictBn: "আপনার ওয়েবসাইটের স্বাস্থ্য বেশ ভালো — ছোটখাটো উন্নতি করলেই পারফেক্ট!",
    };
  }
  if (score >= 65) {
    return {
      gradeBn: "মাঝারি",
      verdictBn: "কাজ চলছে, কিন্তু কিছু জরুরি জায়গায় উন্নতি করলে গ্রাহক ও বিক্রি বাড়বে।",
    };
  }
  if (score >= 45) {
    return {
      gradeBn: "মনোযোগ দরকার",
      verdictBn: "কয়েকটি বড় সমস্যা পাওয়া গেছে যা আপনার ভিজিটর ও গুগল র‍্যাঙ্কিং কমাচ্ছে।",
    };
  }
  return {
    gradeBn: "জরুরি মেরামত দরকার",
    verdictBn: "আপনার ওয়েবসাইট গ্রাহক হারাচ্ছে — দ্রুত এই সমস্যাগুলো ঠিক করা প্রয়োজন।",
  };
}

async function evaluateLinksAndButtons(snapshot: HtmlSnapshot | null): Promise<CheckResult> {
  if (!snapshot || !snapshot.html) {
    return {
      id: "links",
      code: "CHK-08",
      title: "Links & Buttons",
      titleBn: "লিংক ও বাটন ঠিকমতো কাজ করছে কিনা",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ পেজের HTML পড়া যায়নি।",
    };
  }

  const html = snapshot.html;
  const baseUrl = new URL(snapshot.finalUrl);
  const anchorTags = html.match(/<a\b[^>]*>([\s\S]*?)<\/a>/gi) ?? [];
  const buttonTags = html.match(/<button\b[^>]*>([\s\S]*?)<\/button>/gi) ?? [];

  let internalCount = 0;
  let emptyLinkCount = 0;
  const externalHosts = new Set<string>();
  const sampleUrls = new Set<string>();

  for (const tag of anchorTags) {
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i);
    const href = hrefMatch ? hrefMatch[1].trim() : "";

    if (!href || href === "#" || /^javascript:/i.test(href)) {
      emptyLinkCount += 1;
      continue;
    }
    if (/^(mailto:|tel:|sms:)/i.test(href)) {
      continue;
    }

    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
      if (resolved.hostname.toLowerCase() === baseUrl.hostname.toLowerCase()) {
        internalCount += 1;
      } else {
        externalHosts.add(resolved.hostname.toLowerCase());
      }
      if (sampleUrls.size < 4 && resolved.href !== snapshot.finalUrl) {
        sampleUrls.add(resolved.href);
      }
    } catch {
      emptyLinkCount += 1;
    }
  }

  // Count buttons with no visible text and no aria-label
  let unlabeledButtons = 0;
  for (const btn of buttonTags) {
    const inner = stripTags(btn.replace(/^<button\b[^>]*>/i, "").replace(/<\/button>$/i, ""));
    const hasAria = /\baria-label\s*=\s*["'][^"']+["']/i.test(btn);
    if (!inner && !hasAria && !/<svg|<img/i.test(btn)) {
      unlabeledButtons += 1;
    }
  }

  // Probe up to 4 sample links in parallel to catch real 404/5xx broken links
  let brokenProbed = 0;
  let probedCount = 0;
  if (sampleUrls.size > 0) {
    const checks = await Promise.allSettled(
      Array.from(sampleUrls).map(async (target) => {
        const res = await safeFetch(target, {
          timeoutMs: 3500,
          maxRedirects: 3,
          method: "HEAD",
        });
        await res.response.body?.cancel().catch(() => undefined);
        return res.response.status;
      })
    );
    for (const outcome of checks) {
      if (outcome.status === "fulfilled") {
        probedCount += 1;
        if (outcome.value === 404 || outcome.value >= 500) {
          brokenProbed += 1;
        }
      }
    }
  }

  const extCount = externalHosts.size;
  const details: CheckDetail[] = [
    { label: "অভ্যন্তরীণ লিংক", value: `${internalCount}টি`, ok: true },
    {
      label: "বাইরের ওয়েবসাইট লিংক",
      value: `${extCount}টি ডোমেইন`,
      ok: extCount <= 5,
    },
    {
      label: "খালি বা '#' লিংক",
      value: `${emptyLinkCount}টি`,
      ok: emptyLinkCount <= 2,
    },
    {
      label: "ভাঙা লিংক (নমুনা যাচাই)",
      value: probedCount > 0 ? `${brokenProbed}/${probedCount} ভাঙা` : "চেক করা যায়নি",
      ok: brokenProbed === 0,
    },
  ];
  if (unlabeledButtons > 0) {
    details.push({ label: "অস্পষ্ট বাটন", value: `${unlabeledButtons}টি`, ok: false });
  }

  let score = 100;
  if (brokenProbed > 0) score -= Math.min(45, brokenProbed * 25);
  if (emptyLinkCount > 2) score -= Math.min(25, (emptyLinkCount - 2) * 5);
  if (extCount > 6) score -= 15;
  if (unlabeledButtons > 0) score -= Math.min(15, unlabeledButtons * 5);
  score = Math.max(0, score);

  if (score >= 85) {
    return {
      id: "links",
      code: "CHK-08",
      title: "Links & Buttons",
      titleBn: "লিংক ও বাটন ঠিকমতো কাজ করছে কিনা",
      status: "pass",
      score,
      metric: extCount > 0 ? `${extCount}টি বাইরের সাইট` : "সব ঠিক আছে",
      summary:
        "লিংক ও বাটনগুলো পরিষ্কার দেখাচ্ছে এবং পরীক্ষিত নমুনা লিংকে কোনো ভাঙা পেজ পাওয়া যায়নি।",
      details,
    };
  }

  if (score >= 55) {
    return {
      id: "links",
      code: "CHK-08",
      title: "Links & Buttons",
      titleBn: "লিংক ও বাটন ঠিকমতো কাজ করছে কিনা",
      status: "warning",
      score,
      metric: brokenProbed > 0 ? `${brokenProbed}টি ভাঙা` : `${emptyLinkCount}টি খালি লিংক`,
      summary:
        extCount > 6
          ? `এই পেজ থেকে ${extCount}টি আলাদা বাইরের ওয়েবসাইটে লিংক যাচ্ছে — অপ্রয়োজনীয় লিংক কমালে গ্রাহক আপনার সাইটেই থাকবেন।`
          : "কিছু খালি (#) লিংক বা অস্পষ্ট বাটন পাওয়া গেছে — ক্লিক করলে গ্রাহক সঠিক পেজে নাও যেতে পারেন।",
      details,
    };
  }

  return {
    id: "links",
    code: "CHK-08",
    title: "Links & Buttons",
    titleBn: "লিংক ও বাটন ঠিকমতো কাজ করছে কিনা",
    status: "fail",
    score,
    metric: `${brokenProbed}টি ভাঙা লিংক`,
    summary:
      "ভাঙা বা অকার্যকর লিংক পাওয়া গেছে — এগুলোতে ক্লিক করলে কাস্টমার বিরক্ত হয়ে সাইট ছেড়ে চলে যাবেন।",
    details,
  };
}

function evaluateUxAndLayout(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot || !snapshot.html) {
    return {
      id: "ux",
      code: "CHK-09",
      title: "Design, Layout & UX",
      titleBn: "ডিজাইন, লেআউট ও কাস্টমার এক্সপেরিয়েন্স",
      status: "unavailable",
      score: null,
      metric: "মাপা যায়নি",
      summary: "এইটা মাপা যায়নি কারণ পেজের HTML পড়া যায়নি।",
    };
  }

  const html = snapshot.html;

  // Images missing alt text (hurts accessibility & broken image UX)
  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  const missingAlt = imgTags.filter((tag) => !/\balt\s*=\s*["'][^"']*["']/i.test(tag)).length;

  // Risky fixed large inline widths that can cause boxes/text to overflow on phones
  const inlineFixedWidthMatches =
    html.match(/style\s*=\s*["'][^"']*(?:min-width|width)\s*:\s*(?:[6-9]\d{2}|[1-9]\d{3,})px/gi) ??
    [];
  const overflowRiskCount = inlineFixedWidthMatches.length;

  // Semantic layout cues (signals clean, modern structure)
  const hasHeader = /<header\b/i.test(html);
  const hasMain = /<main\b/i.test(html);
  const hasFooter = /<footer\b/i.test(html);
  const semanticCount = [hasHeader, hasMain, hasFooter].filter(Boolean).length;

  // Social share preview (how good the link looks when shared on Facebook/WhatsApp)
  const ogTitle = extractMetaContent(html, "og:title");
  const ogImage = extractMetaContent(html, "og:image");
  const hasSocialPreview = Boolean(ogTitle && ogImage);

  // Rough visible text volume check (empty/skeleton pages feel bad to customers)
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyNoScripts = (bodyMatch ? bodyMatch[1] : html)
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ");
  const textLen = stripTags(bodyNoScripts).length;

  const details: CheckDetail[] = [
    {
      label: "মোবাইল Overflow ঝুঁকি",
      value: overflowRiskCount === 0 ? "পাওয়া যায়নি" : `${overflowRiskCount}টি বড় বক্স`,
      ok: overflowRiskCount === 0,
    },
    {
      label: "ছবির Alt টেক্সট",
      value:
        imgTags.length === 0
          ? "ছবি নেই"
          : missingAlt === 0
            ? `সব ঠিক (${imgTags.length}/${imgTags.length})`
            : `${missingAlt}টি ছবিতে নেই`,
      ok: missingAlt === 0,
    },
    {
      label: "Facebook শেয়ার প্রিভিউ (OG)",
      value: hasSocialPreview ? "সেট করা আছে" : "অসম্পূর্ণ/নেই",
      ok: hasSocialPreview,
    },
    {
      label: "পেজ কাঠামো (header/main/footer)",
      value: `${semanticCount}/3 অংশ`,
      ok: semanticCount >= 2,
    },
  ];

  let score = 100;
  if (overflowRiskCount > 0) score -= Math.min(30, overflowRiskCount * 15);
  if (missingAlt > 0) score -= Math.min(20, missingAlt * 5);
  if (!hasSocialPreview) score -= 18;
  if (semanticCount < 2) score -= 12;
  if (textLen < 120) score -= 15;
  score = Math.max(0, score);

  if (score >= 82) {
    return {
      id: "ux",
      code: "CHK-09",
      title: "Design, Layout & UX",
      titleBn: "ডিজাইন, লেআউট ও কাস্টমার এক্সপেরিয়েন্স",
      status: "pass",
      score,
      metric: "ভালো গঠন",
      summary:
        "পেজের কাঠামো, ছবি ও শেয়ার প্রিভিউ পরিষ্কার — গ্রাহকের কাছে দেখতে বিশ্বাসযোগ্য হওয়ার ভালো ভিত্তি আছে।",
      details,
    };
  }

  if (score >= 55) {
    return {
      id: "ux",
      code: "CHK-09",
      title: "Design, Layout & UX",
      titleBn: "ডিজাইন, লেআউট ও কাস্টমার এক্সপেরিয়েন্স",
      status: "warning",
      score,
      metric: overflowRiskCount > 0 ? "Overflow ঝুঁকি" : "উন্নতি দরকার",
      summary:
        overflowRiskCount > 0
          ? "মোবাইলে কিছু লেখা বা বক্স স্ক্রিনের বাইরে চলে যাওয়ার ঝুঁকি আছে এবং ডিজাইন আরও গোছানো দরকার।"
          : "ডিজাইন ও কাস্টমার এক্সপেরিয়েন্স মাঝারি — Facebook শেয়ার ইমেজ ও ছবির তথ্য যোগ করলে অনেক প্রফেশনাল দেখাবে।",
      details,
    };
  }

  return {
    id: "ux",
    code: "CHK-09",
    title: "Design, Layout & UX",
    titleBn: "ডিজাইন, লেআউট ও কাস্টমার এক্সপেরিয়েন্স",
    status: "fail",
    score,
    metric: "দুর্বল গঠন",
    summary:
      "পেজের লেআউট কাঠামো অসম্পূর্ণ — কাস্টমারের কাছে দেখতে অপেশাদার লাগার ও মোবাইল স্ক্রিনে ভেঙে যাওয়ার ঝুঁকি বেশি।",
    details,
  };
}

function evaluateErrors(snapshot: HtmlSnapshot | null): CheckResult {
  if (!snapshot || !snapshot.html) {
    return {
      id: "errors",
      code: "CHK-10",
      title: "Error Detection",
      titleBn: "ওয়েবসাইটে কোনো এরর আছে কিনা",
      status: snapshot ? "warning" : "fail",
      score: snapshot ? 50 : 0,
      metric: snapshot ? "HTML খালি" : "লোড এরর",
      summary: snapshot
        ? "পেজ থেকে কোনো HTML কন্টেন্ট পাওয়া যায়নি।"
        : "ওয়েবসাইটটি লোড হতে এরর দিয়েছে — গ্রাহকরা পেজ দেখতে পাবেন না।",
    };
  }

  const html = snapshot.html;
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const visibleBody = stripTags(
    (bodyMatch ? bodyMatch[1] : html)
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  );

  const errorPatterns: Array<{ label: string; regex: RegExp }> = [
    { label: "PHP Fatal/Parse Error", regex: /\b(?:Fatal error|Parse error)\s*:/i },
    { label: "PHP Warning/Notice", regex: /\b(?:Warning|Notice)\s*:\s+.*\bon line\s+\d+/i },
    { label: "WordPress Critical Error", regex: /There has been a critical error on this website/i },
    { label: "Database/SQL Error", regex: /SQL syntax|Error establishing a database connection/i },
    { label: "Runtime/Next.js Error", regex: /Unhandled Runtime Error|__next_error__/i },
    { label: "Server 500 Message", regex: /\b500\s+Internal Server Error\b/i },
  ];

  const foundErrors = errorPatterns
    .filter((p) => p.regex.test(visibleBody) || p.regex.test(html.slice(0, 8000)))
    .map((p) => p.label);

  // Empty img src="" or script src=""
  const emptySrcCount = (html.match(/<(?:img|script)\b[^>]*\bsrc\s*=\s*["']\s*["']/gi) ?? []).length;

  const isHttpError = snapshot.statusCode >= 400;

  const details: CheckDetail[] = [
    {
      label: "সার্ভার স্ট্যাটাস",
      value: isHttpError ? `Error ${snapshot.statusCode}` : `${snapshot.statusCode} OK`,
      ok: !isHttpError,
    },
    {
      label: "পেজে দৃশ্যমান এরর মেসেজ",
      value: foundErrors.length === 0 ? "পাওয়া যায়নি" : `${foundErrors.length}টি এরর`,
      ok: foundErrors.length === 0,
    },
    {
      label: "খালি img/script সোর্স",
      value: emptySrcCount === 0 ? "নেই" : `${emptySrcCount}টি`,
      ok: emptySrcCount === 0,
    },
  ];

  if (!isHttpError && foundErrors.length === 0 && emptySrcCount === 0) {
    return {
      id: "errors",
      code: "CHK-10",
      title: "Error Detection",
      titleBn: "ওয়েবসাইটে কোনো এরর আছে কিনা",
      status: "pass",
      score: 100,
      metric: "এরর নেই",
      summary:
        "সার্ভার রেসপন্স ও দৃশ্যমান HTML-এ কোনো PHP, ডাটাবেস বা সার্ভার এরর পাওয়া যায়নি।",
      details,
    };
  }

  if (foundErrors.length > 0 || isHttpError) {
    return {
      id: "errors",
      code: "CHK-10",
      title: "Error Detection",
      titleBn: "ওয়েবসাইটে কোনো এরর আছে কিনা",
      status: "fail",
      score: isHttpError ? 15 : 25,
      metric: foundErrors.length > 0 ? foundErrors[0] : `HTTP ${snapshot.statusCode}`,
      summary:
        "ওয়েবসাইটে দৃশ্যমান এরর পাওয়া গেছে — এতে গ্রাহকরা অবিশ্বাস করবেন এবং বিক্রি কমে যাবে।",
      details,
    };
  }

  return {
    id: "errors",
    code: "CHK-10",
    title: "Error Detection",
    titleBn: "ওয়েবসাইটে কোনো এরর আছে কিনা",
    status: "warning",
    score: 70,
    metric: `${emptySrcCount}টি সতর্কতা`,
    summary:
      "বড় কোনো ক্র্যাশ নেই, তবে খালি ইমেজ বা স্ক্রিপ্ট সোর্স পাওয়া গেছে — ব্রাউজারে কনসোল এরর হতে পারে।",
    details,
  };
}

export async function runWebsiteCheck(normalizedUrl: string): Promise<HealthReport> {
  // Run HTML fetch and Google PageSpeed Insights in parallel
  const [snapshotOutcome, pageSpeedOutcome] = await Promise.all([
    fetchHtmlSnapshot(normalizedUrl),
    fetchPageSpeed(normalizedUrl),
  ]);

  const { snapshot, error: fetchError } = snapshotOutcome;
  const [httpsCheck, linksCheck] = await Promise.all([
    evaluateHttps(normalizedUrl, snapshot),
    evaluateLinksAndButtons(snapshot),
  ]);

  const checks: CheckResult[] = [
    pageSpeedOutcome.check,
    httpsCheck,
    evaluateMobile(snapshot),
    evaluateUxAndLayout(snapshot),
    linksCheck,
    evaluateErrors(snapshot),
    evaluateSeo(snapshot),
    evaluateResponseTime(snapshot),
    evaluateAvailability(snapshot, fetchError),
    evaluateSecurityHeaders(snapshot),
  ];

  // Weighted overall score only across checks that returned a numeric score
  const weights: Record<CheckResult["id"], number> = {
    pagespeed: 22,
    https: 12,
    mobile: 12,
    seo: 10,
    response: 8,
    availability: 8,
    security: 4,
    links: 8,
    ux: 8,
    errors: 8,
  };

  let weightedSum = 0;
  let totalWeight = 0;
  for (const check of checks) {
    if (typeof check.score === "number") {
      const w = weights[check.id];
      weightedSum += check.score * w;
      totalWeight += w;
    }
  }

  const overallScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
  const { gradeBn, verdictBn } = getGradeAndVerdict(overallScore);

  const counts = {
    pass: checks.filter((c) => c.status === "pass").length,
    warning: checks.filter((c) => c.status === "warning").length,
    fail: checks.filter((c) => c.status === "fail").length,
    unavailable: checks.filter((c) => c.status === "unavailable").length,
  };

  const finalUrl = snapshot?.finalUrl ?? normalizedUrl;
  const ai = await generateBengaliSummary(
    finalUrl,
    overallScore,
    checks,
    pageSpeedOutcome.data
  );

  return {
    url: normalizedUrl,
    finalUrl,
    checkedAt: new Date().toISOString(),
    overallScore,
    gradeBn,
    verdictBn,
    checks,
    pageSpeed: pageSpeedOutcome.data,
    aiSummary: ai.text,
    aiSource: ai.source,
    counts,
  };
}
