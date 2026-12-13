import type { Metadata } from "next";
import { ContactGSAP } from "@/components/contact/ContactGSAP";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://printworks.lk";

export const metadata: Metadata = {
  // Bare title: the root layout template appends " | Print Works.LK".
  title: "Print Shop in Biyagama | Contact & Location",
  description:
    "Visit Print Works.LK at 215 New Kandy Rd, Biyagama. Stickers, signs, cards and laser cutting. Call 011 246 5555 or WhatsApp 070 666 8885.",
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
  openGraph: {
    title: "Contact Us | Print Works.LK",
    description:
      "Get in touch for quotes, orders, or support. Sri Lanka's trusted online printing platform.",
    url: `${SITE_URL}/contact`,
    siteName: "Print Works.LK",
    type: "website",
    images: [{ url: `${SITE_URL}/images/logo.png` }],
  },
};

export default function ContactPage() {
  return (
    <main>
      <ContactGSAP />
    </main>
  );
}
