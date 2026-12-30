import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Space_Grotesk } from "next/font/google";
import "./globals.css";

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const SITE_URL = "https://sitesastho.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SiteSastho (সাইটস্বাস্থ্য) — ফ্রি ওয়েবসাইট হেলথ চেকার | MavroNex Solutions",
    template: "%s | SiteSastho",
  },
  description:
    "SiteSastho দিয়ে ফ্রিতে আপনার ওয়েবসাইটের স্পিড (PageSpeed), মোবাইল রেসপন্সিভ, UX ও লেআউট, ভাঙা লিংক, এরর, HTTPS এবং SEO যাচাই করুন। কয়েক সেকেন্ডে সহজ বাংলায় রিপোর্ট পান — MavroNex Solutions।",
  keywords: [
    "SiteSastho",
    "Site Sastho",
    "সাইটস্বাস্থ্য",
    "website health checker Bangladesh",
    "free website audit Bangladesh",
    "free website speed test Bangla",
    "SEO checker Bangladesh",
    "broken link checker Bangla",
    "website error checker",
    "mobile friendly test Bangladesh",
    "ওয়েবসাইট হেলথ চেকার",
    "ওয়েবসাইট স্পিড টেস্ট",
    "ওয়েবসাইট এসইও চেকার",
    "MavroNex Solutions",
  ],
  authors: [{ name: "MavroNex Solutions", url: "https://mavronex-solutions.vercel.app" }],
  creator: "MavroNex Solutions",
  publisher: "MavroNex Solutions",
  applicationName: "SiteSastho",
  category: "technology",
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  alternates: {
    canonical: "/",
    languages: {
      "bn-BD": "/",
      "x-default": "/",
    },
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  appleWebApp: {
    capable: true,
    title: "SiteSastho",
    statusBarStyle: "default",
  },
  other: {
    "geo.region": "BD",
    "geo.placename": "Bangladesh",
    "content-language": "bn-BD, en",
    "rating": "General",
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    alternateLocale: ["en_US"],
    url: SITE_URL,
    siteName: "SiteSastho — MavroNex Solutions",
    title: "SiteSastho — আপনার ওয়েবসাইট কতটা ভালো? ফ্রিতে চেক করুন",
    description:
      "Speed, Mobile View, UX & Layout, Links, Errors, HTTPS ও SEO — ১০টি জরুরি পরীক্ষা একসাথে সহজ বাংলায়। ফ্রি টুল বাই MavroNex Solutions।",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "SiteSastho — Free Website Health Checker by MavroNex Solutions",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SiteSastho (সাইটস্বাস্থ্য) — ফ্রি ওয়েবসাইট হেলথ চেকার",
    description:
      "মাত্র কয়েক সেকেন্ডে ওয়েবসাইটের Speed, Mobile View, HTTPS, Links, Errors ও SEO ফ্রিতে চেক করুন সহজ বাংলায়।",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0F4C45",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8F7F2] text-[#1A1E1D] font-sans overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
