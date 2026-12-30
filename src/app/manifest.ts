import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SiteSastho (সাইটস্বাস্থ্য) — ফ্রি ওয়েবসাইট হেলথ চেকার",
    short_name: "SiteSastho",
    description:
      "আপনার ওয়েবসাইটের স্পিড, মোবাইল রেসপন্সিভ, UX, লিংক, এরর, HTTPS ও SEO ফ্রিতে চেক করুন সহজ বাংলায় — MavroNex Solutions।",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7F2",
    theme_color: "#0F4C45",
    lang: "bn",
    categories: ["utilities", "business", "productivity"],
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
