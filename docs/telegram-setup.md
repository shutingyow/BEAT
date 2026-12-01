# Telegram Setup for PULSE

Telegram is the recommended channel for the PULSE prototype — no Meta business verification, setup takes about 5 minutes.

## Prerequisites

- Telegram app on your phone
- PULSE running locally (`npm run dev`)
- `OPENAI_API_KEY` in `.env.local`

---

## 1. Create a bot with BotFather

1. Open Telegram and search for **@BotFather**.
2. Send `/newbot`.
3. Choose a display name (e.g. `PULSE Demo`).
4. Choose a username ending in `bot` (e.g. `pulse_demo_bot`).
5. BotFather replies with your **bot token** — copy it.

Add to `.env.local`:

```bash
TELEGRAM_BOT_TOKEN=123456789:ABCdefGHIjklMNOpqrsTUVwxyz
```

---

## 2. Run PULSE locally (polling — easiest)

No webhook, no ngrok, no HTTPS required.

**Terminal 1** — start the app:

```bash
npm run dev
```

**Terminal 2** — start the Telegram poller:

```bash
npm run telegram:poll
```

The poller forwards messages to your local PULSE server.

---

## 3. Start chatting

1. Open Telegram and search for your bot username (e.g. `@pulse_demo_bot`).
2. Tap **Start** or send `/start`.
3. PULSE greets you as **Alex** (Regional Retail Head) by default.
4. Try: *"How is ASEAN retail performing vs plan MTD?"*

### Persona switching

```
/persona sam
/persona jamie
/persona jordan
```

### Your Telegram user ID

`/start` shows your chat ID. To pin a default persona for a specific user, add to `.env.local`:

```bash
TELEGRAM_USER_PERSONA_MAP={"YOUR_CHAT_ID":"group"}
```

---

## 4. Production deploy (webhook)

For Vercel or any public HTTPS host, follow **[vercel-deploy.md](./vercel-deploy.md)** for the full runbook.

Summary:

1. Deploy and set `OPENAI_API_KEY`, `TELEGRAM_BOT_TOKEN`, and `NEXT_PUBLIC_APP_URL`.
2. Stop local polling (`npm run telegram:poll`).
3. Register webhook: `setWebhook?url=https://<DOMAIN>/api/telegram/webhook`
4. Verify with `getWebhookInfo`.

Only one delivery mode at a time — polling and webhook cannot run together.

---

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `TELEGRAM_BOT_TOKEN` | Yes | From @BotFather |
| `OPENAI_API_KEY` | Yes | OpenAI API key |
| `NEXT_PUBLIC_APP_URL` | Yes (for dashboard links) | Public HTTPS URL |
| `TELEGRAM_USER_PERSONA_MAP` | No | JSON map of chat ID → persona |

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Poller says `Set TELEGRAM_BOT_TOKEN` | Add token to `.env.local` and run `export $(grep -v '^#' .env.local \| xargs) && npm run telegram:poll` or paste token inline |
| Bot doesn't reply | Ensure `npm run dev` is running on port 3000 |
| "OpenAI API key not configured" | Set `OPENAI_API_KEY` in `.env.local`, restart dev server |
| Dashboard links broken | Set `NEXT_PUBLIC_APP_URL` to a reachable URL (use ngrok for local dashboard links on phone) |
| 409 Conflict on getUpdates | Another poller or webhook is active — run `deleteWebhook` or stop the other process |

---

## Quick checklist

- [ ] Bot created via @BotFather
- [ ] `TELEGRAM_BOT_TOKEN` in `.env.local`
- [ ] `OPENAI_API_KEY` in `.env.local`
- [ ] `npm run dev` running
- [ ] `npm run telegram:poll` running
- [ ] Sent `/start` to your bot — received welcome message
