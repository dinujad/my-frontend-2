import type { ProductItem } from "@/lib/products-data";

/** Admin → Christmas Season. `enabled` is false unless it is on and has categories. */
export type ChristmasSeason = {
  enabled: boolean;
  title: string;
  subtitle: string | null;
  menu_label: string;
  home_limit: number;
  /** Selected category slugs, already expanded with their sub-categories. */
  category_slugs: string[];
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export const CHRISTMAS_PATH = "/christmas-special";

const DISABLED: ChristmasSeason = {
  enabled: false,
  title: "Christmas Special",
  subtitle: null,
  menu_label: "Christmas Special",
  home_limit: 12,
  category_slugs: [],
};

/** Works on the server and in the browser. Any failure means "season off". */
export async function getChristmasSeason(): Promise<ChristmasSeason> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/christmas-season`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return DISABLED;
    const data = (await res.json()) as Partial<ChristmasSeason>;
    const slugs = Array.isArray(data.category_slugs) ? data.category_slugs.filter((s) => typeof s === "string") : [];
    return {
      enabled: Boolean(data.enabled) && slugs.length > 0,
      title: data.title?.trim() || DISABLED.title,
      subtitle: data.subtitle?.trim() || null,
      menu_label: data.menu_label?.trim() || DISABLED.menu_label,
      home_limit: Number(data.home_limit) > 0 ? Number(data.home_limit) : DISABLED.home_limit,
      category_slugs: slugs,
    };
  } catch {
    return DISABLED;
  }
}

/** Main category plus any extra categories the product is listed in. */
function productCategorySlugs(p: ProductItem): string[] {
  const all = [...(p.categorySlugs ?? []), p.categorySlug ?? ""];
  return all.filter(Boolean);
}

export function christmasProducts(products: ProductItem[], season: ChristmasSeason): ProductItem[] {
  if (!season.enabled) return [];
  const slugs = new Set(season.category_slugs);
  return products
    .filter((p) => productCategorySlugs(p).some((slug) => slugs.has(slug)))
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id);
}
