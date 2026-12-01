# Deploy BEAT to Vercel

Step-by-step guide for a stable executive demo on Vercel with Telegram webhooks.

## Prerequisites

- [Vercel account](https://vercel.com/signup) (logged in via CLI)
- OpenAI API key
- Telegram bot token from [@BotFather](https://t.me/BotFather)
- Node.js 20+ locally (for CLI deploys)

---

## 1. Install Vercel CLI (if needed)

```bash
npm i -g vercel
# or use npx vercel for one-off commands
```

Verify login:

```bash
vercel whoami
```

---

## 2. Link and deploy

From the project root:

```bash
cd /path/to/BEAT
vercel link    # first time: create or link to a Vercel project
vercel         # preview deployment
vercel --prod  # production deployment (stable demo URL)
```

Or push to a Git-connected repo — Vercel auto-deploys on push.

---

## 3. Environment variables

Set these in **Vercel → Project → Settings → Environment Variables** for **Production** (and Preview if you test there).

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key for the BEAT agent |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from @BotFather |
| `NEXT_PUBLIC_APP_URL` | Yes | Production URL with no trailing slash, e.g. `https://beat-xxx.vercel.app` |
| `NEXT_PUBLIC_CONVEX_URL` | Yes | Prod Convex deployment URL, e.g. `https://your-prod-deployment.convex.cloud` |
| `CONVEX_URL` | Yes | Same as `NEXT_PUBLIC_CONVEX_URL` (server-side agent tool calls) |
| `TELEGRAM_USER_PERSONA_MAP` | No | JSON map of Telegram chat ID → persona, e.g. `{"123456789":"group"}` |
| `BEAT_DASHBOARD_SECRET` | No | Optional HMAC secret for dashboard links; defaults to `TELEGRAM_BOT_TOKEN`; legacy `PULSE_DASHBOARD_SECRET` is still read if set |

**Important:** After changing env vars, **redeploy** so `NEXT_PUBLIC_APP_URL` is baked into the build.

### CLI alternative

```bash
vercel env add OPENAI_API_KEY production
vercel env add TELEGRAM_BOT_TOKEN production
vercel env add NEXT_PUBLIC_APP_URL production
# optional:
vercel env add TELEGRAM_USER_PERSONA_MAP production
vercel env add BEAT_DASHBOARD_SECRET production
```

Pull env vars locally (optional, for testing):

```bash
vercel env pull .env.local
```

Do not commit `.env.local` or paste secrets into docs.

---

## 4. Dashboard links (stateless tokens)

BEAT embeds dashboard data in **HMAC-signed, stateless URL tokens** instead of writing to the filesystem. This is required on Vercel because:

- Serverless instances do not share `/tmp` or `.beat-tokens`
- Ephemeral disk is not reliable across invocations

The bot returns **short links** at `/d/<token>` (same token payload as `/dashboard/<token>`). Tokens expire after **24 hours**. Signing uses `BEAT_DASHBOARD_SECRET` or falls back to `TELEGRAM_BOT_TOKEN`.

Dashboard charts read live metrics from Convex — set `NEXT_PUBLIC_CONVEX_URL` / `CONVEX_URL` to your **prod** deployment (see [convex-environments.md](./convex-environments.md)) and redeploy after changing them.

---

## 5. Switch Telegram from polling to webhook

Local dev uses `npm run telegram:poll`. **Production must use webhooks only** — running both causes Telegram `409 Conflict`.

### Before switching

1. Deploy BEAT to Vercel with env vars set (step 3).
2. Note your production URL, e.g. `https://beat-xxx.vercel.app`.
3. **Stop** the local poller (`Ctrl+C` in the terminal running `npm run telegram:poll`).

### Register webhook (one-time)

Replace `<TOKEN>` and `<DOMAIN>`:

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://<DOMAIN>/api/telegram/webhook"
```

Example:

```bash
curl "https://api.telegram.org/bot123456:ABC-DEF/setWebhook?url=https://beat-xxx.vercel.app/api/telegram/webhook"
```

### Verify

```bash
curl "https://api.telegram.org/bot<TOKEN>/getWebhookInfo"
```

Expect `"url": "https://<DOMAIN>/api/telegram/webhook"` and `"pending_update_count": 0`.

### Switch back to local polling

```bash
curl "https://api.telegram.org/bot<TOKEN>/deleteWebhook"
npm run dev          # terminal 1
npm run telegram:poll  # terminal 2
```

---

## 6. Post-deploy smoke test

1. Open `https://<DOMAIN>` — landing page loads.
2. Send `/start` to your Telegram bot — welcome message within ~30s.
3. Ask: *"How is ASEAN retail performing vs plan MTD?"* — text reply with optional dashboard link.
4. Tap the dashboard link on your phone — charts and metrics render.

### Chat API (without Telegram)

```bash
curl -X POST https://<DOMAIN>/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "How is ASEAN retail performing vs plan?", "personaId": "group"}'
```

---

## 7. Troubleshooting

| Symptom | Fix |
|---------|-----|
| Build fails on Vercel | Run `npm run build` locally; fix TypeScript errors |
| Bot doesn't reply | Check Runtime Logs in Vercel → Deployments → Functions; confirm `OPENAI_API_KEY` and `TELEGRAM_BOT_TOKEN` |
| Dashboard link shows "expired or does not exist" | Token may be >24h old, or `NEXT_PUBLIC_APP_URL` / signing secret changed between create and view |
| Dashboard links point to localhost | Set `NEXT_PUBLIC_APP_URL` to production URL and redeploy |
| Telegram 409 Conflict | Stop `npm run telegram:poll` or run `deleteWebhook` before polling locally |
| Webhook set but no replies | Confirm webhook URL is HTTPS and `/api/telegram/webhook` returns 200 |
| Function timeout | Agent routes allow 60s (`maxDuration`); upgrade Vercel plan if needed for longer runs |

---

## 8. Quick checklist

- [ ] Vercel project linked and deployed
- [ ] `OPENAI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `NEXT_PUBLIC_APP_URL` set for Production
- [ ] `NEXT_PUBLIC_CONVEX_URL` and `CONVEX_URL` set to prod Convex (`https://your-prod-deployment.convex.cloud`)
- [ ] `npx convex deploy --prod` and `npm run convex:seed:all:prod` completed
- [ ] Redeployed after env var changes
- [ ] Local `telegram:poll` stopped
- [ ] `setWebhook` pointed at `https://<DOMAIN>/api/telegram/webhook`
- [ ] `/start` in Telegram returns welcome message
- [ ] Dashboard link from bot opens on phone

---

## Related docs

- [Convex environments](./convex-environments.md) — dev vs prod deployments and seed commands
- [Telegram setup](./telegram-setup.md) — BotFather, personas, local polling
- [Demo script](./demo-script.md) — Executive presentation flow
