import type { Metadata } from "next";
import QuotePageClient from "./QuotePageClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://printworks.lk";

export const metadata: Metadata = {
  // Bare title: the root layout template appends " | Print Works.LK".
  title: "Request a Quote",
  description:
    "Request a quote for custom printing in Sri Lanka. Tell us what you need printed and we will get back to you — island-wide delivery available.",
  alternates: {
    canonical: `${SITE_URL}/quote`,
  },
  openGraph: {
    title: "Request a Quote | Print Works.LK",
    description:
      "Request a quote for custom printing in Sri Lanka. Tell us what you need printed and we will get back to you — island-wide delivery available.",
    url: `${SITE_URL}/quote`,
    siteName: "Print Works.LK",
    type: "website",
    images: [{ url: `${SITE_URL}/images/logo.png` }],
  },
};

export default function QuotePage() {
  return <QuotePageClient />;
}
