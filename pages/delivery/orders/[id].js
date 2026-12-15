import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ArrowLeft, Banknote, MapPin, Navigation, Phone, StickyNote, Package } from "lucide-react";
import useDeliveryActions, { NEXT_STEP } from "@/components/delivery/useDeliveryActions";
import { mapsLink } from "@/components/delivery/DeliveryCard";
import { Button, Empty, PageLoader } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import OrderItems from "@/components/orders/OrderItems";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { addressText, dateTime, money, shortId } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

const STEPS = ["Assigned", "Accepted", "Picked Up", "Out for Delivery", "Delivered"];

export default function RiderOrder() {
  const router = useRouter();
  const { id } = router.query;
  const { data, setData, loading, error } = useFetch(id ? `/api/delivery/orders/${id}` : null);
  const actions = useDeliveryActions((o) => setData({ order: o }));
  useSocketEvents({
    orderUpdated: (o) => o._id === id && setData({ order: o }),
    orderRemoved: (o) => o._id === id && router.replace("/delivery"),
  });

  if (loading || !router.isReady) return <PageLoader />;
  const order = data?.order;
  if (error || !order) return <Empty icon={Package} title="Order not found" action={<Button href="/delivery">Back</Button>} />;

  const a = order.deliveryAddress || {};
  const next = NEXT_STEP[order.deliveryStatus];
  const cod = order.paymentMethod === "cod" && order.paymentInfo?.status !== "Paid";
  const step = STEPS.indexOf(order.deliveryStatus);
  const cancelled = order.status === "Cancelled";

  return (
    <>
      <Head><title>{`#${shortId(order._id)} · ${APP_NAME}`}</title></Head>
      <Link href="/delivery" className="mb-5 inline-flex items-center gap-2 text-[13px] font-semibold text-muted"><ArrowLeft className="h-4 w-4" /> Back</Link>
      <div className="flex items-center justify-between">
        <h1 className="text-4xl">#{shortId(order._id)}</h1>
        <StatusPill status={cancelled ? "Cancelled" : order.deliveryStatus} />
      </div>
      <p className="mt-1 text-xs text-muted">Placed {dateTime(order.createdAt)} · Kitchen: {order.status}</p>

      {!cancelled && step >= 0 && order.deliveryStatus !== "Rejected" && (
        <div className="mt-5 flex gap-1.5">{STEPS.map((s, i) => <span key={s} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-brass" : "bg-line"}`} />)}</div>
      )}

      {cod && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-warn/12 p-4 text-warn">
          <Banknote className="h-6 w-6" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">Collect · cash or UPI</p>
            <p className="font-display text-3xl">{money(order.totalPrice)}</p>
          </div>
        </div>
      )}

      <section className="card mt-6 p-5">
        <p className="label">Customer</p>
        <p className="text-lg font-semibold">{order.user?.name}</p>
        <p className="mt-2 flex gap-2 text-sm leading-relaxed"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" /> {addressText(a)}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {order.user?.number && <Button href={`tel:${order.user.number}`} variant="outline"><Phone className="h-4 w-4" /> Call</Button>}
          <Button variant="outline" onClick={() => window.open(mapsLink(a), "_blank", "noopener")}><Navigation className="h-4 w-4" /> Navigate</Button>
        </div>
      </section>

      {order.note && (
        <section className="card mt-4 flex gap-3 p-5 text-sm"><StickyNote className="h-4 w-4 shrink-0 text-brass" /> <span className="italic">“{order.note}”</span></section>
      )}

      <section className="card mt-4 p-5">
        <p className="label">Bag contents</p>
        <OrderItems order={order} size="sm" />
      </section>

      {!cancelled && (order.deliveryStatus === "Assigned" || next) && (
        <div className="fixed inset-x-0 bottom-[68px] z-20 border-t border-line bg-surface/95 p-4 backdrop-blur">
          <div className="mx-auto flex max-w-2xl gap-2">
            {order.deliveryStatus === "Assigned" ? (
              <>
                <Button size="lg" className="flex-1" loading={actions.busy.startsWith("accept")} onClick={() => actions.accept(order)}>Accept delivery</Button>
                <Button size="lg" variant="outline" loading={actions.busy.startsWith("reject")} onClick={() => actions.reject(order)}>Decline</Button>
              </>
            ) : (
              <Button size="lg" className="flex-1" variant={next.status === "Delivered" ? "brass" : "primary"} disabled={next.status === "Picked Up" && order.status === "Pending"} loading={actions.busy.startsWith("step")} onClick={() => actions.advance(order)}>
                {next.status === "Picked Up" && order.status === "Pending" ? "Waiting for the kitchen to accept" : next.label}
                {next.status === "Delivered" && cod && ` · ${money(order.totalPrice)}`}
              </Button>
            )}
          </div>
        </div>
      )}
      {actions.sheet}
      <div className="h-24" />
    </>
  );
}

RiderOrder.layout = "delivery";
