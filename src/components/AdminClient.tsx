"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { siteConfig } from "@/config/site.config";
import type { LeadRecord } from "@/lib/types";

interface AdminClientProps {
  initialAuthed: boolean;
  adminConfigured: boolean;
}

export function AdminClient({ initialAuthed, adminConfigured }: AdminClientProps) {
  const [authed, setAuthed] = useState(initialAuthed);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  const loadLeads = useCallback(async () => {
    setLeadsLoading(true);
    setLeadsError(null);
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        leads?: LeadRecord[];
        error?: string;
      };
      if (!res.ok) {
        setLeadsError(data.error ?? "লিড তালিকা লোড করা যায়নি।");
        return;
      }
      setLeads(data.leads ?? []);
    } catch {
      setLeadsError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLeadsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authed) {
      void loadLeads();
    }
  }, [authed, loadLeads]);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginError(null);
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setLoginError("সঠিক অ্যাডমিন ইমেইল লিখুন।");
      return;
    }
    if (!password) {
      setLoginError("পাসওয়ার্ড লিখুন।");
      return;
    }

    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error ?? "পাসওয়ার্ড সঠিক নয়।");
        return;
      }
      setPassword("");
      setAuthed(true);
    } catch {
      setLoginError("লগইন করা যায়নি। নেটওয়ার্ক সংযোগ দেখুন।");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setLeads([]);
  }

  async function handleDeleteOne(lead: LeadRecord) {
    const ok = window.confirm(
      `"${lead.name}" (${lead.email}) এর লিডটি ডাটাবেস থেকে স্থায়ীভাবে মুছে ফেলতে চান?`
    );
    if (!ok) return;

    setDeletingId(lead.id);
    setLeadsError(null);
    setActionMessage(null);
    try {
      const res = await fetch(`/api/admin/leads?id=${lead.id}`, {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLeadsError(data.error ?? "লিড ডিলিট করা যায়নি।");
        return;
      }
      setLeads((prev) => prev.filter((item) => item.id !== lead.id));
      setActionMessage(`"${lead.name}" এর লিডটি ডাটাবেস থেকে মুছে ফেলা হয়েছে।`);
    } catch {
      setLeadsError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteAll() {
    if (leads.length === 0) return;
    const ok = window.confirm(
      `সাবধান! সবগুলো (${leads.length}টি) লিড ডাটাবেস থেকে স্থায়ীভাবে মুছে ফেলা হবে। নিশ্চিত?`
    );
    if (!ok) return;

    setDeletingAll(true);
    setLeadsError(null);
    setActionMessage(null);
    try {
      const res = await fetch("/api/admin/leads?all=true", {
        method: "DELETE",
      });
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as {
        deletedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        setLeadsError(data.error ?? "সব লিড ডিলিট করা যায়নি।");
        return;
      }
      setLeads([]);
      setActionMessage(`মোট ${data.deletedCount ?? 0}টি লিড ডাটাবেস থেকে মুছে ফেলা হয়েছে।`);
    } catch {
      setLeadsError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setDeletingAll(false);
    }
  }

  function scoreBadgeClass(score: number): string {
    if (score >= 80) return "bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]";
    if (score >= 50) return "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]";
    return "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]";
  }

  function daysRemaining(createdAt: string): number {
    const createdMs = new Date(createdAt).getTime();
    const expireMs = createdMs + 30 * 24 * 60 * 60 * 1000;
    return Math.max(0, Math.ceil((expireMs - Date.now()) / (24 * 60 * 60 * 1000)));
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F2]">
      <header className="bg-white border-b border-[#E2DFD5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F4C45] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {siteConfig.appName}
            </Link>
            <span className="h-4 w-px bg-[#E2DFD5]" aria-hidden="true" />
            <span className="font-mono text-xs uppercase tracking-wider text-[#525B58]">
              Admin Leads
            </span>
          </div>

          {authed && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#525B58] hover:text-[#B91C1C] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              লগআউট
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-10 sm:py-12">
        {!authed ? (
          <div className="max-w-md mx-auto wd-slip p-6 sm:p-8 wd-reveal">
            <div className="flex items-center gap-2.5 pb-4 border-b border-[#E2DFD5]">
              <Lock className="h-5 w-5 text-[#0F4C45]" aria-hidden="true" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#0F4C45]">
                  WD-ADMIN
                </p>
                <h1 className="text-xl font-bold text-[#1A1E1D]">অ্যাডমিন লগইন</h1>
              </div>
            </div>

            {!adminConfigured && (
              <div className="mt-4 border-l-[3px] border-[#D97706] bg-[#FFFBEB] px-3.5 py-3 text-sm text-[#92400E]">
                সার্ভারে <code>ADMIN_PASSWORD</code> env variable সেট করা নেই।
              </div>
            )}

            <form onSubmit={handleLogin} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-sm font-semibold text-[#1A1E1D] mb-1.5"
                >
                  অ্যাডমিন ইমেইল
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@mavronexsolutions.com"
                  className="w-full border border-[#CFCBC0] bg-[#F8F7F2] px-3.5 py-2.5 text-base text-[#1A1E1D] focus:bg-white focus:border-[#0F4C45]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-semibold text-[#1A1E1D] mb-1.5"
                >
                  পাসওয়ার্ড
                </label>
                <input
                  id="admin-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="আপনার অ্যাডমিন পাসওয়ার্ড লিখুন"
                  className="w-full border border-[#CFCBC0] bg-[#F8F7F2] px-3.5 py-2.5 text-base text-[#1A1E1D] focus:bg-white focus:border-[#0F4C45]"
                />
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="border-l-[3px] border-[#B91C1C] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#B91C1C]"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#0F4C45] hover:bg-[#0A3631] disabled:opacity-60 text-white font-semibold py-2.5 px-5 transition-colors cursor-pointer"
              >
                {loginLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    যাচাই হচ্ছে...
                  </>
                ) : (
                  "প্রবেশ করুন"
                )}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6 wd-reveal">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#E2DFD5]">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#0F4C45]">
                  WD-ADMIN // LEADS
                </p>
                <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#1A1E1D]">
                  সংগ্রহীত লিড তালিকা ({leads.length})
                </h1>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => void loadLeads()}
                  disabled={leadsLoading}
                  className="inline-flex items-center gap-1.5 border border-[#CFCBC0] hover:border-[#0F4C45] bg-white px-4 py-2 text-sm font-semibold text-[#1A1E1D] transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${leadsLoading ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  রিফ্রেশ
                </button>
                <a
                  href="/api/admin/leads?format=csv"
                  className="inline-flex items-center gap-1.5 bg-[#0F4C45] hover:bg-[#0A3631] text-white px-4 py-2 text-sm font-semibold transition-colors"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  CSV ডাউনলোড
                </a>
                <button
                  type="button"
                  onClick={() => void handleDeleteAll()}
                  disabled={deletingAll || leadsLoading || leads.length === 0}
                  className="inline-flex items-center gap-1.5 border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#B91C1C] hover:text-white disabled:opacity-50 px-4 py-2 text-sm font-semibold text-[#B91C1C] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {deletingAll ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  )}
                  সব ডিলিট
                </button>
              </div>
            </div>

            <div className="border-l-[3px] border-[#0F4C45] bg-[#F0EEE6] px-4 py-3 text-sm text-[#1A1E1D]">
              <strong>অটো-ডিলিট চালু:</strong> প্রাইভেসির জন্য ৩০ দিনের পুরনো কাস্টমার লিডগুলো প্রতিদিন স্বয়ংক্রিয়ভাবে ডাটাবেস থেকে মুছে ফেলা হয়।
            </div>

            {actionMessage && (
              <div
                role="status"
                className="border-l-[3px] border-[#15803D] bg-[#ECFDF3] px-4 py-3 text-sm text-[#15803D]"
              >
                {actionMessage}
              </div>
            )}

            {leadsError && (
              <div
                role="alert"
                className="border-l-[3px] border-[#B91C1C] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C] flex items-center gap-2"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {leadsError}
              </div>
            )}

            <div className="wd-slip overflow-hidden">
              {leadsLoading ? (
                <div className="p-8 text-center text-sm text-[#525B58] flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  তালিকা লোড হচ্ছে...
                </div>
              ) : leads.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <p className="font-semibold text-[#1A1E1D]">এখনো কোনো লিড জমা পড়েনি</p>
                  <p className="text-sm text-[#525B58]">
                    কেউ ওয়েবসাইট চেক করে সম্মতিসহ রিপোর্ট ফর্ম পূরণ করলে এখানে দেখা যাবে।
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead className="bg-[#F0EEE6] border-b border-[#E2DFD5] text-xs uppercase font-mono text-[#525B58]">
                      <tr>
                        <th className="py-3 px-4">তারিখ</th>
                        <th className="py-3 px-4">নাম</th>
                        <th className="py-3 px-4">ইমেইল</th>
                        <th className="py-3 px-4">ফোন / WhatsApp</th>
                        <th className="py-3 px-4">চেক করা URL</th>
                        <th className="py-3 px-4 text-right">স্কোর</th>
                        <th className="py-3 px-4 text-right">ডিলিট বাকি</th>
                        <th className="py-3 px-4 text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEAE1]">
                      {leads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-[#F8F7F2]">
                          <td className="py-3 px-4 whitespace-nowrap text-xs text-[#525B58] tabular-nums">
                            {new Date(lead.createdAt).toLocaleString("bn-BD", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#1A1E1D] whitespace-nowrap">
                            {lead.name}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#38403E]">
                            {lead.email}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#38403E] whitespace-nowrap">
                            {lead.phone || "—"}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs max-w-[240px] truncate">
                            <a
                              href={lead.checkedUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#0F4C45] hover:underline"
                            >
                              {lead.checkedUrl}
                            </a>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span
                              className={`inline-block font-mono text-xs font-bold px-2 py-0.5 border tabular-nums ${scoreBadgeClass(
                                lead.overallScore
                              )}`}
                            >
                              {lead.overallScore}/100
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap font-mono text-xs text-[#525B58] tabular-nums">
                            {daysRemaining(lead.createdAt)} দিন
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => void handleDeleteOne(lead)}
                              disabled={deletingId === lead.id || deletingAll}
                              aria-label={`${lead.name} এর লিড ডিলিট করুন`}
                              className="inline-flex items-center gap-1 border border-[#FECACA] bg-white hover:bg-[#B91C1C] hover:text-white disabled:opacity-50 px-2.5 py-1 text-xs font-semibold text-[#B91C1C] transition-colors cursor-pointer"
                            >
                              {deletingId === lead.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              ডিলিট
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
