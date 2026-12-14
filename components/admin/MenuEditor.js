import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button, Drawer, Field, Toggle } from "@/components/ui";
import ImageField from "./ImageField";
import { useMeta } from "@/context/MetaContext";
import api from "@/lib/api";
import { cx, errorMessage, money } from "@/lib/format";

const BLANK = {
  name: "", description: "", thumbnail: "", images: [], price: "", discount: 0, category: "food", subCategory: "main",
  isAvailable: true, isVeg: true, isFeatured: false, unit: "", prepTime: 20,
};

export default function MenuEditor({ item, onClose, onSaved }) {
  const meta = useMeta();
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const open = item !== null;

  useEffect(() => {
    if (item) setForm({ ...BLANK, ...item, images: [...(item.images || [])] });
  }, [item]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const subs = Object.entries(meta.categories?.[form.category]?.subCategories || {});
  const final = Math.round((Number(form.price) || 0) * (100 - (Number(form.discount) || 0))) / 100;
  const isFood = form.category === "food";

  const setCategory = (category) => {
    const first = Object.keys(meta.categories?.[category]?.subCategories || {})[0];
    setForm((f) => ({ ...f, category, subCategory: first }));
  };
  const setImage = (i, url) =>
    setForm((f) => {
      const images = [...f.images];
      images[i] = url;
      return { ...f, images: images.filter(Boolean) };
    });

  const save = async (e) => {
    e.preventDefault();
    if (!form.thumbnail) return toast.error("Please add a main image");
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      discount: Number(form.discount) || 0,
      prepTime: isFood ? Number(form.prepTime) || 0 : 0,
      unit: isFood ? "" : form.unit,
      isVeg: isFood ? form.isVeg : true,
    };
    try {
      const { data } = form._id ? await api.put(`/api/menu/${form._id}`, payload) : await api.post("/api/menu", payload);
      toast.success(form._id ? "Changes saved" : "Item added to the menu");
      onSaved(data.item, !form._id);
    } catch (err) {
      toast.error(errorMessage(err, "Couldn't save"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      width="max-w-2xl"
      title={form._id ? "Edit item" : "New item"}
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">Sells at <b className="text-ink">{money(final)}</b></p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" form="menu-editor" loading={saving}>{form._id ? "Save changes" : "Add item"}</Button>
          </div>
        </div>
      }
    >
      <form id="menu-editor" onSubmit={save} className="space-y-7 p-6">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-sunken p-1">
          {["food", "store"].map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} className={cx("rounded-lg py-2.5 text-sm font-semibold transition", form.category === c ? "bg-surface shadow-soft" : "text-muted")}>
              {meta.categories?.[c]?.label || c}
            </button>
          ))}
        </div>

        <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
          <div>
            <span className="label">Main image</span>
            <ImageField large value={form.thumbnail} onChange={(url) => set("thumbnail", url)} label="Main image" />
          </div>
          <div className="space-y-4">
            <Field label="Name"><input className="field" value={form.name} onChange={(e) => set("name", e.target.value)} required minLength={2} maxLength={100} /></Field>
            <Field label="Section">
              <select className="field" value={form.subCategory} onChange={(e) => set("subCategory", e.target.value)}>
                {subs.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
          </div>
        </div>

        <Field label="Description" hint={`${form.description.length}/1000`}>
          <textarea className="field min-h-[110px] resize-y" value={form.description} onChange={(e) => set("description", e.target.value)} required minLength={5} maxLength={1000} />
        </Field>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Price (₹)"><input className="field" type="number" min="1" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} required /></Field>
          <Field label="Discount (%)"><input className="field" type="number" min="0" max="90" value={form.discount} onChange={(e) => set("discount", e.target.value)} /></Field>
          {isFood ? (
            <Field label="Prep time (min)"><input className="field" type="number" min="0" max="240" value={form.prepTime} onChange={(e) => set("prepTime", e.target.value)} /></Field>
          ) : (
            <Field label="Pack size"><input className="field" placeholder="1 kg, 500 ml…" value={form.unit} onChange={(e) => set("unit", e.target.value)} maxLength={40} /></Field>
          )}
        </div>

        <div className="flex flex-wrap gap-x-8 gap-y-4 rounded-xl border border-line p-4">
          <Toggle checked={form.isAvailable} onChange={(v) => set("isAvailable", v)} label="In stock" />
          <Toggle checked={form.isFeatured} onChange={(v) => set("isFeatured", v)} label={isFood ? "Signature dish" : "Staff pick"} />
          {isFood && <Toggle checked={form.isVeg} onChange={(v) => set("isVeg", v)} label="Vegetarian" />}
        </div>

        <div>
          <span className="label">Gallery (up to 5 more photos)</span>
          <div className="grid grid-cols-5 gap-3">
            {[0, 1, 2, 3, 4].map((i) =>
              i <= form.images.length ? <ImageField key={i + (form.images[i] || "")} value={form.images[i]} onChange={(url) => setImage(i, url)} label={`Photo ${i + 2}`} /> : <div key={i} />
            )}
          </div>
        </div>
      </form>
    </Drawer>
  );
}
