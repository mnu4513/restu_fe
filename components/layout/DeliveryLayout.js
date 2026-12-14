import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Home, ListChecks, UserRound } from "lucide-react";
import Brand from "./Brand";
import ThemeToggle from "./ThemeToggle";
import RequireRole from "./RequireRole";
import { useAuth } from "@/context/AuthContext";
import { useSocket, useSocketEvents } from "@/context/SocketContext";
import { cx, shortId } from "@/lib/format";
import { ding } from "@/lib/sound";

const NAV = [
  { href: "/delivery", label: "Today", icon: Home },
  { href: "/delivery/orders", label: "Deliveries", icon: ListChecks },
  { href: "/profile", label: "Account", icon: UserRound },
];

function RequestAlerts() {
  const { user } = useAuth();
  useSocketEvents({
    orderUpdated: (o) => {
      const mine = String(o.deliveryPerson?._id || o.deliveryPerson) === String(user?._id);
      if (mine && o.deliveryStatus === "Assigned") {
        ding();
        toast(`New delivery request #${shortId(o._id)}`, { icon: "🛵" });
      }
    },
  });
  return null;
}

export default function DeliveryLayout({ children }) {
  const router = useRouter();
  const { user } = useAuth();
  const { connected } = useSocket();
  return (
    <RequireRole roles={["delivery"]}>
      <RequestAlerts />
      <div className="min-h-screen bg-bg pb-24">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
            <Brand href="/delivery" sub={false} className="[&>span]:text-xl" />
            <div className="flex items-center gap-2">
              <span className={cx("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold", connected ? "bg-ok/12 text-ok" : "bg-sunken text-muted")}>
                <span className={cx("h-1.5 w-1.5 rounded-full", connected ? "bg-ok" : "bg-muted")} />
                {connected ? "On duty" : "Offline"}
              </span>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-2xl px-4 py-6">
          <p className="mb-1 text-xs text-muted">Signed in as {user?.name}</p>
          {children}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto grid max-w-2xl grid-cols-3">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/delivery" ? router.pathname === href : router.pathname.startsWith(href);
              return (
                <Link key={href} href={href} className={cx("flex flex-col items-center gap-1 py-3 text-[11px] font-semibold", active ? "text-brass" : "text-muted")}>
                  <Icon className="h-5 w-5" strokeWidth={1.7} />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </RequireRole>
  );
}
