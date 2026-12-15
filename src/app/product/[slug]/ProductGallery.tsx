"use client";

import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { catalogImageSrc, onCatalogImageError } from "@/lib/media-url";
import { motion, AnimatePresence } from "framer-motion";
import { useProductGalleryStore } from "@/stores/product-gallery-store";
import { clsx } from "clsx";

type Props = {
  title: string;
  image: string;
  imageAlt?: string | null;
  gallery?: string[];
  galleryItems?: { src: string; alt?: string | null }[];
  badge?: string | null;
};

type Slide = { src: string; alt: string };

/** Main photo + gallery, normalised and de-duplicated (`http://host/storage/x` and `/storage/x` are one slide). */
function buildSlides(
  image: string,
  imageAlt: string | null | undefined,
  gallery: string[] | undefined,
  galleryItems: { src: string; alt?: string | null }[] | undefined,
  title: string
): Slide[] {
  const raw: { src: string; alt?: string | null }[] = [];
  const main = image?.trim() ?? "";
  if (main) raw.push({ src: main, alt: imageAlt });
  for (const g of galleryItems ?? []) {
    const t = g?.src?.trim();
    if (t) raw.push({ src: t, alt: g.alt });
  }
  if (!galleryItems?.length) {
    for (const g of gallery ?? []) {
      const t = g?.trim();
      if (t) raw.push({ src: t, alt: null });
    }
  }
  const seen = new Set<string>();
  const out: Slide[] = [];
  for (const r of raw) {
    const norm = catalogImageSrc(r.src);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    out.push({ src: norm, alt: (r.alt?.trim() || title || "Product image").trim() });
  }
  return out;
}

const SWIPE_PX = 40;

export default function ProductGallery({ title, image, imageAlt, gallery, galleryItems, badge }: Props) {
  const variationImage = useProductGalleryStore((s) => s.variationImage);
  const galleryEpoch = useProductGalleryStore((s) => s.galleryEpoch);

  const baseSlides = useMemo(
    () => buildSlides(image, imageAlt, gallery, galleryItems, title),
    [image, imageAlt, gallery, galleryItems, title]
  );

  // The chosen variation's photo: if it is already one of the slides, jump to it;
  // otherwise show it first, ahead of the product photos.
  const variationSrc = variationImage ? catalogImageSrc(variationImage) : "";
  const { slides, variationIndex } = useMemo(() => {
    if (!variationSrc) return { slides: baseSlides, variationIndex: -1 };
    const at = baseSlides.findIndex((s) => s.src === variationSrc);
    if (at >= 0) return { slides: baseSlides, variationIndex: at };
    return { slides: [{ src: variationSrc, alt: title || "Product image" }, ...baseSlides], variationIndex: 0 };
  }, [baseSlides, variationSrc, title]);

  const [active, setActive] = useState(0);

  useEffect(() => {
    setActive(variationIndex >= 0 ? variationIndex : 0);
    // Only when the chosen variation changes, not while the visitor browses photos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [galleryEpoch]);

  const count = slides.length;
  const safeActive = count > 0 ? Math.min(active, count - 1) : 0;

  const goPrev = useCallback(() => setActive((i) => (i <= 0 ? count - 1 : i - 1)), [count]);
  const goNext = useCallback(() => setActive((i) => (i >= count - 1 ? 0 : i + 1)), [count]);

  // Thumbnail strip: keep the active one in view (without scrolling the page) and
  // show scroll buttons when there are more thumbnails than fit.
  const stripRef = useRef<HTMLDivElement>(null);
  const [stripScroll, setStripScroll] = useState({ left: false, right: false });
  const updateStripArrows = useCallback(() => {
    const el = stripRef.current;
    if (!el) return;
    setStripScroll({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const thumb = el.querySelector<HTMLElement>(`[data-thumb="${safeActive}"]`);
    if (thumb) {
      const target = thumb.offsetLeft - (el.clientWidth - thumb.offsetWidth) / 2;
      el.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    }
  }, [safeActive]);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    updateStripArrows();
    const ro = new ResizeObserver(updateStripArrows);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count, updateStripArrows]);

  const scrollStrip = (dir: 1 | -1) => {
    const el = stripRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // Swipe on touch screens.
  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (start == null || end == null || count < 2) return;
    const dx = end - start;
    if (Math.abs(dx) >= SWIPE_PX) (dx < 0 ? goNext : goPrev)();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (count < 2) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  if (count === 0) {
    return (
      <div className="flex aspect-square w-full items-center justify-center rounded-3xl border border-dashed border-gray-200 bg-gradient-to-br from-gray-50 to-white text-sm text-gray-500 shadow-inner">
        <div className="text-center">
          <i className="bi bi-image mb-2 block text-3xl text-gray-300" aria-hidden />
          No image available
        </div>
      </div>
    );
  }

  const current = slides[safeActive];
  const hasNav = count > 1;

  return (
    <div className="min-w-0 space-y-3 sm:space-y-4">
      <div
        suppressHydrationWarning
        className="group relative mx-auto aspect-square w-full max-w-[540px] touch-pan-y overflow-hidden rounded-2xl border border-gray-200/70 bg-gradient-to-br from-white via-gray-50/30 to-white shadow-[0_32px_64px_-28px_rgba(15,23,42,0.18)] outline-none ring-1 ring-black/[0.03] focus-visible:ring-2 focus-visible:ring-brand-red/40 sm:rounded-3xl"
        tabIndex={hasNav ? 0 : -1}
        role={hasNav ? "region" : undefined}
        aria-roledescription={hasNav ? "carousel" : undefined}
        aria-label={hasNav ? `${title} photos` : undefined}
        onKeyDown={onKeyDown}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {badge?.trim() ? (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-brand-red px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-lg shadow-brand-red/30 sm:left-4 sm:top-4">
            {badge}
          </span>
        ) : null}

        {hasNav ? (
          <span className="absolute right-3 top-3 z-10 rounded-full bg-gray-900/70 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white backdrop-blur-sm sm:right-4 sm:top-4" aria-live="polite">
            {safeActive + 1} / {count}
          </span>
        ) : null}

        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={`${current.src}-${safeActive}`}
            initial={{ opacity: 0.5, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.5, scale: 0.985 }}
            transition={{ duration: 0.2 }}
            src={current.src}
            alt={current.alt || title}
            className="absolute inset-0 h-full w-full select-none object-contain p-4 sm:p-8"
            draggable={false}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={onCatalogImageError}
          />
        </AnimatePresence>

        {hasNav ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/80 bg-white/90 text-gray-700 shadow-md backdrop-blur-sm transition hover:bg-white hover:text-brand-red sm:left-3 sm:h-10 sm:w-10 sm:shadow-lg"
              aria-label="Previous photo"
            >
              <i className="bi bi-chevron-left text-base sm:text-lg" aria-hidden />
            </button>
            <button
              type="button"
              onClick={goNext}
              className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200/80 bg-white/90 text-gray-700 shadow-md backdrop-blur-sm transition hover:bg-white hover:text-brand-red sm:right-3 sm:h-10 sm:w-10 sm:shadow-lg"
              aria-label="Next photo"
            >
              <i className="bi bi-chevron-right text-base sm:text-lg" aria-hidden />
            </button>
          </>
        ) : null}
      </div>

      {hasNav ? (
        <div className="relative mx-auto max-w-[540px]">
          <div
            ref={stripRef}
            onScroll={updateStripArrows}
            className="flex gap-2 overflow-x-auto scroll-smooth px-0.5 py-1 sm:gap-3"
            style={{ scrollbarWidth: "none" }}
            role="tablist"
            aria-label="Product photos"
          >
            {slides.map((thumb, i) => (
              <button
                key={`${thumb.src}-${i}`}
                data-thumb={i}
                type="button"
                role="tab"
                onClick={() => setActive(i)}
                className={clsx(
                  "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white shadow-sm transition-all duration-200 sm:h-20 sm:w-20 sm:rounded-2xl",
                  i === safeActive
                    ? "border-brand-red shadow-md shadow-brand-red/15 ring-2 ring-brand-red/15"
                    : "border-gray-200 hover:border-gray-300 hover:shadow-md"
                )}
                aria-label={`View photo ${i + 1} of ${count}`}
                aria-selected={i === safeActive}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb.src}
                  alt=""
                  className="h-full w-full object-contain p-1"
                  loading="lazy"
                  decoding="async"
                  onError={onCatalogImageError}
                />
              </button>
            ))}
          </div>
          {stripScroll.left ? (
            <button
              type="button"
              onClick={() => scrollStrip(-1)}
              className="absolute -left-1 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md hover:text-brand-red"
              aria-label="Scroll photos left"
            >
              <i className="bi bi-chevron-left text-sm" aria-hidden />
            </button>
          ) : null}
          {stripScroll.right ? (
            <button
              type="button"
              onClick={() => scrollStrip(1)}
              className="absolute -right-1 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-md hover:text-brand-red"
              aria-label="Scroll photos right"
            >
              <i className="bi bi-chevron-right text-sm" aria-hidden />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
