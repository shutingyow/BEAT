import type { PersonaId } from "@/config/personas";
import { resolveTelegramPersona } from "@/config/telegram-users";
import { handlePulseMessage } from "@/lib/messaging/handle-message";
import { logUserMessage } from "@/lib/messaging/log-message";
import { sendTelegramMessage } from "@/lib/telegram/client";

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    from?: { id?: number; first_name?: string };
    chat?: { id?: number; type?: string };
    text?: string;
  };
}

export async function processTelegramUpdate(
  update: TelegramUpdate,
): Promise<void> {
  const message = update.message;
  if (!message?.chat?.id || !message.text) return;

  const chatId = String(message.chat.id);
  const defaultPersonaId = resolveTelegramPersona(chatId);

  logUserMessage(chatId, message.text);

  await handlePulseMessage({
    userId: chatId,
    text: message.text,
    defaultPersonaId,
    sendReply: (text) => sendTelegramMessage(chatId, text),
  });
}

export function extractTelegramText(update: TelegramUpdate): string | null {
  return update.message?.text ?? null;
}

export function extractTelegramChatId(update: TelegramUpdate): string | null {
  const id = update.message?.chat?.id;
  return id != null ? String(id) : null;
}
