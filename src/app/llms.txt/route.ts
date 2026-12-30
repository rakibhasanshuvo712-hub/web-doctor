import { NextResponse } from "next/server";

export const dynamic = "force-static";

const content = `# SiteSastho (সাইটস্বাস্থ্য)

> Free 10-point website health checker in simple Bengali & English, built by MavroNex Solutions (Bangladesh).

## URL
- Website: https://sitesastho.vercel.app
- Sitemap: https://sitesastho.vercel.app/sitemap.xml
- Parent Company: https://mavronex-solutions.vercel.app

## What SiteSastho Checks (100% Free, No Login Required)
1. Google PageSpeed Insights (Mobile strategy: Performance score, LCP, CLS, TBT, FCP, top optimization tips)
2. HTTPS & HTTP-to-HTTPS redirect security
3. Mobile Friendly viewport check
4. Design, Layout & Customer UX Readiness (overflow risk, image alt text, semantic structure, OpenGraph preview)
5. Links & Buttons (internal vs outbound domain count, empty/placeholder links, unlabeled buttons, broken link probe)
6. Server & Visible Error Detection (HTTP 4xx/5xx, PHP/WordPress/SQL/runtime error messages, empty src attributes)
7. SEO Basics (Title tag, Meta Description, H1 heading, Favicon)
8. Server Response Time (approximate TTFB)
9. Page Availability & Redirect count
10. Basic Security Headers (X-Content-Type-Options, X-Frame-Options / CSP frame-ancestors)

## Privacy
- Visitors do not need to create an account.
- Only users who explicitly submit the consent-based report form have their contact info saved.
- Stored leads are automatically deleted after 30 days.

## Contact (MavroNex Solutions, Bangladesh)
- Meherin (CEO) WhatsApp: +880 1612-848348
- Rakib (CTO) WhatsApp: +880 1319-124986
- Facebook: https://www.facebook.com/profile.php?id=61596866216684
`;

export function GET() {
  return new NextResponse(content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
