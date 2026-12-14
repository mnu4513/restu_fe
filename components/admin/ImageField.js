import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { ImagePlus, Link2, X, Loader2 } from "lucide-react";
import { Img } from "@/components/ui";
import api from "@/lib/api";
import { cx, errorMessage } from "@/lib/format";

// One image slot: upload a file to Cloudinary, or paste an image URL.
export default function ImageField({ value, onChange, label, className, large }) {
  const input = useRef(null);
  const [progress, setProgress] = useState(null);

  const upload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Please choose an image file");
    if (file.size > 5 * 1024 * 1024) return toast.error("Images must be 5 MB or smaller");
    const fd = new FormData();
    fd.append("image", file);
    setProgress(0);
    try {
      const { data } = await api.post("/api/image/upload", fd, {
        onUploadProgress: (e) => e.total && setProgress(Math.round((e.loaded / e.total) * 100)),
        timeout: 60000,
      });
      onChange(data.url);
    } catch (err) {
      toast.error(errorMessage(err, "Upload failed"));
    } finally {
      setProgress(null);
    }
  };

  const paste = () => {
    const url = window.prompt("Paste an image URL (https://…)");
    if (url && /^https?:\/\//.test(url.trim())) onChange(url.trim());
    else if (url) toast.error("That doesn't look like an image link");
  };

  return (
    <div className={cx("group relative", className)}>
      {value ? (
        <>
          <Img src={value} alt={label} className={cx("w-full rounded-xl border border-line", large ? "aspect-square" : "aspect-square")} />
          <button type="button" onClick={() => onChange("")} className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white opacity-0 transition group-hover:opacity-100" aria-label={`Remove ${label}`}>
            <X className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => input.current?.click()} className="absolute inset-x-2 bottom-2 rounded-lg bg-black/60 py-1.5 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
            Replace
          </button>
        </>
      ) : (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            upload(e.dataTransfer.files?.[0]);
          }}
          className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-sunken/40 text-center"
        >
          {progress !== null ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-brass" />
              <span className="text-xs text-muted">{progress}%</span>
            </>
          ) : (
            <>
              <button type="button" onClick={() => input.current?.click()} className="flex flex-col items-center gap-1.5 text-muted hover:text-ink">
                <ImagePlus className={large ? "h-7 w-7" : "h-5 w-5"} strokeWidth={1.5} />
                <span className="text-[11px] font-semibold">{large ? "Upload or drop an image" : "Upload"}</span>
              </button>
              <button type="button" onClick={paste} className="flex items-center gap-1 text-[11px] text-muted hover:text-brass">
                <Link2 className="h-3 w-3" /> URL
              </button>
            </>
          )}
        </div>
      )}
      {progress !== null && value && <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/40"><Loader2 className="h-5 w-5 animate-spin text-white" /></div>}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
