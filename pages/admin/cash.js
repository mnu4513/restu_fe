import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Banknote, Bike, Check, Clock, Phone, RotateCcw, ShieldCheck, Smartphone, Wallet, X } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import { Badge, Button, Drawer, Empty, Field, Modal, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { useSocketEvents } from "@/context/SocketContext";
import { cx, dateTime, errorMessage, money, shortId, timeAgo } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

// Cash held longer than this is flagged on the page.
const OVERDUE_HOURS = 24;
const overdue = (at) => at && Date.now() - new Date(at).getTime() > OVERDUE_HOURS * 3600000;

function Stat({ label, value, sub, tone }) {
  return (
    <div className={cx("card p-5", tone === "warn" && "border-warn/40 bg-warn/5")}>
      <p className="label !mb-0">{label}</p>
      <p className="mt-3 font-display text-4xl tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function RiderDrawer({ riderId, onClose, onChanged }) {
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState(null);
  const [switching, setSwitching] = useState("");
  const [checking, setChecking] = useState("");

  const apply = (d) => {
    setData(d);
    setPicked(new Set(d.orders.map((o) => o._id)));
  };

  useEffect(() => {
    if (!riderId) return;
    setData(null);
    setNote("");
    api.get(`/api/admin/cash/${riderId}`).then(({ data: d }) => apply(d)).catch((err) => toast.error(errorMessage(err)));
  }, [riderId]);

  const orders = data?.orders || [];
  const upiList = data?.upi || [];
  const toCheck = upiList.filter((o) => o.upiPayment?.status !== "verified");
  const confirmed = upiList.filter((o) => o.upiPayment?.status === "verified");
  const total = orders.filter((o) => picked.has(o._id)).reduce((s, o) => s + o.totalPrice, 0);
  const toggle = (id) => setPicked((p) => {
    const n = new Set(p);
    n.has(id) ? n.delete(id) : n.add(id);
    return n;
  });
  const allPicked = orders.length > 0 && picked.size === orders.length;

  const receive = async () => {
    setBusy(true);
    try {
      const { data: d } = await api.post(`/api/admin/cash/${riderId}/handover`, { orderIds: [...picked], note });
      apply(d);
      setNote("");
      toast.success(`${d.message}: ${money(d.handover.amount)} from ${d.rider.name}`);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // Correct how a customer paid: a "UPI" payment that never arrived becomes cash the rider owes.
  const switchVia = async (o, collectedVia) => {
    setSwitching(o._id);
    try {
      const { data: d } = await api.put(`/api/admin/cash/orders/${o._id}/collected-via`, { collectedVia });
      apply(d);
      toast.success(d.message);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSwitching("");
    }
  };

  // A rider-reported UPI payment: the admin checks their account and confirms or rejects it.
  const checkUpi = async (o, received) => {
    setChecking(`${o._id}:${received ? "yes" : "no"}`);
    try {
      const { data: d } = await api.put(`/api/admin/cash/orders/${o._id}/upi-check`, { received });
      apply(d);
      toast.success(d.message);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setChecking("");
    }
  };

  const undoHandover = async () => {
    setBusy(true);
    try {
      const { data: d } = await api.delete(`/api/admin/cash/handovers/${undo._id}`);
      apply(d);
      setUndo(null);
      toast.success(d.message);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer
      open={!!riderId}
      onClose={onClose}
      width="max-w-lg"
      title={data ? data.rider.name : "Rider cash"}
      footer={
        orders.length > 0 && (
          <div className="space-y-3">
            <Field label="Note (optional)">
              <input className="field" value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Paid ₹500 via UPI, rest in cash" />
            </Field>
            <Button className="w-full" size="lg" loading={busy} disabled={picked.size === 0} onClick={receive}>
              <Check className="h-4 w-4" /> Mark {money(total)} received{picked.size < orders.length ? ` (${picked.size} of ${orders.length} orders)` : ""}
            </Button>
          </div>
        )
      }
    >
      {!data ? (
        <div className="space-y-3 p-6"><Skeleton className="h-20" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
      ) : (
        <div className="space-y-8 p-6">
          <div className="flex items-end justify-between rounded-2xl bg-sunken p-5">
            <div>
              <p className="label !mb-1">Cash with {data.rider.name.split(" ")[0]}</p>
              <p className="font-display text-5xl tabular-nums">{money(orders.reduce((s, o) => s + o.totalPrice, 0))}</p>
              <p className="mt-1 text-xs text-muted">{orders.length} cash order{orders.length === 1 ? "" : "s"} not handed over</p>
            </div>
            {data.rider.number && <a href={`tel:${data.rider.number}`} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brass hover:underline"><Phone className="h-3.5 w-3.5" /> {data.rider.number}</a>}
          </div>

          {orders.length === 0 ? (
            <p className="text-center text-sm text-muted">Nothing to collect. Every cash order this rider delivered has been handed over.</p>
          ) : (
            <section>
              <div className="mb-2 flex items-center justify-between">
                <p className="label !mb-0">Delivered cash orders</p>
                <button onClick={() => setPicked(allPicked ? new Set() : new Set(orders.map((o) => o._id)))} className="text-xs font-semibold text-brass hover:underline">
                  {allPicked ? "Clear all" : "Select all"}
                </button>
              </div>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {orders.map((o) => (
                  <li key={o._id}>
                    <label className="flex cursor-pointer items-center gap-3 px-4 py-3 transition hover:bg-sunken/60">
                      <input type="checkbox" checked={picked.has(o._id)} onChange={() => toggle(o._id)} className="h-4 w-4 accent-[rgb(var(--brass))]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">#{shortId(o._id)} · {o.user?.name || "Customer"}</span>
                        <span className={cx("block text-xs", overdue(o.deliveryDeliveredAt) ? "text-warn" : "text-muted")}>Delivered {dateTime(o.deliveryDeliveredAt)}</span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{money(o.totalPrice)}</span>
                      <button type="button" disabled={switching === o._id} onClick={(e) => { e.preventDefault(); switchVia(o, "upi"); }} className="text-[11px] font-semibold text-muted hover:text-brass disabled:opacity-50" title="The customer actually paid by UPI to the restaurant">Was UPI</button>
                    </label>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">Untick any order the rider hasn&apos;t paid for yet. It stays on their balance.</p>
            </section>
          )}

          {toCheck.length > 0 && (
            <section>
              <p className="label">UPI to check</p>
              <p className="-mt-1 mb-2 text-xs text-muted">The rider says the customer paid the restaurant&apos;s UPI ID directly. Find the UPI reference in your bank or UPI app. If the money isn&apos;t there, the rider owes it in cash.</p>
              <ul className="divide-y divide-line rounded-xl border border-warn/40 bg-warn/5">
                {toCheck.map((o) => (
                  <li key={o._id} className="space-y-3 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Smartphone className="h-4 w-4 shrink-0 text-warn" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">#{shortId(o._id)} · {o.user?.name || "Customer"}</span>
                        <span className="block text-xs text-muted">Delivered {dateTime(o.deliveryDeliveredAt)}</span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{money(o.totalPrice)}</span>
                    </div>
                    <p className="text-xs text-muted">
                      {o.upiPayment?.reference ? <>UPI reference <span className="select-all font-mono font-semibold text-ink">{o.upiPayment.reference}</span></> : "No UPI reference recorded (delivered before references were required)"}
                    </p>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" loading={checking === `${o._id}:yes`} disabled={!!checking} onClick={() => checkUpi(o, true)}><Check className="h-4 w-4" /> Received</Button>
                      <Button size="sm" variant="outline" className="flex-1" loading={checking === `${o._id}:no`} disabled={!!checking} onClick={() => checkUpi(o, false)}><X className="h-4 w-4" /> Not received</Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {confirmed.length > 0 && (
            <section>
              <p className="label">Paid by UPI, last 7 days</p>
              <p className="-mt-1 mb-2 text-xs text-muted">The rider owes nothing for these.</p>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {confirmed.map((o) => {
                  const byRazorpay = o.upiPayment?.via === "razorpay";
                  return (
                    <li key={o._id} className="flex items-center gap-3 px-4 py-3">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-ok" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">#{shortId(o._id)} · {o.user?.name || "Customer"}</span>
                        <span className="block text-xs text-muted">
                          {byRazorpay ? "Confirmed by Razorpay" : o.upiPayment?.checkedBy?.name ? `Checked by ${o.upiPayment.checkedBy.name}` : "Checked by admin"}
                          {o.upiPayment?.reference ? ` · ${o.upiPayment.reference}` : ""}
                        </span>
                      </span>
                      <span className="text-sm font-semibold tabular-nums">{money(o.totalPrice)}</span>
                      {!byRazorpay && <Button size="sm" variant="ghost" loading={switching === o._id} onClick={() => switchVia(o, "cash")} title="The customer paid the rider in cash">Was cash</Button>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {data.handovers.length > 0 && (
            <section>
              <p className="label">Past handovers</p>
              <ul className="space-y-2">
                {data.handovers.map((h) => (
                  <li key={h._id} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-[13px]">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold tabular-nums">{money(h.amount)} <span className="font-normal text-muted">· {h.orders.length} order{h.orders.length === 1 ? "" : "s"}</span></span>
                      <span className="block text-xs text-muted">{dateTime(h.createdAt)}{h.receivedBy?.name ? ` · received by ${h.receivedBy.name}` : ""}</span>
                      {h.note && <span className="block text-xs text-muted">“{h.note}”</span>}
                    </span>
                    <button onClick={() => setUndo(h)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-danger" aria-label="Undo this handover"><RotateCcw className="h-3.5 w-3.5" /> Undo</button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <Modal open={!!undo} onClose={() => setUndo(null)} title="Undo this handover?" size="sm">
        <div className="space-y-6 p-6">
          <p className="text-sm text-muted">{undo && `${money(undo.amount)} for ${undo.orders.length} order${undo.orders.length === 1 ? "" : "s"} goes back onto ${data?.rider.name}'s balance. Use this only if it was recorded by mistake.`}</p>
          <div className="flex gap-3">
            <Button variant="danger" className="flex-1" loading={busy} onClick={undoHandover}>Undo handover</Button>
            <Button variant="outline" className="flex-1" onClick={() => setUndo(null)}>Keep it</Button>
          </div>
        </div>
      </Modal>
    </Drawer>
  );
}

export default function AdminCash() {
  const router = useRouter();
  const { data, loading, reload } = useFetch("/api/admin/cash");
  const refresh = () => reload({ quiet: true });
  useSocketEvents({ orderUpdated: refresh, cashUpdated: refresh });
  const open = typeof router.query.rider === "string" ? router.query.rider : null;
  const setOpen = (id) => router.replace({ pathname: router.pathname, query: id ? { rider: id } : {} }, undefined, { shallow: true });

  const t = data?.totals || {};
  const riders = (data?.riders || []).filter((r) => r.isRider || r.inHand > 0 || r.upiToCheck > 0);
  const checkers = riders.filter((r) => r.upiToCheck > 0);
  const late = riders.filter((r) => r.inHand > 0 && overdue(r.oldestAt));

  return (
    <>
      <Head><title>{`Cash · ${APP_NAME} Admin`}</title></Head>
      <AdminHeader eyebrow="Cash on delivery" title="Rider cash">
        Cash a rider collects stays on their balance until you mark it received here. UPI paid through the rider&apos;s QR is confirmed by Razorpay. UPI paid straight to the restaurant&apos;s ID waits for you to check it.
      </AdminHeader>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="With riders now" value={money(t.inHand, { decimals: 0 })} sub={t.ridersHolding ? `Held by ${t.ridersHolding} rider${t.ridersHolding === 1 ? "" : "s"}` : "Everything is handed over"} tone={late.length ? "warn" : undefined} />
          <Stat label="Out for collection" value={money(t.onTheWay, { decimals: 0 })} sub="Cash orders on the road right now" />
          <Stat label="Cash collected today" value={money(t.collectedToday, { decimals: 0 })} sub={t.upiToday > 0 ? `Plus ${money(t.upiToday, { decimals: 0 })} paid by UPI to the restaurant` : "Cash orders delivered today"} />
          <Stat label="Handed over today" value={money(t.handedOverToday, { decimals: 0 })} sub="Received from riders today" />
        </div>
      )}

      {checkers.length > 0 && (
        <button onClick={() => setOpen(checkers[0]._id)} className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-3.5 text-left text-sm text-warn transition hover:bg-warn/15">
          <Smartphone className="h-4 w-4 shrink-0" />
          <span className="flex-1">{money(t.upiToCheck)} in {t.upiToCheckOrders} UPI payment{t.upiToCheckOrders === 1 ? "" : "s"} to the restaurant&apos;s ID still to check ({checkers.map((r) => r.name.split(" ")[0]).join(", ")}). Check each UPI reference reached your account.</span>
          <span className="font-semibold">Check</span>
        </button>
      )}

      {late.length > 0 && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-warn/30 bg-warn/10 px-5 py-3.5 text-sm text-warn">
          <Clock className="h-4 w-4 shrink-0" /> {late.map((r) => r.name.split(" ")[0]).join(", ")} {late.length === 1 ? "has" : "have"} held cash for more than {OVERDUE_HOURS} hours.
        </div>
      )}

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : riders.length === 0 ? (
          <Empty icon={Bike} title="No riders yet">Give someone the rider role on the People page. Their cash collections will show up here.</Empty>
        ) : (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr_1fr_120px] gap-4 border-b border-line bg-sunken/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted lg:grid">
              <span>Rider</span><span>Cash in hand</span><span>On the way</span><span>Collected today</span><span>Last handover</span><span />
            </div>
            <ul className="divide-y divide-line">
              {riders.map((r) => (
                <li key={r._id} className="grid grid-cols-2 gap-3 px-5 py-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_120px] lg:items-center lg:gap-4">
                  <div className="col-span-2 flex items-center gap-3 lg:col-span-1">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brass/12 font-display text-lg text-brass">{r.name?.[0]?.toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{r.name} {!r.isRider ? <Badge className="ml-1">Not a rider now</Badge> : !r.isActive && <Badge className="ml-1">Disabled</Badge>}</p>
                      <p className="text-xs text-muted">{r.number}</p>
                    </div>
                  </div>
                  <div>
                    <p className="label !mb-0.5 lg:hidden">Cash in hand</p>
                    <p className={cx("font-display text-2xl tabular-nums", r.inHand > 0 && overdue(r.oldestAt) && "text-warn")}>{money(r.inHand)}</p>
                    {r.inHand > 0 && <p className={cx("text-xs", overdue(r.oldestAt) ? "text-warn" : "text-muted")}>{r.inHandOrders} order{r.inHandOrders === 1 ? "" : "s"} · since {timeAgo(r.oldestAt)}</p>}
                  </div>
                  <div className="text-[13px]">
                    <p className="label !mb-0.5 lg:hidden">On the way</p>
                    <p className="tabular-nums">{money(r.onTheWay)}</p>
                    {r.onTheWayOrders > 0 && <p className="text-xs text-muted">{r.onTheWayOrders} order{r.onTheWayOrders === 1 ? "" : "s"}</p>}
                  </div>
                  <div className="text-[13px]">
                    <p className="label !mb-0.5 lg:hidden">Collected today</p>
                    <p className="tabular-nums">{money(r.collectedToday)}</p>
                    {r.upiToday > 0 && <p className="text-xs text-muted">+ {money(r.upiToday)} UPI</p>}
                    {r.upiToCheck > 0 && <p className="text-xs font-semibold text-warn">{money(r.upiToCheck)} UPI to check</p>}
                    {r.handedOverToday > 0 && <p className="text-xs text-muted">{money(r.handedOverToday)} handed over</p>}
                  </div>
                  <div className="text-[13px]">
                    <p className="label !mb-0.5 lg:hidden">Last handover</p>
                    {r.lastHandover ? <><p className="tabular-nums">{money(r.lastHandover.amount)}</p><p className="text-xs text-muted">{timeAgo(r.lastHandover.at)}</p></> : <p className="text-muted">None yet</p>}
                  </div>
                  <div className="col-span-2 lg:col-span-1 lg:text-right">
                    <Button size="sm" variant={r.inHand > 0 || r.upiToCheck > 0 ? "primary" : "outline"} onClick={() => setOpen(r._id)} className="w-full lg:w-auto">
                      {r.inHand > 0 ? <><Wallet className="h-4 w-4" /> Settle</> : r.upiToCheck > 0 ? <><Smartphone className="h-4 w-4" /> Check UPI</> : <><Banknote className="h-4 w-4" /> History</>}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <RiderDrawer riderId={open} onClose={() => setOpen(null)} onChanged={refresh} />
    </>
  );
}

AdminCash.layout = "admin";
