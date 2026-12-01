export type PersonaId =
  | "group"
  | "personal_banking"
  | "private_banking"
  | "marketing"
  | "operations"
  | "credit";

export interface Persona {
  id: PersonaId;
  name: string;
  title: string;
  description: string;
  commandAliases: string[];
}

export const PERSONAS: Record<PersonaId, Persona> = {
  group: {
    id: "group",
    name: "Alex",
    title: "Regional Retail Head",
    description: "Full ASEAN retail performance and cross-country view",
    commandAliases: ["alex", "group"],
  },
  personal_banking: {
    id: "personal_banking",
    name: "Jordan",
    title: "Consumer Banking Head",
    description:
      "Affluent/Emerging Affluent strategy, single-to-multi-product relationships, deposits, cards economics, and lending",
    commandAliases: ["jordan", "personal", "personal_banking"],
  },
  private_banking: {
    id: "private_banking",
    name: "Morgan",
    title: "Private Banking Head",
    description:
      "#3 private bank in Singapore, Private Wealth (Private Bank + Private Client) AUM flows, and CIO product penetration",
    commandAliases: ["morgan", "morgan", "morgan", "private", "pb"],
  },
  marketing: {
    id: "marketing",
    name: "Sam",
    title: "Head of Marketing & Customer",
    description:
      "ASEAN digital adoption beyond SG, segment campaigns, and cross-sell activation",
    commandAliases: ["sam", "marketing"],
  },
  operations: {
    id: "operations",
    name: "Avery",
    title: "COO",
    description: "Cost efficiency, channel mix, and productivity",
    commandAliases: ["avery", "ops", "operations", "coo"],
  },
  credit: {
    id: "credit",
    name: "Jamie",
    title: "Consumer Credit Head",
    description: "Lending products, pricing margins, and risk proxies",
    commandAliases: ["jamie", "credit"],
  },
};

export const PHONE_PERSONA_MAP: Record<string, PersonaId> = {
  "+6500000000": "group", // placeholder demo number
};

const ALIAS_MAP = Object.values(PERSONAS).reduce<Record<string, PersonaId>>(
  (acc, persona) => {
    for (const alias of persona.commandAliases) {
      acc[alias.toLowerCase()] = persona.id;
    }
    acc[persona.id] = persona.id;
    return acc;
  },
  {},
);

export function resolvePersonaId(input?: string | null): PersonaId {
  if (!input) return "group";
  const normalized = input.trim().toLowerCase();
  return ALIAS_MAP[normalized] ?? "group";
}

export function parsePersonaCommand(
  message: string,
): { personaId: PersonaId; cleanedMessage: string } | null {
  const match = message.match(/^\/persona\s+(\S+)(?:\s+([\s\S]*))?$/i);
  if (!match) return null;
  return {
    personaId: resolvePersonaId(match[1]),
    cleanedMessage: (match[2] ?? "").trim(),
  };
}
