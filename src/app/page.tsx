import Link from "next/link";
import { WebDoctorClient } from "@/components/WebDoctorClient";
import { siteConfig } from "@/config/site.config";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebApplication",
        name: siteConfig.appName,
        url: "https://web-doctor-rho.vercel.app",
        description:
          "Free website health checker for Bangladeshi businesses — tests speed (PageSpeed), mobile friendliness, HTTPS, SEO, UX/layout, links, buttons, and errors.",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        inLanguage: ["bn", "en"],
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "BDT",
        },
        provider: {
          "@type": "Organization",
          name: siteConfig.companyName,
          url: siteConfig.links.website,
          sameAs: [siteConfig.links.facebook],
          contactPoint: [
            {
              "@type": "ContactPoint",
              telephone: "+8801612848348",
              contactType: "customer support",
              areaServed: "BD",
              availableLanguage: ["bn", "en"],
            },
            {
              "@type": "ContactPoint",
              telephone: "+8801319124986",
              contactType: "technical support",
              areaServed: "BD",
              availableLanguage: ["bn", "en"],
            },
          ],
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "WebDoctor",
            item: "https://web-doctor-rho.vercel.app/",
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: "WebDoctor কি সম্পূর্ণ ফ্রি?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "হ্যাঁ, WebDoctor দিয়ে আপনি ফ্রিতে আপনার ওয়েবসাইটের স্পিড, মোবাইল ভিউ, HTTPS, লিংক, এরর ও SEO চেক করতে পারবেন। কোনো অ্যাকাউন্ট খুলতে হয় না।",
            },
          },
          {
            "@type": "Question",
            name: "WebDoctor কোন ১০টি বিষয় চেক করে?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Google PageSpeed, HTTPS ও redirect, Mobile Friendly viewport, ডিজাইন ও UX কাঠামো, বাইরের/ভাঙা লিংক ও বাটন, দৃশ্যমান এরর মেসেজ, SEO ট্যাগ, TTFB রেসপন্স সময়, HTTP স্ট্যাটাস ও নিরাপত্তা হেডার।",
            },
          },
          {
            "@type": "Question",
            name: "ওয়েবসাইট স্লো বা এরর থাকলে কী প্রভাব পড়ে?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "মোবাইল ডেটায় সাইট দেরিতে খুললে বা ভাঙা লিংক/এরর দেখালে গ্রাহকরা না কিনেই ফিরে যান এবং Google সার্চ র‍্যাঙ্কিংয়েও সাইট পিছিয়ে পড়ে।",
            },
          },
          {
            "@type": "Question",
            name: "সমস্যাগুলো ঠিক করতে চাইলে কী করব?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "পেজের নিচে থাকা MavroNex Solutions-এর WhatsApp (মেহেরিন — CEO বা রাকিব — CTO) অথবা Facebook পেজ বাটনে ক্লিক করে সরাসরি যোগাযোগ করতে পারবেন।",
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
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

          <a
            href={siteConfig.links.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs sm:text-sm font-semibold text-[#0F4C45] border border-[#0F4C45]/30 hover:border-[#0F4C45] hover:bg-[#0F4C45] hover:text-white px-3.5 py-2 transition-colors"
          >
            সাহায্য নিন
          </a>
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
          </div>
        </div>
      </footer>
    </div>
  );
}
