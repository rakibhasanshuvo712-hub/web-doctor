# WebDoctor — Project Notes

## Brand & Identity
- **Product Name:** WebDoctor (Mavronex Website Health Checker)
- **Company:** Mavronex Solutions (Bangladesh)
- **Purpose:** Free website health checker & lead-generation tool for Bangladeshi businesses (mobile-first, Bengali-primary UI with natural English technical terms).
- **Config File:** `src/config/site.config.ts` (Facebook, WhatsApp, website links, rate limits, timeouts).

## Design Direction
- **Reference Mix:** Swiss Technical Instrument + Editorial Magazine Print + Modern Clinical Apothecary + Warm South Asian Print Craft.
- **Color Palette:**
  - Primary: `#0F4C45` (Deep Apothecary Teal)
  - Secondary: `#18312E` (Pine Slate)
  - Accent: `#D97706` (Diagnostic Amber)
  - Background: `#F8F7F2` (Warm Cotton Paper)
  - Surface: `#FFFFFF` (Chart White, `#E5E3DA` hairline border)
  - Text: `#1A1E1D` (Carbon Ink) / Muted: `#525B58` (Graphite Moss)
  - Status: Pass `#15803D` (`#ECFDF3`), Warn `#B45309` (`#FFFBEB`), Fail `#B91C1C` (`#FEF2F2`)
- **Typography (2 Google Fonts max):**
  - `Hind Siliguri` (`400, 500, 600, 700`) — Bengali UI & body text
  - `Space Grotesk` (`500, 600, 700`) — Brand wordmark `WebDoctor`, scores, numeric headings
  - System monospace (`ui-monospace`) with `tabular-nums` for URLs & metrics
- **Visual Signature:** *Diagnostic Checkup Slip* — subtle hairline dot-grid backdrop, 1px bordered report sheets, 3px left status indicator bars, registration tick marks (`WD-DX`).
- **Layout Rhythm:** Asymmetric hero split → numbered Swiss ledger (`01–07`) → animated circular score gauge + asymmetric check grid → parchment lead capture band → Pine Slate final CTA band.

## Key Technical Decisions
- **Stack:** Next.js App Router (TypeScript) + Tailwind CSS v4 + Zod + Lucide Icons.
- **Database:** Neon PostgreSQL via `@neondatabase/serverless` + `drizzle-orm` (parameterized queries only). Stores ONLY consented lead submissions.
- **Security:**
  - SSRF protection (`src/lib/ssrf.ts`): blocks non-http(s), localhost, `.local`/`.internal`, IPv4/IPv6 private, loopback, link-local, multicast, metadata ranges via DNS resolution before fetching, AND validates redirect targets at every hop.
  - Rate limiting (`src/lib/rate-limit.ts`): max 5 checks/IP/hour, 10 leads/IP/hour, 10 admin login attempts/IP/15 min.
  - Admin auth (`src/lib/auth.ts`): `ADMIN_PASSWORD` env var checked with `crypto.timingSafeEqual`; HMAC-SHA256 signed `httpOnly`, `sameSite=lax`, `secure` (in prod) session cookie.
  - Strict security headers in `next.config.ts`.
- **AI Summary:** Optional Gemini (`GEMINI_API_KEY`) or Groq (`GROQ_API_KEY`) server-side call with 10s timeout and automatic fallback to deterministic Bengali diagnostic explanations.
- **Resilience:** Each diagnostic check runs independently in `Promise.allSettled` — if PageSpeed or any single check fails, that card shows "এইটা মাপা যায়নি" without breaking the report.

## Known Caveats
- Real Neon DB writes require `DATABASE_URL` in `.env` / Vercel env vars.
- Real PageSpeed Insights data requires `PAGESPEED_API_KEY` (or may hit anonymous quota limits).
- In-memory rate limiting resets across serverless cold starts; works cleanly for single-instance/dev and best-effort on Vercel hobby. Can be upgraded to Upstash/DB if traffic scales.
- Placeholder Facebook/WhatsApp links in `src/config/site.config.ts` must be replaced with real Mavronex URLs before launch.
