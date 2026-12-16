import { Img } from "@/components/ui";
import { itemName, itemThumb, itemUnitPrice, money } from "@/lib/format";

export default function OrderItems({ order, size = "md" }) {
  const img = size === "sm" ? "h-12 w-12" : "h-16 w-16";
  return (
    <ul className="divide-y divide-line">
      {order.items.map((i, idx) => (
        <li key={idx} className="flex items-center gap-4 py-3">
          <Img src={itemThumb(i)} alt="" className={`${img} shrink-0 rounded-xl`} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{itemName(i)}</p>
            <p className="text-xs text-muted">
              {i.quantity} × {money(itemUnitPrice(i))}
            </p>
          </div>
          <p className="text-sm tabular-nums">{money(itemUnitPrice(i) * i.quantity)}</p>
        </li>
      ))}
    </ul>
  );
}

export function OrderBill({ order }) {
  const rows = order.subtotal != null
    ? [
        ["Subtotal", money(order.subtotal)],
        [order.deliveryDistance?.km != null ? `Delivery · ${order.deliveryDistance.km} km` : "Delivery", order.deliveryFee ? money(order.deliveryFee) : "Free"],
        ...(order.tax ? [["Taxes", money(order.tax)]] : []),
        ...(order.pointsRedeemed ? [["Loyalty points", `−${money(order.pointsRedeemed)}`, "text-ok"]] : []),
      ]
    : [];
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([k, v, tone]) => (
        <div key={k} className={tone ? `flex justify-between ${tone}` : "flex justify-between"}>
          <dt className={tone ? "" : "text-muted"}>{k}</dt>
          <dd className="tabular-nums">{v}</dd>
        </div>
      ))}
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-semibold">Total</dt>
        <dd className="font-display text-2xl tabular-nums">{money(order.totalPrice)}</dd>
      </div>
    </dl>
  );
}
