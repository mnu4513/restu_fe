import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { SITE } from "@/lib/site";
import { cx } from "@/lib/format";

export default function Brand({ className, sub = true, href = "/" }) {
  return (
    <Link href={href} className={cx("group inline-flex flex-col items-center leading-none", className)}>
      <span className="font-display text-[26px] font-medium uppercase tracking-[0.32em] pl-[0.32em]">{APP_NAME}</span>
      {sub && <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.42em] pl-[0.42em] text-brass">{SITE.tagline}</span>}
    </Link>
  );
}
