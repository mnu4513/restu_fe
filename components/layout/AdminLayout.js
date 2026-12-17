import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { LayoutDashboard, ReceiptText, UtensilsCrossed, Users, Store, LogOut, Menu as MenuIcon, X, Wallet, Settings } from "lucide-react";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import RequireRole from "./RequireRole";
import { useAuth } from "@/context/AuthContext";
import { useSocket, useSocketEvents } from "@/context/SocketContext";
import { cx, money, shortId } from "@/lib/format";
import { ding } from "@/lib/sound";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/cash", label: "Rider cash", icon: Wallet },
  { href: "/admin/menu", label: "Menu & Pantry", icon: UtensilsCrossed },
  { href: "/admin/users", label: "People", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function Sidebar({ onNavigate }) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { connected } = useSocket();
  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pb-6 pt-7">
        <Brand href="/admin" className="!items-start [&>span]:!pl-0" />
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === "/admin" ? router.pathname === href : router.pathname.startsWith(href) || (href === "/admin/menu" && router.pathname === "/admin/labels");
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cx(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                active ? "bg-ink text-bg" : "text-muted hover:bg-sunken hover:text-ink"
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {label}
            </Link>
          );
        })}
        <div className="my-4 h-px bg-line" />
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted transition hover:bg-sunken hover:text-ink">
          <Store className="h-[18px] w-[18px]" strokeWidth={1.7} /> View storefront
        </Link>
      </nav>
      <div className="m-3 rounded-2xl border border-line bg-sunken/50 p-4">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className={cx("mt-0.5 flex items-center gap-1.5 text-xs", connected ? "text-ok" : "text-muted")}>
              <span className={cx("h-1.5 w-1.5 rounded-full", connected ? "bg-ok" : "bg-muted")} />
              {connected ? "Live updates on" : "Connecting…"}
            </p>
          </div>
          <ThemeToggle />
        </div>
        <button
          onClick={() => {
            logout();
            router.push("/login");
          }}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold text-danger transition hover:bg-danger/10"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
}

function NewOrderAlerts() {
  const router = useRouter();
  useSocketEvents({
    orderCreated: (order) => {
      ding();
      toast.custom(
        (t) => (
          <button
            onClick={() => {
              toast.dismiss(t.id);
              router.push("/admin/orders");
            }}
            className={cx("flex items-center gap-4 rounded-2xl border border-line bg-surface px-5 py-4 text-left shadow-lift transition", t.visible ? "animate-fade-up" : "opacity-0")}
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brass/15 text-brass">
              <ReceiptText className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold">New order #{shortId(order._id)}</span>
              <span className="block text-xs text-muted">
                {order.user?.name} · {money(order.totalPrice)} · {order.paymentMethod === "cod" ? "Cash" : "Paid"}
              </span>
            </span>
          </button>
        ),
        { duration: 8000, position: "top-right" }
      );
    },
  });
  return null;
}

export default function AdminLayout({ children }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => setOpen(false), [router.asPath]);

  return (
    <RequireRole roles={["admin"]}>
      <NewOrderAlerts />
      <div className="min-h-screen bg-bg lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">
          <Sidebar />
        </aside>
        <div className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-full p-2" aria-label="Open navigation">
            <MenuIcon className="h-5 w-5" />
          </button>
          <Brand href="/admin" sub={false} className="[&>span]:text-xl" />
          <ThemeToggle />
        </div>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-72 bg-surface shadow-lift">
              <button onClick={() => setOpen(false)} className="absolute right-3 top-3 rounded-full p-2" aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </aside>
          </div>
        )}
        <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-8 lg:py-10">{children}</main>
      </div>
    </RequireRole>
  );
}

export function AdminHeader({ eyebrow, title, children, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-4xl leading-tight sm:text-[44px]">{title}</h1>
        {children && <p className="mt-2 text-sm text-muted">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
