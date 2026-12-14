import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import { MailCheck } from "lucide-react";
import AuthShell from "@/components/layout/AuthShell";
import { Button, Field } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import OtpInput from "@/components/ui/OtpInput";
import { useAuth } from "@/context/AuthContext";
import { useMeta } from "@/context/MetaContext";
import api from "@/lib/api";
import { errorMessage, safeNext } from "@/lib/format";

export default function Register() {
  const router = useRouter();
  const { adopt, user, ready } = useAuth();
  const { loyalty } = useMeta();
  const [step, setStep] = useState("details");
  const [form, setForm] = useState({ name: "", email: "", number: "", password: "" });
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  useEffect(() => {
    if (ready && user && step !== "done") router.replace("/");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);
  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async (e) => {
    e?.preventDefault();
    setError("");
    if (!/^[6-9]\d{9}$/.test(form.number)) return setError("Please enter a valid 10-digit mobile number");
    if (form.password.length < 8) return setError("Password must be at least 8 characters");
    setBusy(true);
    try {
      const { data } = await api.post("/api/auth/send-otp", { name: form.name.trim(), email: form.email.trim() });
      setStep("verify");
      setCooldown(45);
      setOtp("");
      toast.success(data.message);
      if (data.devOtp) toast(`Development code: ${data.devOtp}`, { icon: "🔐", duration: 10000 });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return setError("Enter the 6-digit code");
    setBusy(true);
    setError("");
    try {
      const { data: v } = await api.post("/api/auth/verify-otp", { email: form.email.trim(), otp });
      const { data } = await api.post("/api/auth/register", { ...form, name: form.name.trim(), email: form.email.trim(), verificationToken: v.verificationToken });
      setStep("done");
      adopt(data);
      const first = data.user.name.split(" ")[0];
      toast.success(
        data.welcomeBonus
          ? `Welcome, ${first}! ${data.welcomeBonus.points} bonus points (₹${data.welcomeBonus.points}) are waiting in your account`
          : `Welcome to the table, ${first}`,
        { duration: 6000 }
      );
      router.replace(safeNext(router.query.next) || "/food");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (step === "verify" || step === "done") {
    return (
      <AuthShell title="Verify email" eyebrow="One last step" heading="Check your inbox." sub={<>We sent a 6-digit code to <b className="text-ink">{form.email}</b>.</>}>
        <form onSubmit={verify} className="space-y-6">
          <div className="flex justify-center"><MailCheck className="h-10 w-10 text-brass" strokeWidth={1.3} /></div>
          <OtpInput value={otp} onChange={setOtp} autoFocus />
          {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}
          <Button type="submit" size="lg" loading={busy} className="w-full">Verify and create account</Button>
          <div className="flex justify-between text-[13px]">
            <button type="button" onClick={() => { setStep("details"); setError(""); }} className="text-muted hover:text-ink">← Change details</button>
            <button type="button" disabled={cooldown > 0 || busy} onClick={sendCode} className="font-semibold text-brass disabled:text-muted">
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create account" eyebrow="Join us" heading="Pull up a chair." sub={`Create an account to order from the kitchen and the pantry, and get ${loyalty.welcomeBonus} bonus points (₹${loyalty.welcomeBonus}) to use within ${loyalty.welcomeValidDays} days.`} image="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1600&q=80&auto=format&fit=crop">
      <form onSubmit={sendCode} className="space-y-5">
        <Field label="Full name">
          <input className="field" autoComplete="name" value={form.name} onChange={set("name")} required minLength={2} maxLength={40} autoFocus />
        </Field>
        <Field label="Email">
          <input className="field" type="email" autoComplete="email" value={form.email} onChange={set("email")} required />
        </Field>
        <Field label="Mobile number" hint="Your rider will call this number if needed">
          <div className="flex">
            <span className="flex items-center rounded-l-xl border border-r-0 border-line bg-sunken px-3.5 text-sm text-muted">+91</span>
            <input className="field !rounded-l-none" inputMode="numeric" autoComplete="tel-national" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value.replace(/\D/g, "").slice(0, 10) })} required />
          </div>
        </Field>
        <Field label="Password" hint="At least 8 characters">
          <PasswordInput autoComplete="new-password" value={form.password} onChange={set("password")} required minLength={8} />
        </Field>
        {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}
        <Button type="submit" size="lg" loading={busy} className="w-full">Continue</Button>
      </form>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-semibold text-ink link-underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

Register.layout = "bare";
