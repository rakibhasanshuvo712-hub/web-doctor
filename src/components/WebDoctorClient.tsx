"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Globe,
  MessageCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { siteConfig } from "@/config/site.config";
import type { HealthReport } from "@/lib/types";
import { CheckProgress } from "./CheckProgress";
import { LeadCapture } from "./LeadCapture";
import { ResultsReport } from "./ResultsReport";

const LEDGER_ITEMS = [
  {
    num: "01",
    title: "Mobile Speed (PageSpeed)",
    desc: "মোবাইল ডেটায় সাইট কত দ্রুত লোড হয়, LCP, CLS ও স্পিড বাড়ানোর শীর্ষ সমাধান।",
    icon: Zap,
  },
  {
    num: "02",
    title: "HTTPS ও Redirect নিরাপত্তা",
    desc: "SSL চালু আছে কিনা এবং http:// থেকে নিরাপদ https:// পেজে যাচ্ছে কিনা।",
    icon: ShieldCheck,
  },
  {
    num: "03",
    title: "Mobile Friendly ভিউ",
    desc: "স্মার্টফোনের স্ক্রিনে সাইট ঠিকমতো সাজছে কিনা (viewport meta যাচাই)।",
    icon: Smartphone,
  },
  {
    num: "04",
    title: "ডিজাইন, লেআউট ও কাস্টমার UX",
    desc: "মোবাইলে লেখা/বক্স বাইরে যাওয়ার ঝুঁকি, ছবির Alt, পেজ কাঠামো ও Facebook শেয়ার প্রিভিউ।",
    icon: Smartphone,
  },
  {
    num: "05",
    title: "লিংক ও বাটন পরীক্ষা",
    desc: "বাইরের কতটি ওয়েবসাইটে লিংক যাচ্ছে, খালি (#) লিংক, অস্পষ্ট বাটন ও ভাঙা (404) লিংক যাচাই।",
    icon: Globe,
  },
  {
    num: "06",
    title: "ওয়েবসাইটে এরর ডিটেকশন",
    desc: "HTTP এরর, PHP/WordPress/SQL ক্র্যাশ মেসেজ এবং খালি ইমেজ বা স্ক্রিপ্ট সোর্স আছে কিনা।",
    icon: AlertCircle,
  },
  {
    num: "07",
    title: "SEO বেসিক (গুগল সার্চ)",
    desc: "Title ট্যাগ, Meta Description, H1 হেডিং এবং Favicon উপস্থিতি পরীক্ষা।",
    icon: Search,
  },
  {
    num: "08",
    title: "সার্ভার রেসপন্স সময় (TTFB)",
    desc: "হোস্টিং ও ব্যাকএন্ড প্রথম জবাব দিতে কত মিলিসেকেন্ড সময় নিচ্ছে।",
    icon: Activity,
  },
  {
    num: "09",
    title: "সাইট লোড ও Redirect সংখ্যা",
    desc: "HTTP স্ট্যাটাস কোড ঠিক আছে কিনা এবং অতিরিক্ত redirect হচ্ছে কিনা।",
    icon: Globe,
  },
  {
    num: "10",
    title: "বেসিক নিরাপত্তা হেডার",
    desc: "X-Content-Type-Options এবং X-Frame-Options সুরক্ষা হেডার যাচাই।",
    icon: ShieldCheck,
  },
];

export function SiteSasthoClient() {
  const [urlInput, setUrlInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingUrl, setCheckingUrl] = useState("");
  const [apiError, setApiError] = useState<string | null>(null);
  const [report, setReport] = useState<HealthReport | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const resultsAnchorRef = useRef<HTMLDivElement>(null);

  function clientValidate(raw: string): string | null {
    const trimmed = raw.trim();
    if (!trimmed) {
      return "অনুগ্রহ করে আপনার ওয়েবসাইটের ঠিকানা (URL) লিখুন।";
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
      return "শুধুমাত্র http:// বা https:// ওয়েবসাইট চেক করা যাবে।";
    }
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(candidate);
      if (!parsed.hostname.includes(".")) {
        return "একটি আসল ডোমেইন নাম দিন, যেমন: example.com";
      }
      return null;
    } catch {
      return "সঠিক ওয়েবসাইটের ঠিকানা দিন, যেমন: example.com";
    }
  }

  async function runCheck(target: string) {
    const err = clientValidate(target);
    if (err) {
      setValidationError(err);
      setApiError(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setReport(null);
    setCheckingUrl(target.trim());
    setLoading(true);

    setTimeout(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target.trim() }),
      });

      const data = (await res.json().catch(() => ({}))) as HealthReport & {
        error?: string;
      };

      if (!res.ok) {
        setApiError(
          data.error ?? "ওয়েবসাইটটি পরীক্ষা করা যায়নি। একটু পর আবার চেষ্টা করুন।"
        );
        return;
      }

      setReport(data);
    } catch {
      setApiError(
        "নেটওয়ার্ক সমস্যা হয়েছে বা সার্ভার সাড়া দেয়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void runCheck(urlInput);
  }

  function handleReset() {
    setReport(null);
    setApiError(null);
    setValidationError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => inputRef.current?.focus(), 350);
  }

  return (
    <main className="flex-1">
      {/* Asymmetric Editorial Hero */}
      <section className="bg-diagnostic-dots border-b border-[#E2DFD5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-14 sm:pt-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-10 lg:gap-12 items-center">
            {/* Left column: Headline & Scanner Form */}
            <div className="wd-reveal">
              <div className="inline-flex items-center gap-2 border border-[#0F4C45]/25 bg-white px-3 py-1 text-xs font-semibold text-[#0F4C45]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" aria-hidden="true" />
                <span>ফ্রি ডায়াগনস্টিক টুল · {siteConfig.companyName}</span>
              </div>

              <h1 className="mt-5 text-[34px] sm:text-[44px] lg:text-[50px] font-bold leading-[1.18] tracking-tight text-[#1A1E1D]">
                আপনার ওয়েবসাইট কতটা ভালো?{" "}
                <span className="text-[#0F4C45]">ফ্রিতে চেক করুন</span>
              </h1>

              <p className="mt-4 text-base sm:text-lg text-[#38403E] leading-relaxed max-w-xl">
                লিংক দিন আর মাত্র কয়েক সেকেন্ডে সহজ বাংলায় জানুন আপনার সাইটের{" "}
                <strong className="font-semibold text-[#1A1E1D]">Speed</strong>,{" "}
                <strong className="font-semibold text-[#1A1E1D]">Mobile View</strong>,{" "}
                <strong className="font-semibold text-[#1A1E1D]">HTTPS</strong> ও{" "}
                <strong className="font-semibold text-[#1A1E1D]">SEO</strong>-তে কোনো সমস্যা আছে কিনা।
              </p>

              {/* Main URL Check Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="mt-7 wd-slip p-2.5 sm:p-3 bg-white"
              >
                <label htmlFor="site-url" className="sr-only">
                  আপনার ওয়েবসাইটের ঠিকানা (URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1 min-w-0">
                    <Globe
                      className="h-4 w-4 text-[#64706C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={inputRef}
                      id="site-url"
                      name="url"
                      type="text"
                      inputMode="url"
                      autoComplete="url"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="example.com (আপনার ওয়েবসাইট)"
                      className="w-full h-12 sm:h-[52px] pl-10 pr-3.5 bg-[#F8F7F2] border border-[#D8D4C7] text-base text-[#1A1E1D] font-mono placeholder:font-sans placeholder:text-[#7A837F] focus:bg-white focus:border-[#0F4C45] transition-colors"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-12 sm:h-[52px] px-6 sm:px-7 bg-[#0F4C45] hover:bg-[#0A3631] active:scale-[0.99] disabled:opacity-65 text-white font-semibold text-base inline-flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer"
                  >
                    <span>{loading ? "চেক হচ্ছে..." : "Check করুন"}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </form>

              {validationError && (
                <p
                  role="alert"
                  className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#B91C1C]"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {validationError}
                </p>
              )}

              {/* 3 short highlights */}
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#38403E]">
                <li className="inline-flex items-center gap-1.5">
                  <Zap className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
                  স্পিড ও মোবাইল পারফরম্যান্স
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Search className="h-4 w-4 text-[#0F4C45]" aria-hidden="true" />
                  গুগল SEO বেসিক যাচাই
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                  HTTPS ও নিরাপত্তা হেডার
                </li>
              </ul>
            </div>

            {/* Right column: Honest Sample Report Preview Slip */}
            <aside className="wd-reveal wd-stagger-2" aria-label="Sample diagnostic report preview">
              <div className="wd-slip p-5 sm:p-6 bg-white">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2DFD5]">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#0F4C45]">
                      নমুনা রিপোর্ট / SAMPLE
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-[#525B58]">
                      your-business.com.bd
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-[#F0EEE6] text-[#1A1E1D] border border-[#E2DFD5]">
                    SS-DX
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-5">
                  <div className="h-20 w-20 rounded-full border-[7px] border-[#FEF3C7] border-t-[#D97706] border-r-[#D97706] flex flex-col items-center justify-center shrink-0">
                    <span className="font-display text-2xl font-bold leading-none text-[#1A1E1D] tabular-nums">
                      68
                    </span>
                    <span className="font-mono text-[9px] text-[#525B58]">/100</span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#B45309]">
                      উন্নতির সুযোগ আছে
                    </p>
                    <p className="mt-1 text-sm text-[#38403E] leading-snug">
                      চেক করলে ঠিক এভাবেই সহজ বাংলায় প্রতিটি সমস্যার কারণ ও সমাধান দেখবেন।
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between border-l-[3px] border-[#B91C1C] bg-[#FEF2F2]/70 px-3 py-2">
                    <span className="text-[#1A1E1D]">Mobile Speed</span>
                    <span className="font-mono text-xs font-semibold text-[#B91C1C]">স্লো</span>
                  </div>
                  <div className="flex items-center justify-between border-l-[3px] border-[#15803D] bg-[#ECFDF3]/70 px-3 py-2">
                    <span className="text-[#1A1E1D]">HTTPS Security</span>
                    <span className="font-mono text-xs font-semibold text-[#15803D]">ঠিক আছে</span>
                  </div>
                  <div className="flex items-center justify-between border-l-[3px] border-[#D97706] bg-[#FFFBEB]/80 px-3 py-2">
                    <span className="text-[#1A1E1D]">SEO Meta Tags</span>
                    <span className="font-mono text-xs font-semibold text-[#B45309]">2/4 ঠিক</span>
                  </div>
                </div>

                <p className="mt-4 pt-3 border-t border-[#ECEAE1] text-[11px] text-[#64706C]">
                  * এটি শুধু বোঝানোর জন্য নমুনা প্রিভিউ — আসল ফলাফল আপনার URL অনুযায়ী তৈরি হবে।
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Live Scan / Error / Results Anchor */}
      <div ref={resultsAnchorRef}>
        {loading && <CheckProgress url={checkingUrl} />}

        {!loading && apiError && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 py-10 wd-reveal">
            <div
              role="alert"
              className="wd-slip border-l-[4px] border-l-[#B91C1C] p-6 sm:p-8"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="h-6 w-6 text-[#B91C1C] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-bold text-[#1A1E1D]">
                    চেক সম্পন্ন করা যায়নি
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#38403E] leading-relaxed">
                    {apiError}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => void runCheck(checkingUrl || urlInput)}
                      className="bg-[#0F4C45] hover:bg-[#0A3631] text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      আবার চেষ্টা করুন
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="border border-[#CFCBC0] hover:border-[#0F4C45] px-5 py-2.5 text-sm font-semibold text-[#1A1E1D] transition-colors cursor-pointer"
                    >
                      অন্য URL লিখুন
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {!loading && report && (
          <>
            <ResultsReport report={report} onReset={handleReset} />
            <LeadCapture report={report} />
          </>
        )}
      </div>

      {/* Swiss Numbered Ledger: What gets checked */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1A1E1D]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
              CHECKLIST // 01–10
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1A1E1D]">
              SiteSastho যে ১০টি জরুরি বিষয় পরীক্ষা করে
            </h2>
          </div>
          <p className="text-sm text-[#525B58] max-w-sm">
            কোনো জটিল গ্রাফ নয় — শুধু ব্যবসার জন্য যা সত্যিই কাজে লাগে তা সহজ বাংলায় দেখানো হয়।
          </p>
        </div>

        <ol className="divide-y divide-[#E2DFD5]">
          {LEDGER_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.num}
                className="py-5 grid grid-cols-[auto_1fr] sm:grid-cols-[56px_260px_1fr] gap-x-4 gap-y-1.5 items-baseline hover:bg-[#F0EEE6]/55 px-2 -mx-2 transition-colors"
              >
                <span className="font-mono text-sm font-bold text-[#0F4C45] tabular-nums">
                  {item.num}
                </span>
                <div className="flex items-center gap-2">
                  <Icon className="h-4 w-4 text-[#D97706] shrink-0" aria-hidden="true" />
                  <h3 className="font-semibold text-[#1A1E1D] text-base">
                    {item.title}
                  </h3>
                </div>
                <p className="col-start-2 sm:col-start-3 text-sm sm:text-[15px] text-[#525B58] leading-relaxed">
                  {item.desc}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Editorial SEO Insight Band: Why Website Health Matters */}
      <section className="bg-[#F0EEE6]/70 border-y border-[#E2DFD5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
            WHY IT MATTERS // বাংলাদেশের ব্যবসার জন্য
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1A1E1D] max-w-2xl">
            কেন নিয়মিত ওয়েবসাইটের স্পিড, UX ও SEO চেক করা জরুরি?
          </h2>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <article className="border-t-2 border-[#0F4C45] pt-4">
              <h3 className="text-lg font-bold text-[#1A1E1D]">
                ৪জি মোবাইলে দ্রুত লোড
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] text-[#525B58] leading-relaxed">
                বাংলাদেশের বেশিরভাগ কাস্টমার Facebook বা Google থেকে Android ফোনে ওয়েবসাইটে আসেন। পেজ ধীর হলে তারা অপেক্ষা না করেই অন্য পেজে চলে যান।
              </p>
            </article>

            <article className="border-t-2 border-[#D97706] pt-4">
              <h3 className="text-lg font-bold text-[#1A1E1D]">
                Google সার্চ র‍্যাঙ্কিং ও SEO
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] text-[#525B58] leading-relaxed">
                সঠিক Title, Meta Description, H1 হেডিং, মোবাইল ভিউপোর্ট ও ভাঙামুক্ত লিংক থাকলে Google সহজে আপনার ব্যবসা গ্রাহকদের সামনে দেখায়।
              </p>
            </article>

            <article className="border-t-2 border-[#15803D] pt-4">
              <h3 className="text-lg font-bold text-[#1A1E1D]">
                নিরাপত্তা ও কাস্টমারের বিশ্বাস
              </h3>
              <p className="mt-2 text-sm sm:text-[15px] text-[#525B58] leading-relaxed">
                HTTPS, বেসিক সিকিউরিটি হেডার ও এররমুক্ত পেজ থাকলে ব্রাউজারে কোনো সতর্কতা দেখায় না — এতে কাস্টমার নির্ভয়ে অর্ডার বা যোগাযোগ করেন।
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Visible SEO FAQ Section (matches FAQPage JSON-LD schema) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
        <div className="pb-5 border-b border-[#E2DFD5]">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
            FAQ // সাধারণ প্রশ্নোত্তর
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#1A1E1D]">
            SiteSastho (সাইটস্বাস্থ্য) সম্পর্কে সাধারণ প্রশ্ন
          </h2>
        </div>

        <div className="divide-y divide-[#E2DFD5]">
          {[
            {
              q: "SiteSastho কি সম্পূর্ণ ফ্রি?",
              a: "হ্যাঁ, SiteSastho দিয়ে আপনি সম্পূর্ণ ফ্রিতে আপনার ওয়েবসাইটের স্পিড, মোবাইল ভিউ, HTTPS, লিংক, এরর ও SEO চেক করতে পারবেন। কোনো অ্যাকাউন্ট খুলতে হয় না।",
            },
            {
              q: "SiteSastho কোন ১০টি বিষয় চেক করে?",
              a: "Google PageSpeed, HTTPS ও redirect, Mobile Friendly viewport, ডিজাইন ও UX কাঠামো, বাইরের/ভাঙা লিংক ও বাটন, দৃশ্যমান এরর মেসেজ, SEO ট্যাগ, TTFB রেসপন্স সময়, HTTP স্ট্যাটাস ও নিরাপত্তা হেডার।",
            },
            {
              q: "ওয়েবসাইট স্লো বা এরর থাকলে ব্যবসার কী ক্ষতি হয়?",
              a: "মোবাইল ডেটায় সাইট দেরিতে খুললে বা ভাঙা লিংক/এরর দেখালে গ্রাহকরা না কিনেই ফিরে যান এবং Google সার্চ র‍্যাঙ্কিংয়েও সাইট পিছিয়ে পড়ে।",
            },
            {
              q: "SiteSastho কি আমার ওয়েবসাইটের কোনো তথ্য সংরক্ষণ করে?",
              a: "না, শুধু আপনি যদি নিজে সম্মতি দিয়ে রিপোর্ট ফর্ম পূরণ করেন তাহলেই আপনার তথ্য সংরক্ষিত হয়, এবং ৩০ দিন পর তা স্বয়ংক্রিয়ভাবে ডিলিট হয়ে যায়।",
            },
            {
              q: "সমস্যাগুলো ঠিক করতে চাইলে কীভাবে যোগাযোগ করব?",
              a: "পেজের নিচে থাকা MavroNex Solutions-এর WhatsApp (মেহেরিন — CEO বা রাকিব — CTO) অথবা Facebook পেজ বাটনে ক্লিক করে সরাসরি যোগাযোগ করতে পারবেন।",
            },
          ].map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold text-base sm:text-lg text-[#1A1E1D] hover:text-[#0F4C45] transition-colors">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="font-mono text-lg text-[#0F4C45] transition-transform duration-200 group-open:rotate-45 shrink-0"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#525B58] max-w-3xl">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA Band — Pine Slate */}
      <section className="bg-[#18312E] text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_auto] gap-8 items-center">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F59E0B]">
                {siteConfig.companyName} · BANGLADESH
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl lg:text-4xl font-bold leading-snug">
                এই সমস্যাগুলো ঠিক করতে চান?
              </h2>
              <p className="mt-3 text-[#D6DFDC] text-[15px] sm:text-base max-w-xl leading-relaxed">
                ধীর স্পিড, মোবাইল লেআউট বা SEO-র সমস্যাগুলো দ্রুত সমাধান করতে {siteConfig.companyName} টিমের সাথে সরাসরি কথা বলুন।
              </p>
            </div>

            <div className="flex flex-col gap-3 min-w-[260px]">
              <div className="flex flex-col sm:flex-row gap-3">
                {siteConfig.links.whatsappContacts.map((contact, idx) => (
                  <a
                    key={contact.display}
                    href={contact.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex flex-col items-center justify-center px-5 py-3 text-center transition-colors ${
                      idx === 0
                        ? "bg-[#D97706] hover:bg-[#B45309] text-white"
                        : "bg-[#0F4C45] hover:bg-[#0A3631] border border-white/25 text-white"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-sm sm:text-base">
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {contact.label}
                    </span>
                    <span className="mt-0.5 font-mono text-xs opacity-90">
                      {contact.display}
                    </span>
                  </a>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href={siteConfig.links.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 border border-white/35 hover:bg-white/10 text-white font-semibold px-5 py-2.5 text-sm transition-colors"
                >
                  Facebook পেজ দেখুন
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={siteConfig.links.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 border border-white/35 hover:bg-white/10 text-white font-semibold px-5 py-2.5 text-sm transition-colors"
                >
                  MavroNex ওয়েবসাইট
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
