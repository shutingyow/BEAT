import PulseHeader from "@/components/dashboard/PulseHeader";
import { PERSONAS } from "@/config/personas";
import Link from "next/link";

const personaList = Object.values(PERSONAS);

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <PulseHeader />

      <main className="flex-1">
        <section className="border-b border-border bg-brand-blue text-brand-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <p className="text-sm font-semibold uppercase tracking-[0.25em] text-white/80">
              Apex ASEAN Retail
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
              Personalised Leadership Smart Explorer
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">
              PULSE delivers executive-ready performance intelligence through
              Telegram — tailored to each leader&apos;s lens across ASEAN
              retail banking.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/docs/demo-script.md"
                className="inline-flex items-center justify-center rounded-md bg-brand-white px-6 py-3 text-sm font-semibold text-brand-blue transition hover:bg-white/90"
              >
                View demo script
              </Link>
              <Link
                href="/docs/telegram-setup.md"
                className="inline-flex items-center justify-center rounded-md border border-white/40 px-6 py-3 text-sm font-semibold text-brand-white transition hover:bg-white/10"
              >
                Telegram setup guide
              </Link>
            </div>
          </div>
          <div className="h-1 bg-brand-red" aria-hidden />
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-8">
            <h2 className="pulse-section-title text-2xl">Executive personas</h2>
            <p className="mt-2 max-w-2xl text-muted">
              Each leader receives a curated view of ASEAN retail data. Switch
              personas in Telegram with{" "}
              <code className="rounded bg-accent-soft px-1.5 py-0.5 text-sm text-brand-blue">
                /persona &lt;name&gt;
              </code>
              .
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {personaList.map((persona) => (
              <article key={persona.id} className="pulse-card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-blue">
                      {persona.title}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-foreground">
                      {persona.name}
                    </h3>
                  </div>
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-medium text-brand-blue">
                    {persona.commandAliases[0]}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  {persona.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
            <div className="pulse-card grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
              <div>
                <h2 className="pulse-section-title text-xl">
                  Telegram integration
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted">
                  Create a bot with @BotFather, add{" "}
                  <code className="text-brand-blue">TELEGRAM_BOT_TOKEN</code> to
                  your env, then run{" "}
                  <code className="text-brand-blue">npm run telegram:poll</code>{" "}
                  alongside the dev server. No business verification required.
                </p>
              </div>
              <div className="flex flex-col justify-center gap-3">
                <Link
                  href="/docs/telegram-setup.md"
                  className="inline-flex items-center justify-center rounded-md bg-brand-blue px-5 py-2.5 text-sm font-semibold text-brand-white transition hover:opacity-90"
                >
                  Read setup documentation
                </Link>
                <p className="text-xs text-muted">
                  Default persona: Alex (Regional Retail Head) · Switch with
                  /persona
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-6 text-center text-xs text-muted">
        PULSE prototype · Apex ASEAN Retail · For executive demonstration only
      </footer>
    </div>
  );
}
