import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { AnimatePresence, motion } from "framer-motion";
import { Home, UtensilsCrossed, ShoppingBasket, Package, UserRound, LayoutDashboard, Bike, ChevronRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { cx, money } from "@/lib/format";

// Checkout keeps the screen to itself so nothing competes with the Pay button.
const HIDDEN_ON = ["/cart"];
// Pages where shoppers add things, so a "View bag" bar sits above the tabs.
const BAG_BAR_ON = ["/", "/food", "/store", "/item/[id]"];

function tabsFor(user, asPath) {
  const role = user?.role;
  const fourth =
    role === "admin" ? { href: "/admin", label: "Dashboard", icon: LayoutDashboard, match: ["/admin"] }
    : role === "delivery" ? { href: "/delivery", label: "Rides", icon: Bike, match: ["/delivery"] }
    : { href: "/orders", label: "Orders", icon: Package, match: ["/orders"] };
  return [
    { href: "/", label: "Home", icon: Home, exact: true },
    { href: "/food", label: "Menu", icon: UtensilsCrossed, match: ["/food"] },
    { href: "/store", label: "Pantry", icon: ShoppingBasket, match: ["/store"] },
    fourth,
    user
      ? { href: "/profile", label: "Account", icon: UserRound, match: ["/profile", "/address", "/rewards"] }
      : { href: `/login?next=${encodeURIComponent(asPath)}`, label: "Sign in", icon: UserRound, match: [] },
  ];
}

// Phone-sized screens only (hidden from md up, where the header links take over).
export default function TabBar() {
  const router = useRouter();
  const { user } = useAuth();
  const { totals, setOpen } = useCart();

  const hidden = HIDDEN_ON.includes(router.pathname);
  const shopper = !user || user.role === "user";
  const bagBar = !hidden && shopper && totals.count > 0 && BAG_BAR_ON.includes(router.pathname);

  // Tell the page (and the toasts) how much room the bottom bars take: see globals.css.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.tabbar = hidden ? "" : bagBar ? "bag" : "tabs";
    return () => { delete root.dataset.tabbar; };
  }, [hidden, bagBar]);

  if (hidden) return null;

  const isActive = (t) =>
    t.exact ? router.pathname === t.href : t.match.some((p) => router.pathname === p || router.pathname.startsWith(`${p}/`));

  return (
    <>
      {/* Keeps the end of the page clear of the fixed bars. */}
      <div aria-hidden className="h-[var(--bottom-ui,0px)] md:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
        <AnimatePresence>
          {bagBar && (
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="px-3 pb-2"
            >
              <button
                onClick={() => setOpen(true)}
                className="flex h-[52px] w-full items-center justify-between rounded-2xl bg-forest px-4 text-white shadow-lift"
              >
                <span className="text-left leading-tight">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] opacity-80">
                    {totals.count} {totals.count === 1 ? "item" : "items"}
                  </span>
                  <span className="block text-[15px] font-bold tabular-nums">{money(totals.subtotal)}</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-bold">
                  View bag <ChevronRight className="h-4 w-4" strokeWidth={2.2} />
                </span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <nav aria-label="Main" className="border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          <div className="grid h-16 grid-cols-5">
            {tabsFor(user, router.asPath).map((t) => {
              const active = isActive(t);
              const Icon = t.icon;
              return (
                <Link
                  key={t.label}
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={cx("relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition", active ? "text-brass" : "text-muted")}
                >
                  {active && <span className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-brass" />}
                  <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2 : 1.6} />
                  {t.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </>
  );
}
