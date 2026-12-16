import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Banknote, CreditCard, MapPin, Plus, ShoppingBag, Check, Trash2, Lock, Sparkles, Truck, AlertTriangle } from "lucide-react";
import { Button, Img, QtyStepper, Modal, Empty, Skeleton, Toggle } from "@/components/ui";
import AddressForm from "@/components/shop/AddressForm";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useMeta } from "@/context/MetaContext";
import api from "@/lib/api";
import { loadRazorpay } from "@/lib/razorpay";
import { addressText, cx, errorMessage, money } from "@/lib/format";
import { APP_NAME } from "@/lib/config";
import { pointsLabel } from "@/lib/loyalty";
import { deliveryRules, distanceLabel } from "@/lib/delivery";

function Step({ n, title, children, aside }) {
  return (
    <section className="card p-6 sm:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-brass font-display text-lg text-brass">{n}</span>
          <h2 className="text-3xl">{title}</h2>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Choice({ selected, onClick, children, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx("relative w-full rounded-2xl border p-5 text-left transition", selected ? "border-ink bg-sunken/60 ring-1 ring-ink" : "border-line hover:border-ink/30", className)}
    >
      {selected && (
        <span className="absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-bg">
          <Check className="h-3 w-3" strokeWidth={3} />
        </span>
      )}
      {children}
    </button>
  );
}

export default function Checkout() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const { items, setQty, remove, clear, totals, loaded } = useCart();
  const { loyalty, pricing } = useMeta();
  const rules = pricing.delivery;
  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState("");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null); // an address getting its map pin fixed
  const [method, setMethod] = useState("online");
  const [note, setNote] = useState("");
  const [quote, setQuote] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [usePoints, setUsePoints] = useState(true);

  const isCustomer = user?.role === "user";
  const payload = items.map((i) => ({ menuItem: i._id, quantity: i.quantity }));
  const cartKey = items.map((i) => `${i._id}:${i.quantity}`).join(",");

  useEffect(() => {
    if (!isCustomer) return;
    api.get("/api/addresses").then(({ data }) => {
      setAddresses(data);
      setAddressId((cur) => cur || data.find((a) => a.isDefault)?._id || data[0]?._id || "");
    }).catch(() => setAddresses([]));
  }, [isCustomer]);

  // Ask the server for authoritative prices whenever the bag changes.
  useEffect(() => {
    if (!items.length) return setQuote(null);
    const t = setTimeout(() => {
      api
        .post("/api/order/quote", { items: payload, usePoints: isCustomer && usePoints, addressId: isCustomer ? addressId || undefined : undefined })
        .then(({ data }) => setQuote({ ...data, error: null }))
        .catch((err) => setQuote({ error: errorMessage(err) }));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, usePoints, isCustomer, addressId, addresses]);

  const bill = quote && !quote.error
    ? quote
    : { subtotal: totals.subtotal, deliveryFee: totals.deliveryFee, tax: totals.tax, pointsRedeemed: 0, totalPrice: totals.total, pointsToEarn: totals.pointsToEarn };
  const points = quote?.points;
  const delivery = quote?.delivery;
  const undeliverable = delivery && (delivery.status === "too-far" || delivery.status === "no-pin");
  const spendPoints = isCustomer && usePoints && bill.pointsRedeemed > 0;

  const finish = (order) => {
    clear();
    router.replace(`/orders/${order._id}?placed=1`);
  };

  const payOnline = async () => {
    const ok = await loadRazorpay();
    if (!ok) throw new Error("Couldn't load the payment window. Check your connection");
    const { data: rp } = await api.post("/api/payment/create-order", { items: payload, addressId, usePoints: spendPoints });
    await new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: rp.key,
        amount: rp.amount,
        currency: rp.currency,
        name: rp.name || APP_NAME,
        description: `${totals.count} item${totals.count > 1 ? "s" : ""}`,
        order_id: rp.id,
        prefill: { name: user.name, email: user.email, contact: String(user.number || "") },
        theme: { color: "#1f1b16" },
        modal: { ondismiss: () => reject(Object.assign(new Error("Payment cancelled"), { quiet: true })) },
        handler: async (response) => {
          try {
            const { data } = await api.post("/api/payment/verify", { ...response, items: payload, addressId, note });
            resolve();
            finish(data.order);
          } catch (err) {
            reject(new Error(errorMessage(err, "Payment received but we couldn't confirm the order. Please contact us")));
          }
        },
      });
      checkout.on("payment.failed", (r) => reject(new Error(r?.error?.description || "Payment failed")));
      checkout.open();
    });
  };

  const placeOrder = async () => {
    if (!addressId) return toast.error("Please choose a delivery address");
    setPlacing(true);
    try {
      if (method === "cod") {
        const { data } = await api.post("/api/order", { items: payload, addressId, note, usePoints: spendPoints });
        finish(data.order);
      } else {
        await payOnline();
      }
    } catch (err) {
      if (!err.quiet) toast.error(err.response ? errorMessage(err) : err.message);
    } finally {
      setPlacing(false);
    }
  };

  if (!loaded || !ready) return <div className="container-x py-16"><Skeleton className="h-96" /></div>;

  if (!items.length) {
    return (
      <div className="container-x py-20">
        <Empty icon={ShoppingBag} title="Your bag is empty" action={<div className="flex gap-3"><Button href="/food">Browse the menu</Button><Button href="/store" variant="outline">Visit the pantry</Button></div>}>
          Add a few things you love and come back to check out.
        </Empty>
      </div>
    );
  }

  return (
    <>
      <Head><title>{`Checkout · ${APP_NAME}`}</title></Head>
      <div className="container-x py-10 md:py-14">
        <p className="eyebrow mb-3">Checkout</p>
        <h1 className="mb-10 text-5xl sm:text-6xl">Almost there.</h1>

        <div className="grid items-start gap-8 lg:grid-cols-[1fr_420px]">
          <div className="space-y-6">
            {!user ? (
              <section className="card flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-3xl">Sign in to continue</h2>
                  <p className="mt-1 text-sm text-muted">Your bag will be waiting for you.</p>
                </div>
                <div className="flex gap-3">
                  <Button href="/login?next=/cart">Sign in</Button>
                  <Button href="/register?next=/cart" variant="outline">Create account</Button>
                </div>
              </section>
            ) : !isCustomer ? (
              <section className="card p-8 text-sm text-muted">You&apos;re signed in as {user.role === "admin" ? "an admin" : "a rider"}. Please use a customer account to place orders.</section>
            ) : (
              <>
                <Step n={1} title="Delivery address" aside={addresses?.length > 0 && <Button size="sm" variant="ghost" onClick={() => setAdding(true)}><Plus className="h-4 w-4" /> New</Button>}>
                  {addresses === null ? (
                    <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div>
                  ) : addresses.length === 0 ? (
                    <AddressForm submitLabel="Save and deliver here" onSaved={(a) => { setAddresses([a]); setAddressId(a._id); }} />
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {addresses.map((a) => (
                        <Choice key={a._id} selected={addressId === a._id} onClick={() => setAddressId(a._id)}>
                          <p className="flex items-center gap-2 text-sm font-semibold"><MapPin className="h-4 w-4 text-brass" /> {a.label}{a.isDefault && <span className="text-xs font-normal text-muted">· Default</span>}</p>
                          <p className="mt-2 pr-6 text-[13px] leading-relaxed text-muted">{addressText(a)}</p>
                          {!a.location?.lat ? (
                            <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-warn"><AlertTriangle className="h-3.5 w-3.5" /> Needs a map pin</p>
                          ) : a.distance?.km != null && (
                            <p className={cx("mt-2 flex items-center gap-1.5 text-[12px] font-semibold", a.distance.km > rules.maxKm ? "text-danger" : "text-muted")}>
                              <Truck className="h-3.5 w-3.5" /> {distanceLabel(a.distance)} away{a.distance.km > rules.maxKm && " · outside our delivery area"}
                            </p>
                          )}
                        </Choice>
                      ))}
                    </div>
                  )}
                </Step>

                <Step n={2} title="Payment">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Choice selected={method === "online"} onClick={() => setMethod("online")}>
                      <CreditCard className="h-6 w-6 text-brass" strokeWidth={1.5} />
                      <p className="mt-3 font-semibold">Pay online</p>
                      <p className="mt-1 text-[13px] text-muted">UPI, cards, net banking and wallets via Razorpay</p>
                    </Choice>
                    <Choice selected={method === "cod"} onClick={() => setMethod("cod")}>
                      <Banknote className="h-6 w-6 text-brass" strokeWidth={1.5} />
                      <p className="mt-3 font-semibold">Cash on delivery</p>
                      <p className="mt-1 text-[13px] text-muted">Pay the rider in cash or UPI at your door</p>
                    </Choice>
                  </div>
                </Step>

                <Step n={3} title="A note for the kitchen">
                  <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={3} className="field resize-none" placeholder="Less spicy, no onions, ring the bell twice…" />
                  <p className="mt-1.5 text-right text-xs text-muted">{note.length}/300</p>
                </Step>
              </>
            )}
          </div>

          <aside className="card sticky top-24 overflow-hidden">
            <div className="border-b border-line px-6 py-5">
              <h2 className="text-3xl">Your order</h2>
            </div>
            <ul className="max-h-[340px] divide-y divide-line overflow-y-auto">
              {items.map((i) => (
                <li key={i._id} className="flex gap-3 px-6 py-4">
                  <Img src={i.thumbnail} alt="" className="h-16 w-16 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <Link href={`/item/${i._id}`} className="truncate text-sm font-semibold hover:text-brass">{i.name}</Link>
                      <span className="text-sm tabular-nums">{money(i.finalPrice * i.quantity)}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <QtyStepper size="sm" value={i.quantity} onChange={(q) => setQty(i._id, q)} />
                      <button onClick={() => remove(i._id)} className="text-muted hover:text-danger" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {points?.balance > 0 && (
              <div className="border-t border-line px-6 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="h-4 w-4 text-brass" /> {pointsLabel(points.balance)} available</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {points.maxRedeemable > 0
                        ? `Use ${points.maxRedeemable} to save ${money(points.maxRedeemable)}${points.maxRedeemable < points.balance ? ` (up to ${loyalty.maxRedeemPercent}% of your items)` : ""}`
                        : "Add a little more to your bag to use them"}
                    </p>
                  </div>
                  <Toggle checked={usePoints && points.maxRedeemable > 0} disabled={!points.maxRedeemable} onChange={setUsePoints} />
                </div>
              </div>
            )}
            <dl className="space-y-2.5 border-t border-line px-6 py-5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{money(bill.subtotal)}</dd></div>
              {totals.savings > 0 && <div className="flex justify-between text-ok"><dt>You save</dt><dd className="tabular-nums">−{money(totals.savings)}</dd></div>}
              <div className="flex justify-between">
                <dt className="text-muted">Delivery{delivery?.km != null && ` · ${distanceLabel(delivery)}`}</dt>
                <dd className="tabular-nums">
                  {undeliverable ? <span className="text-danger">Not available</span>
                    : delivery?.status === "no-address" && !bill.deliveryFee ? <span className="text-muted">Pick an address</span>
                    : bill.deliveryFee ? money(bill.deliveryFee) : <span className="font-semibold text-ok">Free</span>}
                </dd>
              </div>
              {bill.tax > 0 && <div className="flex justify-between"><dt className="text-muted">Taxes</dt><dd className="tabular-nums">{money(bill.tax)}</dd></div>}
              {bill.pointsRedeemed > 0 && <div className="flex justify-between text-ok"><dt>Loyalty points</dt><dd className="tabular-nums">−{money(bill.pointsRedeemed)}</dd></div>}
              <div className="flex items-baseline justify-between border-t border-line pt-4">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-3xl tabular-nums">{money(bill.totalPrice)}</dd>
              </div>
            </dl>
            <div className="px-6 pb-6">
              {quote?.error && <p className="mb-3 rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{quote.error}</p>}
              {undeliverable && (
                <div className="mb-3 rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">
                  {delivery.message}.
                  {delivery.status === "no-pin" && (
                    <button type="button" className="ml-1 font-semibold underline" onClick={() => setEditing(addresses?.find((a) => a._id === addressId) || null)}>Add the pin</button>
                  )}
                </div>
              )}
              <Button size="lg" className="w-full" loading={placing} disabled={!isCustomer || !addressId || !!quote?.error || undeliverable} onClick={placeOrder}>
                {method === "cod" ? "Place order" : <><Lock className="h-4 w-4" /> Pay {money(bill.totalPrice)}</>}
              </Button>
              {bill.pointsToEarn > 0 ? (
                <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ok">
                  <Sparkles className="h-3.5 w-3.5" /> You&apos;ll earn {pointsLabel(bill.pointsToEarn)} (worth {money(bill.pointsToEarn)}) on delivery
                </p>
              ) : (
                totals.toEarnPoints > 0 && (
                  <p className="mt-3 text-center text-xs text-muted">
                    Add {money(totals.toEarnPoints)} more for up to {loyalty.earnPercent.food}% back in points
                    {delivery?.km > rules.freeWithinKm && totals.subtotal < rules.bigOrderFrom && totals.toEarnPoints === rules.bigOrderFrom - totals.subtotal
                      ? ` and ${money(rules.bigOrderFarFee)} delivery`
                      : ""}
                    .
                  </p>
                )
              )}
              {totals.toFreeDelivery > 0 && (
                <p className="mt-2 text-center text-xs text-muted">Add {money(totals.toFreeDelivery)} more to skip the {money(rules.smallOrderFee)} small-order delivery fee.</p>
              )}
              <details className="mt-4 text-xs text-muted">
                <summary className="cursor-pointer text-center font-semibold hover:text-ink">How delivery is priced</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {deliveryRules(rules).map((r) => <li key={r}>{r}</li>)}
                </ul>
              </details>
            </div>
          </aside>
        </div>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Pin this address">
        <div className="p-6">
          {editing && (
            <AddressForm
              initial={editing}
              submitLabel="Save pin"
              onCancel={() => setEditing(null)}
              onSaved={(a) => { setAddresses((list) => (list || []).map((x) => (x._id === a._id ? a : x))); setEditing(null); }}
            />
          )}
        </div>
      </Modal>

      <Modal open={adding} onClose={() => setAdding(false)} title="New address">
        <div className="p-6">
          <AddressForm onCancel={() => setAdding(false)} onSaved={(a) => { setAddresses((list) => [a, ...(list || []).map((x) => (a.isDefault ? { ...x, isDefault: false } : x))]); setAddressId(a._id); setAdding(false); }} />
        </div>
      </Modal>
    </>
  );
}
