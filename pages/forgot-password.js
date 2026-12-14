import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import toast from "react-hot-toast";
import AuthShell from "@/components/layout/AuthShell";
import { homeFor } from "@/components/layout/RequireRole";
import { Button, Field } from "@/components/ui";
import PasswordInput from "@/components/ui/PasswordInput";
import OtpInput from "@/components/ui/OtpInput";
import { useAuth } from "@/context/AuthContext";
import api from "@/lib/api";
import { errorMessage } from "@/lib/format";

export default function ForgotPassword() {
  const router = useRouter();
  const { adopt } = useAuth();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const request = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/api/auth/forgot-password", { email: email.trim() });
      toast.success(data.message);
      if (data.devOtp) toast(`Development code: ${data.devOtp}`, { icon: "🔐", duration: 10000 });
      setStep("reset");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/api/auth/reset-password", { email: email.trim(), otp, password });
      adopt(data);
      toast.success("Password updated. You're signed in");
      router.replace(homeFor(data.user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset password" eyebrow="Account recovery" heading={step === "email" ? "Forgot your password?" : "Choose a new password."} sub={step === "email" ? "Enter your email and we'll send you a reset code." : `Enter the code we sent to ${email}.`}>
      {step === "email" ? (
        <form onSubmit={request} className="space-y-5">
          <Field label="Email">
            <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </Field>
          {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}
          <Button type="submit" size="lg" loading={busy} className="w-full">Send reset code</Button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-5">
          <OtpInput value={otp} onChange={setOtp} autoFocus />
          <Field label="New password" hint="At least 8 characters">
            <PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </Field>
          {error && <p className="rounded-xl bg-danger/10 px-4 py-3 text-[13px] text-danger">{error}</p>}
          <Button type="submit" size="lg" loading={busy} className="w-full">Update password</Button>
        </form>
      )}
      <p className="mt-8 text-center text-sm text-muted">
        Remembered it? <Link href="/login" className="font-semibold text-ink link-underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}

ForgotPassword.layout = "bare";
