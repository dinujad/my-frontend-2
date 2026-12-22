import { create } from "zustand";
import type { CartAdditionalService } from "@/lib/cart-services";
import { cartValue, ga4ItemsFromCart, trackGa4Event } from "@/lib/analytics";
import type { TierPrice } from "@/lib/products-data";
import { tierUnitPrice } from "@/lib/tier-price";

export type { CartAdditionalService };

export interface CartItem {
  id: string;
  product_id: number;
  variation_id?: number | null;
  name: string;
  price: number;
  /** Price of one without volume pricing, and the tiers, so the price follows the quantity in the cart. */
  base_price?: number;
  price_tiers?: TierPrice[];
  customization_fee: number;
  additional_services_fee?: number;
  additional_services?: CartAdditionalService[];
  quantity: number;
  image?: string;
  customizations?: Record<string, string>;
  customization_files?: { fieldId: number; file: File; previewUrl: string; label: string }[];
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
}

/** The item with the price for its quantity. Items added before tiers were kept stay as they are. */
function repriced(item: CartItem): CartItem {
  if (!item.price_tiers?.length || item.base_price === undefined) return item;
  return { ...item, price: tierUnitPrice(item.price_tiers, item.base_price, item.quantity) };
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) => {
    set((state) => {
      const existing = state.items.find((i) => i.id === item.id);
      if (
        existing &&
        (!item.customization_files || item.customization_files.length === 0) &&
        (!item.additional_services || item.additional_services.length === 0)
      ) {
        return {
          items: state.items.map((i) =>
            i.id === item.id
              ? repriced({ ...i, quantity: i.quantity + (item.quantity ?? 1) })
              : i
          ),
        };
      }
      return {
        items: [
          ...state.items,
          repriced({
            ...item,
            quantity: item.quantity ?? 1,
            additional_services_fee: item.additional_services_fee ?? 0,
            additional_services: item.additional_services ?? [],
          }),
        ],
      };
    });
    // GA4 add_to_cart (no-ops when gtag is unavailable)
    const added: CartItem = {
      ...item,
      quantity: item.quantity ?? 1,
      additional_services_fee: item.additional_services_fee ?? 0,
      additional_services: item.additional_services ?? [],
    };
    trackGa4Event("add_to_cart", {
      currency: "LKR",
      value: cartValue([added]),
      items: ga4ItemsFromCart([added]),
    });
  },
  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  updateQuantity: (id, quantity) =>
    set((state) => ({
      items: state.items.map((i) =>
        i.id === id ? repriced({ ...i, quantity }) : i
      ),
    })),
  clearCart: () => set({ items: [] }),
}));
