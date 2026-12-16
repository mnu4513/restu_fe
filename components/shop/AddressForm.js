import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import toast from "react-hot-toast";
import { Crosshair, Home, Briefcase, MapPin, Search, X } from "lucide-react";
import { Button, Field } from "@/components/ui";
import api from "@/lib/api";
import { cx, errorMessage } from "@/lib/format";
import { bestPosition, reverseGeocode, searchAddress } from "@/lib/geo";

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-xl border border-line bg-surface sm:h-72" />,
});

const EMPTY = { label: "Home", addressLine: "", landmark: "", city: "", state: "", pincode: "", isDefault: false };
const LABELS = [
  ["Home", Home],
  ["Work", Briefcase],
  ["Other", MapPin],
];
const FILL = ["city", "state", "pincode"];

export default function AddressForm({ initial, onSaved, onCancel, submitLabel = "Save address" }) {
  const [form, setForm] = useState({ ...EMPTY, ...(initial || {}) });
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [finding, setFinding] = useState(false);
  const [fix, setFix] = useState(null); // device position with accuracy, for the circle
  const [zoom, setZoom] = useState(17);
  const [place, setPlace] = useState(null); // what the map says is under the pin
  const gps = useRef(null); // AbortController of a running position watch
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const pin = form.location?.lat != null ? form.location : null;

  useEffect(() => () => gps.current?.abort(), []);

  // Look up what is under the pin once the map settles, and fill fields the customer left empty.
  useEffect(() => {
    if (!pin) return setPlace(null);
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const found = await reverseGeocode(pin, ctl.signal);
        setPlace(found);
        setForm((f) => {
          const next = { ...f };
          for (const k of FILL) if (!String(f[k] || "").trim() && found[k]) next[k] = found[k];
          if (!f.addressLine.trim() && found.line) next.addressLine = found.line;
          return next;
        });
      } catch {
        // Lookup is a convenience; the pin itself is what the rider uses.
      }
    }, 800);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [pin?.lat, pin?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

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
          setForm((f) => ({ ...f, location: { lat: p.lat, lng: p.lng } }));
        },
      });
      if (ctl.signal.aborted) return; // the customer took over by dragging the map
      if (best.accuracy > 100) toast(`Your device places you within about ${best.accuracy} m. Drag the map so the pin sits on your building.`, { icon: "📍", duration: 6000 });
      else toast.success("Location found. Check the pin is on your building");
    } catch (err) {
      if (ctl.signal.aborted) return;
      if (err.code === 1) toast.error("Location access is blocked. Allow it in your browser settings, or use “Find on map”.");
      else if (err.code === 0) toast.error("Location isn't available in this browser. Use “Find on map” instead.");
      else toast.error("We couldn't get your location. Try “Find on map” instead.");
    } finally {
      if (gps.current === ctl) {
        gps.current = null;
        setLocating(false);
      }
    }
  };

  const findOnMap = async () => {
    if (!form.addressLine.trim() && !form.city.trim() && !form.pincode) return toast.error("Type your address or pincode first");
    setFinding(true);
    try {
      const hit = await searchAddress(form);
      if (!hit) return toast.error("We couldn't find that address. Try “Use my location”, or check the pincode.");
      gps.current?.abort();
      setFix(null);
      setZoom(hit.zoom);
      setForm((f) => ({ ...f, location: { lat: hit.lat, lng: hit.lng } }));
      if (!hit.precise) toast("Showing your area. Drag the map so the pin sits on your building.", { icon: "📍", duration: 5000 });
    } catch {
      toast.error("The map search isn't answering right now. Try again in a moment.");
    } finally {
      setFinding(false);
    }
  };

  // The customer dragged the map: their placement wins over any GPS fix still arriving.
  const moved = (p) => {
    gps.current?.abort();
    gps.current = null;
    setLocating(false);
    setForm((f) => ({ ...f, location: p }));
  };

  const clearPin = () => {
    gps.current?.abort();
    setFix(null);
    setForm((f) => ({ ...f, location: null })); // null tells the API to drop a saved pin
  };

  const mismatch = place && FILL.some((k) => place[k] && String(form[k]).trim().toLowerCase() !== place[k].toLowerCase());
  const usePlace = () => setForm((f) => ({ ...f, ...Object.fromEntries(FILL.filter((k) => place[k]).map((k) => [k, place[k]])) }));

  const submit = async (e) => {
    e.preventDefault();
    if (!pin) return toast.error("Pin your location on the map: we use it to work out the delivery distance");
    setSaving(true);
    try {
      const { data } = form._id ? await api.put(`/api/addresses/${form._id}`, form) : await api.post("/api/addresses", form);
      toast.success(form._id ? "Address updated" : "Address saved");
      onSaved?.(data);
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't save the address"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex gap-2">
        {LABELS.map(([label, Icon]) => (
          <button
            key={label}
            type="button"
            onClick={() => setForm((f) => ({ ...f, label }))}
            className={cx("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-semibold transition", form.label === label ? "border-ink bg-ink text-bg" : "border-line text-muted hover:text-ink")}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>
      <Field label="House / flat, building, street">
        <input className="field" value={form.addressLine} onChange={set("addressLine")} placeholder="Flat 12, Lotus Residency, 4th Cross, MG Road" required minLength={10} />
      </Field>
      <Field label="Landmark (optional)">
        <input className="field" value={form.landmark} onChange={set("landmark")} placeholder="Opposite the city library" />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="City">
          <input className="field" value={form.city} onChange={set("city")} required />
        </Field>
        <Field label="State">
          <input className="field" value={form.state} onChange={set("state")} required />
        </Field>
        <Field label="Pincode" className="col-span-2 sm:col-span-1">
          <input className="field" value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} inputMode="numeric" required pattern="[1-9][0-9]{5}" title="6-digit pincode" />
        </Field>
      </div>
      <div className="space-y-3 rounded-xl border border-line p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold">Pin your door <span className="font-normal text-muted">(required)</span></p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={locate} disabled={locating}>
              <Crosshair className={cx("h-4 w-4", locating && "animate-spin")} /> {locating ? "Locating…" : "Use my location"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={findOnMap} loading={finding}>
              {!finding && <Search className="h-4 w-4" />} Find on map
            </Button>
          </div>
        </div>
        {pin ? (
          <>
            <LocationPicker value={pin} zoom={zoom} fix={fix} onMove={moved} />
            <div className="flex items-start justify-between gap-3 text-[12px] text-muted">
              <p className="leading-relaxed">
                {locating && fix ? `Improving accuracy (±${fix.accuracy} m)… ` : "Drag the map to move the pin. "}
                {place?.label && <span>Pin is at: {place.label}</span>}
              </p>
              <button type="button" onClick={clearPin} className="inline-flex shrink-0 items-center gap-1 font-semibold hover:text-ink" aria-label="Remove pin">
                <X className="h-3.5 w-3.5" /> Remove
              </button>
            </div>
            {mismatch && (
              <button type="button" onClick={usePlace} className="text-[12px] font-semibold text-brass hover:underline">
                Use the pin&apos;s city, state and pincode ({[place.city, place.state, place.pincode].filter(Boolean).join(", ")})
              </button>
            )}
          </>
        ) : (
          <p className="text-[12px] text-muted">We use the pin to work out the delivery distance and to guide the rider to your gate. Use your location, or type your address above and find it on the map.</p>
        )}
      </div>
      <label className="inline-flex items-center gap-2 text-[13px] text-muted">
        <input type="checkbox" checked={!!form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} className="h-4 w-4 accent-[rgb(var(--brass))]" />
        Make this my default
      </label>
      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={saving} className="flex-1">{submitLabel}</Button>
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
