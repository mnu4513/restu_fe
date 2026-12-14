import Head from "next/head";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Brand from "./Brand";
import { Img } from "@/components/ui";
import { APP_NAME } from "@/lib/config";

export default function AuthShell({ title, eyebrow, heading, sub, children, image }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <Head><title>{`${title} · ${APP_NAME}`}</title></Head>
      <div className="relative hidden overflow-hidden bg-[#14110e] lg:block">
        <Img src={image || "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=1600&q=80&auto=format&fit=crop"} alt="" eager className="absolute inset-0 !bg-[#14110e]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
        <div className="absolute inset-x-0 bottom-0 p-14 text-white">
          <p className="font-display text-5xl leading-[1.05]">
            “Good food is the
            <br />
            <em className="text-[#e6cf9f]">foundation</em> of genuine happiness.”
          </p>
          <p className="mt-4 text-sm text-white/60">Auguste Escoffier</p>
        </div>
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-[13px] font-semibold text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to {APP_NAME}
          </Link>
          <Brand sub={false} className="[&>span]:text-xl lg:hidden" />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
          <h1 className="text-5xl leading-[1.02]">{heading}</h1>
          {sub && <p className="mt-3 text-[15px] text-muted">{sub}</p>}
          <div className="mt-10">{children}</div>
        </div>
      </div>
    </div>
  );
}
