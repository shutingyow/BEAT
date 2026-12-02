# BEAT

**Banking Executive Assistant on Telegram** — an AI-powered executive assistant for Apex Retail Banking ASEAN leadership. Ask questions in plain English via **Telegram** and receive concise, data-backed answers with optional mobile dashboard links.

Built for demo and prototype use with synthetic ASEAN retail data across Singapore, Malaysia, Thailand, Indonesia, and Vietnam.

<img width="603" height="1311" alt="IMG_3169" src="https://github.com/user-attachments/assets/b06ab70f-606c-4d66-abe7-6e43ab43cb39" />
<img width="603" height="1311" alt="IMG_3170" src="https://github.com/user-attachments/assets/dee8a1c3-4be0-4a35-9d30-291106b589fb" />
<img width="603" height="1311" alt="IMG_3171" src="https://github.com/user-attachments/assets/08def3b7-1b12-4285-b5cc-a5637a242e53" />
<img width="603" height="1311" alt="IMG_3172" src="https://github.com/user-attachments/assets/fbdcff35-a02e-4bb7-9113-6be29718408a" />
<img width="603" height="1311" alt="IMG_3173" src="https://github.com/user-attachments/assets/8303cef8-a217-430c-b43f-be0a8fbd1c6e" />


> **Public demo disclaimer:** BEAT is an independent portfolio project. **Apex Retail Banking** is a fictional bank. All people, metrics, segments, and market data are synthetic and not affiliated with any real financial institution. Segment labels such as Personal Banking, Retail Wealth, Private Wealth, Affluent, and Emerging Affluent are fictional demo taxonomies. See [docs/public-demo-disclaimer.md](./docs/public-demo-disclaimer.md).

## Quick start

```bash
npm install
cp .env.example .env.local
# Add OPENAI_API_KEY and TELEGRAM_BOT_TOKEN (from @BotFather)
```

**Terminal 1:**
```bash
npm run dev
```

**Terminal 2:**
```bash
npm run telegram:poll
```

Open your bot in Telegram and send `/start`.

Full setup: [docs/telegram-setup.md](./docs/telegram-setup.md)

### Local chat testing (no Telegram)

```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "How is ASEAN retail performing vs plan?", "personaId": "group"}'
```

### Demo presentation

See [docs/demo-script.md](./docs/demo-script.md) for the executive demo script.

---

## Architecture

```
Telegram / Chat API
       │
       ▼
┌──────────────────┐     ┌─────────────────┐
│  Webhook / Poll  │────▶│  BEAT Agent    │
│  + Chat API      │     │  (gpt-4o-mini)  │
└──────────────────┘     └────────┬────────┘
                                  │ tool calls
                                  ▼
                         ┌─────────────────┐
                         │  Data queries   │
                         │  (JSON + lens)  │
                         └────────┬────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    ▼                           ▼
           ┌──────────────┐            ┌────────────────┐
           │  Telegram    │            │  Dashboard     │
           │  text reply  │            │  /dashboard/   │
           └──────────────┘            │  [token]       │
                                       └────────────────┘
```

| Layer | Location | Purpose |
|-------|----------|---------|
| **UI** | `src/app/`, `src/components/dashboard/` | Landing page, token-based executive dashboards |
| **API** | `src/app/api/` | Telegram webhook, local chat endpoint |
| **Agent** | `src/lib/agent/` | OpenAI tool-calling loop, system prompts |
| **Telegram** | `src/lib/telegram/` | Bot API client, update processing |
| **Messaging** | `src/lib/messaging/` | Shared message handler for all channels |
| **Data** | `src/data/`, `src/lib/data/` | Synthetic JSON datasets and query functions |
| **Config** | `src/config/personas.ts` | Persona definitions |

---

## Personas

Switch in Telegram with `/persona <name>` (e.g. `/persona sam`).

| ID | Name | Role |
|----|------|------|
| `group` | Alex | Regional Retail Head |
| `personal_banking` | Jordan | Consumer Banking Head |
| `private_banking` | Morgan | Private Banking Head |
| `marketing` | Sam | Marketing Head |
| `operations` | Avery | COO |
| `credit` | Jamie | Consumer Credit Head |

---

## API routes

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/telegram/webhook` | Incoming Telegram updates |
| `POST` | `/api/chat` | Local testing — `{ "message": "...", "personaId?": "group" }` |
| `GET` | `/dashboard/[token]` | Executive dashboard |
| `POST` | `/api/whatsapp/webhook` | WhatsApp (optional, legacy) |

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `TELEGRAM_BOT_TOKEN` | Yes (Telegram) | From @BotFather |
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL for dashboard links |
| `TELEGRAM_USER_PERSONA_MAP` | No | JSON map of chat ID → persona |
| `BEAT_DASHBOARD_SECRET` | No | HMAC secret for dashboard links (defaults to `TELEGRAM_BOT_TOKEN`). The older `PULSE_DASHBOARD_SECRET` name is still read as a fallback. |

---

## Documentation

- [Telegram setup](./docs/telegram-setup.md) — **start here** (~5 min)
- [dbt + Semantic Layer](./docs/dbt-semantic-layer.md) — Phase 1 warehouse/metrics migration (Neon + dbt Cloud, feature-flagged off)
- [Vercel deploy](./docs/vercel-deploy.md) — Production webhook + env vars
- [Demo script](./docs/demo-script.md) — Executive presentation
- [Leadership intro](./docs/leadership-intro.md) — One-page overview
- [Public demo disclaimer](./docs/public-demo-disclaimer.md) — Synthetic data and naming
- [Publishing a clean public repo](./docs/public-github-release.md)
- [WhatsApp setup](./docs/whatsapp-setup.md) — Optional (requires Meta verification)

---

## Learning projects

- [Sales Data Pipeline](./learning/sales-pipeline/) — Python learning build: messy wealth-product feeds → SQLite → semantic metrics → LangGraph agent

---

## Tech stack

- Next.js 16 (App Router)
- OpenAI API (gpt-4o-mini with tool calling)
- Telegram Bot API
- Recharts + Tailwind CSS v4

> **Naming note:** BEAT was previously called PULSE. Some deployed infrastructure (Vercel project URL, Telegram demo bot username, dbt/Neon names) may still say `pulse`.
