import { cx } from "@/lib/format";

const TONES = {
  Pending: "bg-warn/12 text-warn",
  Accepted: "bg-forest/12 text-forest",
  Preparing: "bg-brass/15 text-brass",
  "Out for Delivery": "bg-forest/15 text-forest",
  Delivered: "bg-ok/12 text-ok",
  Cancelled: "bg-danger/10 text-danger",
  Unassigned: "bg-sunken text-muted",
  Assigned: "bg-warn/12 text-warn",
  Rejected: "bg-danger/10 text-danger",
  "Picked Up": "bg-brass/15 text-brass",
};

export default function StatusPill({ status, className, dot = true }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-xs font-semibold tracking-normal", TONES[status] || TONES.Unassigned, className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {status}
    </span>
  );
}
