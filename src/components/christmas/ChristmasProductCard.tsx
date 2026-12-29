"use client";

import Link from "next/link";
import { catalogImageSrc, onCatalogImageError } from "@/lib/media-url";
import { PRODUCT_IMAGE_PLACEHOLDER, type ProductCardItem } from "@/lib/products-data";
import styles from "./Christmas.module.css";
import type { ChristmasVariant } from "./ChristmasFrame";

export function ChristmasProductCard({
  product,
  className = "",
  variant = "festive",
}: {
  product: ProductCardItem;
  className?: string;
  variant?: ChristmasVariant;
}) {
  const onSale = product.numericPrice > 0 && product.oldPrice;
  const home = variant === "home";
  return (
    <Link href={`/product/${product.slug}`} className={`${styles.card} ${home ? styles.cardHome : ""} group ${className}`}>
      <span className={`${styles.ribbon} ${home ? styles.ribbonHome : ""}`} aria-hidden="true" />
      <div className={`relative flex aspect-square items-center justify-center overflow-hidden rounded-xl ${home ? "bg-gray-50" : "bg-gradient-to-br from-rose-50 via-white to-emerald-50"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={catalogImageSrc(product.image) || PRODUCT_IMAGE_PLACEHOLDER}
          alt={product.image_alt || product.title}
          className="max-h-full max-w-full object-contain p-3 transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
          decoding="async"
          onError={onCatalogImageError}
        />
        {product.badge && (
          <span className="absolute left-2 top-2 rounded-full bg-brand-red px-2 py-0.5 text-[10px] font-bold text-white shadow">
            {product.badge}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1 pt-3">
        <span className={`truncate text-[11px] font-medium uppercase tracking-wide ${home ? "text-gray-400" : "text-emerald-700"}`}>{product.category}</span>
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-gray-900 group-hover:text-brand-red">
          {product.title}
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="flex flex-col">
            {onSale && <span className="text-xs text-gray-400 line-through">{product.oldPrice}</span>}
            <span className={`text-base font-extrabold ${onSale ? "text-brand-red" : "text-gray-900"}`}>
              {product.numericPrice > 0 ? product.price : "Price on request"}
            </span>
          </div>
          <span className={`${styles.shopNow} ${home ? styles.shopNowHome : ""}`}>Shop</span>
        </div>
      </div>
    </Link>
  );
}
