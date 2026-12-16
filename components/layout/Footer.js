import Link from "next/link";
import Brand from "./Brand";
import { APP_NAME } from "@/lib/config";
import { SITE } from "@/lib/site";

// compact: inside the Android app, where the tab bar already covers the links,
// keep only the visiting details.
export default function Footer({ compact = false }) {
  const contact = [SITE.address, SITE.phone, SITE.email].filter(Boolean);
  if (compact) {
    return (
      <footer className="mt-16 border-t border-line">
        <div className="container-x space-y-1 py-6 text-center text-xs text-muted">
          {[SITE.hours, ...contact].filter(Boolean).map((c) => <p key={c}>{c}</p>)}
          <p>© {new Date().getFullYear()} {APP_NAME}</p>
        </div>
      </footer>
    );
  }
  return (
    <footer className="mt-24 bg-[#16130f] text-[#e9e1d4]">
      <div className="container-x grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Brand className="!items-start [&>span:first-child]:pl-0 [&>span:last-child]:pl-0" />
          <p className="mt-6 max-w-xs text-sm leading-relaxed text-[#b5aa99]">
            A neighbourhood kitchen and a carefully stocked pantry, delivered to your door with the same care we give every table.
          </p>
        </div>
        <div>
          <p className="eyebrow mb-4 !text-[#c9a96e]">Order</p>
          <ul className="space-y-2.5 text-sm text-[#cfc5b5]">
            <li><Link className="hover:text-white" href="/food">The Menu</Link></li>
            <li><Link className="hover:text-white" href="/store">Pantry & Store</Link></li>
            <li><Link className="hover:text-white" href="/orders">Track an order</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 !text-[#c9a96e]">Account</p>
          <ul className="space-y-2.5 text-sm text-[#cfc5b5]">
            <li><Link className="hover:text-white" href="/login">Sign in</Link></li>
            <li><Link className="hover:text-white" href="/register">Create an account</Link></li>
            <li><Link className="hover:text-white" href="/address">Saved addresses</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 !text-[#c9a96e]">Visit</p>
          <ul className="space-y-2.5 text-sm text-[#cfc5b5]">
            {SITE.hours && <li>{SITE.hours}</li>}
            {contact.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-[#8f8574] sm:flex-row">
          <p>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
          <p>Prices include all applicable taxes at checkout.</p>
        </div>
      </div>
    </footer>
  );
}
