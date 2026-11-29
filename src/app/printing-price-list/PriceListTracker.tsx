"use client";

// Batch 03 SEO (2026-11-29): GA4 price_list_view on mount and
// price_list_product_click for product links on the price list page.
// The page itself is a Server Component, so one delegated listener
// scoped to [data-price-list] covers every product link.

import { useEffect } from "react";
import { trackGa4Event, trackListItemClick } from "@/lib/analytics";

export default function PriceListTracker() {
  useEffect(() => {
    trackGa4Event("price_list_view", {});
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.("a");
      if (!anchor) return;
      if (!anchor.closest("[data-price-list]")) return;
      const href = anchor.getAttribute("href") ?? "";
      const match = href.match(/\/product\/([a-z0-9-]+)/i);
      if (!match) return;
      trackListItemClick("price_list_product_click", {
        item_id: match[1],
        item_name: anchor.textContent?.trim() || match[1],
      });
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
