import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag, User, Menu as MenuIcon, X, Package, MapPin, LogOut, LayoutDashboard, Bike, Settings, Sparkles } from "lucide-react";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useMeta } from "@/context/MetaContext";
import { cx, money } from "@/lib/format";
import api from "@/lib/api";

const LINKS = [
  { href: "/food", label: "The Menu" },
  { href: "/store", label: "Pantry" },
  { href: "/#story", label: "Our Story" },
];

function AccountMenu({ light }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  useEffect(() => setOpen(false), [router.asPath]);

  // Refresh the points balance each time a customer opens the menu.
  const [points, setPoints] = useState(null);
  useEffect(() => {
    if (!open || user?.role !== "user") return;
    api.get("/api/rewards").then(({ data }) => setPoints(data.balance)).catch(() => {});
  }, [open, user?.role]);

  if (!user) {
    return (
      <Link href={`/login?next=${encodeURIComponent(router.asPath)}`} className={cx("hidden h-10 items-center rounded-full px-4 text-[13px] font-semibold tracking-wide transition sm:inline-flex", light ? "hover:bg-white/10" : "hover:bg-ink/5")}>
        Sign in
      </Link>
    );
  }

  const items = [
    user.role === "admin" && { href: "/admin", label: "Admin dashboard", icon: LayoutDashboard },
    user.role === "delivery" && { href: "/delivery", label: "Rider app", icon: Bike },
    user.role === "user" && { href: "/orders", label: "My orders", icon: Package },
    user.role === "user" && { href: "/rewards", label: "Rewards", icon: Sparkles, badge: points != null ? `${points} pts` : null },
    { href: "/address", label: "Addresses", icon: MapPin },
    { href: "/profile", label: "Account settings", icon: Settings },
  ].filter(Boolean);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Account"
        className={cx("flex h-10 w-10 items-center justify-center rounded-full transition", light ? "hover:bg-white/10" : "hover:bg-ink/5")}
      >
        <User className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-12 z-50 w-64 overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-lift"
          >
            <div className="border-b border-line px-4 py-3.5">
              <p className="font-display text-lg leading-tight">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <div className="p-1.5">
              {items.map(({ href, label, icon: Icon, badge }) => (
                <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-sunken">
                  <Icon className="h-4 w-4 text-muted" strokeWidth={1.7} /> {label}
                  {badge && <span className="ml-auto rounded-full bg-forest/10 px-2 py-0.5 text-[11px] font-semibold text-forest">{badge}</span>}
                </Link>
              ))}
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-danger transition hover:bg-danger/10"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.7} /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { totals, setOpen } = useCart();
  const { user } = useAuth();
  const { pricing, loyalty } = useMeta();
  const [scrolled, setScrolled] = useState(false);
  const [mobile, setMobile] = useState(false);
  const overHero = router.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setMobile(false), [router.asPath]);

  const light = overHero && !scrolled && !mobile;
  const active = (href) => router.pathname === href || (href !== "/" && router.asPath.startsWith(href));

  return (
    <>
      <div className="bg-ink text-bg">
        <p className="container-x py-2 text-center text-[10px] font-medium tracking-[0.1em] sm:text-[11px] sm:tracking-[0.14em]">
          FREE DELIVERY FROM {money(pricing.freeDeliveryAbove)}
          {loyalty && <span className="hidden sm:inline"> · EARN UP TO {loyalty.earnPercent.food}% BACK IN POINTS</span>}
        </p>
      </div>
      <header
        className={cx(
          "sticky top-0 z-40 transition-all duration-300",
          light ? "-mb-[73px] border-b border-transparent text-white" : "border-b border-line bg-bg/85 text-ink backdrop-blur-xl"
        )}
      >
        <div className="container-x grid h-[72px] grid-cols-[1fr_auto_1fr] items-center">
          <nav className="flex items-center gap-1">
            <button className="-ml-2 flex h-10 w-10 items-center justify-center rounded-full md:hidden" aria-label="Menu" onClick={() => setMobile((m) => !m)}>
              {mobile ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" strokeWidth={1.6} />}
            </button>
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cx(
                  "relative hidden px-3 py-2 text-[13px] font-semibold uppercase tracking-[0.12em] transition md:block",
                  active(l.href) ? "" : "opacity-70 hover:opacity-100"
                )}
              >
                {l.label}
                {active(l.href) && <span className="absolute inset-x-3 -bottom-0.5 h-px bg-brass" />}
              </Link>
            ))}
          </nav>

          <Brand />

          <div className="flex items-center justify-end gap-0.5">
            <ThemeToggle className={light ? "hover:bg-white/10" : ""} />
            <AccountMenu light={light} />
            {(!user || user.role === "user") && (
              <button
                onClick={() => setOpen(true)}
                aria-label="Open bag"
                className={cx("relative flex h-10 items-center gap-2 rounded-full pl-2.5 pr-3 transition", light ? "hover:bg-white/10" : "hover:bg-ink/5")}
              >
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
                <span className="hidden text-[13px] font-semibold sm:inline">Bag</span>
                <AnimatePresence>
                  {totals.count > 0 && (
                    <motion.span
                      key={totals.count}
                      initial={{ scale: 0.4 }}
                      animate={{ scale: 1 }}
                      className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brass px-1.5 text-[11px] font-bold text-white"
                    >
                      {totals.count}
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            )}
          </div>
        </div>

        <AnimatePresence>
          {mobile && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-line bg-bg md:hidden"
            >
              <div className="container-x flex flex-col py-4">
                {LINKS.map((l) => (
                  <Link key={l.href} href={l.href} className="border-b border-line py-4 font-display text-2xl">
                    {l.label}
                  </Link>
                ))}
                {!user && (
                  <Link href="/login" className="py-4 font-display text-2xl text-brass">
                    Sign in
                  </Link>
                )}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
