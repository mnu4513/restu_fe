import { Banknote, Smartphone } from "lucide-react";
import { Modal } from "@/components/ui";
import { cx, money, shortId } from "@/lib/format";

// Asked when a cash-on-delivery order is marked delivered: how did the customer pay?
// Cash stays with the rider until handed over; UPI goes to the restaurant directly.
export default function CollectChoice({ order, onClose, onPick, busy, byAdmin = false }) {
  const Option = ({ via, icon: Icon, title, sub }) => (
    <button
      type="button"
      disabled={!!busy}
      onClick={() => onPick(via)}
      className={cx(
        "flex w-full items-center gap-4 rounded-2xl border border-line p-4 text-left transition hover:border-ink/30 hover:bg-sunken/60 disabled:opacity-50",
        busy === via && "animate-pulse"
      )}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brass/12 text-brass"><Icon className="h-6 w-6" /></span>
      <span>
        <span className="block text-base font-semibold">{title}</span>
        <span className="block text-[13px] text-muted">{sub}</span>
      </span>
    </button>
  );
  return (
    <Modal open={!!order} onClose={onClose} title={order ? `How did they pay ${money(order.totalPrice)}?` : ""} size="sm">
      {order && (
        <div className="space-y-3 p-6">
          <p className="text-[13px] text-muted">Order #{shortId(order._id)} · {order.user?.name || "Customer"}</p>
          <Option
            via="cash"
            icon={Banknote}
            title="Cash"
            sub={byAdmin ? (order.deliveryPerson ? `${order.deliveryPerson.name} hands it over to the restaurant` : "Received at the restaurant") : "You hand this cash over to the restaurant"}
          />
          <Option via="upi" icon={Smartphone} title="UPI to the restaurant" sub="Paid straight to the restaurant's UPI. Nothing to hand over" />
        </div>
      )}
    </Modal>
  );
}
