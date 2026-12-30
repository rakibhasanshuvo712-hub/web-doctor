import { promises as dns } from "node:dns";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata.internal",
]);

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 127) return true; // loopback 127.0.0.0/8
  if (a === 169 && b === 254) return true; // link-local / cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // ULA fc00::/7
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true; // link-local fe80::/10
  }
  if (normalized.startsWith("ff")) return true; // multicast
  // IPv4-mapped IPv6 e.g. ::ffff:127.0.0.1
  if (normalized.startsWith("::ffff:")) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) return isPrivateIPv4(v4);
  }
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("অনুগ্রহ করে একটি ওয়েবসাইটের ঠিকানা (URL) লিখুন।");
  }
  if (trimmed.length > 500) {
    throw new Error("URL অনেক বড়। অনুগ্রহ করে সঠিক ঠিকানা দিন।");
  }
  // Reject dangerous schemes explicitly
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    throw new Error("শুধুমাত্র http:// বা https:// ওয়েবসাইট চেক করা যাবে।");
  }
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("সঠিক ওয়েবসাইটের ঠিকানা দিন, যেমন: example.com");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("শুধুমাত্র http:// বা https:// ওয়েবসাইট চেক করা যাবে।");
  }

  if (parsed.username || parsed.password) {
    throw new Error("URL-এ ইউজারনেম বা পাসওয়ার্ড থাকা যাবে না।");
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes(".") && net.isIP(host) === 0)) {
    throw new Error("একটি আসল ডোমেইন নাম দিন, যেমন: example.com");
  }

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost") ||
    host.endsWith(".home.arpa")
  ) {
    throw new Error("এই ঠিকানাটি নিরাপত্তা কারণে চেক করা যাবে না।");
  }

  return parsed.toString();
}

export async function assertSafeUrl(urlString: string): Promise<URL> {
  const parsed = new URL(urlString);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("শুধুমাত্র http:// বা https:// ওয়েবসাইট চেক করা যাবে।");
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost") ||
    host.endsWith(".home.arpa")
  ) {
    throw new Error("এই ঠিকানাটি নিরাপত্তা কারণে চেক করা যাবে না।");
  }

  // If the hostname is already an IP literal, validate directly
  if (net.isIP(host) !== 0) {
    if (isPrivateIp(host)) {
      throw new Error("প্রাইভেট বা লোকাল IP ঠিকানা চেক করা যাবে না।");
    }
    return parsed;
  }

  // Resolve all DNS records and block any private/internal destination
  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    throw new Error("এই ডোমেইনটি খুঁজে পাওয়া যায়নি। বানান ঠিক আছে কিনা দেখুন।");
  }

  if (!records || records.length === 0) {
    throw new Error("এই ডোমেইনটি খুঁজে পাওয়া যায়নি। বানান ঠিক আছে কিনা দেখুন।");
  }

  for (const record of records) {
    if (isPrivateIp(record.address)) {
      throw new Error("এই ঠিকানাটি নিরাপত্তা কারণে চেক করা যাবে না।");
    }
  }

  return parsed;
}

export interface SafeFetchResult {
  response: Response;
  finalUrl: string;
  redirectCount: number;
  ttfbMs: number;
}

export async function safeFetch(
  initialUrl: string,
  options: { timeoutMs: number; maxRedirects?: number; method?: "GET" | "HEAD" }
): Promise<SafeFetchResult> {
  const maxRedirects = options.maxRedirects ?? 5;
  let currentUrl = initialUrl;
  let redirectCount = 0;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs);

  try {
    while (true) {
      await assertSafeUrl(currentUrl);
      const start = Date.now();
      const response = await fetch(currentUrl, {
        method: options.method ?? "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; SiteSasthoBot/1.0; +https://web-doctor-rho.vercel.app)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9,bn;q=0.8",
        },
        cache: "no-store",
      });
      const ttfbMs = Date.now() - start;

      const isRedirect =
        response.status >= 300 && response.status < 400 && response.headers.get("location");

      if (!isRedirect) {
        return { response, finalUrl: currentUrl, redirectCount, ttfbMs };
      }

      // Cancel unused redirect body
      await response.body?.cancel().catch(() => undefined);

      redirectCount += 1;
      if (redirectCount > maxRedirects) {
        throw new Error("অনেক বেশি redirect হচ্ছে (৫ বারের বেশি)।");
      }

      const location = response.headers.get("location")!;
      currentUrl = new URL(location, currentUrl).toString();
    }
  } finally {
    clearTimeout(timeout);
  }
}
