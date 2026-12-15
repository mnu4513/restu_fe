import { useState } from "react";
import toast from "react-hot-toast";
import api from "@/lib/api";
import CollectChoice from "@/components/orders/CollectChoice";
import { errorMessage } from "@/lib/format";

export const NEXT_STEP = {
  Accepted: { status: "Picked Up", label: "I've picked it up" },
  "Picked Up": { status: "Out for Delivery", label: "Start delivery" },
  "Out for Delivery": { status: "Delivered", label: "Mark as delivered" },
};

// Render `actions.sheet` once on any page that uses these actions: it asks how a
// cash-on-delivery customer paid before the order is marked delivered.
export default function useDeliveryActions(onChange) {
  const [busy, setBusy] = useState("");
  const [collectFor, setCollectFor] = useState(null);
  const [picked, setPicked] = useState("");
  const run = async (key, call, ok) => {
    setBusy(key);
    try {
      const { data } = await call();
      onChange?.(data.order);
      toast.success(ok);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setBusy("");
    }
  };
  const deliver = async (o, collectedVia) => {
    const ok = await run(
      `step-${o._id}`,
      () => api.put(`/api/delivery/orders/${o._id}/status`, { status: "Delivered", collectedVia }),
      collectedVia === "upi" ? "Delivered. UPI payment noted" : collectedVia === "cash" ? "Delivered. Hand the cash to the restaurant" : "Delivered. Nice work!"
    );
    if (ok) setCollectFor(null);
  };
  return {
    busy,
    sheet: (
      <CollectChoice
        order={collectFor}
        onClose={() => setCollectFor(null)}
        busy={collectFor && busy === `step-${collectFor._id}` ? picked : ""}
        onPick={(via) => {
          setPicked(via);
          deliver(collectFor, via);
        }}
      />
    ),
    accept: (o) => run(`accept-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/accept`), "Delivery accepted"),
    reject: (o, reason) => run(`reject-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/reject`, { reason }), "Request declined"),
    advance: (o) => {
      const next = NEXT_STEP[o.deliveryStatus];
      if (next?.status === "Delivered") {
        if (o.paymentMethod === "cod") return setCollectFor(o);
        return deliver(o);
      }
      return next && run(`step-${o._id}`, () => api.put(`/api/delivery/orders/${o._id}/status`, { status: next.status }), next.status === "Delivered" ? "Delivered. Nice work!" : `Marked ${next.status.toLowerCase()}`);
    },
  };
}
