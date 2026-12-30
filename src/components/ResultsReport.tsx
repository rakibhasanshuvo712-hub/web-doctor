"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Gauge,
  HelpCircle,
  RotateCcw,
  Wrench,
  XCircle,
} from "lucide-react";
import type { CheckResult, CheckStatus, HealthReport } from "@/lib/types";
import { ScoreGauge } from "./ScoreGauge";

const STATUS_META: Record<
  CheckStatus,
  {
    labelBn: string;
    borderLeft: string;
    badgeClass: string;
    iconColor: string;
  }
> = {
  pass: {
    labelBn: "ঠিক আছে",
    borderLeft: "border-l-[#15803D]",
    badgeClass: "bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]",
    iconColor: "text-[#15803D]",
  },
  warning: {
    labelBn: "উন্নতি দরকার",
    borderLeft: "border-l-[#D97706]",
    badgeClass: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    iconColor: "text-[#B45309]",
  },
  fail: {
    labelBn: "সমস্যা আছে",
    borderLeft: "border-l-[#B91C1C]",
    badgeClass: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    iconColor: "text-[#B91C1C]",
  },
  unavailable: {
    labelBn: "মাপা যায়নি",
    borderLeft: "border-l-[#94A3B8]",
    badgeClass: "bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]",
    iconColor: "text-[#64748B]",
  },
};

function StatusIcon({ status }: { status: CheckStatus }) {
  const cls = `h-4 w-4 shrink-0 ${STATUS_META[status].iconColor}`;
  if (status === "pass") return <CheckCircle2 className={cls} aria-hidden="true" />;
  if (status === "warning") return <AlertTriangle className={cls} aria-hidden="true" />;
  if (status === "fail") return <XCircle className={cls} aria-hidden="true" />;
  return <HelpCircle className={cls} aria-hidden="true" />;
}

function CheckCard({ check, wide = false }: { check: CheckResult; wide?: boolean }) {
  const meta = STATUS_META[check.status];

  return (
    <article
      className={`border border-[#E2DFD5] border-l-[3px] ${meta.borderLeft} bg-white p-5 transition-transform duration-200 hover:-translate-y-0.5 ${
        wide ? "md:col-span-2" : ""
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#64706C]">
            {check.code} · {check.title}
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#1A1E1D]">
            {check.titleBn}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold border ${meta.badgeClass}`}
        >
          <StatusIcon status={check.status} />
          {meta.labelBn}
        </span>
      </div>

      {check.metric && (
        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-[#0F4C45] tabular-nums">
            {check.metric}
          </span>
        </div>
      )}

      <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#38403E]">
        {check.summary}
      </p>

      {check.details && check.details.length > 0 && (
        <dl className="mt-4 pt-3 border-t border-[#ECEAE1] grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm">
          {check.details.map((d) => (
            <div key={d.label} className="flex items-center justify-between gap-2">
              <dt className="text-[#525B58]">{d.label}</dt>
              <dd
                className={`font-mono font-medium truncate max-w-[160px] ${
                  d.ok ? "text-[#15803D]" : "text-[#B91C1C]"
                }`}
              >
                {d.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}

interface ResultsReportProps {
  report: HealthReport;
  onReset: () => void;
}

export function ResultsReport({ report, onReset }: ResultsReportProps) {
  const checkedDate = new Date(report.checkedAt).toLocaleString("bn-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const [primaryCheck, ...otherChecks] = report.checks;

  return (
    <section
      id="results"
      className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-12 scroll-mt-20 wd-reveal"
    >
      {/* Top Diagnostic Slip Header */}
      <div className="wd-slip p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
              SS-DX // DIAGNOSTIC REPORT
            </p>
            <p className="mt-1 font-mono text-sm sm:text-base font-semibold text-[#1A1E1D] break-all">
              {report.finalUrl}
            </p>
            <p className="mt-0.5 text-xs text-[#525B58]">পরীক্ষার সময়: {checkedDate}</p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 border border-[#0F4C45] px-4 py-2.5 text-sm font-semibold text-[#0F4C45] hover:bg-[#0F4C45] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            আরেকটি সাইট চেক করুন
          </button>
        </div>

        {/* Score + Verdict Split */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 md:gap-10 items-center">
          <div className="flex justify-center md:justify-start">
            <ScoreGauge score={report.overallScore} size={172} />
          </div>

          <div className="space-y-4 text-center md:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#F0EEE6] border border-[#E2DFD5] text-xs font-semibold text-[#0F4C45]">
              <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
              সামগ্রিক অবস্থা: {report.gradeBn}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold leading-snug text-[#1A1E1D]">
              {report.verdictBn}
            </h2>
            <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1 text-sm font-semibold tabular-nums">
              <span className="px-3 py-1 bg-[#ECFDF3] text-[#15803D] border border-[#BBF7D0]">
                {report.counts.pass}টি ঠিক
              </span>
              <span className="px-3 py-1 bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]">
                {report.counts.warning}টি উন্নতি দরকার
              </span>
              <span className="px-3 py-1 bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]">
                {report.counts.fail}টি সমস্যা
              </span>
              {report.counts.unavailable > 0 && (
                <span className="px-3 py-1 bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]">
                  {report.counts.unavailable}টি মাপা যায়নি
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Summary Note (AI or deterministic fallback) */}
        <div className="mt-7 border-l-[3px] border-[#0F4C45] bg-[#F8F7F2] px-5 py-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#0F4C45]">
            {report.aiSource === "fallback"
              ? "SiteSastho সারাংশ"
              : `SiteSastho AI বিশ্লেষণ (${report.aiSource})`}
          </p>
          <p className="mt-1.5 text-[15px] sm:text-base leading-relaxed text-[#1A1E1D]">
            {report.aiSummary}
          </p>
        </div>
      </div>

      {/* Diagnostic Cards — Asymmetric Grid */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
        {primaryCheck && <CheckCard check={primaryCheck} wide />}
        {otherChecks.map((check) => (
          <CheckCard key={check.id} check={check} />
        ))}
      </div>

      {/* PageSpeed Suggestions */}
      {report.pageSpeed && report.pageSpeed.suggestions.length > 0 && (
        <div className="mt-8 wd-slip p-6 sm:p-8">
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#E2DFD5]">
            <Wrench className="h-5 w-5 text-[#D97706]" aria-hidden="true" />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#64706C]">
                TOP FIXES
              </p>
              <h3 className="text-xl font-bold text-[#1A1E1D]">
                স্পিড বাড়াতে প্রথমে যা ঠিক করবেন
              </h3>
            </div>
          </div>
          <ol className="mt-5 divide-y divide-[#ECEAE1]">
            {report.pageSpeed.suggestions.map((sug, i) => (
              <li
                key={`${sug.title}-${i}`}
                className="py-4 first:pt-0 last:pb-0 flex items-start gap-4"
              >
                <span className="font-mono text-xs font-bold text-[#0F4C45] bg-[#F0EEE6] px-2 py-1 shrink-0 tabular-nums">
                  0{i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-bold text-[#1A1E1D]">{sug.title}</h4>
                    {sug.displayValue && (
                      <span className="font-mono text-xs text-[#B45309] bg-[#FFFBEB] px-2 py-0.5 border border-[#FDE68A]">
                        {sug.displayValue}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-[#525B58] leading-relaxed">
                    {sug.descriptionBn}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Honest scope note */}
      <p className="mt-6 text-xs sm:text-sm text-[#525B58] border border-[#E2DFD5] bg-[#F0EEE6]/60 px-4 py-3 leading-relaxed">
        <strong>নোট:</strong> এই অটোমেটেড রিপোর্টে HTML কাঠামো, নমুনা লিংক, সার্ভার এরর মেসেজ, SEO, নিরাপত্তা ও Google PageSpeed যাচাই করা হয়। আসল ফোনে পিক্সেল-বাই-পিক্সেল ভিজ্যুয়াল ডিজাইন রিভিউ এবং সব বাটনের ম্যানুয়াল টেস্টের জন্য MavroNex Solutions-এর সাথে যোগাযোগ করতে পারেন।
      </p>
    </section>
  );
}
