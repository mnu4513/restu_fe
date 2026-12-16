import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { finalPrice } from "@/lib/format";
import { useMeta } from "./MetaContext";
import { pointsFor } from "@/lib/loyalty";
import { deliveryFee as deliveryFeeFor } from "@/lib/delivery";

const CartContext = createContext(null);
const KEY = "restu.bag";
const MAX_QTY = 20;

const slim = (item) => ({
  _id: item._id,
  name: item.name,
  thumbnail: item.thumbnail,
  price: item.price,
  discount: item.discount || 0,
  finalPrice: finalPrice(item),
  category: item.category,
  unit: item.unit || "",
  isVeg: item.isVeg,
});

export function CartProvider({ children }) {
  const { pricing, loyalty } = useMeta();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setItems(saved.filter((i) => i?._id && i.quantity > 0));
    } catch {}
    localStorage.removeItem("cart"); // left over from the previous site
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const json = JSON.stringify(items);
    if (localStorage.getItem(KEY) !== json) localStorage.setItem(KEY, json);
  }, [items, loaded]);

  // Keep the bag in step across open tabs.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY) return;
      try {
        const next = JSON.parse(e.newValue || "[]");
        if (Array.isArray(next)) setItems(next);
      } catch {}
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const add = (item, quantity = 1) =>
    setItems((prev) => {
      const found = prev.find((p) => p._id === item._id);
      if (found) {
        return prev.map((p) => (p._id === item._id ? { ...p, quantity: Math.min(MAX_QTY, p.quantity + quantity) } : p));
      }
      return [...prev, { ...slim(item), quantity: Math.min(MAX_QTY, quantity) }];
    });

  const setQty = (id, quantity) =>
    setItems((prev) =>
      quantity <= 0 ? prev.filter((p) => p._id !== id) : prev.map((p) => (p._id === id ? { ...p, quantity: Math.min(MAX_QTY, quantity) } : p))
    );

  const remove = (id) => setItems((prev) => prev.filter((p) => p._id !== id));
  const clear = () => setItems([]);
  const qtyOf = (id) => items.find((p) => p._id === id)?.quantity || 0;

  const totals = useMemo(() => {
    const count = items.reduce((s, i) => s + i.quantity, 0);
    const subtotal = Math.round(items.reduce((s, i) => s + i.finalPrice * i.quantity, 0) * 100) / 100;
    const mrp = items.reduce((s, i) => s + i.price * i.quantity, 0);
    // The fee before the address is known: the small-order fee, or free (distance adds to it at checkout).
    const rules = pricing.delivery;
    const deliveryFee = subtotal === 0 ? 0 : deliveryFeeFor(rules, subtotal, null);
    const tax = Math.round(subtotal * pricing.taxPercent) / 100;
    return {
      count,
      subtotal,
      savings: Math.max(0, Math.round((mrp - subtotal) * 100) / 100),
      deliveryFee,
      tax,
      total: Math.round((subtotal + deliveryFee + tax) * 100) / 100,
      // How much more skips the small-order fee.
      toFreeDelivery: Math.max(0, rules.smallOrderBelow - subtotal),
      belowMinimum: subtotal > 0 && subtotal < pricing.minOrder,
      pointsToEarn: pointsFor(items, loyalty),
      toEarnPoints: loyalty ? Math.max(0, loyalty.earnAbove - subtotal) : 0,
    };
  }, [items, pricing, loyalty]);

  return (
    <CartContext.Provider value={{ items, add, setQty, remove, clear, qtyOf, totals, loaded, open, setOpen }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
