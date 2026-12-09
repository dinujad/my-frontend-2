import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProducts } from "@/lib/products-data";
import { CHRISTMAS_PATH, christmasProducts, getChristmasSeason } from "@/lib/christmas-season";
import { ChristmasFrame } from "@/components/christmas/ChristmasFrame";
import { ChristmasProductCard } from "@/components/christmas/ChristmasProductCard";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://printworks.lk";

export async function generateMetadata(): Promise<Metadata> {
  const season = await getChristmasSeason();
  const title = season.title;
  const description =
    season.subtitle ?? "Christmas gifts, decor and custom printed products from Print Works, delivered across Sri Lanka.";
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}${CHRISTMAS_PATH}` },
    openGraph: { title: `${title} | Print Works.LK`, description, url: `${SITE_URL}${CHRISTMAS_PATH}`, type: "website" },
  };
}

export default async function ChristmasSpecialPage() {
  const [season, products] = await Promise.all([getChristmasSeason(), getAllProducts()]);
  if (!season.enabled) notFound();

  const items = christmasProducts(products, season);

  return (
    <main className="min-h-screen bg-white px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-[90rem]">
        <ChristmasFrame title={season.title} subtitle={season.subtitle} headingLevel="h1">
          {items.length === 0 ? (
            <p className="py-10 text-center text-white/90">Christmas products are on their way. Check back soon!</p>
          ) : (
            <>
              <p className="mb-5 text-center text-sm font-semibold text-white/85">
                {items.length} {items.length === 1 ? "product" : "products"}
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {items.map((p) => (
                  <ChristmasProductCard key={p.id} product={p} />
                ))}
              </div>
            </>
          )}
        </ChristmasFrame>
      </div>
    </main>
  );
}
