import type { MetadataRoute } from "next";
import { allTemplates } from "./shared/data/templates-data";
import { blogPosts } from "./shared/data/blog-posts";
import { industriesData } from "./shared/data/industries-data";
import { apiClient } from "@/lib/api-client";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://www.looksbay.com";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "weekly", priority: 1.0 },
    { url: `${baseUrl}/templates`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/become-a-seller`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/services/custom-developer`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/services/squarespace-seo`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/services/squarespace-migrations`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/services/bespoke-web-design`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/portfolio`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/refund-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/license`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/seller-agreement`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const industryRoutes: MetadataRoute.Sitemap = industriesData.map((ind) => ({
    url: `${baseUrl}/industries/${ind.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  let templateSlugs = allTemplates.map((t) => t.slug);
  let categorySlugs: string[] = [];

  try {
    const [tpls, cats] = await Promise.all([
      apiClient<{ slug: string }[]>("/api/v1/templates?pageSize=100", { cache: "no-store" }),
      apiClient<{ slug: string }[]>("/api/v1/categories?pageSize=100", { cache: "no-store" }),
    ]);
    if (tpls.length > 0) templateSlugs = tpls.map((t) => t.slug);
    categorySlugs = cats.map((c) => c.slug);
  } catch {
    // Fallback to static template list during offline build
  }

  const templateRoutes: MetadataRoute.Sitemap = templateSlugs.map((slug) => ({
    url: `${baseUrl}/templates/${slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categorySlugs.map((slug) => ({
    url: `${baseUrl}/categories/${slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const postRoutes: MetadataRoute.Sitemap = blogPosts.map((post) => {
    const parsed = post.date ? new Date(post.date) : now;
    return {
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: Number.isNaN(parsed.getTime()) ? now : parsed,
      changeFrequency: "monthly",
      priority: 0.7,
    };
  });

  return [...staticRoutes, ...industryRoutes, ...categoryRoutes, ...templateRoutes, ...postRoutes];
}
