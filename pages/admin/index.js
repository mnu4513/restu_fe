import Head from "next/head";
import Link from "next/link";
import { ArrowRight, IndianRupee, ReceiptText, Flame, Users, Bike, UtensilsCrossed, AlertTriangle, Smartphone, Wallet } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import RevenueChart from "@/components/admin/RevenueChart";
import { Img, Skeleton } from "@/components/ui";
import StatusPill from "@/components/ui/StatusPill";
import useFetch from "@/lib/useFetch";
import { useAuth } from "@/context/AuthContext";
import { useSocketEvents } from "@/context/SocketContext";
import { cx, greeting, money, shortId, timeAgo } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

function Tile({ icon: Icon, label, value, sub, href }) {
  const body = (
    <div className="card h-full p-5 transition hover:shadow-soft">
      <div className="flex items-center justify-between">
        <p className="label !mb-0">{label}</p>
        <Icon className="h-4 w-4 text-muted" strokeWidth={1.7} />
      </div>
      <p className="mt-3 font-display text-4xl tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function AdminHome() {
  const { user } = useAuth();
  const { data, loading, reload } = useFetch("/api/admin/stats");
  useSocketEvents({ orderCreated: () => reload({ quiet: true }), orderUpdated: () => reload({ quiet: true }), cashUpdated: () => reload({ quiet: true }) });

  const s = data || {};
  const pipeline = ["Pending", "Accepted", "Preparing", "Out for Delivery"];
  const unavailable = (s.menu?.food?.unavailable || 0) + (s.menu?.store?.unavailable || 0);

  return (
    <>
      <Head><title>{`Overview · ${APP_NAME} Admin`}</title></Head>
      <AdminHeader eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} title={`${greeting()}, ${user?.name?.split(" ")[0]}.`}>
        Here&apos;s how the kitchen and the pantry are doing today.
      </AdminHeader>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Tile icon={IndianRupee} label="Revenue today" value={money(s.today?.revenue, { decimals: 0 })} sub="Excludes cancelled orders" />
          <Tile icon={ReceiptText} label="Orders today" value={s.today?.orders ?? 0} href="/admin/orders" sub="View all orders" />
          <Tile icon={Flame} label="Active now" value={s.activeOrders ?? 0} href="/admin/orders?status=active" sub={`${s.statusCounts?.Pending || 0} waiting for confirmation`} />
          <Tile icon={Users} label="Customers" value={s.customers ?? 0} href="/admin/users" sub={`${s.riders || 0} active rider${s.riders === 1 ? "" : "s"}`} />
        </div>
      )}

      {s.cashWithRiders?.amount > 0 && (() => {
        const c = s.cashWithRiders;
        const late = c.oldestAt && Date.now() - new Date(c.oldestAt).getTime() > 24 * 3600000;
        return (
          <Link href="/admin/cash" className={cx("mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border px-5 py-3.5 text-sm", late ? "border-warn/30 bg-warn/10 text-warn" : "border-brass/30 bg-brass/10 text-ink")}>
            <Wallet className={cx("h-4 w-4", !late && "text-brass")} />
            <span><b className="tabular-nums">{money(c.amount)}</b> cash is with {c.riders} rider{c.riders === 1 ? "" : "s"} from {c.orders} order{c.orders === 1 ? "" : "s"}, not yet handed over{late ? `. The oldest was collected ${timeAgo(c.oldestAt)}` : ""}.</span>
            <span className="ml-auto font-semibold">Settle →</span>
          </Link>
        );
      })()}

      {s.upiToCheck?.orders > 0 && (
        <Link href="/admin/cash" className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-3.5 text-sm text-warn">
          <Smartphone className="h-4 w-4" />
          <span><b className="tabular-nums">{money(s.upiToCheck.amount)}</b> in {s.upiToCheck.orders} UPI payment{s.upiToCheck.orders === 1 ? "" : "s"} riders say went to the restaurant&apos;s UPI ID. Check they reached your account.</span>
          <span className="ml-auto font-semibold">Check →</span>
        </Link>
      )}

      {unavailable > 0 && (
        <Link href="/admin/menu?available=0" className="mt-4 flex items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-3.5 text-sm text-warn">
          <AlertTriangle className="h-4 w-4" /> {unavailable} item{unavailable > 1 ? "s are" : " is"} marked sold out. <span className="ml-auto font-semibold">Review →</span>
        </Link>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card p-6">{loading ? <Skeleton className="h-64" /> : <RevenueChart series={s.series} />}</section>
        <section className="card p-6">
          <p className="label">Order pipeline</p>
          <div className="mt-4 space-y-3">
            {pipeline.map((st) => (
              <Link key={st} href={`/admin/orders?status=${encodeURIComponent(st)}`} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 transition hover:bg-sunken">
                <StatusPill status={st} />
                <span className="font-display text-2xl tabular-nums">{loading ? "–" : s.statusCounts?.[st] ?? 0}</span>
              </Link>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 text-center text-xs text-muted">
            <div className="rounded-xl bg-sunken p-3"><p className="font-display text-2xl text-ink">{loading ? "–" : s.statusCounts?.Delivered ?? 0}</p>Delivered, all time</div>
            <div className="rounded-xl bg-sunken p-3"><p className="font-display text-2xl text-ink">{loading ? "–" : s.statusCounts?.Cancelled ?? 0}</p>Cancelled, all time</div>
          </div>
        </section>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 className="text-2xl">Latest orders</h2>
            <Link href="/admin/orders" className="flex items-center gap-1 text-[13px] font-semibold text-brass">All orders <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          {(s.recent || []).length === 0 && !loading ? (
            <p className="px-6 py-10 text-center text-sm text-muted">No orders yet. New ones will appear here instantly.</p>
          ) : (
            <ul className="divide-y divide-line">
              {(s.recent || []).map((o) => (
                <li key={o._id}>
                  <Link href={`/admin/orders?open=${o._id}`} className="flex items-center gap-4 px-6 py-3.5 transition hover:bg-sunken/60">
                    <span className="w-16 font-mono text-xs text-muted">#{shortId(o._id)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{o.user?.name || "Customer"}</span>
                    <span className="hidden text-xs text-muted sm:block">{timeAgo(o.createdAt)}</span>
                    <StatusPill status={o.status} />
                    <span className="w-20 text-right text-sm tabular-nums">{money(o.totalPrice)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-6">
          <p className="label">Best sellers, last 30 days</p>
          {loading ? (
            <div className="mt-4 space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : (s.topItems || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">Not enough orders yet.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {s.topItems.map((t, i) => (
                <li key={t._id || i} className="flex items-center gap-3">
                  <span className="w-4 font-display text-lg text-muted">{i + 1}</span>
                  <Img src={t.thumbnail} alt="" className="h-10 w-10 rounded-lg" />
                  <span className="min-w-0 flex-1 truncate text-sm">{t.name}</span>
                  <span className="text-xs tabular-nums text-muted">{t.quantity} sold</span>
                </li>
              ))}
            </ol>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-5">
            <Link href="/admin/menu" className="flex items-center gap-2 rounded-xl border border-line px-3 py-3 text-xs font-semibold hover:bg-sunken"><UtensilsCrossed className="h-4 w-4 text-brass" /> {loading ? "–" : (s.menu?.food?.total || 0) + (s.menu?.store?.total || 0)} items</Link>
            <Link href="/admin/users?role=delivery" className="flex items-center gap-2 rounded-xl border border-line px-3 py-3 text-xs font-semibold hover:bg-sunken"><Bike className="h-4 w-4 text-brass" /> {loading ? "–" : s.riders || 0} rider{s.riders === 1 ? "" : "s"}</Link>
          </div>
        </section>
      </div>
    </>
  );
}

AdminHome.layout = "admin";
