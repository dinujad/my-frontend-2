"use client";

// Batch 03 SEO (2026-11-29): fires GA4 blog_product_click when a reader
// clicks a product link inside a blog article. Blog bodies are rendered
// HTML (dangerouslySetInnerHTML), so individual links cannot carry
// onClick handlers — one delegated document listener scoped to the
// article element (marked data-blog-article) covers every product link.

import { useEffect } from "react";
import { trackListItemClick } from "@/lib/analytics";

export default function BlogProductClickTracker() {
  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;
      if (!anchor.closest("[data-blog-article]")) return;
      const href = anchor.getAttribute("href") ?? "";
      const match = href.match(/\/product\/([a-z0-9-]+)/i);
      if (!match) return;
      trackListItemClick("blog_product_click", {
        item_id: match[1],
        item_name: anchor.textContent?.trim() || match[1],
      });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
