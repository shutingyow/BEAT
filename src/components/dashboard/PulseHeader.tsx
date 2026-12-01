import Link from "next/link";

export default function PulseHeader() {
  return (
    <header className="border-b border-border bg-brand-blue text-brand-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-white text-sm font-bold text-brand-blue">
            P
          </span>
          <div>
            <p className="text-lg font-bold tracking-[0.2em]">PULSE</p>
            <p className="text-xs font-medium text-white/80">
              Leadership Intelligence
            </p>
          </div>
        </Link>
        <div className="hidden h-8 w-px bg-white/25 sm:block" aria-hidden />
        <p className="hidden text-sm font-medium text-white/90 sm:block">
          ASEAN Retail
        </p>
      </div>
      <div className="h-1 bg-brand-red" aria-hidden />
    </header>
  );
}
