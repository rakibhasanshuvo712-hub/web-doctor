import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: "পৃষ্ঠাটি পাওয়া যায়নি (404)",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-diagnostic-dots px-4 py-16">
      <div className="max-w-md w-full wd-slip p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#0F4C45]">
          SS-404 // NOT FOUND
        </p>
        <h1 className="mt-3 text-3xl font-bold text-[#1A1E1D]">
          পৃষ্ঠাটি পাওয়া যায়নি
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#525B58] leading-relaxed">
          আপনি যে লিংকে এসেছেন সেটি নেই বা সরানো হয়েছে। {siteConfig.appName}-এর হোমপেজে ফিরে গিয়ে ফ্রিতে ওয়েবসাইট চেক করুন।
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center bg-[#0F4C45] hover:bg-[#0A3631] text-white font-semibold px-6 py-3 text-sm sm:text-base transition-colors"
        >
          হোমপেজে ফিরে যান
        </Link>
      </div>
    </main>
  );
}
