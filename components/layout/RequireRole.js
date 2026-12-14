import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "@/context/AuthContext";
import { PageLoader } from "@/components/ui";

const HOME = { admin: "/admin", delivery: "/delivery", user: "/" };

// Renders children only for signed-in users with one of the given roles.
// Everyone else is sent to sign in (or to their own home if signed in).
export default function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const allowed = user && (!roles || roles.includes(user.role));

  useEffect(() => {
    if (!ready) return;
    if (!user) router.replace(`/login?next=${encodeURIComponent(router.asPath)}`);
    else if (!allowed) router.replace(HOME[user.role] || "/");
  }, [ready, user, allowed, router]);

  if (!ready || !allowed) return <PageLoader />;
  return children;
}

export const homeFor = (user) => HOME[user?.role] || "/";
