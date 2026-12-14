import Head from "next/head";
import Link from "next/link";
import { ChevronRight, Package, RotateCcw } from "lucide-react";
import RequireRole from "@/components/layout/RequireRole";
import { Button, Empty, Img, Skeleton } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import OrderTimeline from "@/components/orders/OrderTimeline";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { useCart } from "@/context/CartContext";
import { ACTIVE_STATUSES, reorder, upsert } from "@/lib/orders";
import { dateTime, itemName, itemThumb, money, shortId } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

function OrderRow({ order }) {
  const { add, setOpen } = useCart();
  const count = order.items.reduce((s, i) => s + i.quantity, 0);
  return (
    <div className="card group overflow-hidden transition hover:shadow-soft">
      <Link href={`/orders/${order._id}`} className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex -space-x-3">
          {order.items.slice(0, 3).map((i, idx) => (
            <Img key={idx} src={itemThumb(i)} alt="" className="h-16 w-16 rounded-xl ring-4 ring-surface" />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-display text-xl">Order #{shortId(order._id)}</p>
            <StatusPill status={order.status} />
          </div>
          <p className="mt-1 truncate text-[13px] text-muted">
            {order.items.map((i) => itemName(i)).join(", ")}
          </p>
          <p className="mt-1 text-xs text-muted">
            {dateTime(order.createdAt)} · {count} item{count > 1 ? "s" : ""} · {money(order.totalPrice)} · {order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"}
          </p>
        </div>
        <ChevronRight className="hidden h-5 w-5 text-muted transition group-hover:translate-x-1 sm:block" />
      </Link>
      {ACTIVE_STATUSES.includes(order.status) ? (
        <div className="border-t border-line px-6 py-4"><OrderTimeline order={order} compact /></div>
      ) : order.status === "Delivered" ? (
        <div className="flex justify-end border-t border-line px-4 py-2.5">
          <Button size="sm" variant="ghost" onClick={() => reorder(order, add) && setOpen(true)}>
            <RotateCcw className="h-3.5 w-3.5" /> Order again
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Orders() {
  const { data, setData, loading } = useFetch("/api/order/my");
  const orders = data?.orders || [];
  useSocketEvents({
    orderUpdated: (o) => setData((d) => ({ ...d, orders: upsert(d?.orders || [], o) })),
    orderCreated: (o) => setData((d) => ({ ...d, orders: upsert(d?.orders || [], o) })),
  });
  const active = orders.filter((o) => ACTIVE_STATUSES.includes(o.status));
  const past = orders.filter((o) => !ACTIVE_STATUSES.includes(o.status));

  return (
    <div className="container-x max-w-4xl py-12">
      <Head><title>{`My orders · ${APP_NAME}`}</title></Head>
      <p className="eyebrow mb-3">Your account</p>
      <h1 className="mb-10 text-5xl sm:text-6xl">Orders</h1>
      {loading ? (
        <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : orders.length === 0 ? (
        <Empty icon={Package} title="No orders yet" action={<Button href="/food">Explore the menu</Button>}>
          When you place an order, you can track it here in real time.
        </Empty>
      ) : (
        <div className="space-y-12">
          {active.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-2xl">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brass" /> In progress
              </h2>
              <div className="space-y-4">{active.map((o) => <OrderRow key={o._id} order={o} />)}</div>
            </section>
          )}
          {past.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl">Past orders</h2>
              <div className="space-y-4">{past.map((o) => <OrderRow key={o._id} order={o} />)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <RequireRole roles={["user"]}>
      <Orders />
    </RequireRole>
  );
}
