import {
  PHONE_PERSONA_MAP,
  type PersonaId,
} from "@/config/personas";
import { handlePulseMessage } from "@/lib/messaging/handle-message";
import { sendWhatsAppMessage } from "@/lib/whatsapp/client";

function normalizePhone(phone: string): string {
  return phone.startsWith("+") ? phone : `+${phone}`;
}

function resolvePersonaForPhone(phone: string): PersonaId {
  const normalized = normalizePhone(phone);
  return PHONE_PERSONA_MAP[normalized] ?? PHONE_PERSONA_MAP[phone] ?? "group";
}

export interface ProcessIncomingMessageInput {
  from: string;
  text: string;
  personaOverride?: PersonaId;
}

export async function processIncomingMessage(
  input: ProcessIncomingMessageInput,
): Promise<void> {
  const { from, text, personaOverride } = input;

  await handlePulseMessage({
    userId: from,
    text,
    defaultPersonaId: resolvePersonaForPhone(from),
    personaOverride,
    sendReply: (reply) => sendWhatsAppMessage(from, reply),
  });
}

export { getUserPersonaOverride as getPhonePersonaOverride, setUserPersonaOverride as setPhonePersonaOverride } from "@/lib/messaging/handle-message";
