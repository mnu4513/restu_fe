import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { Bike } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui";
import Brand from "./Brand";

// The Android rider app loads this site and adds this marker to its user agent.
export const RIDER_APP_UA = "RestuRiderApp";
// Pages a rider can reach inside the app; anything else (the shop) goes back to /delivery.
const APP_PATHS = ["/delivery", "/login", "/register", "/forgot-password", "/profile"];

export function useInRiderApp() {
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(navigator.userAgent.includes(RIDER_APP_UA)), []);
  return inApp;
}

export default function RiderAppGate({ children }) {
  const inApp = useInRiderApp();
  const router = useRouter();
  const { user, ready, logout } = useAuth();
  const notRider = inApp && ready && user && user.role !== "delivery";
  const offPath = inApp && !APP_PATHS.some((p) => router.pathname === p || router.pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (!notRider && offPath) router.replace("/delivery");
  }, [notRider, offPath, router]);

  if (notRider) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-bg px-6 text-center">
        <Brand href="/delivery" sub={false} />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-sunken text-brass"><Bike className="h-6 w-6" /></div>
        <div>
          <h1 className="text-3xl">This app is for delivery riders</h1>
          <p className="mt-2 max-w-sm text-sm text-muted">
            You&apos;re signed in as {user.name}, which isn&apos;t a rider account. To order food, use the website. If you&apos;re a rider, ask the restaurant to give your account the rider role.
          </p>
        </div>
        <Button onClick={() => { logout(); router.replace("/login?next=/delivery"); }}>Sign in with another account</Button>
      </div>
    );
  }
  return children;
}
