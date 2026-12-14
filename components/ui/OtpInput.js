import { useRef } from "react";

export default function OtpInput({ value, onChange, length = 6, autoFocus }) {
  const refs = useRef([]);
  const digits = value.padEnd(length, " ").slice(0, length).split("");
  const setAt = (i, d) => {
    const next = digits.map((x, j) => (j === i ? d : x)).join("").replace(/\s+$/, "");
    onChange(next.replace(/\s/g, ""));
  };
  return (
    <div className="flex justify-between gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          value={d.trim()}
          autoFocus={autoFocus && i === 0}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            if (!v) return setAt(i, " ");
            setAt(i, v[v.length - 1]);
            refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d.trim()) refs.current[i - 1]?.focus();
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
            if (text) {
              e.preventDefault();
              onChange(text);
              refs.current[Math.min(text.length, length - 1)]?.focus();
            }
          }}
          className="h-14 w-full rounded-xl border border-line bg-surface text-center font-display text-3xl focus:border-brass focus:outline-none focus:ring-4 focus:ring-brass/15"
        />
      ))}
    </div>
  );
}
