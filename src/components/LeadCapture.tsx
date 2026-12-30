"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, MailCheck, Send } from "lucide-react";
import type { HealthReport } from "@/lib/types";

interface LeadCaptureProps {
  report: HealthReport;
}

export function LeadCapture({ report }: LeadCaptureProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("অনুগ্রহ করে আপনার নাম লিখুন।");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা লিখুন।");
      return;
    }
    if (!consent) {
      setError("রিপোর্ট পেতে নিচের সম্মতি বক্সে টিক দিন।");
      return;
    }

    setSubmitting(true);
    try {
      const scores: Record<string, number | null> = {};
      for (const c of report.checks) {
        scores[c.id] = c.score;
      }

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          checkedUrl: report.finalUrl,
          overallScore: report.overallScore,
          scores,
          consent: true,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        error?: string;
      };

      if (!res.ok) {
        setError(data.error ?? "তথ্য পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
        return;
      }

      setSuccess(
        data.message ??
          "ধন্যবাদ! আপনার রিপোর্টের অনুরোধ সংরক্ষিত হয়েছে। আমরা দ্রুত যোগাযোগ করব।"
      );
      setName("");
      setEmail("");
      setPhone("");
      setConsent(false);
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-[#F0EEE6] border-y border-[#E2DFD5]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-8 lg:gap-12 items-start">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
              FULL DIAGNOSTIC COPY
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#1A1E1D] leading-snug">
              পুরো report PDF/email-এ পেতে চান?
            </h2>
            <p className="mt-3 text-[15px] sm:text-base text-[#38403E] leading-relaxed">
              আপনার ওয়েবসাইটের বিস্তারিত সমস্যা ও সমাধানের গাইডসহ রিপোর্টটি পেতে নিচের ফর্মটি পূরণ করুন। কোনো অযাচিত স্প্যাম পাঠানো হবে না।
            </p>
            <div className="mt-5 flex items-start gap-2.5 text-sm text-[#525B58]">
              <MailCheck className="h-4 w-4 shrink-0 mt-0.5 text-[#0F4C45]" aria-hidden="true" />
              <span>
                আপনার তথ্য শুধু report পাঠানো ও যোগাযোগের জন্য ব্যবহার হবে। যারা ফর্ম পূরণ করবেন না, তাদের কোনো তথ্য আমরা সংরক্ষণ করি না।
              </span>
            </div>
          </div>

          <div className="wd-slip p-6 sm:p-8">
            {success ? (
              <div className="py-6 text-center space-y-3" role="status">
                <CheckCircle2
                  className="h-10 w-10 text-[#15803D] mx-auto"
                  aria-hidden="true"
                />
                <h3 className="text-xl font-bold text-[#1A1E1D]">অনুরোধ গ্রহণ হয়েছে</h3>
                <p className="text-sm sm:text-base text-[#38403E]">{success}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="lead-name"
                    className="block text-sm font-semibold text-[#1A1E1D] mb-1.5"
                  >
                    আপনার নাম *
                  </label>
                  <input
                    id="lead-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="যেমন: রাশেদ আহমেদ"
                    className="w-full border border-[#CFCBC0] bg-[#F8F7F2] px-3.5 py-2.5 text-base text-[#1A1E1D] placeholder:text-[#7E8783] focus:bg-white focus:border-[#0F4C45] transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-sm font-semibold text-[#1A1E1D] mb-1.5"
                  >
                    ইমেইল ঠিকানা *
                  </label>
                  <input
                    id="lead-email"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-[#CFCBC0] bg-[#F8F7F2] px-3.5 py-2.5 text-base text-[#1A1E1D] placeholder:text-[#7E8783] focus:bg-white focus:border-[#0F4C45] transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-phone"
                    className="block text-sm font-semibold text-[#1A1E1D] mb-1.5"
                  >
                    ফোন / WhatsApp নম্বর (ঐচ্ছিক)
                  </label>
                  <input
                    id="lead-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full border border-[#CFCBC0] bg-[#F8F7F2] px-3.5 py-2.5 text-base text-[#1A1E1D] placeholder:text-[#7E8783] focus:bg-white focus:border-[#0F4C45] transition-colors"
                  />
                </div>

                <label className="flex items-start gap-2.5 pt-1 text-sm text-[#38403E] cursor-pointer">
                  <input
                    id="lead-consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#0F4C45] shrink-0"
                  />
                  <span>
                    আমি সম্মতি দিচ্ছি যে এই রিপোর্ট পাঠাতে ও যোগাযোগের জন্য আমার দেওয়া তথ্য সংরক্ষণ করা যাবে।
                  </span>
                </label>

                {error && (
                  <p
                    role="alert"
                    className="border-l-[3px] border-[#B91C1C] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#0F4C45] hover:bg-[#0A3631] disabled:opacity-60 text-white font-semibold py-3 px-5 text-base transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      পাঠানো হচ্ছে...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      রিপোর্টটি পাঠান
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
