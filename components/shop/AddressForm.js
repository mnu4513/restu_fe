import { useState } from "react";
import toast from "react-hot-toast";
import { Crosshair, Home, Briefcase, MapPin } from "lucide-react";
import { Button, Field } from "@/components/ui";
import api from "@/lib/api";
import { cx, errorMessage } from "@/lib/format";

const EMPTY = { label: "Home", addressLine: "", landmark: "", city: "", state: "", pincode: "", isDefault: false };
const LABELS = [
  ["Home", Home],
  ["Work", Briefcase],
  ["Other", MapPin],
];

export default function AddressForm({ initial, onSaved, onCancel, submitLabel = "Save address" }) {
  const [form, setForm] = useState({ ...EMPTY, ...(initial || {}) });
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const locate = () => {
    if (!navigator.geolocation) return toast.error("Location isn't available in this browser");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, location: { lat: pos.coords.latitude, lng: pos.coords.longitude } }));
        setLocating(false);
        toast.success("Location pinned. Your rider will see it on the map");
      },
      () => {
        setLocating(false);
        toast.error("We couldn't get your location");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={locate} className="inline-flex items-center gap-2 text-[13px] font-semibold text-brass hover:underline">
          <Crosshair className={cx("h-4 w-4", locating && "animate-spin")} />
          {form.location?.lat ? "Location pinned ✓" : "Pin my current location"}
        </button>
        <label className="inline-flex items-center gap-2 text-[13px] text-muted">
          <input type="checkbox" checked={!!form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} className="h-4 w-4 accent-[rgb(var(--brass))]" />
          Make this my default
        </label>
      </div>
      <div className="flex gap-3 pt-2">
        <Button type="submit" loading={saving} className="flex-1">{submitLabel}</Button>
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
