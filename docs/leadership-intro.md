# PULSE — Leadership Intro (Demo)

**Personalised Leadership Smart Explorer** — an AI executive assistant for a fictional ASEAN retail bank (Apex Retail Banking). All data, people and segments are synthetic — see [public-demo-disclaimer.md](public-demo-disclaimer.md). Ask in plain English on **Telegram**; get concise, data-backed answers and **mobile dashboard** links tailored to each leader’s role.

---

## Who it’s for

| Persona | Leader | Focus |
|---------|--------|-------|
| **Alex** | Regional Retail Head | ASEAN rollup, cross-country performance, group KPIs |
| **Jordan** | Consumer Banking Head | Affluent and emerging-affluent segments, deposits, cards, lending, relationship depth |
| **Morgan** | Private Banking Head | Private Wealth: AUM flows, portfolio pitching, SG market position |
| **Avery** | COO | Cost-to-income, channel mix, productivity |
| **Sam** | Marketing & Customer | Digital adoption, segments, campaigns, cross-sell |
| **Jamie** | Consumer Credit Head | Lending margins, volume, credit costs |

---

## What questions it answers today

- **Performance vs plan / business shape** — *“How is Apex Retail vs plan YTD?”* · *“Show Malaysia consumer banking income and cost-to-income vs budget.”* · *“Which ASEAN market is driving the biggest miss?”*
- **Wealth (Mass Affluent & Private Wealth)** — *“How are affluent wealth fees tracking vs plan?”* · *“Emerging-affluent AUM and cross-sell momentum in Malaysia.”* · *“Private Wealth AUM flows and RM productivity.”* *(Morgan: Private Wealth only)*
- **NIM & credit costs** — *“Deposit NIM and CASA rates in Malaysia.”* · *“Loan NIM by product — mortgages vs cards.”* · *“Total credit cost vs budget, secured vs unsecured.”*
- **Customers, pricing, operations** — *“Churn or digital adoption shifts in affluent segments?”* · *“Mortgage pricing vs competitors across ASEAN.”* · *“Cost-to-income and branch vs digital mix.”*
- **Causal drill-down** — *“Why is NII behind plan?”* → root causes → *“What should we do?”* (variance → drivers → recommended actions)
- **Dashboards** — *“Create a Malaysia wealth dashboard.”* → shareable mobile link with charts

---

## How it works

```mermaid
flowchart LR
  A[Leader on Telegram] --> B[PULSE Agent]
  B --> C[(Convex data)]
  C --> B
  B --> D[Executive answer]
  B --> E[Dashboard link]
```

---

## Technical architecture (for leadership readers)

- **Experience layer**: Next.js 16 on Vercel serves Telegram webhook handling, dashboard rendering, and short-lived stateless dashboard tokens.
- **Data + backend layer**: Convex stores `facts` and `metricDefinitions` as the source of truth, with seeded ASEAN coverage and richer Malaysia consumer banking depth.
- **Intelligence layer**: OpenAI tool-calling orchestrates deterministic data fetches; the assistant is constrained to tool-backed metrics (no invented numbers).
- **Messaging channel**: Telegram is request/response by default; lineage is available on-demand through `/sources` (no citation footnote spam on every answer).
- **Taxonomy controls**: Private Wealth and Mass Affluent Wealth (demo labels) are explicitly separated to prevent wealth double-counting and preserve leadership lens integrity.
- **Auditability layer**: each turn logs full user text, tool calls, and provenance to Convex `auditEvents`; scheduled Convex cron purges events older than 30 days.

---

**Try it:** Open the PULSE Telegram bot → `/start` → `/persona alex` (or `jordan`, `morgan`, `sam`, `avery`, `jamie`) → ask any question above.

*Data: Malaysia consumer banking is the authoritative rich dataset; other ASEAN markets are demo stubs. Single source in Convex — country views in local currency, group rollup in SGD. Mass Affluent Wealth and Private Wealth are mutually exclusive demo wealth taxonomies.*
