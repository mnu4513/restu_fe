import { useState } from "react";
import { money } from "@/lib/format";

const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" });

// One series (revenue per day), so one colour and no legend. Hover a column for details.
export default function RevenueChart({ series = [] }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...series.map((d) => d.revenue));
  const nice = Math.ceil(max / 500) * 500 || 500;
  const ticks = [0, nice / 2, nice];
  const total = series.reduce((s, d) => s + d.revenue, 0);
  const H = 200;

  return (
    <div>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="label !mb-1">Revenue, last 7 days</p>
          <p className="font-display text-4xl tabular-nums">{money(total)}</p>
        </div>
        <p className="text-xs text-muted">{series.reduce((s, d) => s + d.orders, 0)} orders</p>
      </div>
      <div className="relative flex gap-3" role="img" aria-label="Bar chart of revenue per day for the last 7 days">
        <div className="flex w-12 flex-col justify-between text-right text-[11px] tabular-nums text-muted" style={{ height: H }}>
          {[...ticks].reverse().map((t) => <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{t >= 1000 ? `₹${(t / 1000).toFixed(t % 1000 ? 1 : 0)}k` : `₹${t}`}</span>)}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: H }}>
            {ticks.map((t) => <span key={t} className="h-px w-full bg-line/70" />)}
          </div>
          <div className="relative flex items-end gap-[2px]" style={{ height: H }}>
            {series.map((d, i) => {
              const h = (d.revenue / nice) * H;
              const isToday = i === series.length - 1;
              return (
                <div
                  key={d.date}
                  className="group relative flex h-full flex-1 cursor-default items-end justify-center"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                >
                  {hover === i && <span className="absolute inset-0 rounded-md bg-ink/[0.04]" />}
                  <span
                    className="relative w-full max-w-[44px] rounded-t-[4px] bg-chart transition-all duration-700"
                    style={{ height: Math.max(d.revenue ? 3 : 0, h), opacity: hover === null || hover === i ? 1 : 0.55 }}
                  />
                  {isToday && d.revenue > 0 && hover === null && (
                    <span className="absolute text-[11px] font-semibold tabular-nums text-ink" style={{ bottom: h + 6 }}>{money(d.revenue)}</span>
                  )}
                  {hover === i && (
                    <div className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-lift" style={{ bottom: Math.min(h + 10, H - 40) }}>
                      <p className="font-semibold">{new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}</p>
                      <p className="mt-0.5 text-muted"><span className="font-semibold text-ink tabular-nums">{money(d.revenue)}</span> · {d.orders} order{d.orders === 1 ? "" : "s"}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-[2px]">
            {series.map((d, i) => (
              <span key={d.date} className={`flex-1 text-center text-[11px] ${i === series.length - 1 ? "font-semibold text-ink" : "text-muted"}`}>
                {i === series.length - 1 ? "Today" : dayLabel(d.date)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>Revenue per day</caption>
        <thead><tr><th>Day</th><th>Revenue</th><th>Orders</th></tr></thead>
        <tbody>{series.map((d) => <tr key={d.date}><td>{d.date}</td><td>{money(d.revenue)}</td><td>{d.orders}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
