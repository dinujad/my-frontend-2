// Server Component — no "use client" directive.
// An <iframe> embed is pure HTML — it requires no React state, no event handlers,
// and no browser APIs. Rendering it on the server means the iframe src appears
// in the initial HTML, which avoids a layout-shift flash on load.

/** Canonical store address (shown on contact + footer). */
export const PRINTWORKS_ADDRESS =
  "1st Floor, No.210, 15 New Kandy Rd, Biyagama, Sri Lanka 11650";

/** Google Maps place short link (Open in Maps). */
export const PRINTWORKS_MAP_LINK = "https://maps.app.goo.gl/uZjWVGLmvcgHsDW16";

/** Embed iframe — pinned by coordinates (same spot as PRINTWORKS_MAP_LINK); an address search lands elsewhere. */
export const PRINTWORKS_MAP_EMBED =
  "https://www.google.com/maps?q=6.944037,79.991027&hl=en&z=17&output=embed";

/** Second branch: the showroom in Panadura. */
export const PANADURA_ADDRESS =
  "No. 740 B 1/1, Galle Road, Nalluruwa, Panadura, Sri Lanka";

export const PANADURA_MAP_LINK = "https://maps.app.goo.gl/h99hjiwT3A4tTDzY6";

/** Same spot as PANADURA_MAP_LINK. */
export const PANADURA_MAP_EMBED =
  "https://www.google.com/maps?q=6.6979719,79.9128423&hl=en&z=17&output=embed";

export function ContactMap({
  src = PRINTWORKS_MAP_EMBED,
  title = "Print Works.LK location — Biyagama",
}: {
  src?: string;
  title?: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl border-2 border-brand-red/30 bg-gray-100 shadow-xl shadow-brand-red/10 ring-2 ring-brand-red/10 transition-all duration-300 hover:border-brand-red/50 hover:shadow-2xl hover:shadow-brand-red/15">
      <iframe
        src={src}
        width="100%"
        height="100%"
        style={{ border: 0 }}
        allowFullScreen
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        title={title}
        className="absolute inset-0 h-full w-full"
      />
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-[#fdf2f4]/95 to-transparent" />
    </div>
  );
}
