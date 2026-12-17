import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { Printer, Search, Barcode, Minus, Plus, Info } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import Ean13 from "@/components/admin/Ean13";
import { Button, Empty, Img, Skeleton, Toggle } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import { cx, finalPrice, money } from "@/lib/format";
import { APP_NAME } from "@/lib/config";
import { isEan13, isStoreCode } from "@/lib/barcode";

// Label sheets for A4 paper. Sizes match common sticker sheets; on plain paper, print
// with cut lines and cut along them. All sizes in mm.
const SHEETS = {
  shelf: { label: "21 per sheet", detail: "63.5 × 38.1 mm, e.g. Avery L7160", cols: 3, rows: 7, w: 63.5, h: 38.1, top: 15.15, side: 7.25, gap: 2.5, barW: 38, barH: 36, nameLines: 2 },
  small: { label: "40 per sheet", detail: "45.7 × 25.4 mm, e.g. Avery L7654", cols: 4, rows: 10, w: 45.7, h: 25.4, top: 21.5, side: 9.7, gap: 2.6, barW: 31, barH: 26, nameLines: 1 },
};

function Label({ item, sheet, showPrice, cutLines }) {
  return (
    <div
      style={{ width: `${sheet.w}mm`, height: `${sheet.h}mm`, padding: "1.6mm 2mm" }}
      className={cx("flex flex-col items-center justify-between overflow-hidden bg-white text-center text-black", cutLines && "outline outline-[0.2mm] outline-dashed outline-neutral-300")}
    >
      <div className="w-full leading-tight">
        <p
          style={{ fontSize: sheet.nameLines > 1 ? "3.1mm" : "2.7mm", WebkitLineClamp: sheet.nameLines, display: "-webkit-box", WebkitBoxOrient: "vertical" }}
          className="overflow-hidden font-semibold"
        >
          {item.name}
        </p>
      </div>
      <div className="flex w-full items-end justify-between gap-1" style={{ fontSize: "2.6mm" }}>
        <span className="truncate text-left text-neutral-700">{item.unit || ""}</span>
        {showPrice && <span className="shrink-0 font-bold" style={{ fontSize: sheet.nameLines > 1 ? "4mm" : "3.4mm" }}>{money(finalPrice(item))}</span>}
      </div>
      <Ean13 code={item.barcode} barHeight={sheet.barH} style={{ width: `${sheet.barW}mm` }} />
    </div>
  );
}

function Pages({ labels, sheet, showPrice, cutLines }) {
  const perPage = sheet.cols * sheet.rows;
  const pages = [];
  for (let i = 0; i < labels.length; i += perPage) pages.push(labels.slice(i, i + perPage));
  return pages.map((page, p) => (
    <div key={p} className="label-page" style={{ padding: `${sheet.top}mm ${sheet.side}mm 0` }}>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${sheet.cols}, ${sheet.w}mm)`, gridAutoRows: `${sheet.h}mm`, columnGap: `${sheet.gap}mm` }}>
        {page.map((item, i) => <Label key={i} item={item} sheet={sheet} showPrice={showPrice} cutLines={cutLines} />)}
      </div>
    </div>
  ));
}

export default function AdminLabels() {
  const router = useRouter();
  const { data, loading } = useFetch("/api/menu?sort=name", { initial: [] });
  const [copies, setCopies] = useState({});
  const [size, setSize] = useState("shelf");
  const [showPrice, setShowPrice] = useState(true);
  const [cutLines, setCutLines] = useState(true);
  const [q, setQ] = useState("");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // /admin/labels?ids=a,b preselects one label each.
  useEffect(() => {
    const ids = String(router.query.ids || "").split(",").filter(Boolean);
    if (ids.length) setCopies((c) => ({ ...Object.fromEntries(ids.map((id) => [id, 1])), ...c }));
  }, [router.query.ids]);

  const printable = useMemo(() => (data || []).filter((i) => isEan13(i.barcode)), [data]);
  const otherCodes = (data || []).filter((i) => i.barcode && !isEan13(i.barcode)).length;
  const noCode = (data || []).filter((i) => !i.barcode).length;
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return printable.filter((i) => !term || i.name.toLowerCase().includes(term) || i.barcode.includes(term));
  }, [printable, q]);

  const sheet = SHEETS[size];
  const labels = printable.flatMap((i) => Array(copies[i._id] || 0).fill(i));
  const pageCount = Math.ceil(labels.length / (sheet.cols * sheet.rows));
  const setCount = (id, n) => setCopies((c) => ({ ...c, [id]: Math.max(0, Math.min(200, n)) }));
  const pickStoreCodes = () => setCopies((c) => ({ ...c, ...Object.fromEntries(printable.filter((i) => isStoreCode(i.barcode)).map((i) => [i._id, Math.max(1, c[i._id] || 0)])) }));
  const fillSheet = (id) => setCount(id, sheet.cols * sheet.rows);

  return (
    <>
      <Head><title>{`Labels · ${APP_NAME} Admin`}</title></Head>
      <style>{`
        @media screen { #label-print { display: none; } }
        @media print {
          @page { size: A4; margin: 0; }
          html, body { background: #fff !important; }
          body > *:not(#label-print) { display: none !important; }
          #label-print { display: block; }
          #label-print .label-page { width: 210mm; height: 296mm; overflow: hidden; break-after: page; }
          #label-print .label-page:last-child { break-after: auto; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <AdminHeader
        eyebrow="Catalogue"
        title="Barcode labels"
        actions={<Button onClick={() => window.print()} disabled={!labels.length}><Printer className="h-4 w-4" /> Print {labels.length ? `${labels.length} label${labels.length > 1 ? "s" : ""}` : ""}</Button>}
      >
        For loose goods and anything without a printed barcode. Packaged products already carry the maker&apos;s barcode.
      </AdminHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="space-y-4">
          <div className="card space-y-4 p-5">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-sunken p-1">
              {Object.entries(SHEETS).map(([key, s]) => (
                <button key={key} onClick={() => setSize(key)} className={cx("rounded-lg px-3 py-2 text-left transition", size === key ? "bg-surface shadow-soft" : "text-muted")}>
                  <span className="block text-sm font-semibold">{s.label}</span>
                  <span className="block text-[11px] text-muted">{s.detail}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              <Toggle checked={showPrice} onChange={setShowPrice} label="Show price" />
              <Toggle checked={cutLines} onChange={setCutLines} label="Cut lines (plain paper)" />
            </div>
            <p className="flex gap-2 text-xs leading-relaxed text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              In the print window choose A4, margins None or Default, and scale 100% (&quot;Actual size&quot;), so the barcodes stay sharp and line up with sticker sheets.
            </p>
          </div>

          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search items" className="field h-10 pl-10 text-sm" />
              </div>
              <Button size="sm" variant="outline" onClick={pickStoreCodes}>All store codes</Button>
              {labels.length > 0 && <Button size="sm" variant="ghost" onClick={() => setCopies({})}>Clear</Button>}
            </div>
            {loading ? (
              <div className="space-y-2 p-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
            ) : shown.length === 0 ? (
              <Empty icon={Barcode} title={printable.length ? "Nothing matches" : "No labels to print yet"}>
                {printable.length ? "Try another search." : <>Open an item in <Link href="/admin/menu" className="text-brass underline">Menu &amp; Pantry</Link> and use &quot;Make a store code&quot;, or scan a packet.</>}
              </Empty>
            ) : (
              <ul className="max-h-[560px] divide-y divide-line overflow-y-auto">
                {shown.map((i) => {
                  const n = copies[i._id] || 0;
                  return (
                    <li key={i._id} className={cx("flex items-center gap-3 px-4 py-3", n > 0 && "bg-brass/5")}>
                      <Img src={i.thumbnail} alt="" className="h-11 w-11 shrink-0 rounded-lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{i.name}</p>
                        <p className="truncate text-xs tabular-nums text-muted">{i.barcode} · {money(finalPrice(i))}{isStoreCode(i.barcode) ? " · store code" : ""}</p>
                      </div>
                      {n > 0 && <button onClick={() => fillSheet(i._id)} className="hidden text-[11px] font-semibold text-brass hover:underline sm:block">Full sheet</button>}
                      <div className="flex items-center rounded-full border border-line">
                        <button onClick={() => setCount(i._id, n - 1)} disabled={!n} className="p-2 text-muted hover:text-ink disabled:opacity-30" aria-label={`Fewer labels for ${i.name}`}><Minus className="h-3.5 w-3.5" /></button>
                        <input
                          value={n}
                          onChange={(e) => setCount(i._id, Number(e.target.value.replace(/\D/g, "")) || 0)}
                          inputMode="numeric"
                          className="w-9 bg-transparent text-center text-sm tabular-nums focus:outline-none"
                          aria-label={`Labels for ${i.name}`}
                        />
                        <button onClick={() => setCount(i._id, n + 1)} className="p-2 text-muted hover:text-ink" aria-label={`More labels for ${i.name}`}><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            {(noCode > 0 || otherCodes > 0) && !loading && (
              <p className="border-t border-line px-4 py-3 text-xs text-muted">
                {noCode > 0 && <>{noCode} item{noCode > 1 ? "s have" : " has"} no barcode yet. </>}
                {otherCodes > 0 && <>{otherCodes} item{otherCodes > 1 ? "s use" : " uses"} a short or non-standard code, which is already printed on the packet.</>}
              </p>
            )}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xl">Preview</h2>
            <p className="text-sm text-muted">{labels.length ? `${labels.length} label${labels.length > 1 ? "s" : ""} on ${pageCount} sheet${pageCount > 1 ? "s" : ""}` : "Pick items to print"}</p>
          </div>
          <div className="overflow-auto rounded-2xl border border-line bg-sunken/60 p-4">
            {labels.length ? (
              <div className="origin-top-left space-y-4" style={{ zoom: 0.62 }}>
                {Pages({ labels, sheet, showPrice, cutLines }).map((page, i) => (
                  <div key={i} className="w-[210mm] bg-white shadow-soft" style={{ height: "297mm" }}>{page}</div>
                ))}
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-muted">The A4 sheet appears here</div>
            )}
          </div>
        </section>
      </div>

      {mounted && labels.length > 0 && createPortal(
        <div id="label-print">
          <Pages labels={labels} sheet={sheet} showPrice={showPrice} cutLines={cutLines} />
        </div>,
        document.body
      )}
    </>
  );
}

AdminLabels.layout = "admin";
