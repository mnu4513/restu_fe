import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { ChevronRight, Clock, Package, ShoppingBag, Truck, ShieldCheck, Sparkles } from "lucide-react";
import { Button, Img, Price, QtyStepper, VegMark, Badge, PageLoader, Empty } from "@/components/ui";
import { ProductGrid } from "@/components/shop/ProductCard";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useMeta, subCategoryLabel } from "@/context/MetaContext";
import useFetch from "@/lib/useFetch";
import { cx, finalPrice, money } from "@/lib/format";
import { percentFor } from "@/lib/loyalty";
import { APP_NAME } from "@/lib/config";

export default function ItemPage() {
  const router = useRouter();
  const { id } = router.query;
  const meta = useMeta();
  const { user } = useAuth();
  const { add, qtyOf, setOpen } = useCart();
  const { data, loading, error } = useFetch(id ? `/api/menu/${id}` : null);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setActive(0);
    setQty(1);
  }, [id]);

  if (loading || !router.isReady) return <PageLoader />;
  if (error || !data?.item) {
    return (
      <div className="container-x py-24">
        <Empty icon={Package} title="This item isn't available" action={<Button href="/food">Back to the menu</Button>}>
          It may have been removed from the menu.
        </Empty>
      </div>
    );
  }

  const { item, related } = data;
  const gallery = [item.thumbnail, ...(item.images || [])].filter(Boolean);
  const isFood = item.category === "food";
  const section = isFood ? { href: "/food", label: "The Menu" } : { href: "/store", label: "Pantry" };
  const inBag = qtyOf(item._id);
  const canBuy = !user || user.role === "user";

  const addToBag = () => {
    add(item, qty);
    toast.success(`${qty} × ${item.name} added`);
    setOpen(true);
  };

  return (
    <>
      <Head>
        <title>{`${item.name} · ${APP_NAME}`}</title>
        <meta name="description" content={item.description} />
      </Head>
      <div className="container-x py-8 md:py-12">
        <nav className="mb-8 flex items-center gap-1.5 text-xs text-muted">
          <Link href={section.href} className="hover:text-ink">{section.label}</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`${section.href}?c=${item.subCategory}`} className="hover:text-ink">{subCategoryLabel(meta, item.category, item.subCategory)}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="truncate text-ink">{item.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div className="flex flex-col-reverse gap-4 sm:flex-row">
            {gallery.length > 1 && (
              <div className="no-scrollbar flex gap-3 overflow-x-auto sm:w-20 sm:flex-col">
                {gallery.map((src, i) => (
                  <button
                    key={src + i}
                    onClick={() => setActive(i)}
                    className={cx("shrink-0 overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-bg transition", i === active ? "ring-brass" : "ring-transparent opacity-70 hover:opacity-100")}
                  >
                    <Img src={src} alt="" className="h-20 w-20" />
                  </button>
                ))}
              </div>
            )}
            <div className="relative flex-1">
              <Img key={gallery[active]} src={gallery[active]} alt={item.name} eager className={cx("aspect-square w-full rounded-[28px] animate-fade-up", !item.isAvailable && "grayscale")} />
              {item.discount > 0 && <span className="absolute left-4 top-4 rounded-full bg-wine px-3 py-1.5 text-xs font-bold text-white">Save {item.discount}%</span>}
            </div>
          </div>

          <div className="lg:py-4">
            <div className="flex flex-wrap items-center gap-2">
              {isFood && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted">
                  <VegMark veg={item.isVeg !== false} /> {item.isVeg !== false ? "Vegetarian" : "Non-vegetarian"}
                </span>
              )}
              {item.isFeatured && <Badge tone="brass">{isFood ? "Signature" : "Staff pick"}</Badge>}
              {!item.isAvailable && <Badge tone="danger">Sold out</Badge>}
            </div>
            <h1 className="mt-4 text-5xl leading-[1] sm:text-6xl">{item.name}</h1>
            <div className="mt-6">
              <Price size="lg" price={item.price} discount={item.discount} final={finalPrice(item)} />
              {item.discount > 0 && <p className="mt-1 text-xs font-semibold text-ok">You save {money(item.price - finalPrice(item))}</p>}
            </div>
            <p className="mt-6 whitespace-pre-line text-[15px] leading-relaxed text-muted">{item.description}</p>

            <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line text-sm sm:grid-cols-3">
              <div className="bg-surface p-4">
                <dt className="label !mb-1">{isFood ? "Ready in" : "Pack size"}</dt>
                <dd className="flex items-center gap-1.5 font-semibold">
                  {isFood ? <><Clock className="h-4 w-4 text-brass" /> {item.prepTime ? `About ${item.prepTime} min` : "Made to order"}</> : item.unit || "Single unit"}
                </dd>
              </div>
              <div className="bg-surface p-4">
                <dt className="label !mb-1">Delivery</dt>
                <dd className="flex items-center gap-1.5 font-semibold">
                  <Truck className="h-4 w-4 text-brass" /> Free within {meta.pricing.delivery.freeWithinKm} km
                </dd>
              </div>
              <div className="col-span-2 bg-surface p-4 sm:col-span-1">
                <dt className="label !mb-1">Rewards</dt>
                <dd className="flex items-center gap-1.5 font-semibold">
                  <Sparkles className="h-4 w-4 text-brass" /> {percentFor(item.category, meta.loyalty)}% back in points
                </dd>
              </div>
            </dl>

            {canBuy && item.isAvailable && (
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <QtyStepper value={qty} onChange={(q) => setQty(Math.max(1, Math.min(20, q)))} />
                <Button size="lg" className="flex-1" onClick={addToBag}>
                  <ShoppingBag className="h-4 w-4" /> Add to bag · {money(finalPrice(item) * qty)}
                </Button>
              </div>
            )}
            {canBuy && !item.isAvailable && (
              <p className="mt-8 rounded-xl bg-sunken p-4 text-sm text-muted">
                {item.category === "food" ? "This dish is off the menu for now." : "This item is out of stock for now."}
                {related?.length > 0 && " Have a look at the suggestions below."}
              </p>
            )}
            {inBag > 0 && <p className="mt-3 text-xs text-muted">You have {inBag} in your bag.</p>}
            {!canBuy && <p className="mt-8 rounded-xl bg-sunken p-4 text-sm text-muted">You&apos;re signed in as {user.role === "admin" ? "an admin" : "a rider"}. Use a customer account to order.</p>}

            <p className="mt-8 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 text-ok" /> Secure checkout with Razorpay, or pay cash on delivery.
            </p>
          </div>
        </div>

        {related?.length > 0 && (
          <section className="mt-24">
            <p className="eyebrow mb-3">You may also like</p>
            <h2 className="mb-10 text-4xl">More {subCategoryLabel(meta, item.category, item.subCategory).toLowerCase()}</h2>
            <ProductGrid items={related} />
          </section>
        )}
      </div>
    </>
  );
}
