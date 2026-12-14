import { Check, X } from "lucide-react";
import { cx, dateTime } from "@/lib/format";

const STEPS = [
  { status: "Pending", label: "Order placed", hint: "Waiting for the kitchen to confirm" },
  { status: "Accepted", label: "Confirmed", hint: "The kitchen has your order" },
  { status: "Preparing", label: "Preparing", hint: "Being cooked and packed" },
  { status: "Out for Delivery", label: "On the way", hint: "Your rider is heading over" },
  { status: "Delivered", label: "Delivered", hint: "Enjoy your meal" },
];

const whenOf = (order, status) => {
  if (status === "Pending") return order.createdAt;
  const h = [...(order.history || [])].reverse().find((x) => x.status === status);
  if (h) return h.at;
  if (status === "Out for Delivery") return order.deliveryOutAt;
  if (status === "Delivered") return order.deliveryDeliveredAt;
  return null;
};

export default function OrderTimeline({ order, compact }) {
  if (order.status === "Cancelled") {
    const at = whenOf(order, "Cancelled") || order.updatedAt;
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-danger/10 px-5 py-4 text-sm text-danger">
        <X className="h-5 w-5" />
        <span>
          This order was cancelled {at ? `on ${dateTime(at)}` : ""}.
          {order.paymentInfo?.status === "Refunded" && " Your payment has been refunded and should reach your account in 5–7 working days."}
          {["Paid", "Refund failed"].includes(order.paymentInfo?.status) && order.paymentMethod !== "cod" && " Our team will refund your payment shortly."}
        </span>
      </div>
    );
  }
  const current = STEPS.findIndex((s) => s.status === order.status);

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s.status} className={cx("h-1 flex-1 rounded-full transition-colors duration-700", i <= current ? "bg-brass" : "bg-line")} />
        ))}
      </div>
    );
  }

  return (
    <ol className="relative">
      {STEPS.map((s, i) => {
        const done = i < current || order.status === "Delivered";
        const active = i === current && order.status !== "Delivered";
        const at = i <= current ? whenOf(order, s.status) : null;
        return (
          <li key={s.status} className="relative flex gap-4 pb-7 last:pb-0">
            {i < STEPS.length - 1 && <span className={cx("absolute left-[15px] top-8 h-[calc(100%-32px)] w-px", i < current ? "bg-brass" : "bg-line")} />}
            <span
              className={cx(
                "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition",
                done ? "border-brass bg-brass text-white" : active ? "border-brass bg-surface text-brass" : "border-line bg-surface text-muted"
              )}
            >
              {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <span className={cx("h-2 w-2 rounded-full", active ? "animate-pulse bg-brass" : "bg-line")} />}
            </span>
            <div className="pt-1">
              <p className={cx("text-sm font-semibold", !done && !active && "text-muted")}>{s.label}</p>
              <p className="text-xs text-muted">{at ? dateTime(at) : active ? s.hint : ""}</p>
              {active && at && <p className="text-xs text-muted">{s.hint}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
