import Head from "next/head";
import { Bike, CheckCircle2, Banknote, Inbox, Smartphone, Wallet } from "lucide-react";
import DeliveryCard from "@/components/delivery/DeliveryCard";
import useDeliveryActions from "@/components/delivery/useDeliveryActions";
import { Empty, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { greeting, money, timeAgo } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

export default function RiderToday() {
  const { data, loading, reload } = useFetch("/api/delivery/dashboard");
  const refresh = () => reload({ quiet: true });
  const actions = useDeliveryActions(refresh);
  useSocketEvents({ orderUpdated: refresh, orderRemoved: refresh, cashUpdated: refresh });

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

      {!loading && s.cashInHand > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-brass/30 bg-brass/10 p-4">
          <Wallet className="h-5 w-5 shrink-0 text-brass" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Hand over {money(s.cashInHand)} to the restaurant</p>
            <p className="text-xs text-muted">Cash from {s.cashInHandOrders} delivered order{s.cashInHandOrders === 1 ? "" : "s"}. It clears once the restaurant marks it received.</p>
          </div>
        </div>
      )}
      {!loading && s.upiToCheck > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-sunken/60 p-4">
          <Smartphone className="h-5 w-5 shrink-0 text-muted" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{money(s.upiToCheck)} UPI waiting for the restaurant to check</p>
            <p className="text-xs text-muted">From {s.upiToCheckOrders} order{s.upiToCheckOrders === 1 ? "" : "s"} paid to the restaurant&apos;s UPI ID. If a payment isn&apos;t found, it moves to your cash to hand over.</p>
          </div>
        </div>
      )}
      {!loading && !s.cashInHand && s.lastHandover && (
        <p className="mt-3 text-center text-xs text-muted">All cash handed over. Last handover: {money(s.lastHandover.amount)}, {timeAgo(s.lastHandover.at)}.</p>
      )}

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
      {actions.sheet}
      {(s.cashCollectedToday > 0 || s.upiCollectedToday > 0) && (
        <p className="mt-8 text-center text-xs text-muted">
          Today: <b className="text-ink">{money(s.cashCollectedToday)}</b> in cash{s.upiCollectedToday > 0 && <>, <b className="text-ink">{money(s.upiCollectedToday)}</b> by UPI</>} · {s.deliveredAll} deliveries all time
        </p>
      )}
    </>
  );
}

RiderToday.layout = "delivery";
