const TELEGRAM_API = "https://api.telegram.org";

/** Telegram hard limit is 4096; leave margin for encoding */
const MAX_MESSAGE_LENGTH = 4000;

function getBotToken(): string {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    throw new Error(
      "TELEGRAM_BOT_TOKEN is not set. Create a bot via @BotFather and add the token to .env.local",
    );
  }
  return token;
}

function splitTelegramText(text: string): string[] {
  if (text.length <= MAX_MESSAGE_LENGTH) {
    return [text];
  }

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > MAX_MESSAGE_LENGTH) {
    let splitAt = remaining.lastIndexOf("\n\n", MAX_MESSAGE_LENGTH);
    if (splitAt < MAX_MESSAGE_LENGTH * 0.5) {
      splitAt = remaining.lastIndexOf("\n", MAX_MESSAGE_LENGTH);
    }
    if (splitAt < MAX_MESSAGE_LENGTH * 0.5) {
      splitAt = remaining.lastIndexOf(" ", MAX_MESSAGE_LENGTH);
    }
    if (splitAt < 1) {
      splitAt = MAX_MESSAGE_LENGTH;
    }

    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) {
    chunks.push(remaining);
  }

  return chunks;
}

async function sendSingleMessage(
  chatId: string | number,
  text: string,
): Promise<void> {
  const token = getBotToken();

  const response = await fetch(
    `${TELEGRAM_API}/bot${token}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: false,
      }),
    },
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Telegram sendMessage failed (${response.status}): ${body}`);
  }
}

export async function sendTelegramMessage(
  chatId: string | number,
  text: string,
): Promise<void> {
  const chunks = splitTelegramText(text);
  for (const chunk of chunks) {
    await sendSingleMessage(chatId, chunk);
  }
}

export async function setTelegramWebhook(webhookUrl: string): Promise<void> {
  const token = getBotToken();
  const response = await fetch(
    `${TELEGRAM_API}/bot${token}/setWebhook`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl }),
    },
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Telegram setWebhook failed (${response.status}): ${body}`);
  }
}

export async function deleteTelegramWebhook(): Promise<void> {
  const token = getBotToken();
  await fetch(`${TELEGRAM_API}/bot${token}/deleteWebhook`, { method: "POST" });
}
