import { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { Search, Users } from "lucide-react";
import { AdminHeader } from "@/components/layout/AdminLayout";
import { Empty, Skeleton, Toggle, Badge } from "@/components/ui";
import useFetch from "@/lib/useFetch";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { cx, errorMessage, money } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

const ROLES = [
  ["", "Everyone"],
  ["user", "Customers"],
  ["delivery", "Riders"],
  ["admin", "Admins"],
];

export default function AdminUsers() {
  const router = useRouter();
  const { user: me } = useAuth();
  const role = typeof router.query.role === "string" ? router.query.role : "";
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);
  const { data, setData, loading } = useFetch(router.isReady ? `/api/admin/users?role=${role}&q=${encodeURIComponent(search)}` : null);
  const users = data?.users || [];

  const update = async (u, patch, message) => {
    try {
      const { data: res } = await api.put(`/api/admin/users/${u._id}`, patch);
      setData((d) => ({ ...d, users: d.users.map((x) => (x._id === u._id ? { ...x, ...res.user } : x)).filter((x) => !role || x.role === role) }));
      toast.success(message);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <Head><title>{`People · ${APP_NAME} Admin`}</title></Head>
      <AdminHeader eyebrow="Team & guests" title="People" actions={<div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" className="field h-11 pl-10 text-sm" /></div>}>
        To add a delivery rider, ask them to create an account, then change their role to Rider here.
      </AdminHeader>

      <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {ROLES.map(([value, label]) => (
          <button key={label} onClick={() => router.replace({ pathname: router.pathname, query: value ? { role: value } : {} }, undefined, { shallow: true })} className={cx("relative whitespace-nowrap px-4 py-3 text-sm font-semibold transition", role === value ? "text-ink" : "text-muted hover:text-ink")}>
            {label}
            {role === value && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-brass" />}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : users.length === 0 ? (
        <Empty icon={Users} title="No one here yet" />
      ) : (
        <div className="card overflow-hidden">
          <div className="hidden grid-cols-[1.4fr_1fr_140px_120px_90px] gap-4 border-b border-line bg-sunken/50 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted lg:grid">
            <span>Person</span><span>Contact</span><span>Role</span><span>Orders</span><span>Active</span>
          </div>
          <ul className="divide-y divide-line">
            {users.map((u) => {
              const self = u._id === me?._id;
              return (
                <li key={u._id} className={cx("grid grid-cols-1 gap-3 px-5 py-4 lg:grid-cols-[1.4fr_1fr_140px_120px_90px] lg:items-center lg:gap-4", u.isActive === false && "opacity-60")}>
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brass/12 font-display text-lg text-brass">{u.name?.[0]?.toUpperCase()}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{u.name} {self && <Badge tone="neutral" className="ml-1">You</Badge>}</p>
                      <p className="text-xs text-muted">Joined {new Date(u.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}</p>
                    </div>
                  </div>
                  <div className="min-w-0 text-[13px]">
                    <p className="truncate">{u.email}</p>
                    <p className="text-muted">{u.number}</p>
                  </div>
                  <select disabled={self} value={u.role} onChange={(e) => update(u, { role: e.target.value }, `${u.name} is now ${e.target.value === "user" ? "a customer" : e.target.value === "delivery" ? "a rider" : "an admin"}`)} className="field h-10 !py-0 text-[13px]">
                    <option value="user">Customer</option>
                    <option value="delivery">Rider</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="text-[13px] tabular-nums">{u.orders} · <span className="text-muted">{money(u.spent, { decimals: 0 })}</span></p>
                  <Toggle disabled={self} checked={u.isActive !== false} onChange={(v) => update(u, { isActive: v }, v ? `${u.name} can sign in again` : `${u.name}'s account is disabled`)} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}

AdminUsers.layout = "admin";
