import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import AuthShell from "@/components/layout/AuthShell";
import { homeFor } from "@/components/layout/RequireRole";
import { Button, Field } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, greeting, safeNext } from "@/lib/format";

export default function Login() {
  const router = useRouter();
  const { login, user, ready } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && user) router.replace(safeNext(router.query.next) || homeFor(user));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const u = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}`);
    } catch (err) {
      setError(errorMessage(err, "Couldn't sign you in"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Sign in" eyebrow={greeting()} heading="Welcome back." sub="Sign in to order, track deliveries and see past receipts.">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Email or mobile number">
          <input className="field" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoFocus />
        </Field>
        <Field label={<span className="flex justify-between"><span>Password</span><Link href="/forgot-password" className="normal-case tracking-normal text-brass hover:underline">Forgot?</Link></span>}>
          <PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
        </Field>
        {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={busy} className="w-full">Sign in</Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/register${router.query.next ? `?next=${encodeURIComponent(router.query.next)}` : ""}`} className="font-semibold text-ink link-underline">Create an account</Link>
      </p>
    </AuthShell>
  );
}

Login.layout = "bare";
