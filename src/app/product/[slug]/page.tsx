// Server Component. SEO-friendly product detail page: /product/[slug]
// Premium layout: gallery + summary, tabs (Description / Reviews), related products.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { clsx } from "clsx";
import {
  getProductBySlug,
  getRelatedProducts,
  getCategoryBySlug,
  SITE_URL,
} from "@/lib/products-data";
import type { ProductItem } from "@/lib/products-data";
import { productSeoOverrides } from "@/data/product-seo";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { absolutePublicMediaUrl } from "@/lib/media-url";
import { htmlTitle, resolveProductSeo, socialTitle } from "@/lib/seo-metadata";
import ProductInteractive from "./ProductInteractive";
import ProductGallery from "./ProductGallery";
import ProductDetailsTabs from "@/components/product/ProductDetailsTabs";
import { RelatedProductsSection } from "@/components/product/RelatedProductsSection";
import StarRating from "@/components/product/StarRating";

// Always render fresh so product updates (incl. customization settings) show immediately.
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

type Props = { params: Promise<{ slug: string }> };

function isPageSettingOn(value: unknown): boolean {
  return value === true || value === 1 || value === "1";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };

  const canonical = `${SITE_URL}/product/${product.slug}`;
  const seo = resolveProductSeo(product, productSeoOverrides[product.slug]);
  const description = seo.description;
  const sharedTitle = socialTitle(seo.title);

  return {
    // A bare title lets the root template add "| Print Works.LK" once.
    // A title that already ends with either brand form is marked absolute.
    title: htmlTitle(seo.title),
    description,
    alternates: { canonical },
    openGraph: {
      title: sharedTitle,
      description,
      url: canonical,
      type: "website",
      images: product.image?.trim()
        ? [
            {
              url: absolutePublicMediaUrl(product.image, SITE_URL),
              width: 800,
              height: 800,
              alt: product.image_alt?.trim() || product.title,
            },
          ]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: sharedTitle,
      description,
    },
  };
}

// Intentionally no `generateStaticParams()` here.
// Keeping this page dynamic ensures admin updates (like customization settings)
// show on the product page immediately without requiring a rebuild.

function schemaAvailability(p: ProductItem): string {
  if (p.stock_status === "outofstock") return "https://schema.org/OutOfStock";
  if (p.stock_status === "onbackorder" || p.stock_status === "preorder") {
    return "https://schema.org/BackOrder";
  }
  if (
    p.manage_stock &&
    p.stock_quantity != null &&
    p.stock_quantity <= 0 &&
    !p.allow_backorders
  ) {
    return "https://schema.org/OutOfStock";
  }
  return "https://schema.org/InStock";
}

function buildProductSchema(product: ProductItem): object | null {
  const imageUrl = product.image?.trim()
    ? absolutePublicMediaUrl(product.image, SITE_URL)
    : "";
  const productUrl = `${SITE_URL}/product/${product.slug}`;
  const priceValue = product.numericPrice;
  const rs = product.review_summary;

  // Batch 03 SEO (2026-11-29): emit the Product entity for EVERY product,
  // including quote-only ones. A Product block without offers is valid
  // schema.org — offers is only required for price rich-result eligibility,
  // not for the entity itself — and it gives search engines the product's
  // name, image, SKU, brand and category on pages that previously carried
  // no Product data at all (32 quote-only products). Rules stay strict:
  // offers appears ONLY when a real price exists (never invent a price,
  // never emit price 0), and aggregateRating only from real reviews.
  return {
    "@context": "https://schema.org",
    "@type": priceValue > 0 ? "Product" : "Service",
    "@id": `${productUrl}#product`,
    name: product.title,
    description: product.description || product.short_description || product.title,
    ...(imageUrl ? { image: imageUrl } : {}),
    ...(priceValue > 0 ? { sku: product.sku } : { provider: { "@type": "Organization", name: "Print Works.LK" }, areaServed: "Sri Lanka" }),
    ...(product.category ? { category: product.category } : {}),
    brand: {
      "@type": "Brand",
      name: "Print Works.LK",
    },
    ...(rs && rs.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rs.average,
            reviewCount: rs.count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    // Quote-only products (price 0 / null) carry no Offer: never invent a price.
    ...(priceValue > 0
      ? {
          offers: {
            "@type": "Offer",
            url: productUrl,
            priceCurrency: "LKR",
            price: priceValue,
            availability: schemaAvailability(product),
            seller: {
              "@type": "Organization",
              name: "Print Works.LK",
            },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "LK",
            },
          },
          hasMerchantReturnPolicy: {
            "@type": "MerchantReturnPolicy",
            applicableCountry: "LK",
            returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
            merchantReturnDays: 7,
            returnMethod: "https://schema.org/ReturnByMail",
            returnFees: "https://schema.org/ReturnShippingFees",
          },
          },
        }
      : {}),
  };
}

function buildFaqSchema(
  faqs: { question: string; answer: string }[],
): object | null {
  if (faqs.length === 0) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const category = await getCategoryBySlug(product.categorySlug || "");
  const related = await getRelatedProducts(product, 4);
  const schema = buildProductSchema(product);
  const faqs = (product.faqs ?? []).filter(
    (f) => f?.question?.trim() && f?.answer?.trim(),
  );
  const faqSchema = buildFaqSchema(faqs);
  const seo = productSeoOverrides[product.slug];

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    { label: category?.name ?? product.category, href: `/product-category/${product.categorySlug}` },
    { label: product.title, href: `/product/${product.slug}` },
  ];

  const hideShortDesc = isPageSettingOn(product.page_settings?.hide_short_desc);
  const shortText = (product.short_description?.trim() || "").trim();
  const showShortDesc = !hideShortDesc && shortText.length > 0;
  const hideFullDesc = isPageSettingOn(product.page_settings?.hide_full_desc);
  const descriptionText = (product.description?.trim() || "").trim();
  const showFullDesc = !hideFullDesc && descriptionText.length > 0;
  const hideRelated = isPageSettingOn(product.page_settings?.hide_related);
  const showRelated = related.length > 0 && !hideRelated;
  const enableReviews = product.enable_reviews !== false;
  const reviewSummary = product.review_summary ?? { average: 0, count: 0 };

  return (
    <>
      {schema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ) : null}
      {faqSchema ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c") }}
        />
      ) : null}
      <main className="relative min-h-screen bg-[#f4f3f6] pb-40 md:pb-16">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(220,38,38,0.07),transparent)]"
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-12">
          <Breadcrumbs items={breadcrumbs} />

          <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16 lg:items-start">
            <div className="min-w-0 lg:sticky lg:top-24">
              <ProductGallery
                title={product.title}
                image={product.image ?? ""}
                imageAlt={product.image_alt}
                gallery={product.gallery}
                galleryItems={product.gallery_items}
                badge={product.badge}
              />
            </div>

            <div className="flex min-w-0 flex-col">
              <div className="overflow-hidden rounded-2xl border border-gray-200/70 bg-white shadow-[0_25px_80px_-32px_rgba(15,23,42,0.14)] sm:rounded-3xl">
                <div className="border-b border-gray-100 bg-gradient-to-r from-slate-50/80 via-white to-white px-4 py-5 sm:px-7 sm:py-6 lg:px-8">
                  {product.page_settings?.hide_categories != 1 && category ? (
                    <Link
                      href={`/product-category/${product.categorySlug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-brand-red/15 bg-brand-red/5 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-red transition hover:border-brand-red/30 hover:bg-brand-red/10"
                    >
                      <i className="bi bi-tag-fill text-[10px]" aria-hidden />
                      {category.name}
                    </Link>
                  ) : null}

                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl lg:text-[2.15rem] lg:leading-[1.15]">
                    {seo?.h1 ?? product.title}
                  </h1>

                  {showShortDesc ? (
                    <p className="mt-2 text-base leading-relaxed text-gray-600 sm:text-[15px]">{shortText}</p>
                  ) : null}

                  {enableReviews && reviewSummary.count > 0 ? (
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <StarRating rating={reviewSummary.average} size="md" />
                      <span className="text-sm font-medium text-gray-600">
                        {reviewSummary.average.toFixed(1)} · {reviewSummary.count} review
                        {reviewSummary.count === 1 ? "" : "s"}
                      </span>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {product.page_settings?.hide_sku != 1 && product.sku ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100/80 px-2.5 py-1 text-xs font-medium text-gray-600">
                        <i className="bi bi-upc-scan text-gray-400" aria-hidden />
                        SKU: {product.sku}
                      </span>
                    ) : null}
                    {product.material ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100/80 px-2.5 py-1 text-xs font-medium text-gray-600">
                        <i className="bi bi-layers text-gray-400" aria-hidden />
                        {product.material}
                      </span>
                    ) : null}
                  </div>

                  {product.variantsNote ? (
                    <p className="mt-3 text-sm text-gray-500">{product.variantsNote}</p>
                  ) : null}
                </div>

                <div className="px-4 sm:px-7 lg:px-8">
                  <ProductInteractive product={product} />
                </div>
              </div>

              <ul className="mt-5 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Store benefits">
                {[
                  { icon: "bi-shield-check", label: "Quality prints" },
                  { icon: "bi-truck", label: "Island-wide delivery" },
                  { icon: "bi-headset", label: "Expert support" },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="flex flex-col items-center rounded-xl border border-gray-200/70 bg-white px-2 py-3 text-center shadow-sm sm:rounded-2xl sm:px-3 sm:py-4"
                  >
                    <i className={clsx("bi mb-1.5 text-lg text-brand-red sm:text-xl", item.icon)} aria-hidden />
                    <span className="text-[10px] font-semibold leading-tight text-gray-600 sm:text-xs">{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ProductDetailsTabs
            slug={product.slug}
            enableReviews={enableReviews}
            initialSummary={reviewSummary}
            description={descriptionText}
            showDescription={showFullDesc}
          />

          {faqs.length > 0 ? (
            <section
              aria-labelledby="product-faq-heading"
              className="mt-10 rounded-2xl border border-gray-200/80 bg-gray-50/80 p-4 sm:mt-12 sm:rounded-3xl sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-red/10 text-lg text-brand-red">
                  <i className="bi bi-question-circle" aria-hidden />
                </span>
                <h2 id="product-faq-heading" className="text-lg font-bold tracking-tight text-gray-900 sm:text-2xl">
                  Frequently asked questions
                </h2>
              </div>
              <div className="mt-4 space-y-2.5 sm:mt-5">
                {faqs.map((faq, index) => (
                  <details
                    key={`${index}-${faq.question}`}
                    className="group rounded-xl border border-gray-200 bg-white open:border-brand-red/20"
                  >
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-3 text-sm font-semibold text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-red sm:px-5 sm:text-base [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 break-words">{faq.question}</span>
                      <i className="bi bi-chevron-down shrink-0 text-brand-red motion-safe:transition-transform group-open:rotate-180" aria-hidden />
                    </summary>
                    <p className="whitespace-pre-line break-words px-4 pb-4 text-sm leading-relaxed text-gray-600 sm:px-5 sm:text-base">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ) : null}
          {showRelated ? (
            <div className="mt-14 sm:mt-16">
              <RelatedProductsSection products={related} variant="footer" />
            </div>
          ) : null}
        </div>
      </main>
    </>
  );
}
