import Link from "next/link";
import { Plus, Clock } from "lucide-react";
import toast from "react-hot-toast";
import { Img, Price, QtyStepper, VegMark } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { cx, finalPrice } from "@/lib/format";

export default function ProductCard({ item, priority }) {
  const { add, qtyOf, setQty } = useCart();
  const { user } = useAuth();
  const qty = qtyOf(item._id);
  const canBuy = !user || user.role === "user";
  const soldOut = !item.isAvailable;
  const isFood = item.category === "food";

  const quickAdd = (e) => {
    e.preventDefault();
    add(item);
    toast.success(`${item.name} added to your bag`, { id: `add-${item._id}` });
  };

  return (
    <article className="group relative flex flex-col">
      <Link href={`/item/${item._id}`} className="relative block overflow-hidden rounded-2xl">
        <Img
          src={item.thumbnail}
          alt={item.name}
          eager={priority}
          className="aspect-[4/5] w-full"
          imgClassName={cx("transition duration-[900ms] ease-out group-hover:scale-[1.04]", soldOut && "grayscale")}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="flex flex-col items-start gap-1.5">
            {item.discount > 0 && <span className="rounded-full bg-wine px-2.5 py-1 text-[11px] font-bold tracking-wide text-white">−{item.discount}%</span>}
            {item.isFeatured && <span className="rounded-full bg-surface/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-brass backdrop-blur">{isFood ? "Signature" : "Staff pick"}</span>}
          </div>
          {isFood && <VegMark veg={item.isVeg !== false} className="shadow-sm" />}
        </div>
        {soldOut && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg/40 backdrop-blur-[1px]">
            <span className="rounded-full bg-ink px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-bg">Sold out</span>
          </div>
        )}
        {!soldOut && canBuy && qty === 0 && (
          <button
            onClick={quickAdd}
            aria-label={`Add ${item.name} to bag`}
            className="absolute bottom-3 right-3 flex h-11 w-11 translate-y-1 items-center justify-center rounded-full bg-surface text-ink opacity-100 shadow-lift transition duration-300 hover:bg-ink hover:text-bg sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            <Plus className="h-5 w-5" />
          </button>
        )}
      </Link>

      <div className="flex flex-1 flex-col pt-4">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/item/${item._id}`} className="min-w-0">
            <h3 className="font-display text-[22px] leading-[1.15] transition group-hover:text-brass">{item.name}</h3>
          </Link>
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
          <div className="flex flex-col">
            <Price price={item.price} discount={item.discount} final={finalPrice(item)} />
            <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
              {isFood ? item.prepTime > 0 && (<><Clock className="h-3 w-3" /> {item.prepTime} min</>) : item.unit}
            </span>
          </div>
          {!soldOut && canBuy && qty > 0 && <QtyStepper size="sm" value={qty} onChange={(q) => setQty(item._id, q)} />}
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sunken">
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface/60 to-transparent" />
      </div>
      <div className="mt-4 h-5 w-3/4 rounded bg-sunken" />
      <div className="mt-2 h-3 w-full rounded bg-sunken" />
      <div className="mt-1.5 h-3 w-2/3 rounded bg-sunken" />
      <div className="mt-4 h-4 w-16 rounded bg-sunken" />
    </div>
  );
}

export function ProductGrid({ items, loading, count = 8, className }) {
  return (
    <div className={cx("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4", className)}>
      {loading
        ? Array.from({ length: count }).map((_, i) => <ProductCardSkeleton key={i} />)
        : items.map((item, i) => <ProductCard key={item._id} item={item} priority={i < 4} />)}
    </div>
  );
}
