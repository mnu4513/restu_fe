import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import toast from "react-hot-toast";
import { Package, MapPin, Bike, LayoutDashboard, Sparkles, LogOut } from "lucide-react";
import RequireRole from "@/components/layout/RequireRole";
import { Button, Field } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";
import { APP_NAME } from "@/lib/config";

const ROLE = { user: "Customer", admin: "Administrator", delivery: "Delivery rider" };

function Profile() {
  const { user, updateUser, logout } = useAuth();
  const router = useRouter();
  const [points, setPoints] = useState(null);
  const [form, setForm] = useState({ name: "", number: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    if (user.role !== "user") return;
    api.get("/api/rewards").then(({ data }) => setPoints(data.balance)).catch(() => {});
  }, [user.role]);

  useEffect(() => {
    setForm({ name: user.name || "", number: String(user.number || "") });
  }, [user]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/api/auth/profile", form);
      updateUser(data.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  const changePassword = async (e) => {
    e.preventDefault();
    setChanging(true);
    try {
      await api.put("/api/auth/password", pw);
      toast.success("Password changed");
      setPw({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setChanging(false);
    }
  };

  const shortcuts = [
    user.role === "user" && { href: "/orders", icon: Package, label: "Orders", text: "Track and reorder" },
    user.role === "user" && { href: "/rewards", icon: Sparkles, label: "Rewards", text: points != null ? `${points} points to spend` : "Points and history" },
    user.role === "admin" && { href: "/admin", icon: LayoutDashboard, label: "Dashboard", text: "Run the restaurant" },
    user.role === "delivery" && { href: "/delivery", icon: Bike, label: "Rider app", text: "Today's deliveries" },
    { href: "/address", icon: MapPin, label: "Addresses", text: "Saved places" },
  ].filter(Boolean);

  return (
    <div className="container-x max-w-4xl py-12">
      <Head><title>{`Account · ${APP_NAME}`}</title></Head>
      <p className="eyebrow mb-3">{ROLE[user.role]}</p>
      <h1 className="text-5xl sm:text-6xl">Hello, {user.name.split(" ")[0]}.</h1>
      <p className="mt-2 text-sm text-muted">{user.email}</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {shortcuts.map(({ href, icon: Icon, label, text }) => (
          <Link key={href} href={href} className="card flex items-center gap-4 p-5 transition hover:shadow-soft">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brass/12 text-brass"><Icon className="h-5 w-5" strokeWidth={1.7} /></span>
            <span>
              <span className="block font-semibold">{label}</span>
              <span className="block text-xs text-muted">{text}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-3xl">Personal details</h2>
          <Field label="Full name"><input className="field" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field>
          <Field label="Email" hint="Email can't be changed"><input className="field" value={user.email} disabled /></Field>
          <Field label="Mobile number">
            <input className="field" inputMode="numeric" autoComplete="tel-national" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value.replace(/\D/g, "").slice(0, 10) })} required />
          </Field>
          <Button type="submit" loading={saving}>Save changes</Button>
        </form>
        <form onSubmit={changePassword} className="card space-y-5 p-6 sm:p-8">
          <h2 className="text-3xl">Password</h2>
          <Field label="Current password"><PasswordInput autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></Field>
          <Field label="New password" hint="At least 8 characters"><PasswordInput autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={8} /></Field>
          <Button type="submit" variant="outline" loading={changing}>Change password</Button>
        </form>
      </div>

      <div className="mt-10 border-t border-line pt-8">
        <Button
          variant="danger-ghost"
          className="-ml-5"
          onClick={() => {
            logout();
            router.push("/");
          }}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireRole>
      <Profile />
    </RequireRole>
  );
}
