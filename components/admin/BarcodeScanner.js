import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Flashlight, Keyboard, Loader2, CameraOff } from "lucide-react";
import { Button } from "@/components/ui";
import { useInCustomerApp } from "@/lib/inApp";
import { normalizeBarcode } from "@/lib/barcode";
import { cx } from "@/lib/format";

// Full-screen camera scanner. Uses the browser's own BarcodeDetector where there is one
// (Chrome on Android), and the ZXing library everywhere else. A typed code, or a USB or
// Bluetooth scanner gun (which types the code and presses Enter), works too.
//
// onScan(code) is called once with the code; the parent closes the scanner.
const NATIVE_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];
const SCAN_EVERY_MS = 120;

function beep() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    beep.ctx = beep.ctx || new AC();
    const osc = beep.ctx.createOscillator();
    const gain = beep.ctx.createGain();
    osc.frequency.value = 1760;
    gain.gain.value = 0.06;
    osc.connect(gain).connect(beep.ctx.destination);
    osc.start();
    osc.stop(beep.ctx.currentTime + 0.09);
  } catch {}
}

async function makeDetector() {
  if (typeof window !== "undefined" && "BarcodeDetector" in window) {
    try {
      const supported = await window.BarcodeDetector.getSupportedFormats();
      const formats = NATIVE_FORMATS.filter((f) => supported.includes(f));
      if (formats.includes("ean_13")) {
        const detector = new window.BarcodeDetector({ formats });
        return { kind: "native", detect: async (video) => (await detector.detect(video))[0]?.rawValue || null };
      }
    } catch {}
  }
  const [{ BrowserMultiFormatOneDReader }, { DecodeHintType, BarcodeFormat, NotFoundException }] = await Promise.all([
    import("@zxing/browser"),
    import("@zxing/library"),
  ]);
  const hints = new Map([
    [DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF]],
    [DecodeHintType.TRY_HARDER, true],
  ]);
  const reader = new BrowserMultiFormatOneDReader(hints);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  return {
    kind: "zxing",
    detect: async (video) => {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return null;
      // The middle band of the frame, where the guide box is. Frames wider than 1280 px
      // are scaled down; below that, every pixel counts for thin bars.
      const scale = Math.min(1, 1280 / w);
      const bandH = Math.round(h * 0.5);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(bandH * scale);
      ctx.drawImage(video, 0, (h - bandH) / 2, w, bandH, 0, 0, canvas.width, canvas.height);
      try {
        return reader.decodeFromCanvas(canvas).getText();
      } catch (err) {
        if (err instanceof NotFoundException || err?.name === "NotFoundException") return null;
        return null;
      }
    },
  };
}

function cameraProblem(err, inApp) {
  if (inApp && err?.name !== "NotFoundError") return "The Restu app can't use the camera yet. Open www.restu.sbs/admin in Chrome to scan, or type the number below.";
  if (!navigator.mediaDevices?.getUserMedia) return "This page can't reach the camera. Open it over https (www.restu.sbs), or type the number below.";
  if (err?.name === "NotAllowedError") return "Camera access is blocked. Allow the camera for this site in your browser settings, or type the number below.";
  if (err?.name === "NotFoundError" || err?.name === "OverconstrainedError") return "No camera found. Type the number below, or use a USB scanner.";
  return "Couldn't start the camera. Type the number below instead.";
}

export default function BarcodeScanner({ open, onClose, onScan, title = "Scan a barcode" }) {
  const video = useRef(null);
  const input = useRef(null);
  const [status, setStatus] = useState("starting"); // starting | scanning | error
  const [problem, setProblem] = useState("");
  const [torch, setTorch] = useState({ available: false, on: false });
  const [typed, setTyped] = useState("");
  const [typing, setTyping] = useState(false);
  const inApp = useRef(false);
  inApp.current = useInCustomerApp();
  const track = useRef(null);
  const done = useRef(false);
  const handler = useRef(onScan);
  handler.current = onScan;

  // Escape closes the scanner only, not the editor drawer behind it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let stream;
    let timer;
    let stopped = false;
    done.current = false;
    setStatus("starting");
    setProblem("");
    setTyped("");
    setTorch({ available: false, on: false });
    // On a computer a scanner gun is the likely tool, so be ready to take its typing.
    const finePointer = window.matchMedia?.("(pointer: fine)").matches;
    setTyping(!!finePointer);

    const finish = (raw) => {
      if (done.current || stopped) return;
      const code = normalizeBarcode(raw);
      if (!code) return;
      done.current = true;
      beep();
      navigator.vibrate?.(60);
      handler.current(code);
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera api");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (stopped) return;
        track.current = stream.getVideoTracks()[0];
        const caps = track.current?.getCapabilities?.() || {};
        if (caps.torch) setTorch({ available: true, on: false });
        // Keep the lens focusing on near things where the phone allows it.
        if (caps.focusMode?.includes?.("continuous")) track.current.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
        const el = video.current;
        el.srcObject = stream;
        await el.play().catch(() => {});
        const detector = await makeDetector();
        if (stopped) return;
        setStatus("scanning");
        const tick = async () => {
          if (stopped || done.current) return;
          try {
            const code = el.readyState >= 2 ? await detector.detect(el) : null;
            if (code) return finish(code);
          } catch {}
          timer = setTimeout(tick, SCAN_EVERY_MS);
        };
        tick();
      } catch (err) {
        if (stopped) return;
        setProblem(cameraProblem(err, inApp.current));
        setStatus("error");
        setTyping(true);
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      track.current = null;
    };
  }, [open]);

  useEffect(() => {
    if (typing) setTimeout(() => input.current?.focus(), 50);
  }, [typing]);

  const toggleTorch = async () => {
    const on = !torch.on;
    try {
      await track.current?.applyConstraints({ advanced: [{ torch: on }] });
      setTorch({ available: true, on });
    } catch {
      setTorch({ available: false, on: false });
    }
  };

  const submitTyped = (e) => {
    e.preventDefault();
    const code = normalizeBarcode(typed);
    if (code.length < 4 || done.current) return;
    done.current = true;
    beep();
    onScan(code);
  };

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[80] flex flex-col bg-black text-white">
      <div className="flex items-center justify-between px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))]">
        <p className="text-base font-semibold">{title}</p>
        <div className="flex items-center gap-1">
          {torch.available && (
            <button onClick={toggleTorch} className={cx("rounded-full p-2.5", torch.on ? "bg-white text-black" : "hover:bg-white/10")} aria-label={torch.on ? "Torch off" : "Torch on"}>
              <Flashlight className="h-5 w-5" />
            </button>
          )}
          <button onClick={onClose} className="rounded-full p-2.5 hover:bg-white/10" aria-label="Close scanner">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <video ref={video} playsInline muted className={cx("absolute inset-0 h-full w-full object-cover", status !== "scanning" && "opacity-0")} />
        {status === "scanning" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="relative h-[34%] max-h-56 w-[82%] max-w-md rounded-2xl shadow-[0_0_0_100vmax_rgba(0,0,0,.45)]">
              <span className="absolute left-0 top-0 h-6 w-6 rounded-tl-2xl border-l-4 border-t-4 border-white" />
              <span className="absolute right-0 top-0 h-6 w-6 rounded-tr-2xl border-r-4 border-t-4 border-white" />
              <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-2xl border-b-4 border-l-4 border-white" />
              <span className="absolute bottom-0 right-0 h-6 w-6 rounded-br-2xl border-b-4 border-r-4 border-white" />
              <span className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-red-500/80" />
            </div>
          </div>
        )}
        {status === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/70">
            <Loader2 className="h-7 w-7 animate-spin" />
            <p className="text-sm">Starting the camera…</p>
          </div>
        )}
        {status === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
            <CameraOff className="h-9 w-9 text-white/60" />
            <p className="max-w-sm text-sm leading-relaxed text-white/80">{problem}</p>
          </div>
        )}
        {status === "scanning" && (
          <p className="absolute inset-x-0 bottom-5 text-center text-sm text-white/80">Hold the barcode inside the box, about a hand away</p>
        )}
      </div>

      <div className="bg-black px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
        {typing ? (
          <form onSubmit={submitTyped} className="mx-auto flex max-w-md gap-2">
            <input
              ref={input}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Type or scan the number"
              aria-label="Barcode number"
              className="h-12 min-w-0 flex-1 rounded-xl border border-white/20 bg-white/10 px-4 text-base tracking-wider text-white placeholder:text-white/50 focus:border-white/60 focus:outline-none"
            />
            <Button type="submit" variant="brass" className="h-12" disabled={normalizeBarcode(typed).length < 4}>Find</Button>
          </form>
        ) : (
          <button onClick={() => setTyping(true)} className="mx-auto flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white/80 hover:bg-white/10">
            <Keyboard className="h-4 w-4" /> Type the number instead
          </button>
        )}
      </div>
    </div>,
    document.body
  );
}
