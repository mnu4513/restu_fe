import { Button } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="container-x flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="font-display text-[140px] leading-none text-line">404</p>
      <h1 className="mt-2 text-5xl">This table isn&apos;t set.</h1>
      <p className="mt-4 max-w-md text-muted">The page you&apos;re looking for has moved or never existed. Let us show you to your seat.</p>
      <div className="mt-10 flex gap-3">
        <Button href="/">Go home</Button>
        <Button href="/food" variant="outline">See the menu</Button>
      </div>
    </div>
  );
}
