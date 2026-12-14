import { IMG_BASE } from "./config";

export const money = (n, { decimals } = {}) => {
  const v = Number(n || 0);
  const d = decimals ?? (Number.isInteger(v) ? 0 : 2);
  return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
};

export const finalPrice = (item) =>
  item?.finalPrice || Math.round((item?.price || 0) * (100 - (item?.discount || 0))) / 100;

// Older records stored a Cloudinary public id instead of a full URL.
export const imageUrl = (src) => {
  if (!src) return "";
  if (/^(https?:)?\/\//.test(src) || src.startsWith("/") || src.startsWith("blob:") || src.startsWith("data:")) return src;
  return `${IMG_BASE}${src}`;
};

export const shortId = (id) => String(id || "").slice(-6).toUpperCase();

export const dateTime = (d) =>
  d ? new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "";

export const timeAgo = (d) => {
  if (!d) return "";
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export const itemName = (i) => i?.name || i?.menuItem?.name || "Item";
export const itemThumb = (i) => i?.thumbnail || i?.menuItem?.thumbnail || "";
export const itemUnitPrice = (i) => i?.unitPrice ?? finalPrice(i?.menuItem);

export const errorMessage = (err, fallback = "Something went wrong") =>
  err?.response?.data?.message || (err?.code === "ERR_NETWORK" ? "Can't reach the server. Check your connection" : fallback);

export const addressText = (a = {}) =>
  [a.addressLine, a.landmark, a.city, a.state && `${a.state} ${a.pincode || ""}`.trim()].filter(Boolean).join(", ");

export const cx = (...c) => c.filter(Boolean).join(" ");

// Only allow same-site paths after sign in, never another origin.
export const safeNext = (next) => (typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : null);
