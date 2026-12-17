import { useCallback, useMemo, useState, useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Plus, Search, Pencil, Trash2, UtensilsCrossed, ExternalLink, ScanBarcode, Printer, Barcode } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import MenuEditor from "@/components/admin/MenuEditor";
import BarcodeScanner from "@/components/admin/BarcodeScanner";
import { Button, Empty, Img, Modal, Skeleton, Toggle, VegMark } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { useMeta, subCategoryLabel } from "@/context/MetaContext";
import { cx, errorMessage, finalPrice, money } from "@/lib/format";
import { APP_NAME } from "@/lib/config";
import { normalizeBarcode } from "@/lib/barcode";

export default function AdminMenu() {
  const router = useRouter();
  const meta = useMeta();
  const { data, setData, loading } = useFetch("/api/menu?sort=newest", { initial: [] });
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (router.query.available === "0") setStock("out");
  }, [router.query.available]);

  const items = useMemo(() => {
    const term = q.trim().toLowerCase();
    const code = /^\d{4,}$/.test(term) ? normalizeBarcode(term) : "";
    return (data || []).filter(
      (i) =>
        (category === "all" || i.category === category) &&
        (stock === "all" || (stock === "out" ? !i.isAvailable : i.isAvailable)) &&
        (!term || i.name.toLowerCase().includes(term) || (code && i.barcode?.includes(code)) || i.barcode?.includes(term))
    );
  }, [data, category, stock, q]);

  const replace = (item) => setData((list) => list.map((x) => (x._id === item._id ? item : x)));

  const quickToggle = async (item, field) => {
    const next = { ...item, [field]: !item[field] };
    replace(next);
    try {
      const { data: res } = await api.put(`/api/menu/${item._id}`, { [field]: next[field] });
      replace(res.item);
      if (field === "isAvailable") toast.success(`${item.name} is ${res.item.isAvailable ? "back in stock" : "now sold out"}`);
    } catch (err) {
      replace(item);
      toast.error(errorMessage(err));
    }
  };

  // A scanned code opens its item, or starts a new one (pre-filled when the product
  // is in the Open Food Facts databases).
  const closeScanner = useCallback(() => setScanning(false), []);
  const onScan = async (code) => {
    setScanning(false);
    const known = (data || []).find((i) => i.barcode === code);
    if (known) {
      toast.success(known.name);
      return setEditing(known);
    }
    const t = toast.loading(`Looking up ${code}…`);
    try {
      const { data: res } = await api.get(`/api/admin/barcode/${encodeURIComponent(code)}`);
      if (res.item) {
        toast.success(res.item.name, { id: t });
        setEditing(res.item);
      } else if (res.product) {
        const p = res.product;
        toast.success("New product. Check the details and set your price", { id: t, duration: 5000 });
        setEditing({ category: "store", subCategory: p.subCategory, name: p.name, description: p.description, unit: p.unit, thumbnail: p.thumbnail, barcode: res.code });
      } else {
        toast(res.storeCode ? "No item has this store code yet" : "New barcode. Fill in the item's details", { id: t, icon: "📦", duration: 5000 });
        setEditing({ category: "store", subCategory: "grocery", barcode: res.code });
      }
    } catch (err) {
      toast.error(errorMessage(err), { id: t });
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/api/menu/${deleting._id}`);
      setData((list) => list.filter((x) => x._id !== deleting._id));
      toast.success("Item deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const counts = { all: data?.length || 0, food: data?.filter((i) => i.category === "food").length || 0, store: data?.filter((i) => i.category === "store").length || 0 };
  const seg = (value, label, cur, set) => (
    <button key={value} onClick={() => set(value)} className={cx("rounded-lg px-3.5 py-2 text-[13px] font-semibold transition", cur === value ? "bg-surface shadow-soft" : "text-muted hover:text-ink")}>
      {label}
    </button>
  );

  return (
    <>
      <Head><title>{`Menu · ${APP_NAME} Admin`}</title></Head>
      <AdminHeader eyebrow="Catalogue" title="Menu & Pantry" actions={
          <>
            <Button variant="brass" onClick={() => setScanning(true)}><ScanBarcode className="h-4 w-4" /> Scan</Button>
            <Button variant="outline" href="/admin/labels"><Printer className="h-4 w-4" /> Labels</Button>
            <Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> New item</Button>
          </>
        }>
        Changes go live on the storefront immediately.
      </AdminHeader>

      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="flex gap-1 rounded-xl bg-sunken p-1">
          {seg("all", `All ${counts.all}`, category, setCategory)}
          {seg("food", `Kitchen ${counts.food}`, category, setCategory)}
          {seg("store", `Pantry ${counts.store}`, category, setCategory)}
        </div>
        <div className="flex gap-1 rounded-xl bg-sunken p-1">
          {seg("all", "Any stock", stock, setStock)}
          {seg("in", "In stock", stock, setStock)}
          {seg("out", "Sold out", stock, setStock)}
        </div>
        <div className="relative lg:ml-auto lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or barcode" className="field h-11 pl-10 text-sm" />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      ) : items.length === 0 ? (
        <Empty icon={UtensilsCrossed} title="No items here" action={<Button onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add an item</Button>}>
          {q ? "Nothing matches your search." : "Add your first dish or pantry product."}
        </Empty>
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1fr_140px_120px_110px_110px_96px] gap-4 border-b border-line bg-sunken/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted lg:grid">
            <span>Item</span><span>Section</span><span>Price</span><span>In stock</span><span>Featured</span><span />
          </div>
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i._id} className={cx("grid grid-cols-[1fr_auto] items-center gap-4 px-5 py-3.5 lg:grid-cols-[1fr_140px_120px_110px_110px_96px]", !i.isAvailable && "bg-sunken/40")}>
                <div className="flex min-w-0 items-center gap-4">
                  <Img src={i.thumbnail} alt="" className={cx("h-14 w-14 shrink-0 rounded-xl", !i.isAvailable && "grayscale")} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 truncate text-sm font-semibold">
                      {i.category === "food" && <VegMark veg={i.isVeg !== false} />} <span className="truncate">{i.name}</span>
                    </p>
                    <p className="truncate text-xs text-muted">
                      {i.category === "food" ? "Kitchen" : `Pantry${i.unit ? ` · ${i.unit}` : ""}`}<span className="lg:hidden"> · {money(finalPrice(i))}</span>
                      {i.barcode && <span className="ml-1.5 inline-flex items-center gap-1 align-middle" title={`Barcode ${i.barcode}`}><Barcode className="h-3 w-3" /><span className="hidden tabular-nums sm:inline">{i.barcode}</span></span>}
                    </p>
                  </div>
                </div>
                <span className="hidden text-[13px] text-muted lg:block">{subCategoryLabel(meta, i.category, i.subCategory)}</span>
                <span className="hidden text-sm tabular-nums lg:block">
                  {money(finalPrice(i))}
                  {i.discount > 0 && <span className="ml-1.5 text-xs text-wine">−{i.discount}%</span>}
                </span>
                <span className="hidden lg:block"><Toggle checked={i.isAvailable} onChange={() => quickToggle(i, "isAvailable")} /></span>
                <span className="hidden lg:block"><Toggle checked={!!i.isFeatured} onChange={() => quickToggle(i, "isFeatured")} /></span>
                <span className="flex justify-end gap-0.5">
                  <Link href={`/item/${i._id}`} target="_blank" className="rounded-full p-2 text-muted hover:bg-sunken hover:text-ink" aria-label="View on site"><ExternalLink className="h-4 w-4" /></Link>
                  <button onClick={() => setEditing(i)} className="rounded-full p-2 text-muted hover:bg-sunken hover:text-ink" aria-label={`Edit ${i.name}`}><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => setDeleting(i)} className="rounded-full p-2 text-muted hover:bg-danger/10 hover:text-danger" aria-label={`Delete ${i.name}`}><Trash2 className="h-4 w-4" /></button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <MenuEditor
        item={editing}
        onClose={() => setEditing(null)}
        onSaved={(item, isNew) => {
          setData((list) => (isNew ? [item, ...list] : list.map((x) => (x._id === item._id ? item : x))));
          setEditing(null);
        }}
      />
      <BarcodeScanner open={scanning} onClose={closeScanner} onScan={onScan} />
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete this item?" size="sm">
        <div className="space-y-6 p-6">
          <p className="text-sm text-muted"><b className="text-ink">{deleting?.name}</b> will be removed from the storefront. Past orders keep their record of it. If you only want to hide it for now, mark it sold out instead.</p>
          <div className="flex gap-3">
            <Button variant="danger" className="flex-1" loading={busy} onClick={remove}>Delete</Button>
            <Button variant="outline" className="flex-1" onClick={() => { quickToggle(deleting, "isAvailable"); setDeleting(null); }} disabled={!deleting?.isAvailable}>Mark sold out</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

AdminMenu.layout = "admin";
