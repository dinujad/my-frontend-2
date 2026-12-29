import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllProducts, toProductCard } from "@/lib/products-data";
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
                  <ChristmasProductCard key={p.id} product={toProductCard(p)} />
                ))}
              </div>
            </>
          )}
        </ChristmasFrame>
        <section className="mx-auto mt-10 max-w-3xl text-gray-700">
          <h2 className="text-2xl font-bold">Christmas Gifts &amp; Decorations in Sri Lanka</h2>
          <p className="mt-3">Discover Christmas gifts and decorations in Sri Lanka at PrintWorks. Explore festive sticker sheets, wooden ornaments, acrylic bookmarks, coasters and Christmas wall art, then confirm availability and delivery before ordering.</p>
          <h2 className="mt-6 text-xl font-bold">Christmas Gifts for Friends &amp; Family</h2>
          <p className="mt-2">Bookmarks, key tags and coasters make small festive gifts.</p>
          <h2 className="mt-6 text-xl font-bold">Christmas Decorations for Homes</h2><p className="mt-2">Door hangings, wooden ornaments and standing signs.</p>
<h2 className="mt-6 text-xl font-bold">Christmas Stickers &amp; Gift Wrapping</h2><p className="mt-2">Sticker sheets in different sizes and designs.</p>
<h2 className="mt-6 text-xl font-bold">Personalized Christmas Gifts</h2><p className="mt-2">Confirm customisation options when ordering.</p>
<h2 className="mt-6 text-xl font-bold">Christmas Gift Prices in Sri Lanka</h2><p className="mt-2">Prices are shown on each product page.</p>
<h2 className="mt-6 text-xl font-bold">Delivery &amp; Ordering Information</h2><p className="mt-2">Islandwide delivery available; confirm timing and payment when ordering.</p>
<h2 className="mt-6 text-xl font-bold">Frequently Asked Questions</h2>
          <h3 className="mt-3 font-semibold">Where can I buy Christmas decorations in Sri Lanka?</h3><p>At PrintWorks, online with islandwide delivery.</p>
<h3 className="mt-3 font-semibold">What Christmas gifts are available at PrintWorks?</h3><p>Sticker sheets, ornaments, bookmarks, coasters and wall art.</p>
<h3 className="mt-3 font-semibold">Can I personalize Christmas gifts?</h3><p>Confirm customisation options when ordering.</p>
<h3 className="mt-3 font-semibold">How early should I order custom Christmas decorations?</h3><p>Order early and confirm timing before ordering.</p>
<h3 className="mt-3 font-semibold">Do you deliver Christmas gifts across Sri Lanka?</h3>
          <p>Yes, islandwide delivery is available. Confirm timing when ordering.</p>
        </section>
      </div>
    </main>
  );
}
