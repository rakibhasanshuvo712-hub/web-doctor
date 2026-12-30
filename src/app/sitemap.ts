import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://sitesastho.vercel.app/",
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
      images: ["https://sitesastho.vercel.app/opengraph-image"],
    },
  ];
}
