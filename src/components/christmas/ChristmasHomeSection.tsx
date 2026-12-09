import Link from "next/link";
import type { ProductItem } from "@/lib/products-data";
import { CHRISTMAS_PATH, christmasProducts, type ChristmasSeason } from "@/lib/christmas-season";
import { ChristmasFrame } from "./ChristmasFrame";
import { ChristmasSlider } from "./ChristmasSlider";
import styles from "./Christmas.module.css";

export function ChristmasHomeSection({ season, products }: { season: ChristmasSeason; products: ProductItem[] }) {
  const items = christmasProducts(products, season);
  if (items.length === 0) return null;

  return (
    <section className="bg-white px-4 py-10 sm:px-6 sm:py-12 lg:px-8" aria-label={season.title}>
      <div className="mx-auto max-w-[90rem]">
        <ChristmasFrame
          title={season.title}
          subtitle={season.subtitle}
          action={
            <Link href={CHRISTMAS_PATH} className={styles.cta}>
              <span aria-hidden="true">🎅</span>
              View all {items.length} Christmas products
              <span aria-hidden="true">→</span>
            </Link>
          }
        >
          <ChristmasSlider products={items.slice(0, season.home_limit)} />
        </ChristmasFrame>
      </div>
    </section>
  );
}
