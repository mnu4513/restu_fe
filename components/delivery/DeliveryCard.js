import Link from "next/link";
import { MapPin, Phone, ChevronRight, Banknote, Navigation } from "lucide-react";
import { Button } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import { NEXT_STEP } from "./useDeliveryActions";
import { addressText, money, shortId, timeAgo } from "@/lib/format";

export const mapsLink = (a = {}) =>
  a.location?.lat
    ? `https://www.google.com/maps/dir/?api=1&destination=${a.location.lat},${a.location.lng}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addressText(a))}`;

export default function DeliveryCard({ order, actions }) {
  const a = order.deliveryAddress || {};
  const next = NEXT_STEP[order.deliveryStatus];
  const isRequest = order.deliveryStatus === "Assigned";
  const kitchenReady = order.status !== "Pending";
  const cod = order.paymentMethod === "cod" && order.paymentInfo?.status !== "Paid";

  return (
    <div className="card overflow-hidden">
      <Link href={`/delivery/orders/${order._id}`} className="block p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-2xl leading-none">#{shortId(order._id)}</p>
            <p className="mt-1.5 text-xs text-muted">{order.items.reduce((s, i) => s + i.quantity, 0)} items · assigned {timeAgo(order.deliveryAssignedAt)}</p>
          </div>
          <StatusPill status={order.deliveryStatus} />
        </div>
        <p className="mt-4 flex gap-2 text-sm"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" /> <span><b>{order.user?.name}</b> · {addressText(a)}{order.deliveryDistance?.km != null && <b className="whitespace-nowrap"> · {order.deliveryDistance.km} km</b>}</span></p>
        <div className="mt-3 flex items-center justify-between">
          {cod ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warn/12 px-3 py-1 text-xs font-bold text-warn"><Banknote className="h-3.5 w-3.5" /> Collect {money(order.totalPrice)}</span>
          ) : order.paymentMethod === "cod" ? (
            <span className="text-xs font-semibold text-ok">{order.cashCollectedVia !== "upi" ? "Paid in cash" : order.upiPayment?.status === "verified" ? "Paid by UPI · confirmed" : "Paid by UPI · restaurant to check"} · {money(order.totalPrice)}</span>
          ) : (
            <span className="text-xs font-semibold text-ok">Prepaid</span>
          )}
          <ChevronRight className="h-4 w-4 text-muted" />
        </div>
      </Link>
      {actions && (
        <div className="flex gap-2 border-t border-line bg-sunken/40 p-3">
          {isRequest ? (
            <>
              <Button className="flex-1" loading={actions.busy === `accept-${order._id}`} onClick={() => actions.accept(order)}>Accept</Button>
              <Button variant="outline" loading={actions.busy === `reject-${order._id}`} onClick={() => actions.reject(order)}>Decline</Button>
            </>
          ) : next ? (
            <>
              <Button className="flex-1" variant={next.status === "Delivered" ? "brass" : "primary"} disabled={next.status === "Picked Up" && !kitchenReady} loading={actions.busy === `step-${order._id}`} onClick={() => actions.advance(order)}>
                {next.status === "Picked Up" && !kitchenReady ? "Waiting for kitchen" : next.label}
              </Button>
              {order.user?.number && <a href={`tel:${order.user.number}`} className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface" aria-label="Call customer"><Phone className="h-4 w-4" /></a>}
              <a href={mapsLink(a)} target="_blank" rel="noreferrer" className="flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-surface" aria-label="Navigate"><Navigation className="h-4 w-4" /></a>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
