#!/usr/bin/env node
/**
 * Local Telegram dev — long-polling, no webhook or ngrok required.
 *
 * Usage:
 *   TELEGRAM_BOT_TOKEN=... node scripts/telegram-poll.mjs
 *
 * Requires `npm run dev` running on port 3000 (or set BEAT_API_URL).
 */

const token = process.env.TELEGRAM_BOT_TOKEN;
const apiBase =
  (process.env.BEAT_API_URL ?? process.env.PULSE_API_URL)?.replace(/\/$/, "") ?? "http://localhost:3000";

if (!token) {
  console.error("Set TELEGRAM_BOT_TOKEN in the environment.");
  process.exit(1);
}

const tg = (method, body) =>
  fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json());

console.log("BEAT Telegram poller");
console.log(`Forwarding updates → ${apiBase}/api/telegram/webhook`);
console.log("Press Ctrl+C to stop.\n");

await tg("deleteWebhook");

let offset = 0;

while (true) {
  try {
    const data = await tg("getUpdates", {
      offset,
      timeout: 30,
      allowed_updates: ["message"],
    });

    if (!data.ok) {
      console.error("getUpdates error:", data);
      await sleep(5000);
      continue;
    }

    for (const update of data.result ?? []) {
      offset = update.update_id + 1;
      const text = update.message?.text ?? "(non-text)";
      const chatId = update.message?.chat?.id;
      console.log(`← [${chatId}] ${text}`);

      const res = await fetch(`${apiBase}/api/telegram/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(update),
      });

      if (!res.ok) {
        console.error(`Webhook returned ${res.status}`);
      }
    }
  } catch (error) {
    console.error("Poll error:", error.message);
    await sleep(3000);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
