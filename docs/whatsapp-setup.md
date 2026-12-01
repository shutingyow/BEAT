# WhatsApp Setup for PULSE

This guide connects PULSE to the Meta WhatsApp Cloud API so executives can query ASEAN retail intelligence via WhatsApp.

## Prerequisites

- A Meta (Facebook) account
- A phone number for WhatsApp Business (or use Meta's test number during development)
- PULSE deployed on Vercel **or** running locally with [ngrok](https://ngrok.com/) for webhook tunneling
- Environment variables configured (see [Vercel environment variables](#vercel-environment-variables))

---

## 1. Create a Meta Developer account

1. Go to [developers.facebook.com](https://developers.facebook.com/).
2. Click **Get Started** and sign in with your Meta account.
3. Complete developer registration (verify email / phone if prompted).
4. You land on the **Meta for Developers** dashboard.

---

## 2. Create a Business app and add WhatsApp

1. In the developer dashboard, click **Create App**.
2. Select **Other** → **Business** as the app type, then click **Next**.
3. Name the app (e.g. `PULSE Demo`) and link it to your Meta Business Portfolio (create one if needed).
4. After creation, open the app dashboard.
5. In the left sidebar, click **Add Product**.
6. Find **WhatsApp** and click **Set up**.
7. You are taken to **WhatsApp → Getting Started**.

---

## 3. Collect credentials

From **WhatsApp → API Setup**, note the following:

| Credential | Where to find it | PULSE env var |
|------------|------------------|---------------|
| **Phone Number ID** | API Setup → *From* phone number section | `META_PHONE_NUMBER_ID` |
| **WhatsApp Business Account ID** | API Setup → top of page (WABA ID) | `META_WHATSAPP_BUSINESS_ACCOUNT_ID` |
| **Permanent access token** | API Setup → *Temporary access token* → **Generate** → make permanent via System User (see below) | `META_WHATSAPP_TOKEN` |

### Generate a permanent access token

Temporary tokens expire in 24 hours. For production or multi-day demos:

1. Open [business.facebook.com](https://business.facebook.com/) → **Business Settings**.
2. Go to **Users → System Users** → **Add** a system user (Admin role).
3. Click the system user → **Generate New Token**.
4. Select your PULSE app and grant permissions:
   - `whatsapp_business_management`
   - `whatsapp_business_messaging`
5. Copy the token and store it securely. This is your `META_WHATSAPP_TOKEN`.

---

## 4. Configure the webhook

PULSE exposes a webhook at:

```
https://YOUR_APP/api/whatsapp/webhook
```

Replace `YOUR_APP` with your Vercel deployment URL (e.g. `pulse-demo.vercel.app`) or your ngrok URL during local dev.

### In Meta Developer Console

1. Go to **WhatsApp → Configuration** (or **API Setup → Webhook**).
2. Click **Edit** next to Callback URL.
3. Enter:
   - **Callback URL:** `https://YOUR_APP/api/whatsapp/webhook`
   - **Verify token:** a secret string you choose (e.g. `pulse-verify-2026`)
4. Set the same verify token in your environment as `META_VERIFY_TOKEN`.
5. Click **Verify and Save**. Meta sends a GET request; PULSE must respond with the `hub.challenge` value.
6. Under **Webhook fields**, subscribe to **messages** (and optionally `message_status` for delivery receipts).

---

## 5. Set `META_VERIFY_TOKEN` and subscribe to messages

In `.env.local` (local) or Vercel project settings (deployed):

```bash
META_VERIFY_TOKEN=pulse-verify-2026   # must match what you entered in Meta
```

After saving, confirm in Meta Console that webhook verification shows **Verified** and the **messages** field is subscribed.

---

## 6. Add test recipient

During development, Meta only delivers messages to phone numbers on the allowed list.

1. Go to **WhatsApp → API Setup**.
2. Under **Send and receive messages**, find **To** (test recipients).
3. Click **Manage phone number list**.
4. Add: **+65 86619844**
5. The recipient must send a WhatsApp message to your test business number (shown on API Setup) to open the 24-hour conversation window.

> **Note:** Test numbers can message your WhatsApp Business test number for free during development. Production numbers require Business verification.

---

## 7. Local development with ngrok

Meta requires a public HTTPS URL for webhooks. Use ngrok to tunnel to your local Next.js server.

### Install and run

```bash
# Terminal 1 — start PULSE
npm run dev

# Terminal 2 — expose port 3000
ngrok http 3000
```

Copy the `https://xxxx.ngrok-free.app` URL from ngrok output.

### Configure

1. Set in `.env.local`:

```bash
NEXT_PUBLIC_APP_URL=https://xxxx.ngrok-free.app
META_VERIFY_TOKEN=pulse-verify-2026
META_PHONE_NUMBER_ID=<from Meta API Setup>
META_WHATSAPP_TOKEN=<your token>
OPENAI_API_KEY=<your OpenAI key>
```

2. In Meta Console, set webhook Callback URL to:

```
https://xxxx.ngrok-free.app/api/whatsapp/webhook
```

3. Click **Verify and Save**.

4. Send a test message from **+65 86619844** to your WhatsApp Business test number.

### ngrok tips

- Free ngrok URLs change on restart — update Meta webhook and `NEXT_PUBLIC_APP_URL` each time.
- Use `ngrok http 3000 --domain=your-static-domain.ngrok-free.app` if you have a reserved domain.
- Check ngrok's web inspector at `http://127.0.0.1:4040` to debug incoming webhook payloads.

---

## 8. Vercel environment variables

Deploy PULSE to Vercel, then add these in **Project Settings → Environment Variables**:

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key for the PULSE agent |
| `META_WHATSAPP_TOKEN` | Yes | Permanent WhatsApp Cloud API access token |
| `META_PHONE_NUMBER_ID` | Yes | Phone Number ID from Meta API Setup |
| `META_WHATSAPP_BUSINESS_ACCOUNT_ID` | Optional | WABA ID (useful for debugging) |
| `META_VERIFY_TOKEN` | Yes | Webhook verify token (must match Meta Console) |
| `NEXT_PUBLIC_APP_URL` | Yes | Public app URL, e.g. `https://pulse-demo.vercel.app` |

Apply to **Production**, **Preview**, and **Development** as needed. Redeploy after adding variables.

Set the Meta webhook Callback URL to:

```
https://<your-vercel-domain>/api/whatsapp/webhook
```

---

## 9. Troubleshooting

### Webhook verification fails

| Symptom | Fix |
|---------|-----|
| Meta shows "Callback URL couldn't be validated" | Ensure the app is running and publicly reachable. Check URL has no trailing slash. |
| 403 on verification | `META_VERIFY_TOKEN` in env does not match the token entered in Meta Console. |
| Timeout | Vercel/ngrok not running, or firewall blocking Meta's servers. |

### Messages not received by PULSE

| Symptom | Fix |
|---------|-----|
| No webhook events in logs | Confirm **messages** is subscribed under Webhook fields. |
| 200 but no reply | Check Vercel function logs for errors in `processIncomingMessage`. |
| ngrok URL changed | Update Meta webhook URL after restarting ngrok. |

### Messages not sent to user

| Symptom | Fix |
|---------|-----|
| Error 131030 — recipient not in allowed list | Add **+65 86619844** as a test recipient in API Setup. |
| Error 131047 — re-engagement required | User must message your business number first (opens 24h window). |
| Error 190 — invalid token | Regenerate `META_WHATSAPP_TOKEN`; temporary tokens expire in 24h. |
| Error 100 — invalid phone number ID | Verify `META_PHONE_NUMBER_ID` matches API Setup exactly. |

### Agent returns errors

| Symptom | Fix |
|---------|-----|
| "OpenAI API key not configured" | Set `OPENAI_API_KEY` in `.env.local` or Vercel. |
| Dashboard links broken | Set `NEXT_PUBLIC_APP_URL` to the public HTTPS URL (not `localhost`). |

### Dashboard link expired

Dashboard tokens expire after 24 hours. Ask PULSE to regenerate the dashboard with a new query.

---

## Quick verification checklist

- [ ] Meta app created with WhatsApp product added
- [ ] Phone Number ID and access token copied to env vars
- [ ] `META_VERIFY_TOKEN` set and webhook verified in Meta Console
- [ ] **messages** webhook field subscribed
- [ ] Test recipient **+65 86619844** added
- [ ] `NEXT_PUBLIC_APP_URL` points to public HTTPS URL
- [ ] Send `/start` from test phone — receive welcome message with suggested prompts
