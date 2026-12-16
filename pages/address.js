import { useState } from "react";
import Head from "next/head";
import toast from "react-hot-toast";
import { MapPin, Plus, Pencil, Trash2, Star, Truck, AlertTriangle } from "lucide-react";
import RequireRole from "@/components/layout/RequireRole";
import { Button, Empty, Modal, Skeleton, Badge } from "@/components/ui";
import AddressForm from "@/components/shop/AddressForm";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { addressText, cx, errorMessage } from "@/lib/format";
import { APP_NAME } from "@/lib/config";
import { useMeta } from "@/context/MetaContext";
import { distanceLabel } from "@/lib/delivery";

function Addresses() {
  const { data, loading, reload } = useFetch("/api/addresses", { initial: [] });
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const { maxKm } = useMeta().pricing.delivery;

  const makeDefault = async (a) => {
    try {
      await api.put(`/api/addresses/${a._id}/default`);
      toast.success(`${a.label} is now your default`);
      reload({ quiet: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/api/addresses/${removing._id}`);
      toast.success("Address removed");
      setRemoving(null);
      reload({ quiet: true });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x max-w-4xl py-12">
      <Head><title>{`Addresses · ${APP_NAME}`}</title></Head>
      <div className="mb-10 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">Your account</p>
          <h1 className="text-5xl sm:text-6xl">Addresses</h1>
        </div>
        {data?.length > 0 && <Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add address</Button>}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>
      ) : !data?.length ? (
        <Empty icon={MapPin} title="No saved addresses" action={<Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add your first address</Button>}>
          Save your home or office for faster checkout.
        </Empty>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.map((a) => (
            <div key={a._id} className="card flex flex-col p-6">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-display text-2xl"><MapPin className="h-5 w-5 text-brass" /> {a.label}</p>
                {a.isDefault && <Badge tone="brass">Default</Badge>}
              </div>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{addressText(a)}</p>
              {!a.location?.lat ? (
                <button type="button" onClick={() => setEditing(a)} className="mt-3 flex items-center gap-1.5 text-left text-[12px] font-semibold text-warn">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> Add a map pin so we can price delivery here
                </button>
              ) : a.distance?.km != null && (
                <p className={cx("mt-3 flex items-center gap-1.5 text-[12px] font-semibold", a.distance.km > maxKm ? "text-danger" : "text-muted")}>
                  <Truck className="h-3.5 w-3.5" /> {distanceLabel(a.distance)} from the store{a.distance.km > maxKm && ` · we deliver up to ${maxKm} km`}
                </p>
              )}
              <div className="mt-5 flex flex-wrap gap-1 border-t border-line pt-4">
                <Button size="sm" variant="ghost" onClick={() => setEditing(a)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => makeDefault(a)}><Star className="h-3.5 w-3.5" /> Make default</Button>}
                <Button size="sm" variant="danger-ghost" className="ml-auto" onClick={() => setRemoving(a)}><Trash2 className="h-3.5 w-3.5" /> Remove</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing?._id ? "Edit address" : "New address"}>
        <div className="p-6">
          {editing && <AddressForm initial={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); reload({ quiet: true }); }} />}
        </div>
      </Modal>
      <Modal open={!!removing} onClose={() => setRemoving(null)} title="Remove this address?" size="sm">
        <div className="space-y-6 p-6">
          <p className="text-sm text-muted">{removing && addressText(removing)}</p>
          <div className="flex gap-3">
            <Button variant="danger" loading={busy} onClick={remove} className="flex-1">Remove</Button>
            <Button variant="outline" onClick={() => setRemoving(null)} className="flex-1">Keep</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function AddressPage() {
  return (
    <RequireRole>
      <Addresses />
    </RequireRole>
  );
}
