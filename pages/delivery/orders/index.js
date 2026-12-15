import { useState } from "react";
import Head from "next/head";
import { ListChecks } from "lucide-react";
import DeliveryCard from "@/components/delivery/DeliveryCard";
import useDeliveryActions from "@/components/delivery/useDeliveryActions";
import { Empty, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { cx } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

export default function RiderOrders() {
  const [scope, setScope] = useState("active");
  const { data, loading, reload } = useFetch(`/api/delivery/orders?scope=${scope}`);
  const refresh = () => reload({ quiet: true });
  const actions = useDeliveryActions(refresh);
  useSocketEvents({ orderUpdated: refresh, orderRemoved: refresh });
  const orders = data?.orders || [];

  return (
    <>
      <Head><title>{`Deliveries · ${APP_NAME}`}</title></Head>
      <h1 className="mb-6 text-4xl">Deliveries</h1>
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl bg-sunken p-1">
        {[["active", "Active"], ["completed", "Completed"], ["all", "All"]].map(([v, l]) => (
          <button key={v} onClick={() => setScope(v)} className={cx("rounded-lg py-2 text-[13px] font-semibold transition", scope === v ? "bg-surface shadow-soft" : "text-muted")}>{l}</button>
        ))}
      </div>
      {loading ? (
        <div className="space-y-3"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : orders.length === 0 ? (
        <Empty icon={ListChecks} title="No deliveries here" />
      ) : (
        <div className="space-y-3">{orders.map((o) => <DeliveryCard key={o._id} order={o} actions={scope !== "completed" ? actions : null} />)}</div>
      )}
      {actions.sheet}
    </>
  );
}

RiderOrders.layout = "delivery";
