import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { AlertTriangle, Crosshair, MapPin, Truck } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import { Button, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { bestPosition } from "@/lib/geo";
import { cx, errorMessage } from "@/lib/format";
import { deliveryRules } from "@/lib/delivery";
import { APP_NAME } from "@/lib/config";

const LocationPicker = dynamic(() => import("@/components/shop/LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-xl border border-line bg-surface sm:h-72" />,
});

const INDIA = { lat: 22.5, lng: 79 };
const same = (a, b) => a && b && Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;

function StoreLocation({ saved, onSaved }) {
  const [pin, setPin] = useState(saved || INDIA);
  const [zoom, setZoom] = useState(saved ? 17 : 5);
  const [fix, setFix] = useState(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const gps = useRef(null);
  useEffect(() => () => gps.current?.abort(), []);

  const locate = async () => {
    gps.current?.abort();
    const ctl = new AbortController();
    gps.current = ctl;
    setLocating(true);
    try {
      const best = await bestPosition({
        signal: ctl.signal,
        onUpdate: (p) => {
          setFix(p);
          setZoom(p.accuracy > 500 ? 15 : 18);
          setPin({ lat: p.lat, lng: p.lng });
        },
      });
      if (!ctl.signal.aborted && best.accuracy > 100) toast(`Your device places you within about ${best.accuracy} m. Drag the map so the pin sits on the store.`, { icon: "📍" });
    } catch (err) {
      if (!ctl.signal.aborted) toast.error(err.code === 1 ? "Location access is blocked. Allow it, or drag the map to the store." : "We couldn't get your location. Drag the map to the store instead.");
    } finally {
      if (gps.current === ctl) {
        gps.current = null;
        setLocating(false);
      }
    }
  };

  const moved = (p) => {
    gps.current?.abort();
    gps.current = null;
    setLocating(false);
    setPin(p);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.put("/api/admin/settings", { storeLocation: pin });
      toast.success("Store location saved. Delivery distances are measured from here now");
      onSaved(data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const unsaved = !same(pin, saved);
  return (
    <section className="card space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl"><MapPin className="h-5 w-5 text-brass" /> Store location</h2>
          <p className="mt-1 text-sm text-muted">Delivery distance is measured by road from this pin to each customer&apos;s pin.</p>
        </div>
        <Button size="sm" variant="outline" onClick={locate} disabled={locating}>
          <Crosshair className={cx("h-4 w-4", locating && "animate-spin")} /> {locating ? "Locating…" : "Use my location"}
        </Button>
      </div>
      {!saved && (
        <p className="flex items-start gap-2 rounded-xl bg-warn/10 px-4 py-3 text-[13px] text-warn">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Not set yet, so every order is priced as if it were close by. Stand in the store and tap &ldquo;Use my location&rdquo;, or drag the map.
        </p>
      )}
      <LocationPicker value={pin} zoom={zoom} fix={fix} onMove={moved} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs tabular-nums text-muted">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>
        <Button onClick={save} loading={saving} disabled={!unsaved}>{saved ? "Move the store here" : "Save store location"}</Button>
      </div>
    </section>
  );
}

export default function AdminSettings() {
  const { data, setData, loading } = useFetch("/api/admin/settings");
  return (
    <>
      <Head><title>{`Settings · ${APP_NAME}`}</title></Head>
      <AdminHeader eyebrow="Delivery" title="Settings" />
      {loading || !data ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <StoreLocation saved={data.storeLocation} onSaved={setData} />
          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-2xl"><Truck className="h-5 w-5 text-brass" /> Delivery fees</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm">
              {deliveryRules(data.delivery).map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="mt-4 text-xs text-muted">
              Set on the server: DELIVERY_FREE_KM, DELIVERY_MAX_KM, DELIVERY_PER_EXTRA_KM, SMALL_ORDER_BELOW, SMALL_ORDER_FEE, BIG_ORDER_FROM, BIG_ORDER_FAR_FEE.
            </p>
          </section>
        </div>
      )}
    </>
  );
}

AdminSettings.layout = "admin";
