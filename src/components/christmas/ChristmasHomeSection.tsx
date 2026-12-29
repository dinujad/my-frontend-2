import Link from "next/link";
import { toProductCard, type ProductItem } from "@/lib/products-data";
import { CHRISTMAS_PATH, christmasProducts, type ChristmasSeason } from "@/lib/christmas-season";
import { ChristmasFrame } from "./ChristmasFrame";
import { ChristmasSlider } from "./ChristmasSlider";
import styles from "./Christmas.module.css";

const linkClass =
  "font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-brand-red hover:text-brand-red";

export function ChristmasHomeSection({ season, products }: { season: ChristmasSeason; products: ProductItem[] }) {
  const items = christmasProducts(products, season);
  if (items.length === 0) return null;

  return (
    <section className="bg-white px-4 py-10 sm:px-6 sm:py-12 lg:px-8" aria-label={season.title}>
      <div className="mx-auto max-w-[90rem]">
        <ChristmasFrame
          variant="home"
          title={season.title}
          subtitle={season.subtitle}
          action={
            <Link href={CHRISTMAS_PATH} className={`${styles.cta} ${styles.ctaHome}`}>
              <span aria-hidden="true">🎅</span>
              View all {items.length} Christmas {items.length === 1 ? "product" : "products"}
              <span aria-hidden="true">→</span>
            </Link>
          }
          footer={
            <div className="mx-auto mt-10 max-w-4xl border-t border-red-100 pt-8 text-center">
              <h3 className="text-lg font-bold tracking-tight text-gray-900 sm:text-xl">
                Christmas Gifts &amp; Custom Prints in Sri Lanka
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
                Make this Christmas personal with gifts printed to order at Print Works in Biyagama. Choose from{" "}
                <Link href={CHRISTMAS_PATH} className={linkClass}>
                  Christmas canvas wall art
                </Link>
                , personalised acrylic and engraved keepsakes, festive stickers and seasonal signage for your home,
                office or shop. Add your own photo, name, logo or message, and we deliver across Sri Lanka in time for
                the season.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
                Ordering Christmas gifts for staff or clients? Send us your list for a{" "}
                <Link href="/quote" className={linkClass}>
                  corporate gift quote
                </Link>{" "}
                or{" "}
                <Link href="/contact" className={linkClass}>
                  talk to our team
                </Link>{" "}
                about bulk orders and branding.
              </p>
            </div>
          }
        >
          <ChristmasSlider products={items.slice(0, season.home_limit).map(toProductCard)} variant="home" />
        </ChristmasFrame>
      </div>
    </section>
  );
}
