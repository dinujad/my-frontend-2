"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ProductItem } from "@/lib/products-data";
import { ChristmasProductCard } from "./ChristmasProductCard";
import styles from "./Christmas.module.css";

const AUTO_MS = 3000;

/** Swipeable product row that advances one card at a time and pauses on hover, focus or touch. */
export function ChristmasSlider({ products }: { products: ProductItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const step = useCallback((dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>("[data-slide]");
    const gap = parseFloat(getComputedStyle(track).columnGap || "0") || 0;
    const width = (card?.offsetWidth ?? track.clientWidth) + gap;
    const max = track.scrollWidth - track.clientWidth;
    if (dir === 1 && track.scrollLeft >= max - 4) {
      track.scrollTo({ left: 0, behavior: "smooth" });
    } else if (dir === -1 && track.scrollLeft <= 4) {
      track.scrollTo({ left: max, behavior: "smooth" });
    } else {
      track.scrollBy({ left: dir * width, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") step(1);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [paused, step]);

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div ref={trackRef} className={styles.track} aria-label="Christmas products" role="region">
        {products.map((p) => (
          <div key={p.id} data-slide className={styles.slide}>
            <ChristmasProductCard product={p} className="h-full" />
          </div>
        ))}
      </div>
      {products.length > 1 && (
        <>
          <button type="button" onClick={() => step(-1)} className={`${styles.arrow} left-0 -translate-x-1/3`} aria-label="Previous products">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button type="button" onClick={() => step(1)} className={`${styles.arrow} right-0 translate-x-1/3`} aria-label="Next products">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-5 w-5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
        </>
      )}
    </div>
  );
}
