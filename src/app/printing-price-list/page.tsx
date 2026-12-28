// Batch 03 SEO (2026-11-29): /printing-price-list — the public price list
// page specified in the Batch 03 brief (item D10). Server Component.
// Prices are NEVER hard-coded here: priced products render the same
// display price string the product pages use (product.price, derived
// from the API incl. variation and sale prices), and quote-only products
// are listed as "Price on quotation" with links — no invented prices.

import type { Metadata } from "next";
import Link from "next/link";
import {
  SITE_URL,
  getAllCategories,
  getAllProducts,
  type ProductItem,
} from "@/lib/products-data";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import PriceListTracker from "./PriceListTracker";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const PAGE_DESCRIPTION =
  "Print Works.LK printing prices in Sri Lanka: acrylic, badges, name plates, door signs, UV DTF prices, plus fast quotes for stickers, cards and CNC.";

export const metadata: Metadata = {
  title: "Printing Price List in Sri Lanka",
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/printing-price-list`,
  },
  openGraph: {
    title: "Printing Price List in Sri Lanka | Print Works.LK",
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/printing-price-list`,
    siteName: "Print Works.LK",
    type: "website",
    images: [{ url: `${SITE_URL}/images/logo.png` }],
  },
};

// Same stale API record excluded in sitemap.ts (Batch 03 D8): its page
// 404s and next.config.ts redirects it to the live glass-ceramic product.
const STALE_PRODUCT_SLUGS = new Set(["uv-printing-on-glass"]);

const FAQS: { question: string; answer: string }[] = [
  {
    question: 'Why are some products "price on quotation" instead of a fixed price?',
    answer:
      "Because their cost is driven by your exact size, material and quantity — a 30 cm sticker run and a 3 m shopfront graphic cannot share one honest number. Send the size and quantity and we confirm an exact price before you commit.",
  },
  {
    question: "How fast will I get my quotation?",
    answer:
      "Send your product, size, material and quantity on WhatsApp 070 666 8885 or through the product page and we will come back with a confirmed price.",
  },
  {
    question: "Are the prices on this page the same as on the product pages?",
    answer:
      "Yes — this page republishes the same database prices shown on each product page. If a price ever differs, the product page price is the one that applies and we will correct this page.",
  },
  {
    question: "Do you deliver outside Biyagama?",
    answer:
      "Yes — we deliver across the Colombo area and island-wide. Delivery cost is confirmed with your order or quotation.",
  },
  {
    question: "Can you help with artwork?",
    answer:
      "Yes. Send what you have — a logo, a sketch or just the wording — and we will tell you what is needed to make it print-ready, and confirm any artwork charge before we start.",
  },
];

function buildFaqSchema(): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

function priceLabel(p: ProductItem): string {
  if (p.price && p.price.trim()) return p.price;
  return `Rs. ${p.numericPrice.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

type CategoryGroup = {
  slug: string;
  name: string;
  priced: ProductItem[];
  quoted: ProductItem[];
};

export default async function PrintingPriceListPage() {
  const [products, categories] = await Promise.all([
    getAllProducts(),
    getAllCategories(),
  ]);

  const visible = products.filter((p) => !STALE_PRODUCT_SLUGS.has(p.slug));
  const isPriced = (p: ProductItem) => p.numericPrice > 0 && !p.price_on_request;

  const groups: CategoryGroup[] = [];
  const usedIds = new Set<number>();
  for (const cat of categories) {
    const inCat = visible.filter((p) => p.categorySlug === cat.slug);
    if (inCat.length === 0) continue;
    inCat.forEach((p) => usedIds.add(p.id));
    groups.push({
      slug: cat.slug,
      name: cat.name,
      priced: inCat.filter(isPriced),
      quoted: inCat.filter((p) => !isPriced(p)),
    });
  }
  // Products whose category slug did not match the category list.
  const leftovers = visible.filter((p) => !usedIds.has(p.id));
  if (leftovers.length > 0) {
    groups.push({
      slug: "more-products",
      name: "More products",
      priced: leftovers.filter(isPriced),
      quoted: leftovers.filter((p) => !isPriced(p)),
    });
  }

  const CATEGORY_PRIORITY = [
    "sticker-printing-cutting",
    "digital-printing",
    "custom-acrylic-products",
    "signage-boards",
    "pvc-card-printing",
    "badges-tags",
    "uv-flatbed-printing",
    "laser-cutting-engraving",
    "cnc-cutting-engraving",
  ];
  const priorityIndex = (slug: string) => {
    const index = CATEGORY_PRIORITY.indexOf(slug);
    return index === -1 ? CATEGORY_PRIORITY.length : index;
  };
  groups.sort((a, b) => {
    const aChristmas = a.slug.includes("christmas");
    const bChristmas = b.slug.includes("christmas");
    if (aChristmas !== bChristmas) return aChristmas ? 1 : -1;
    return priorityIndex(a.slug) - priorityIndex(b.slug);
  });

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12" data-price-list>
      <PriceListTracker />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildFaqSchema()) }}
      />
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Printing Price List", href: "/printing-price-list" },
        ]}
      />

      <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
        Printing Prices in Sri Lanka
      </h1>
      <div className="mt-4 max-w-3xl space-y-4 text-[15px] leading-[1.8] text-gray-700 sm:text-base">
        <p>
          <strong>How much does printing cost in Sri Lanka?</strong> This page
          lists Print Works.LK&rsquo;s current prices for every product we sell
          at a fixed price, organised by category. Prices are in Sri Lankan
          Rupees (Rs) and are the same prices shown on each product page.
        </p>
        <p>
          Some of our work — stickers, large format, UV printing on materials,
          cards and CNC/laser cutting — is priced per job because the cost
          depends on your size, material and quantity. Those products are
          listed under <strong>Price on quotation</strong>: send us the size
          and quantity and we will confirm an exact price before you order. We
          never publish a price we cannot honour, and we never show Rs 0.00
          placeholders.
        </p>
        <p className="text-sm text-gray-500">Prices shown from our live catalogue.</p>
      </div>

      <nav className="mt-6 flex flex-wrap gap-2">
        {groups
          .filter((g) => g.priced.length > 0)
          .map((g) => (
            <a
              key={g.slug}
              href={`#${g.slug}`}
              className="rounded-full border border-gray-300 px-3 py-1 text-sm text-gray-700"
            >
              {g.name}
            </a>
          ))}
      </nav>

      {groups
        .filter((g) => g.priced.length > 0)
        .map((g) => (
          <section key={g.slug} id={g.slug} className="mt-10">
            <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">{g.name}</h2>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
              <table className="w-full min-w-[480px] text-left text-[15px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-sm text-gray-500">
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Price (Rs)</th>
                  </tr>
                </thead>
                <tbody>
                  {g.priced.map((p) => (
                    <tr key={p.id} className="border-b border-gray-100 last:border-0">
                      <td className="px-5 py-3">
                        <Link
                          href={`/product/${p.slug}`}
                          className="font-medium text-gray-900 hover:text-brand-red"
                        >
                          {p.title}
                        </Link>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-gray-700">
                        {priceLabel(p)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

      <section className="mt-12">
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Price on quotation</h2>
        <p className="mt-3 max-w-3xl text-[15px] leading-[1.8] text-gray-700 sm:text-base">
          The products below are priced per job. Send us the product, size,
          material and quantity on WhatsApp{" "}
          <a
            href="https://wa.me/94706668885"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-gray-900 underline hover:text-brand-red"
          >
            070 666 8885
          </a>{" "}
          or through the product page, and we will confirm your exact price
          before production — no obligation.
        </p>
        {groups
          .filter((g) => g.quoted.length > 0)
          .map((g) => (
            <p key={g.slug} className="mt-4 text-[15px] leading-[1.9] text-gray-700">
              <strong className="text-gray-900">{g.name}</strong> —{" "}
              {g.quoted.map((p, i) => (
                <span key={p.id}>
                  {i > 0 ? " · " : ""}
                  <Link href={`/product/${p.slug}`} className="hover:text-brand-red hover:underline">
                    {p.title}
                  </Link>
                </span>
              ))}
            </p>
          ))}
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
          What changes a printing price?
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-6 text-[15px] leading-[1.8] text-gray-700 sm:text-base">
          <li>
            <strong>Size and material</strong> — bigger pieces and premium
            materials (brass, stainless steel, thick acrylic) cost more than
            standard ones; that is why the engraved name plates above span a
            wide range.
          </li>
          <li>
            <strong>Quantity</strong> — unit prices fall as quantity rises on
            most printed lines; if you need a bulk quantity, ask for a bulk
            quotation even on fixed-price products.
          </li>
          <li>
            <strong>Artwork</strong> — print-ready artwork keeps your cost
            down; if we prepare or correct artwork for you, we will confirm any
            charge before starting.
          </li>
          <li>
            <strong>Finishing and extras</strong> — lamination, special cuts,
            stands, fittings and packaging add to the base price.
          </li>
          <li>
            <strong>Delivery</strong> — confirmed with your quotation; we
            deliver across the Colombo area and island-wide from Biyagama.
          </li>
        </ul>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">Conditions</h2>
        <p className="mt-3 text-[15px] leading-[1.8] text-gray-700 sm:text-base">
          Prices are in Sri Lankan Rupees, as listed on each product page on
          the date above, and apply to the standard options shown there. Where
          a product shows a range, the exact price depends on the size/option
          you select and is confirmed on the product page or in your quotation
          before you pay.
        </p>
      </section>

      <section className="mt-12 max-w-3xl">
        <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">FAQs</h2>
        <div className="mt-4 space-y-6">
          {FAQS.map((faq) => (
            <div key={faq.question}>
              <h3 className="font-semibold text-gray-900">{faq.question}</h3>
              <p className="mt-1 text-[15px] leading-[1.8] text-gray-700 sm:text-base">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
