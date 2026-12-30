"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

const SCAN_STEPS = [
  "ওয়েবসাইটে নিরাপদে সংযোগ করা হচ্ছে...",
  "HTTPS ও সার্ভার রেসপন্স (TTFB) দেখা হচ্ছে...",
  "মোবাইল ভিউ ও SEO ট্যাগ পড়া হচ্ছে...",
  "Google PageSpeed দিয়ে স্পিড মাপা হচ্ছে...",
  "সহজ বাংলায় রিপোর্ট তৈরি হচ্ছে...",
];

interface CheckProgressProps {
  url: string;
}

export function CheckProgress({ url }: CheckProgressProps) {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setActiveStep(1), 1600),
      setTimeout(() => setActiveStep(2), 4200),
      setTimeout(() => setActiveStep(3), 7500),
      setTimeout(() => setActiveStep(4), 14000),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <section
      aria-live="polite"
      className="mx-auto max-w-5xl px-4 sm:px-6 py-10 wd-reveal"
    >
      <div className="wd-slip p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2DFD5]">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
              WD-SCAN // LIVE CHECKUP
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-bold text-[#1A1E1D]">
              ওয়েবসাইট পরীক্ষা চলছে...
            </h2>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 bg-[#F0EEE6] text-[#1A1E1D] border border-[#E2DFD5] max-w-full truncate">
            {url}
          </span>
        </div>

        {/* Linear sweep indicator */}
        <div className="relative mt-5 h-1.5 w-full overflow-hidden bg-[#ECEAE1]">
          <div className="absolute inset-y-0 left-0 w-1/3 bg-[#0F4C45] wd-scan-bar" />
        </div>

        <p className="mt-3 text-sm text-[#525B58]">
          Google PageSpeed রিপোর্ট আসতে সাধারণত ১০–২৫ সেকেন্ড সময় লাগে। অনুগ্রহ করে পেজটি বন্ধ করবেন না।
        </p>

        {/* Steps */}
        <ol className="mt-6 space-y-3">
          {SCAN_STEPS.map((label, idx) => {
            const done = idx < activeStep;
            const current = idx === activeStep;
            return (
              <li
                key={label}
                className={`flex items-center gap-3 text-sm sm:text-base transition-opacity ${
                  done
                    ? "text-[#15803D]"
                    : current
                      ? "text-[#1A1E1D] font-semibold"
                      : "text-[#7A837F]"
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center border ${
                    done
                      ? "border-[#15803D] bg-[#ECFDF3] text-[#15803D]"
                      : current
                        ? "border-[#0F4C45] bg-[#0F4C45] text-white"
                        : "border-[#D8D4C7] bg-[#F8F7F2]"
                  }`}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : current ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <span className="font-mono text-[10px]">0{idx + 1}</span>
                  )}
                </span>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>

        {/* Skeleton preview cards */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="border border-[#E2DFD5] bg-[#F8F7F2] p-4 space-y-2.5 wd-skeleton"
            >
              <div className="h-3 w-20 bg-[#DDD9CB]" />
              <div className="h-5 w-3/4 bg-[#DDD9CB]" />
              <div className="h-3 w-full bg-[#E6E3D7]" />
              <div className="h-3 w-2/3 bg-[#E6E3D7]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
