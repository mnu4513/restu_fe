import Link from "next/link";
import { useRouter } from "next/router";
import { ShoppingBag, Trash2, Truck } from "lucide-react";
import { Button, Drawer, Img, QtyStepper, Empty } from "@/components/ui";
import { useCart } from "@/context/CartContext";
import { useMeta } from "@/context/MetaContext";
import { pointsLabel } from "@/lib/loyalty";
import { money } from "@/lib/format";

export default function CartDrawer() {
  const { items, setQty, remove, totals, open, setOpen } = useCart();
  const { pricing } = useMeta();
  const router = useRouter();
  const rules = pricing.delivery;
  // Two steps: the small-order fee goes at smallOrderBelow, far delivery drops to a flat fee at bigOrderFrom.
  const goal = totals.subtotal < rules.smallOrderBelow ? rules.smallOrderBelow : rules.bigOrderFrom;
  const toGoal = Math.max(0, goal - totals.subtotal);
  const progress = Math.min(100, (totals.subtotal / goal) * 100);

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={`Your bag${totals.count ? ` (${totals.count})` : ""}`}
      footer={
        items.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">Subtotal</span>
              <span className="font-display text-2xl">{money(totals.subtotal)}</span>
            </div>
            {totals.belowMinimum && <p className="text-xs text-warn">Add {money(pricing.minOrder - totals.subtotal)} more to reach the minimum order.</p>}
            <Button
              size="lg"
              className="w-full"
              disabled={totals.belowMinimum}
              onClick={() => {
                setOpen(false);
                router.push("/cart");
              }}
            >
              Checkout
            </Button>
            <p className="text-center text-xs text-muted">Delivery is worked out from your address at checkout.</p>
          </div>
        )
      }
    >
      {items.length === 0 ? (
        <div className="p-6">
          <Empty
            icon={ShoppingBag}
            title="Your bag is empty"
            action={
              <div className="flex gap-3">
                <Button href="/food" onClick={() => setOpen(false)}>Browse the menu</Button>
                <Button href="/store" variant="outline" onClick={() => setOpen(false)}>Pantry</Button>
              </div>
            }
          >
            Dishes and pantry goods you add will appear here.
          </Empty>
        </div>
      ) : (
        <div>
          <div className="border-b border-line bg-sunken/60 px-6 py-4">
            <div className="flex items-center gap-2 text-[13px]">
              <Truck className="h-4 w-4 text-brass" strokeWidth={1.7} />
              {totals.toFreeDelivery > 0 ? (
                <span>
                  Add <b>{money(toGoal)}</b> for free delivery within {rules.freeWithinKm} km
                </span>
              ) : toGoal > 0 ? (
                <span>
                  <span className="font-semibold text-ok">Free within {rules.freeWithinKm} km.</span> Add <b>{money(toGoal)}</b> more for
                  {totals.toEarnPoints === toGoal && " loyalty points and"} {money(rules.bigOrderFarFee)} delivery beyond {rules.freeWithinKm} km
                </span>
              ) : (
                <span className="font-semibold text-ok">
                  Free within {rules.freeWithinKm} km, {money(rules.bigOrderFarFee)} beyond{totals.pointsToEarn > 0 && ` · earn ${pointsLabel(totals.pointsToEarn)}`}
                </span>
              )}
            </div>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-brass transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i._id} className="flex gap-4 px-6 py-5">
                <Link href={`/item/${i._id}`} onClick={() => setOpen(false)}>
                  <Img src={i.thumbnail} alt={i.name} className="h-20 w-20 shrink-0 rounded-xl" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-lg leading-tight">{i.name}</p>
                      <p className="mt-0.5 text-xs text-muted">{i.unit || (i.category === "food" ? "From the kitchen" : "Pantry")}</p>
                    </div>
                    <button onClick={() => remove(i._id)} aria-label={`Remove ${i.name}`} className="rounded-full p-1.5 text-muted transition hover:bg-danger/10 hover:text-danger">
                      <Trash2 className="h-4 w-4" strokeWidth={1.7} />
                    </button>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <QtyStepper size="sm" value={i.quantity} onChange={(q) => setQty(i._id, q)} />
                    <span className="text-sm font-semibold tabular-nums">{money(i.finalPrice * i.quantity)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
