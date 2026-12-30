import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WebDoctor — ফ্রি ওয়েবসাইট হেলথ চেকার | MavroNex Solutions",
    short_name: "WebDoctor",
    description:
      "আপনার ওয়েবসাইটের স্পিড, মোবাইল রেসপন্সিভ, HTTPS, লিংক, এরর ও SEO ফ্রিতে চেক করুন সহজ বাংলায়।",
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
    ],
  };
}
