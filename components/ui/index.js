import { forwardRef, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Minus, Plus, X, ImageOff } from "lucide-react";
import { cx, imageUrl, money } from "@/lib/format";

const BUTTON = {
  primary: "bg-ink text-bg hover:bg-ink/90 shadow-soft",
  brass: "bg-brass text-white hover:bg-brass/90 shadow-soft dark:text-[#1a1612]",
  outline: "border border-line bg-surface text-ink hover:border-ink/40",
  ghost: "text-ink hover:bg-sunken",
  danger: "bg-danger text-white hover:bg-danger/90",
  "danger-ghost": "text-danger hover:bg-danger/10",
};
const SIZE = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5 rounded-lg",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-[52px] px-7 text-[15px] gap-2.5 rounded-xl",
  icon: "h-10 w-10 rounded-full justify-center",
};

export const Button = forwardRef(function Button(
  { as, href, variant = "primary", size = "md", loading, className, children, disabled, ...props },
  ref
) {
  const cls = cx(
    "inline-flex select-none items-center justify-center font-semibold tracking-wide transition duration-200 active:scale-[.98] disabled:pointer-events-none disabled:opacity-50",
    BUTTON[variant],
    SIZE[size],
    className
  );
  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </>
  );
  if (href) {
    return (
      <Link ref={ref} href={href} className={cls} {...props}>
        {content}
      </Link>
    );
  }
  const Tag = as || "button";
  return (
    <Tag ref={ref} className={cls} disabled={disabled || loading} {...props}>
      {content}
    </Tag>
  );
});

// <img> with a graceful fallback. Admin uploads may come from anywhere, so we
// don't route them through next/image.
export function Img({ src, alt = "", className, imgClassName, eager, ...props }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef(null);
  const url = imageUrl(src);
  useEffect(() => {
    setFailed(false);
    // A cached image can finish loading before React attaches onLoad.
    setLoaded(!!ref.current?.complete && ref.current.naturalWidth > 0);
  }, [url]);
  const positioned = /(^|\s)(absolute|fixed)(\s|$)/.test(className || "");
  return (
    <div className={cx(!positioned && "relative", "overflow-hidden bg-sunken", className)} {...props}>
      {url && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={ref}
          src={url}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cx("h-full w-full object-cover transition-opacity duration-700", loaded ? "opacity-100" : "opacity-0", imgClassName)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted/50">
          <ImageOff className="h-6 w-6" />
        </div>
      )}
    </div>
  );
}

export function VegMark({ veg = true, className }) {
  return (
    <span
      title={veg ? "Vegetarian" : "Non-vegetarian"}
      className={cx(
        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] bg-surface",
        veg ? "border-ok" : "border-wine",
        className
      )}
    >
      <span className={cx("h-2 w-2 rounded-full", veg ? "bg-ok" : "bg-wine")} />
    </span>
  );
}

export function Price({ price, discount, final, className, size = "md" }) {
  const big = size === "lg";
  return (
    <span className={cx("inline-flex items-baseline gap-2", className)}>
      <span className={cx("font-semibold text-ink", big ? "text-2xl" : "text-[15px]")}>{money(final)}</span>
      {discount > 0 && <span className={cx("text-muted line-through", big ? "text-base" : "text-xs")}>{money(price)}</span>}
    </span>
  );
}

export function Badge({ tone = "neutral", className, children }) {
  const tones = {
    neutral: "bg-sunken text-muted",
    brass: "bg-brass/12 text-brass",
    ok: "bg-ok/12 text-ok",
    warn: "bg-warn/12 text-warn",
    danger: "bg-danger/12 text-danger",
    forest: "bg-forest/12 text-forest",
    ink: "bg-ink text-bg",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider", tones[tone], className)}>
      {children}
    </span>
  );
}

export function QtyStepper({ value, onChange, size = "md", className }) {
  const s = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className={cx("inline-flex items-center rounded-full border border-line bg-surface", className)}>
      <button type="button" aria-label="Decrease" onClick={() => onChange(value - 1)} className={cx(s, "flex items-center justify-center rounded-full text-ink transition hover:bg-sunken")}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[1.75rem] text-center text-sm font-semibold tabular-nums">{value}</span>
      <button type="button" aria-label="Increase" onClick={() => onChange(value + 1)} className={cx(s, "flex items-center justify-center rounded-full text-ink transition hover:bg-sunken")}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Skeleton({ className }) {
  return (
    <div className={cx("relative overflow-hidden rounded-xl bg-sunken", className)}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-surface/60 to-transparent" />
    </div>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cx("h-5 w-5 animate-spin text-brass", className)} />;
}

export function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="h-7 w-7" />
    </div>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-16 text-center">
      {Icon && (
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-sunken text-brass">
          <Icon className="h-6 w-6" strokeWidth={1.5} />
        </div>
      )}
      <h3 className="text-2xl">{title}</h3>
      {children && <p className="mt-2 max-w-sm text-sm text-muted">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function useLockScroll(open) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  useLockScroll(open);
  useEscape(open, onClose);
  const width = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            className={cx("relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-surface shadow-lift sm:rounded-3xl", width)}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
          >
            {title !== undefined && (
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h3 className="text-2xl">{title}</h3>
                <button onClick={onClose} aria-label="Close" className="-mr-2 rounded-full p-2 text-muted hover:bg-sunken hover:text-ink">
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}
            <div className="overflow-y-auto">{children}</div>
            {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, children, footer, side = "right", width = "max-w-md" }) {
  useLockScroll(open);
  useEscape(open, onClose);
  const from = side === "right" ? { x: "100%" } : { x: "-100%" };
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]">
          <motion.div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            className={cx("absolute top-0 flex h-full w-full flex-col bg-surface shadow-lift", width, side === "right" ? "right-0" : "left-0")}
            initial={from}
            animate={{ x: 0 }}
            exit={from}
            transition={{ type: "spring", damping: 34, stiffness: 320 }}
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <h3 className="text-2xl">{title}</h3>
              <button onClick={onClose} aria-label="Close" className="-mr-2 rounded-full p-2 text-muted hover:bg-sunken hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{children}</div>
            {footer && <div className="border-t border-line bg-surface px-6 py-5">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, error, hint, children, className }) {
  return (
    <label className={cx("block", className)}>
      {label && <span className="label">{label}</span>}
      {children}
      {error ? <span className="mt-1.5 block text-xs text-danger">{error}</span> : hint ? <span className="mt-1.5 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-sm disabled:opacity-50"
    >
      <span className={cx("relative h-6 w-11 rounded-full transition", checked ? "bg-forest" : "bg-line")}>
        <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </span>
      {label && <span className="text-ink">{label}</span>}
    </button>
  );
}

export function SectionTitle({ eyebrow, title, children, align = "left", action }) {
  return (
    <div className={cx("mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", align === "center" && "items-center text-center sm:flex-col sm:items-center")}>
      <div className={cx(align === "center" && "mx-auto max-w-2xl")}>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="text-4xl leading-[1.05] sm:text-5xl">{title}</h2>
        {children && <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function Divider({ className }) {
  return (
    <div className={cx("flex items-center gap-4 text-brass", className)}>
      <span className="h-px flex-1 bg-line" />
      <span className="text-xs">✦</span>
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
