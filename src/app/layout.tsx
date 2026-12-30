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

export const metadata: Metadata = {
  title: "WebDoctor — ফ্রি ওয়েবসাইট হেলথ চেকার | Mavronex",
  description:
    "আপনার ওয়েবসাইটের স্পিড, মোবাইল ভিউ, HTTPS, SEO ও বেসিক নিরাপত্তা ফ্রিতে যাচাই করুন। সহজ বাংলায় জানুন কোথায় সমস্যা এবং কেন তা ব্যবসার জন্য জরুরি।",
  keywords: [
    "WebDoctor",
    "website health checker Bangladesh",
    "Mavronex",
    "speed test",
    "SEO checker Bengali",
  ],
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
