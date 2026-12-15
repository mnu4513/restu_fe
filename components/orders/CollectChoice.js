import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Banknote, Check, Loader2, QrCode, ReceiptText, Share2, ShieldCheck } from "lucide-react";
import { Button, Field, Modal } from "@/components/ui";
import api from "@/lib/api";
import { cx, errorMessage, money, shortId } from "@/lib/format";

const POLL_MS = 3000;
const UTR = /^\d{12}$/;

function Option({ icon: Icon, title, sub, onClick, disabled, pulse, tone }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition hover:border-ink/30 hover:bg-sunken/60 disabled:opacity-50",
        tone === "main" ? "border-brass/40 bg-brass/5" : "border-line",
        pulse && "animate-pulse"
      )}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brass/12 text-brass"><Icon className="h-6 w-6" /></span>
      <span>
        <span className="block text-base font-semibold">{title}</span>
        <span className="block text-[13px] text-muted">{sub}</span>
      </span>
    </button>
  );
}

// Razorpay's QR image is a tall poster. This shows only its QR card, at a size that scans easily.
function QrPoster({ src }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="relative mx-auto w-full max-w-[280px] overflow-hidden rounded-2xl border border-line bg-white" style={{ aspectRatio: "460 / 610" }}>
      {!loaded && <span className="absolute inset-0 flex items-center justify-center text-muted"><Loader2 className="h-6 w-6 animate-spin" /></span>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="UPI QR code" onLoad={() => setLoaded(true)} className="block max-w-none" style={{ width: "146.5%", marginLeft: "-23.26%", marginTop: "-113.04%" }} />
    </div>
  );
}

// The rider shows a Razorpay UPI QR. Razorpay tells the server when it is paid,
// so the payment is confirmed without anyone taking the rider's word for it.
function QrStep({ order, onPaid, onBack }) {
  const [upi, setUpi] = useState(null);
  const [error, setError] = useState("");
  const [paid, setPaid] = useState(false);
  const done = useRef(false);
  const paidRef = useRef(onPaid);
  paidRef.current = onPaid;

  useEffect(() => {
    let stop = false;
    let timer;
    const confirm = () => {
      if (done.current) return;
      done.current = true;
      setPaid(true);
      setTimeout(() => paidRef.current(), 900);
    };
    const poll = async () => {
      try {
        const { data } = await api.get(`/api/delivery/orders/${order._id}/upi`);
        if (stop) return;
        if (data.paid) return confirm();
        if (data.upi) setUpi(data.upi);
      } catch {
        // A missed check is fine: the next one runs shortly.
      }
      if (!stop) timer = setTimeout(poll, POLL_MS);
    };
    api
      .post(`/api/delivery/orders/${order._id}/upi`)
      .then(({ data }) => {
        if (stop) return;
        if (data.paid) return confirm();
        setUpi(data.upi);
        timer = setTimeout(poll, POLL_MS);
      })
      .catch((err) => !stop && setError(errorMessage(err)));
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [order._id]);

  const shareLink = async () => {
    const text = `Pay ${money(order.totalPrice)} for your order #${shortId(order._id)}: ${upi.linkUrl}`;
    try {
      if (navigator.share) return await navigator.share({ title: "Pay for your order", text, url: upi.linkUrl });
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(upi.linkUrl);
      toast.success("Payment link copied");
    } catch {
      toast(upi.linkUrl);
    }
  };
  const phone = String(order.user?.number ?? "").replace(/\D/g, "").slice(-10);
  const whatsapp = upi?.linkUrl && phone.length === 10
    ? `https://wa.me/91${phone}?text=${encodeURIComponent(`Pay ${money(order.totalPrice)} for your order #${shortId(order._id)}: ${upi.linkUrl}`)}`
    : null;

  if (paid) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ok/15 text-ok"><ShieldCheck className="h-8 w-8" /></span>
        <p className="font-display text-2xl">Payment received</p>
        <p className="text-sm text-muted">Razorpay confirmed {money(order.totalPrice)}. Marking the order delivered…</p>
      </div>
    );
  }
  return (
    <div className="space-y-4 p-6">
      <button onClick={onBack} className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Other ways to pay</button>
      {error ? (
        <p className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger">{error}</p>
      ) : !upi ? (
        <div className="flex h-72 items-center justify-center text-muted"><Loader2 className="h-6 w-6 animate-spin" /></div>
      ) : (
        <>
          {upi.qrImage ? <QrPoster src={upi.qrImage} /> : <p className="text-sm text-muted">The QR code isn&apos;t available right now. Send the customer the payment link instead.</p>}
          <p className="text-center text-sm">Ask the customer to scan with any UPI app and pay <b className="tabular-nums">{money(upi.amount)}</b></p>
          <p className="flex items-center justify-center gap-2 text-[13px] text-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Waiting for the payment. This updates on its own.</p>
          {upi.linkUrl && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={shareLink}><Share2 className="h-4 w-4" /> Send pay link</Button>
              {whatsapp && <Button href={whatsapp} target="_blank" rel="noreferrer" variant="outline" size="sm" className="flex-1">WhatsApp it</Button>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// The customer paid the restaurant's own UPI ID: the rider records the 12-digit reference
// from the customer's payment screen, and the restaurant checks it reached its account.
function RefStep({ order, busy, onSubmit, onBack }) {
  const [ref, setRef] = useState("");
  const ok = UTR.test(ref);
  return (
    <form
      className="space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onSubmit(ref);
      }}
    >
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" /> Other ways to pay</button>
      <Field label="UPI reference (UTR)" hint="12 digits, on the customer's payment success screen. Also called UPI Ref No. or Transaction ID">
        <input
          className="field font-mono text-lg tracking-widest"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          placeholder="123456789012"
          value={ref}
          onChange={(e) => setRef(e.target.value.replace(/\D/g, "").slice(0, 12))}
        />
      </Field>
      <p className="rounded-xl bg-warn/10 px-4 py-3 text-[13px] text-warn">The restaurant checks this reference against its account. If the money isn&apos;t there, the {money(order.totalPrice)} counts as cash you owe.</p>
      <Button type="submit" size="lg" className="w-full" disabled={!ok} loading={!!busy}><Check className="h-4 w-4" /> Mark delivered</Button>
    </form>
  );
}

// Asked when a cash-on-delivery order is marked delivered: how did the customer pay?
// onPick(via, upiRef) closes the order. Cash stays with the rider until handed over.
export default function CollectChoice({ order, onClose, onPick, busy, byAdmin = false }) {
  const [step, setStep] = useState("pick");
  useEffect(() => setStep("pick"), [order?._id]);

  const title = !order ? "" : step === "qr" ? `Collect ${money(order.totalPrice)} by UPI` : step === "ref" ? "Paid to the restaurant’s UPI ID" : `How did they pay ${money(order.totalPrice)}?`;
  return (
    <Modal open={!!order} onClose={onClose} title={title} size="sm">
      {order && step === "qr" && <QrStep order={order} onBack={() => setStep("pick")} onPaid={() => onPick("upi")} />}
      {order && step === "ref" && <RefStep order={order} busy={busy} onBack={() => setStep("pick")} onSubmit={(ref) => onPick("upi", ref)} />}
      {order && step === "pick" && (
        <div className="space-y-3 p-6">
          <p className="text-[13px] text-muted">Order #{shortId(order._id)} · {order.user?.name || "Customer"}</p>
          {byAdmin ? (
            <>
              <Option icon={Banknote} title="Cash" disabled={!!busy} pulse={busy === "cash"} onClick={() => onPick("cash")} sub={order.deliveryPerson ? `${order.deliveryPerson.name} hands it over to the restaurant` : "Received at the restaurant"} />
              <Option icon={ShieldCheck} title="UPI, checked" disabled={!!busy} pulse={busy === "upi"} onClick={() => onPick("upi")} sub="You've seen it in the restaurant's account" />
            </>
          ) : (
            <>
              <Option tone="main" icon={QrCode} title="UPI: show QR code" disabled={!!busy} onClick={() => setStep("qr")} sub="Customer scans and pays. Confirmed automatically" />
              <Option icon={Banknote} title="Cash" disabled={!!busy} pulse={busy === "cash"} onClick={() => onPick("cash")} sub="You hand this cash over to the restaurant" />
              <Option icon={ReceiptText} title="Paid to the restaurant's UPI ID" disabled={!!busy} onClick={() => setStep("ref")} sub="Enter the UPI reference. The restaurant checks it" />
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
