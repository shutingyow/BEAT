import type { PersonaId } from "@/config/personas";

/** Default persona when no per-user mapping exists */
const DEFAULT_PERSONA: PersonaId = "group";

/**
 * Optional JSON map of Telegram chat ID → persona ID.
 * Example in .env.local:
 * TELEGRAM_USER_PERSONA_MAP={"123456789":"group","987654321":"marketing"}
 */
function loadTelegramUserMap(): Record<string, PersonaId> {
  const raw = process.env.TELEGRAM_USER_PERSONA_MAP;
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    const valid: PersonaId[] = [
      "group",
      "personal_banking",
      "private_banking",
      "marketing",
      "operations",
      "credit",
    ];
    const map: Record<string, PersonaId> = {};
    for (const [chatId, persona] of Object.entries(parsed)) {
      if (valid.includes(persona as PersonaId)) {
        map[chatId] = persona as PersonaId;
      }
    }
    return map;
  } catch {
    console.warn("Invalid TELEGRAM_USER_PERSONA_MAP JSON — ignoring");
    return {};
  }
}

export function resolveTelegramPersona(chatId: string): PersonaId {
  const map = loadTelegramUserMap();
  return map[chatId] ?? DEFAULT_PERSONA;
}
