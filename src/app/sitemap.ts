import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://web-doctor-rho.vercel.app/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
      images: ["https://web-doctor-rho.vercel.app/opengraph-image"],
    },
  ];
}
