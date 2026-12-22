import type { TierPrice } from "@/lib/products-data";

/**
 * Price of one item for this quantity: the tier with the highest minimum the quantity reaches, else the base price.
 * The website backend (CheckoutService::unitPrice) charges by the same rule.
 */
export function tierUnitPrice(tiers: TierPrice[] | undefined | null, basePrice: number, qty: number): number {
  const tier = [...(tiers ?? [])]
    .filter((t) => qty >= t.min_qty && t.unit_price > 0)
    .sort((a, b) => b.min_qty - a.min_qty)[0];
  return tier ? tier.unit_price : basePrice;
}
