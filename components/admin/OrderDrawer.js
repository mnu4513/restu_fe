import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Bike, Phone, Mail, MapPin, Navigation, Download, Ban } from "lucide-react";
import { Button, Drawer, Modal } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import OrderItems, { OrderBill } from "@/components/orders/OrderItems";
import CollectChoice from "@/components/orders/CollectChoice";
import api from "@/lib/api";
import { openInvoice, paymentTone } from "@/lib/orders";
import { addressText, cx, dateTime, errorMessage, money, shortId } from "@/lib/format";

const NEXT = {
  Pending: { status: "Accepted", label: "Accept order" },
  Accepted: { status: "Preparing", label: "Start preparing" },
  Preparing: { status: "Out for Delivery", label: "Send out for delivery" },
  "Out for Delivery": { status: "Delivered", label: "Mark delivered" },
};
const CANCELLABLE = ["Pending", "Accepted", "Preparing"];

export default function OrderDrawer({ order, riders, onClose, onChange }) {
  const [busy, setBusy] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [askPayment, setAskPayment] = useState(false);
  const [picked, setPicked] = useState("");
  if (!order) return <Drawer open={false} onClose={onClose} />;

  const a = order.deliveryAddress || {};
  const next = NEXT[order.status];
  const closed = ["Delivered", "Cancelled"].includes(order.status);
  const upiVerified = order.upiPayment?.status === "verified";
  const riderLocked = ["Picked Up", "Out for Delivery", "Delivered"].includes(order.deliveryStatus);
  const mapUrl = a.location?.lat
    ? `https://www.google.com/maps/search/?api=1&query=${a.location.lat},${a.location.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText(a))}`;

  const act = async (key, fn, success) => {
    setBusy(key);
    try {
      const { data } = await fn();
      onChange(data.order);
      toast.success(success);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setBusy("");
    }
  };
  const setStatus = (status, extra) => act(status, () => api.put(`/api/admin/orders/${order._id}/status`, { status, ...extra }), `Order marked ${status.toLowerCase()}`);
  // A cash-on-delivery order asks how the customer paid before it closes.
  const advance = () => (next.status === "Delivered" && order.paymentMethod === "cod" ? setAskPayment(true) : setStatus(next.status));
  const assign = (deliveryPersonId) =>
    act("assign", () => api.put(`/api/admin/orders/${order._id}/assign-delivery`, { deliveryPersonId: deliveryPersonId || null }), deliveryPersonId ? "Rider assigned" : "Rider removed");

  return (
    <Drawer
      open={!!order}
      onClose={onClose}
      width="max-w-xl"
      title={<span className="flex items-center gap-3">#{shortId(order._id)} <StatusPill status={order.status} /></span>}
      footer={
        !closed && (
          <div className="flex gap-3">
            {next && <Button className="flex-1" size="lg" loading={busy === next.status} onClick={advance}>{next.label}</Button>}
            {CANCELLABLE.includes(order.status) && (
              <Button variant="outline" size="lg" onClick={() => setConfirmCancel(true)} aria-label="Cancel order"><Ban className="h-4 w-4" /></Button>
            )}
          </div>
        )
      }
    >
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
          <span>Placed {dateTime(order.createdAt)}</span>
          <span>·</span>
          <span className={cx("font-semibold", paymentTone(order.paymentInfo?.status))}>
            {order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · {order.paymentInfo?.status || "Paid"}
          </span>
          <button onClick={() => openInvoice(order)} className="ml-auto inline-flex items-center gap-1 font-semibold text-brass hover:underline"><Download className="h-3 w-3" /> Invoice</button>
        </div>

        {order.note && <div className="rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-sm"><b>Customer note:</b> {order.note}</div>}

        <section className="rounded-2xl border border-line p-5">
          <p className="label">Customer</p>
          <p className="font-semibold">{order.user?.name}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
            {order.user?.number && <a href={`tel:${order.user.number}`} className="inline-flex items-center gap-1.5 hover:text-ink"><Phone className="h-3.5 w-3.5" /> {order.user.number}</a>}
            {order.user?.email && <a href={`mailto:${order.user.email}`} className="inline-flex items-center gap-1.5 hover:text-ink"><Mail className="h-3.5 w-3.5" /> {order.user.email}</a>}
          </div>
          <div className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-[13px]">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
            <span className="flex-1">{addressText(a)}{order.deliveryDistance?.km != null && <span className="whitespace-nowrap font-semibold text-ink"> · {order.deliveryDistance.km} km</span>}</span>
            <a href={mapUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-brass hover:underline"><Navigation className="h-3.5 w-3.5" /> Map</a>
          </div>
        </section>

        <section className="rounded-2xl border border-line p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="label !mb-0">Delivery rider</p>
            {order.deliveryPerson && <StatusPill status={order.deliveryStatus} />}
          </div>
          {closed || riderLocked ? (
            <p className="flex items-center gap-2 text-sm"><Bike className="h-4 w-4 text-muted" /> {order.deliveryPerson?.name || "No rider assigned"}</p>
          ) : riders.length === 0 ? (
            <p className="text-[13px] text-muted">No riders yet. Give someone the rider role on the People page.</p>
          ) : (
            <>
              <select
                className="field"
                disabled={busy === "assign"}
                value={order.deliveryStatus === "Rejected" ? "" : order.deliveryPerson?._id || ""}
                onChange={(e) => assign(e.target.value)}
              >
                <option value="">{order.deliveryStatus === "Rejected" ? `${order.deliveryPerson?.name} declined. Choose another rider` : "Choose a rider"}</option>
                {riders.map((r) => <option key={r._id} value={r._id}>{r.name} · {r.number}</option>)}
              </select>
              {order.deliveryStatus === "Assigned" && <p className="mt-2 text-xs text-muted">Waiting for {order.deliveryPerson?.name} to accept.</p>}
            </>
          )}
          {order.paymentMethod === "cod" && order.deliveryStatus === "Delivered" && order.deliveryPerson && (
            <p className={cx("mt-3 border-t border-line pt-3 text-[13px]", order.cashHandedOverAt || upiVerified ? "text-ok" : "text-warn")}>
              {order.cashCollectedVia === "upi"
                ? upiVerified
                  ? `Customer paid ${money(order.totalPrice)} by UPI, ${order.upiPayment?.via === "razorpay" ? "confirmed by Razorpay" : "checked by the restaurant"}${order.upiPayment?.reference ? ` (${order.upiPayment.reference})` : ""}.`
                  : <>{order.deliveryPerson.name} says the customer paid {money(order.totalPrice)} to the restaurant&apos;s UPI ID{order.upiPayment?.reference ? <> (reference <span className="font-mono">{order.upiPayment.reference}</span>)</> : ""}. Check it reached your account. <Link href={`/admin/cash?rider=${order.deliveryPerson._id}`} className="font-semibold underline">Check</Link></>
                : order.cashHandedOverAt
                ? `Cash of ${money(order.totalPrice)} handed over ${dateTime(order.cashHandedOverAt)}.`
                : <>{money(order.totalPrice)} cash is still with {order.deliveryPerson.name}. <Link href={`/admin/cash?rider=${order.deliveryPerson._id}`} className="font-semibold underline">Settle</Link></>}
            </p>
          )}
        </section>

        <section>
          <p className="label">Items</p>
          <OrderItems order={order} size="sm" />
          <div className="mt-3 border-t border-line pt-4"><OrderBill order={order} /></div>
        </section>

        {order.history?.length > 0 && (
          <section>
            <p className="label">Activity</p>
            <ol className="space-y-2.5 border-l border-line pl-4">
              {[...order.history].reverse().map((h, i) => (
                <li key={i} className="relative text-[13px]">
                  <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-brass" />
                  <span className="font-semibold">{h.status}</span>
                  <span className="text-muted"> · {h.by} · {dateTime(h.at)}</span>
                  {h.note && <span className="block text-xs text-muted">{h.note}</span>}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <CollectChoice
        order={askPayment ? order : null}
        byAdmin
        busy={busy === "Delivered" ? picked : ""}
        onClose={() => setAskPayment(false)}
        onPick={async (via) => {
          setPicked(via);
          if (await setStatus("Delivered", { collectedVia: via })) setAskPayment(false);
        }}
      />

      <Modal open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancel this order?" size="sm">
        <div className="space-y-6 p-6">
          <p className="text-sm text-muted">
            The customer sees the change straight away.
            {order.paymentMethod === "online" && order.paymentInfo?.status === "Paid" && ` It was paid online, so ${money(order.totalPrice)} will be refunded to the customer automatically through Razorpay.`}
          </p>
          <div className="flex gap-3">
            <Button variant="danger" className="flex-1" loading={busy === "Cancelled"} onClick={async () => (await setStatus("Cancelled")) && setConfirmCancel(false)}>Cancel order</Button>
            <Button variant="outline" className="flex-1" onClick={() => setConfirmCancel(false)}>Keep it</Button>
          </div>
        </div>
      </Modal>
    </Drawer>
  );
}
