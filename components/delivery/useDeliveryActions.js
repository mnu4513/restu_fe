import { useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";

export const NEXT_STEP = {
  Accepted: { status: "Picked Up", label: "I've picked it up" },
  "Picked Up": { status: "Out for Delivery", label: "Start delivery" },
  "Out for Delivery": { status: "Delivered", label: "Mark as delivered" },
};

export default function useDeliveryActions(onChange) {
  const [busy, setBusy] = useState("");
  const run = async (key, call, ok) => {
    setBusy(key);
    try {
      const { data } = await call();
      onChange?.(data.order);
      toast.success(ok);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  return {
    busy,
    accept: (o) => run(`accept-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/accept`), "Delivery accepted"),
    reject: (o, reason) => run(`reject-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/reject`, { reason }), "Request declined"),
    advance: (o) => {
      const next = NEXT_STEP[o.deliveryStatus];
      return next && run(`step-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/status`, { status: next.status }), next.status === "Delivered" ? "Delivered. Nice work!" : `Marked ${next.status.toLowerCase()}`);
    },
  };
}
