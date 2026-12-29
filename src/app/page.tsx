import { HeroSlider } from "@/components/sections/HeroSlider";
import { getHeroSlides } from "@/lib/hero-slides";
import { OurClientsSection } from "@/components/sections/OurClientsSection";
import { FeaturedProducts } from "@/components/sections/FeaturedProducts";
import { PromotionalBanners } from "@/components/sections/PromotionalBanners";
import { getPromoBanners } from "@/lib/promo-banners";
import { BestSellers } from "@/components/sections/BestSellers";
import { HomeStaticSections } from "@/components/sections/HomeStaticSections";
import { getClientLogos } from "@/lib/client-logos";
import { getAllProducts, toProductCard } from "@/lib/products-data";
import { HomePopup } from "@/components/home/HomePopup";
import { GoogleReviews } from "@/components/sections/GoogleReviews";
import { getGoogleReviews } from "@/lib/google-reviews";
import { getChristmasSeason } from "@/lib/christmas-season";
import { ChristmasHomeSection } from "@/components/christmas/ChristmasHomeSection";

export const metadata = {
  title: { absolute: "Print Works.LK | Custom Printing & Stickers in Sri Lanka" },
  description:
    "Custom stickers, business cards, UV printing, laser cutting, acrylic and sign boards in Sri Lanka. Island-wide delivery. Get a free quote today.",
  alternates: { canonical: "/" },
};

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://printworks.lk";

// LocalBusiness + WebSite structured data (SEO). Address matches the
// business details registered in Google Merchant Center.
const homeSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "LocalBusiness",
      "@id": `${SITE_URL}/#organization`,
      name: "Print Works.LK",
      url: SITE_URL,
      logo: `${SITE_URL}/images/logo.png`,
      telephone: "+94-11-246-5555",
      email: "sales@printworks.lk",
      address: {
        "@type": "PostalAddress",
        streetAddress: "1st Floor, No. 210/15, New Kandy Road",
        addressLocality: "Biyagama",
        postalCode: "11650",
        addressCountry: "LK",
      },
      sameAs: [
        "https://www.facebook.com/share/1QCFT42wL4/",
        "https://www.instagram.com/print_works_sl",
        "https://www.tiktok.com/@printworks.lk",
      ],
    },
    {
      "@type": "Store",
      "@id": `${SITE_URL}/#panadura-showroom`,
      name: "Print Works.LK Panadura Showroom",
      url: `${SITE_URL}/contact#panadura`,
      image: `${SITE_URL}/images/logo.png`,
      telephone: "+94-11-246-5555",
      address: {
        "@type": "PostalAddress",
        streetAddress: "No. 740 B 1/1, Galle Road, Nalluruwa",
        addressLocality: "Panadura",
        addressCountry: "LK",
      },
      geo: { "@type": "GeoCoordinates", latitude: 6.6979719, longitude: 79.9128423 },
      hasMap: "https://maps.app.goo.gl/h99hjiwT3A4tTDzY6",
      parentOrganization: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Print Works.LK",
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default async function HomePage() {
  const [products, clientLogos, heroSlides, promoBanners, googleReviews, christmasSeason] = await Promise.all([
    getAllProducts(),
    Promise.resolve(getClientLogos()),
    getHeroSlides(),
    getPromoBanners(),
    getGoogleReviews(),
    getChristmasSeason(),
  ]);

  // Task 16 (mobile CWV): the homepage sections are Client Components, so
  // only the cards they actually render may cross to the browser, slimmed
  // to card fields. Passing all 114 full products twice (Featured +
  // BestSellers) serialised ~1.6MB into the HTML. Featured tabs show the
  // top 8 per flag + 2 special offers; Best Sellers is labelled Top 20.
  const byHomepageOrder = (a: (typeof products)[number], b: (typeof products)[number]) =>
    (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id;
  const featuredIds = new Set<number>();
  for (const flag of ["is_featured", "is_on_sale", "is_top_rated"] as const) {
    products.filter((p) => p[flag]).sort(byHomepageOrder).slice(0, 8).forEach((p) => featuredIds.add(p.id));
  }
  products.filter((p) => p.is_special_offer).sort(byHomepageOrder).slice(0, 2).forEach((p) => featuredIds.add(p.id));
  const featuredCards = products.filter((p) => featuredIds.has(p.id)).map(toProductCard);
  const bestSellerCards = products.slice(0, 20).map(toProductCard);

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeSchema) }}
      />
      <HeroSlider slides={heroSlides} />
      {/* Keyword subline (P1 SEO): the hero H1 is a design headline, so the
          homepage's keyword heading sits directly under the hero. */}
      <section
        className="border-b border-gray-100 bg-white px-4 py-10 text-center sm:py-12"
        aria-label="Custom printing services in Sri Lanka"
      >
        <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
          Custom Printing Services in Sri Lanka
        </h1>
        <p className="mx-auto mt-3 max-w-3xl leading-relaxed text-gray-600">
          Print Works is a full-service print shop in Biyagama offering{" "}
          <a href="/product-category/uv-flatbed-printing" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-900">
            UV flatbed printing
          </a>
          ,{" "}
          <a href="/product-category/signage-boards" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-900">
            signage boards
          </a>
          ,{" "}
          <a href="/product-category/pvc-card-printing" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-900">
            PVC ID cards
          </a>
          ,{" "}
          <a href="/product-category/sticker-printing-cutting" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-900">
            sticker printing
          </a>{" "}
          and{" "}
          <a href="/product-category/laser-cutting-engraving" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-2 hover:decoration-gray-900">
            laser cutting &amp; engraving
          </a>{" "}
          — produced to order and delivered across Sri Lanka.
        </p>
      </section>
      <PromotionalBanners banners={promoBanners} />
      <ChristmasHomeSection season={christmasSeason} products={products} />
      <FeaturedProducts products={featuredCards} />
      <BestSellers products={bestSellerCards} />
      <HomeStaticSections />
      <OurClientsSection logos={clientLogos} />
      <HomePopup />
      <GoogleReviews reviews={googleReviews} />
    </main>
  );
}
