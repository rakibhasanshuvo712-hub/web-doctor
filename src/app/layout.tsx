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

const SITE_URL = "https://web-doctor-rho.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "WebDoctor — ফ্রি ওয়েবসাইট হেলথ চেকার | MavroNex Solutions",
    template: "%s | WebDoctor",
  },
  description:
    "আপনার ওয়েবসাইটের স্পিড, মোবাইল রেসপন্সিভ, HTTPS, লিংক, এরর ও SEO ফ্রিতে চেক করুন। মাত্র কয়েক সেকেন্ডে সহজ বাংলায় জানুন কোথায় সমস্যা এবং কেন তা আপনার ব্যবসার জন্য জরুরি।",
  keywords: [
    "WebDoctor",
    "website health checker Bangladesh",
    "free website speed test Bangla",
    "SEO checker Bangladesh",
    "mobile friendly checker",
    "broken link checker",
    "ওয়েবসাইট চেকার",
    "ওয়েবসাইট স্পিড টেস্ট",
    "MavroNex Solutions",
  ],
  authors: [{ name: "MavroNex Solutions", url: "https://mavronex-solutions.vercel.app" }],
  creator: "MavroNex Solutions",
  publisher: "MavroNex Solutions",
  applicationName: "WebDoctor",
  category: "technology",
  alternates: {
    canonical: "/",
  },
  verification: process.env.GOOGLE_SITE_VERIFICATION
    ? { google: process.env.GOOGLE_SITE_VERIFICATION }
    : undefined,
  appleWebApp: {
    capable: true,
    title: "WebDoctor",
    statusBarStyle: "default",
  },
  openGraph: {
    type: "website",
    locale: "bn_BD",
    url: SITE_URL,
    siteName: "WebDoctor — MavroNex Solutions",
    title: "WebDoctor — আপনার ওয়েবসাইট কতটা ভালো? ফ্রিতে চেক করুন",
    description:
      "Speed, Mobile View, HTTPS, Links, Errors ও SEO — ১০টি জরুরি চেক একসাথে সহজ বাংলায়। ফ্রি টুল বাই MavroNex Solutions।",
  },
  twitter: {
    card: "summary_large_image",
    title: "WebDoctor — ফ্রি ওয়েবসাইট হেলথ চেকার",
    description:
      "আপনার ওয়েবসাইটের Speed, Mobile View, HTTPS, Links, Errors ও SEO ফ্রিতে চেক করুন সহজ বাংলায়।",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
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
