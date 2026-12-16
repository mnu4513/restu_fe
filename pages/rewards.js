import Head from "next/head";
import Link from "next/link";
import { Clock, Gift, Percent, ShoppingBag, Sparkles, UtensilsCrossed } from "lucide-react";
import RequireRole from "@/components/layout/RequireRole";
import { Button, Empty, Skeleton } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import { useMeta } from "@/context/MetaContext";
import { cx, money, shortId } from "@/lib/format";
import { pointsLabel } from "@/lib/loyalty";
import { APP_NAME } from "@/lib/config";
import { freeDeliveryLine } from "@/lib/delivery";

const day = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const daysLeft = (d) => Math.max(0, Math.ceil((new Date(d).getTime() - Date.now()) / 86400000));

function Rule({ icon: Icon, title, children }) {
  return (
    <div className="rounded-2xl border border-line p-5">
      <Icon className="h-5 w-5 text-brass" strokeWidth={1.6} />
      <p className="mt-3 text-sm font-semibold">{title}</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted">{children}</p>
    </div>
  );
}

function Entry({ e }) {
  const credit = e.points > 0;
  const expired = e.expired > 0;
  const spent = credit && e.remaining === 0 && !expired;
  let sub = "";
  if (credit && expired) sub = `${e.expired} expired on ${day(e.expiresAt)}`;
  else if (credit && e.remaining > 0) sub = `${e.remaining < e.points ? `${e.remaining} left · ` : ""}valid till ${day(e.expiresAt)}`;
  else if (spent) sub = "Fully used";
  return (
    <li className="flex items-center gap-4 py-4">
      <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", credit ? "bg-forest/10 text-forest" : "bg-sunken text-muted")}>
        {e.kind === "welcome" ? <Gift className="h-4 w-4" /> : credit ? <Sparkles className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {e.label}
          {e.order && (
            <Link href={`/orders/${e.order}`} className="ml-1.5 font-normal text-brass hover:underline">#{shortId(e.order)}</Link>
          )}
        </p>
        <p className="mt-0.5 text-xs text-muted">{day(e.at)}{sub && ` · ${sub}`}</p>
      </div>
      <span className={cx("font-display text-xl tabular-nums", credit ? (expired ? "text-muted line-through" : "text-forest") : "text-ink")}>
        {credit ? "+" : "−"}{Math.abs(e.points)}
      </span>
    </li>
  );
}

function Rewards() {
  const { loyalty, pricing } = useMeta();
  const { data, loading } = useFetch("/api/rewards");
  const r = data || {};

  return (
    <div className="container-x max-w-5xl py-10 md:py-14">
      <Head><title>{`Rewards · ${APP_NAME}`}</title></Head>
      <p className="eyebrow mb-3">Your account</p>
      <h1 className="mb-10 text-5xl sm:text-6xl">Rewards</h1>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <section className="relative overflow-hidden rounded-3xl bg-[#1f1b16] p-8 text-[#f8f4ec] ring-1 ring-white/5 sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brass/25 blur-3xl" />
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Points balance</p>
          {loading ? (
            <Skeleton className="mt-4 h-16 w-40 !bg-white/10" />
          ) : (
            <>
              <p className="mt-3 font-display text-7xl tabular-nums">{r.balance || 0}</p>
              <p className="mt-1 text-sm text-[#f8f4ec]/70">worth {money(r.balance || 0)} on your next order · 1 point = ₹1</p>
            </>
          )}
          {r.nextExpiry && (
            <p className={cx("mt-6 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold", daysLeft(r.nextExpiry.at) <= 3 ? "bg-warn/20 text-[#f3c77a]" : "bg-white/10 text-[#f8f4ec]/80")}>
              <Clock className="h-3.5 w-3.5" />
              {pointsLabel(r.nextExpiry.points)} expire{r.nextExpiry.points === 1 ? "s" : ""} {daysLeft(r.nextExpiry.at) <= 1 ? "tomorrow" : `in ${daysLeft(r.nextExpiry.at)} days`} ({day(r.nextExpiry.at)})
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/food" variant="brass">Order from the menu</Button>
            <Button href="/store" variant="ghost" className="!bg-transparent !text-[#f8f4ec] ring-1 ring-white/30 hover:!bg-white/10">Shop the pantry</Button>
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Rule icon={UtensilsCrossed} title={`${loyalty.earnPercent.food}% back on food`}>
            On every order of {money(loyalty.earnAbove)} or more, credited when it&apos;s delivered.
          </Rule>
          <Rule icon={ShoppingBag} title={`${loyalty.earnPercent.store}% back on the pantry`}>
            Store items in the same order earn {loyalty.earnPercent.store}%.
          </Rule>
          <Rule icon={Clock} title={`Valid for ${loyalty.earnValidDays} days`}>
            Earned points last {loyalty.earnValidDays} days; the {loyalty.welcomeBonus}-point welcome bonus lasts {loyalty.welcomeValidDays}.
          </Rule>
          <Rule icon={Percent} title="Spend at checkout">
            Use points for up to {loyalty.maxRedeemPercent}% of your items. {freeDeliveryLine(pricing.delivery)}.
          </Rule>
        </section>
      </div>

      <section className="card mt-8 p-6 sm:p-8">
        <h2 className="text-3xl">History</h2>
        {loading ? (
          <div className="mt-6 space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : !r.history?.length ? (
          <Empty icon={Sparkles} title="No points yet">
            Place an order of {money(loyalty.earnAbove)} or more and your points will appear here once it&apos;s delivered.
          </Empty>
        ) : (
          <ul className="mt-2 divide-y divide-line">{r.history.map((e) => <Entry key={e._id} e={e} />)}</ul>
        )}
      </section>
    </div>
  );
}

export default function RewardsPage() {
  return (
    <RequireRole roles={["user"]}>
      <Rewards />
    </RequireRole>
  );
}
