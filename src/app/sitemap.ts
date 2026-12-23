// Dynamic sitemap for SEO. Only indexable URLs: home, products, categories, product detail pages, blog.
// Blog entries come from the API, with the code posts in src/lib/blog-posts.ts as fallback.

import type { MetadataRoute } from "next";
import { SITE_URL, getSitemapCatalog } from "@/lib/products-data";
import { blogPosts } from "@/lib/blog-posts";
import { getApiBlogPosts } from "@/lib/blog-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = SITE_URL;

  const staticPages: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/career`, changeFrequency: "weekly", priority: 0.65 },
    { url: `${base}/locations/panadura`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/blog`, changeFrequency: "weekly", priority: 0.7 },
    // Batch 03 D10 (2026-11-29): the price list page built in this change.
    { url: `${base}/printing-price-list`, changeFrequency: "weekly", priority: 0.8 },
    // NOTE: /faq intentionally omitted — the route does not exist (404).
    // Re-add here only if an FAQ page (with FAQPage schema) is restored.
  ];

  // lastmod from the API's updated_at where available. Static pages carry
  // no reliable modification date, so they omit lastmod rather than
  // inventing one.
  const { categories, products } = await getSitemapCatalog();
  const catSlugs = [...new Set(categories.map((c) => c.slug))];
  const categoryPages: MetadataRoute.Sitemap = catSlugs.map((slug) => {
    const cat = categories.find((c) => c.slug === slug);
    return {
      url: `${base}/product-category/${slug}`,
      ...(cat?.updated_at ? { lastModified: new Date(cat.updated_at) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    };
  });

  // Batch 03 SEO 2026-11-29: the API catalog still returns a legacy
  // "uv-printing-on-glass" record whose page 404s (the live product is
  // "uv-printing-on-glass-ceramic"). Never advertise it in the sitemap;
  // next.config.ts permanently redirects it to the live product. Remove
  // this exclusion once the stale backend record is deleted.
  const STALE_PRODUCT_SLUGS = new Set(["uv-printing-on-glass"]);
  const prodSlugs = [...new Set(products.map((p) => p.slug))].filter(
    (slug) => !STALE_PRODUCT_SLUGS.has(slug)
  );
  const productPages: MetadataRoute.Sitemap = prodSlugs.map((slug) => {
    const prod = products.find((p) => p.slug === slug);
    return {
      url: `${base}/product/${slug}`,
      ...(prod?.updated_at ? { lastModified: new Date(prod.updated_at) } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    };
  });

    const apiBlogPosts = await getApiBlogPosts();
    const blogPages: MetadataRoute.Sitemap = (apiBlogPosts ?? blogPosts)
      .filter((post) => !post.noindex && (!post.canonicalUrl || post.canonicalUrl === `${base}/blog/${post.slug}`))
      .map((post) => ({
        url: `${base}/blog/${post.slug}`,
        lastModified: post.dateModified
          ? new Date(post.dateModified)
          : new Date(`${post.datePublished.slice(0, 10)}T00:00:00+05:30`),
        changeFrequency: "weekly" as const,
        priority: 0.7,
        ...(post.featuredImage ? { images: [post.featuredImage] } : {}),
      }));

  return [...staticPages, ...categoryPages, ...productPages, ...blogPages];
}
