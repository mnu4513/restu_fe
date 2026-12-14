import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ArrowLeft, Bike, CheckCircle2, Download, MapPin, Phone, RotateCcw, Package, Sparkles } from "lucide-react";
import RequireRole from "@/components/layout/RequireRole";
import { Button, Empty, Modal, PageLoader } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import OrderTimeline from "@/components/orders/OrderTimeline";
import OrderItems, { OrderBill } from "@/components/orders/OrderItems";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { useSocketEvents } from "@/context/SocketContext";
import { useCart } from "@/context/CartContext";
import { useMeta } from "@/context/MetaContext";
import { ACTIVE_STATUSES, openInvoice, paymentTone, reorder, secondsLeftToCancel } from "@/lib/orders";
import { addressText, dateTime, errorMessage, money, shortId } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

function CancelButton({ order, onCancelled }) {
  const { cancelWindowMinutes } = useMeta();
  const [left, setLeft] = useState(() => secondsLeftToCancel(order, cancelWindowMinutes));
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLeft(secondsLeftToCancel(order, cancelWindowMinutes));
    const t = setInterval(() => setLeft(secondsLeftToCancel(order, cancelWindowMinutes)), 1000);
    return () => clearInterval(t);
  }, [order, cancelWindowMinutes]);

  if (left <= 0) return null;
  const cancel = async () => {
    setBusy(true);
    try {
      const { data } = await api.put(`/api/order/${order._id}/cancel`);
      onCancelled(data.order);
      toast.success("Your order has been cancelled");
      setConfirm(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Button variant="danger-ghost" size="sm" onClick={() => setConfirm(true)}>
        Cancel order · {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </Button>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel this order?" size="sm">
        <div className="space-y-6 p-6">
          <p className="text-sm text-muted">
            The kitchen hasn&apos;t started on it yet.
            {order.paymentMethod === "online" && " Your payment will be refunded automatically to the original method; it usually arrives in 5–7 working days."}
          </p>
          <div className="flex gap-3">
            <Button variant="danger" loading={busy} onClick={cancel} className="flex-1">Yes, cancel</Button>
            <Button variant="outline" onClick={() => setConfirm(false)} className="flex-1">Keep order</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

function OrderDetail() {
  const router = useRouter();
  const { id, placed } = router.query;
  const { add, setOpen } = useCart();
  const { data, setData, loading, error } = useFetch(id ? `/api/order/${id}` : null);
  const order = data?.order;

  useSocketEvents({
    orderUpdated: (o) => {
      if (o._id !== id) return;
      setData({ order: o });
      toast(`Order #${shortId(o._id)}: ${o.status}`, { icon: "🔔", id: `status-${o._id}` });
    },
  });

  if (loading || !router.isReady) return <PageLoader />;
  if (error || !order) {
    return (
      <div className="container-x py-24">
        <Empty icon={Package} title="Order not found" action={<Button href="/orders">All orders</Button>} />
      </div>
    );
  }

  const a = order.deliveryAddress || {};
  const rider = order.deliveryPerson;

  return (
    <div className="container-x max-w-5xl py-10">
      <Head><title>{`Order #${shortId(order._id)} · ${APP_NAME}`}</title></Head>
      <Link href="/orders" className="mb-8 inline-flex items-center gap-2 text-[13px] font-semibold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>

      {placed && ACTIVE_STATUSES.includes(order.status) && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex items-start gap-4 rounded-2xl bg-forest px-6 py-5 text-white">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#cde3d4]" />
          <div>
            <p className="font-display text-2xl">Thank you! Your order is in.</p>
            <p className="mt-1 text-sm text-white/80">This page updates live as the kitchen works on it, and your invoice is ready to download.</p>
          </div>
        </motion.div>
      )}

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Placed {dateTime(order.createdAt)}</p>
          <h1 className="flex flex-wrap items-center gap-3 text-5xl">
            Order #{shortId(order._id)} <StatusPill status={order.status} className="!text-sm" />
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.status === "Pending" && <CancelButton order={order} onCancelled={(o) => setData({ order: o })} />}
          {order.status === "Delivered" && (
            <Button size="sm" variant="outline" onClick={() => reorder(order, add) && setOpen(true)}>
              <RotateCcw className="h-3.5 w-3.5" /> Order again
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => openInvoice(order)}>
            <Download className="h-3.5 w-3.5" /> Invoice
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <section className="card p-6 sm:p-8">
            <h2 className="mb-6 text-2xl">Tracking</h2>
            <OrderTimeline order={order} />
          </section>
          <section className="card p-6 sm:p-8">
            <h2 className="mb-2 text-2xl">Items</h2>
            <OrderItems order={order} />
            <div className="mt-4 border-t border-line pt-4"><OrderBill order={order} /></div>
          </section>
        </div>
        <div className="space-y-6">
          {rider && order.status !== "Cancelled" && (
            <section className="card p-6">
              <p className="label">Your rider</p>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brass/15 text-brass"><Bike className="h-5 w-5" /></span>
                <div className="flex-1">
                  <p className="font-semibold">{rider.name}</p>
                  <p className="text-xs text-muted">{order.deliveryStatus}</p>
                </div>
                {rider.number && order.status !== "Delivered" && (
                  <a href={`tel:${rider.number}`} className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-sunken" aria-label="Call rider">
                    <Phone className="h-4 w-4" />
                  </a>
                )}
              </div>
            </section>
          )}
          <section className="card p-6">
            <p className="label">Delivering to</p>
            <p className="flex gap-2 text-sm leading-relaxed"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brass" /> <span><b>{a.label}</b> · {addressText(a)}</span></p>
          </section>
          {(order.pointsEarned > 0 || order.pointsRedeemed > 0) && (
            <section className="card border-forest/25 bg-forest/5 p-6">
              <p className="label flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 text-forest" /> Loyalty points</p>
              {order.pointsRedeemed > 0 && (
                <p className="text-sm">
                  {order.status === "Cancelled" ? `${order.pointsRedeemed} points used here are back in your account.` : `You used ${order.pointsRedeemed} points (−${money(order.pointsRedeemed)}).`}
                </p>
              )}
              {order.pointsEarned > 0 && order.status !== "Cancelled" && (
                <p className="mt-1 text-sm">
                  {order.status === "Delivered"
                    ? <><b className="text-forest">{order.pointsEarned} points</b> added to your account.</>
                    : <>You&apos;ll earn <b className="text-forest">{order.pointsEarned} points</b> when this order is delivered.</>}
                </p>
              )}
              <Link href="/rewards" className="mt-3 inline-block text-[13px] font-semibold text-brass hover:underline">View your rewards</Link>
            </section>
          )}
          <section className="card p-6">
            <p className="label">Payment</p>
            <p className="text-sm">{order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"} · <span className={paymentTone(order.paymentInfo?.status)}>{order.paymentInfo?.status || "Paid"}</span></p>
            {order.paymentInfo?.paymentId && <p className="mt-1 font-mono text-xs text-muted">{order.paymentInfo.paymentId}</p>}
          </section>
          {order.note && (
            <section className="card p-6">
              <p className="label">Your note</p>
              <p className="text-sm italic text-muted">“{order.note}”</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <RequireRole roles={["user"]}>
      <OrderDetail />
    </RequireRole>
  );
}
