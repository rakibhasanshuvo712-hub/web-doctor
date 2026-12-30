import Link from "next/link";
import { WebDoctorClient } from "@/components/WebDoctorClient";
import { siteConfig } from "@/config/site.config";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Minimal Crisp Header */}
      <header className="sticky top-0 z-30 bg-[#F8F7F2]/95 backdrop-blur-sm border-b border-[#E2DFD5]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span
              className="flex h-8 w-8 items-center justify-center bg-[#0F4C45] text-white transition-transform group-hover:scale-105"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="square"
              >
                <path d="M3 12h4l3-7 4 14 3-7h4" />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block font-display text-lg font-bold tracking-tight text-[#1A1E1D]">
                {siteConfig.appName}
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-[#525B58]">
                by {siteConfig.companyName}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/admin"
              className="text-xs sm:text-sm font-semibold text-[#525B58] hover:text-[#0F4C45] px-2.5 py-2 transition-colors"
            >
              Admin
            </Link>
            <a
              href={siteConfig.links.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs sm:text-sm font-semibold text-[#0F4C45] border border-[#0F4C45]/30 hover:border-[#0F4C45] hover:bg-[#0F4C45] hover:text-white px-3.5 py-2 transition-colors"
            >
              সাহায্য নিন
            </a>
          </div>
        </div>
      </header>

      <WebDoctorClient />

      {/* Clean Footer */}
      <footer className="bg-[#122624] text-[#B8C4C0] border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
          <p>
            <span className="font-display font-semibold text-white">
              {siteConfig.appName}
            </span>{" "}
            — {siteConfig.companyName} ({siteConfig.companyLocation})
          </p>
          <div className="flex items-center gap-5">
            <span className="text-[#94A39E]">
              ফ্রি ওয়েবসাইট হেলথ চেকার
            </span>
            <Link
              href="/admin"
              className="hover:text-white transition-colors underline underline-offset-4"
            >
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
