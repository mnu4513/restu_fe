import toast from "react-hot-toast";
import api from "./api";
import { errorMessage, shortId } from "./format";

export const ACTIVE_STATUSES = ["Pending", "Accepted", "Preparing", "Out for Delivery"];

export const upsert = (list, order) => {
  if (!order?._id) return list;
  const found = list.some((o) => o._id === order._id);
  return found ? list.map((o) => (o._id === order._id ? order : o)) : [order, ...list];
};

export const secondsLeftToCancel = (order, minutes) => {
  if (order.status !== "Pending") return 0;
  const left = minutes * 60 - (Date.now() - new Date(order.createdAt).getTime()) / 1000;
  return Math.max(0, Math.floor(left));
};

export async function openInvoice(order) {
  try {
    const { data } = await api.get(`/api/order/${order._id}/invoice`, { responseType: "blob" });
    const url = URL.createObjectURL(data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoice-${shortId(order._id)}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  } catch (err) {
    toast.error(errorMessage(err, "Couldn't download the invoice"));
  }
}

// Puts an old order's items back in the bag, skipping anything no longer sold.
export function reorder(order, add) {
  let added = 0;
  let skipped = 0;
  for (const i of order.items) {
    const m = i.menuItem;
    if (m && m.isAvailable !== false) {
      add({ ...m, _id: m._id }, i.quantity);
      added += 1;
    } else skipped += 1;
  }
  if (added) toast.success(`Added ${added} item${added > 1 ? "s" : ""} to your bag${skipped ? `; ${skipped} no longer available` : ""}`);
  else toast.error("None of these items are available right now");
  return added > 0;
}

// Text colour for a payment status (Paid, Pending, Refunded, Refund failed).
export const paymentTone = (status) =>
  status === "Paid" ? "text-ok" : status === "Refunded" ? "text-muted" : status === "Refund failed" ? "text-danger" : "text-warn";
