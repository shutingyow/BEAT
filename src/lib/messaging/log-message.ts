import type { PersonaId } from "@/config/personas";

const MAX_LOG_LENGTH = 2000;

export function truncateForLog(text: string, max = MAX_LOG_LENGTH): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}...`;
}

export function logUserMessage(chatId: string, text: string): void {
  console.log(`← [${chatId}] ${truncateForLog(text)}`);
}

export function logBotReply(
  chatId: string,
  personaId: PersonaId,
  text: string,
): void {
  console.log(`→ [${chatId}] [${personaId}] ${truncateForLog(text)}`);
}
