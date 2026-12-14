import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { Search, X, SearchX } from "lucide-react";
import { ProductGrid } from "./ProductCard";
import { Img, Toggle, Empty, Button } from "@/components/ui";
import { useMeta } from "@/context/MetaContext";
import useFetch from "@/lib/useFetch";
import { cx, finalPrice } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

const SORTS = [
  { value: "featured", label: "Recommended" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export default function CatalogPage({ category, eyebrow, title, intro, image }) {
  const router = useRouter();
  const meta = useMeta();
  const { data, loading, error, reload } = useFetch(`/api/menu?category=${category}`, { initial: [] });
  const [q, setQ] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [sort, setSort] = useState("featured");
  const sub = typeof router.query.c === "string" ? router.query.c : "all";
  const isFood = category === "food";

  useEffect(() => {
    if (typeof router.query.q === "string") setQ(router.query.q);
  }, [router.query.q]);

  const setSub = (c) => router.replace({ pathname: router.pathname, query: c === "all" ? {} : { c } }, undefined, { shallow: true, scroll: false });

  const labels = useMemo(() => meta.categories?.[category]?.subCategories || {}, [meta, category]);
  const present = useMemo(() => {
    const order = Object.keys(labels);
    const found = new Set((data || []).map((i) => i.subCategory));
    return order.filter((k) => found.has(k)).concat([...found].filter((k) => !order.includes(k)));
  }, [data, labels]);

  const items = useMemo(() => {
    let list = [...(data || [])];
    if (sub !== "all") list = list.filter((i) => i.subCategory === sub);
    if (vegOnly) list = list.filter((i) => i.isVeg !== false);
    const term = q.trim().toLowerCase();
    if (term) list = list.filter((i) => `${i.name} ${i.description}`.toLowerCase().includes(term));
    const avail = (a, b) => Number(b.isAvailable) - Number(a.isAvailable);
    const sorters = {
      featured: (a, b) => avail(a, b) || Number(b.isFeatured) - Number(a.isFeatured),
      price_asc: (a, b) => avail(a, b) || finalPrice(a) - finalPrice(b),
      price_desc: (a, b) => avail(a, b) || finalPrice(b) - finalPrice(a),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return list.sort(sorters[sort]);
  }, [data, sub, vegOnly, q, sort]);

  const chip = (value, label) => (
    <button
      key={value}
      onClick={() => setSub(value)}
      className={cx(
        "whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-semibold transition",
        sub === value ? "border-ink bg-ink text-bg" : "border-line bg-surface text-muted hover:border-ink/30 hover:text-ink"
      )}
    >
      {label}
    </button>
  );

  return (
    <>
      <Head>
        <title>{`${title} · ${APP_NAME}`}</title>
      </Head>

      <section className="relative overflow-hidden border-b border-line">
        <div className="container-x grid items-center gap-10 py-14 md:grid-cols-[1.1fr_1fr] md:py-20">
          <div className="animate-fade-up">
            <p className="eyebrow mb-4">{eyebrow}</p>
            <h1 className="text-5xl leading-[0.95] sm:text-7xl">{title}</h1>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-muted">{intro}</p>
          </div>
          <Img src={image} alt="" eager className="hidden aspect-[16/11] rounded-[28px] md:block" />
        </div>
      </section>

      <div className="sticky top-[72px] z-30 border-b border-line bg-bg/90 backdrop-blur-xl">
        <div className="container-x flex flex-col gap-3 py-3 lg:flex-row lg:items-center">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-1 lg:px-0">
            {chip("all", "All")}
            {present.map((k) => chip(k, labels[k] || k))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative basis-full sm:basis-auto sm:flex-1 lg:w-64 lg:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={isFood ? "Search dishes" : "Search the pantry"} className="field h-10 !rounded-full !py-0 pl-10 pr-9 text-sm" />
              {q && (
                <button onClick={() => setQ("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {isFood && <Toggle checked={vegOnly} onChange={setVegOnly} label={<span className="text-[13px] font-semibold">Veg only</span>} />}
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="field ml-auto h-10 w-auto !rounded-full !py-0 pr-8 text-[13px] font-semibold" aria-label="Sort">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <section className="container-x py-12">
        {error ? (
          <Empty icon={SearchX} title="We couldn't load this page" action={<Button onClick={() => reload()}>Try again</Button>}>
            Please check your connection and try again.
          </Empty>
        ) : !loading && items.length === 0 ? (
          <Empty
            icon={SearchX}
            title="Nothing matches that"
            action={<Button variant="outline" onClick={() => { setQ(""); setVegOnly(false); setSub("all"); }}>Clear filters</Button>}
          >
            Try a different search or category.
          </Empty>
        ) : (
          <>
            {!loading && <p className="mb-8 text-sm text-muted">{items.length} {items.length === 1 ? "item" : "items"}</p>}
            <ProductGrid items={items} loading={loading} />
          </>
        )}
      </section>
    </>
  );
}
