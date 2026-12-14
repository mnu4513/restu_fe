import Head from "next/head";
import { Bike, CheckCircle2, Banknote, Inbox } from "lucide-react";
import DeliveryCard from "@/components/delivery/DeliveryCard";
import useDeliveryActions from "@/components/delivery/useDeliveryActions";
import { Empty, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { greeting, money } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

export default function RiderToday() {
  const { data, loading, reload } = useFetch("/api/delivery/dashboard");
  const refresh = () => reload({ quiet: true });
  const actions = useDeliveryActions(refresh);
  useSocketEvents({ orderUpdated: refresh, orderRemoved: refresh });

  const s = data?.stats || {};
  const active = data?.active || [];
  const requests = active.filter((o) => o.deliveryStatus === "Assigned");
  const ongoing = active.filter((o) => o.deliveryStatus !== "Assigned");

  const tiles = [
    [Inbox, "New requests", s.newRequests ?? 0],
    [Bike, "In progress", s.inProgress ?? 0],
    [CheckCircle2, "Delivered today", s.deliveredToday ?? 0],
    [Banknote, "Cash to collect", money(s.cashToCollect || 0)],
  ];

  return (
    <>
      <Head><title>{`Rider · ${APP_NAME}`}</title></Head>
      <h1 className="mb-6 text-4xl">{greeting()}.</h1>
      <div className="grid grid-cols-2 gap-3">
        {tiles.map(([Icon, label, value]) => (
          <div key={label} className="card p-4">
            <Icon className="h-4 w-4 text-brass" strokeWidth={1.8} />
            <p className="mt-3 font-display text-3xl tabular-nums">{loading ? "–" : value}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="mt-8 space-y-3"><Skeleton className="h-44" /><Skeleton className="h-44" /></div>
      ) : active.length === 0 ? (
        <div className="mt-8">
          <Empty icon={Bike} title="You're all caught up">New delivery requests will appear here with a chime.</Empty>
        </div>
      ) : (
        <>
          {requests.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 flex items-center gap-2 text-2xl"><span className="h-2 w-2 animate-pulse rounded-full bg-warn" /> New requests</h2>
              <div className="space-y-3">{requests.map((o) => <DeliveryCard key={o._id} order={o} actions={actions} />)}</div>
            </section>
          )}
          {ongoing.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-3 text-2xl">On your route</h2>
              <div className="space-y-3">{ongoing.map((o) => <DeliveryCard key={o._id} order={o} actions={actions} />)}</div>
            </section>
          )}
        </>
      )}
      {s.cashCollectedToday > 0 && <p className="mt-8 text-center text-xs text-muted">Cash collected today: <b className="text-ink">{money(s.cashCollectedToday)}</b> · {s.deliveredAll} deliveries all time</p>}
    </>
  );
}

RiderToday.layout = "delivery";
