import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { Search, ReceiptText, ChevronLeft, ChevronRight, Bike } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import OrderDrawer from "@/components/admin/OrderDrawer";
import { Button, Empty, Skeleton, Img } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import useFetch from "@/lib/useFetch";
import { useSocketEvents } from "@/context/SocketContext";
import { ACTIVE_STATUSES, upsert } from "@/lib/orders";
import { cx, itemThumb, money, shortId, timeAgo } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

const TABS = [
  ["active", "Active"],
  ["Pending", "New"],
  ["Accepted", "Accepted"],
  ["Preparing", "Preparing"],
  ["Out for Delivery", "On the way"],
  ["Delivered", "Delivered"],
  ["Cancelled", "Cancelled"],
  ["", "All"],
];

const matches = (status, o) => !status || (status === "active" ? ACTIVE_STATUSES.includes(o.status) : o.status === status);

export default function AdminOrders() {
  const router = useRouter();
  const status = typeof router.query.status === "string" ? router.query.status : "active";
  const page = Number(router.query.page) || 1;
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState(null);

  const url = router.isReady ? `/api/admin/orders?status=${encodeURIComponent(status)}&page=${page}&limit=20&q=${encodeURIComponent(search)}` : null;
  const { data, setData, loading } = useFetch(url);
  const { data: ridersData } = useFetch("/api/admin/users?role=delivery");
  const riders = (ridersData?.users || []).filter((r) => r.isActive !== false);

  useEffect(() => {
    if (typeof router.query.open === "string") setOpenId(router.query.open);
  }, [router.query.open]);
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const go = (query) => router.replace({ pathname: "/admin/orders", query: { ...query } }, undefined, { shallow: true });

  const apply = (o) =>
    setData((d) => {
      if (!d) return d;
      const list = upsert(d.orders, o);
      return { ...d, orders: list.filter((x) => matches(status, x) || x._id === openId) };
    });
  useSocketEvents({
    orderCreated: (o) => matches(status, o) && page === 1 && !search && apply(o),
    orderUpdated: (o) => apply(o),
  });

  const orders = data?.orders || [];
  const open = orders.find((o) => o._id === openId) || null;
  // If the order isn't on this page (e.g. opened from the dashboard), fetch it.
  const { data: single, setData: setSingle } = useFetch(openId && !open ? `/api/admin/orders?q=${openId}` : null);
  const drawerOrder = open || single?.orders?.[0] || null;

  return (
    <>
      <Head><title>{`Orders · ${APP_NAME} Admin`}</title></Head>
      <AdminHeader eyebrow="Service" title="Orders" actions={<div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Customer name, email or order #" className="field h-11 pl-10 text-sm" /></div>}>
        New orders appear here instantly, with a chime.
      </AdminHeader>

      <div className="no-scrollbar -mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
        {TABS.map(([value, label]) => (
          <button
            key={label}
            onClick={() => go(value === "active" ? {} : { status: value })}
            className={cx("relative whitespace-nowrap px-4 py-3 text-sm font-semibold transition", status === value ? "text-ink" : "text-muted hover:text-ink")}
          >
            {label}
            {status === value && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brass" />}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : orders.length === 0 ? (
        <Empty icon={ReceiptText} title={search ? "No orders match that search" : "Nothing here right now"}>
          {status === "active" ? "When customers order, their orders will appear here." : "Try another tab."}
        </Empty>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[90px_1.4fr_1fr_110px_150px_110px] gap-4 border-b border-line bg-sunken/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted lg:grid">
            <span>Order</span><span>Customer & items</span><span>Rider</span><span>Placed</span><span>Status</span><span className="text-right">Total</span>
          </div>
          <ul className="divide-y divide-line">
            {orders.map((o) => (
              <li key={o._id}>
                <button onClick={() => setOpenId(o._id)} className={cx("grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 text-left transition hover:bg-sunken/50 lg:grid-cols-[90px_1.4fr_1fr_110px_150px_110px]", o.status === "Pending" && "bg-warn/[0.04]")}>
                  <span className="font-mono text-xs text-muted lg:order-none">#{shortId(o._id)}</span>
                  <span className="text-right text-sm font-semibold tabular-nums lg:hidden">{money(o.totalPrice)}</span>
                  <span className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
                    <span className="flex -space-x-2">
                      {o.items.slice(0, 3).map((i, idx) => <Img key={idx} src={itemThumb(i)} alt="" className="h-9 w-9 rounded-lg ring-2 ring-surface" />)}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{o.user?.name || "Customer"}</span>
                      <span className="block truncate text-xs text-muted">{o.items.reduce((s, i) => s + i.quantity, 0)} items · {o.paymentMethod === "cod" ? "Cash" : "Paid online"}{o.note ? " · has note" : ""}</span>
                    </span>
                  </span>
                  <span className="hidden truncate text-[13px] lg:flex lg:items-center lg:gap-1.5">
                    {o.deliveryPerson ? <><Bike className="h-3.5 w-3.5 text-muted" /> {o.deliveryPerson.name}{o.deliveryStatus === "Rejected" && <span className="text-danger"> (declined)</span>}</> : <span className="text-muted">Not assigned</span>}
                  </span>
                  <span className="hidden text-xs text-muted lg:block">{timeAgo(o.createdAt)}</span>
                  <span className="col-span-2 lg:col-span-1"><StatusPill status={o.status} /></span>
                  <span className="hidden text-right text-sm font-semibold tabular-nums lg:block">{money(o.totalPrice)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data?.pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm text-muted">
          <span>{data.total} orders · page {page} of {data.pages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => go({ ...router.query, page: page - 1 })}><ChevronLeft className="h-4 w-4" /> Previous</Button>
            <Button size="sm" variant="outline" disabled={page >= data.pages} onClick={() => go({ ...router.query, page: page + 1 })}>Next <ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      )}

      <OrderDrawer
        order={drawerOrder}
        riders={riders}
        onClose={() => {
          setOpenId(null);
          if (router.query.open) {
            const { open: _o, ...rest } = router.query;
            go(rest);
          }
        }}
        onChange={(o) => {
          apply(o);
          if (single) setSingle({ orders: [o] });
        }}
      />
    </>
  );
}

AdminOrders.layout = "admin";
