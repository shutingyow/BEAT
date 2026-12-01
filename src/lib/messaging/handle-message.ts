import {
  PERSONAS,
  parsePersonaCommand,
  type PersonaId,
} from "@/config/personas";
import {
  runBeatAgent,
  BeatAgentError,
  type ConversationMessage,
} from "@/lib/agent/run";
import { api } from "../../../convex/_generated/api";
import { getConvexClient } from "@/lib/data/convex-client";
import type { PersonaLens, Provenance, ToolCallAudit } from "@/lib/data/types";
import { formatSourcesForExecutive } from "@/lib/audit/format-sources";
import { logBotReply } from "@/lib/messaging/log-message";

const userPersonaOverrides = new Map<string, PersonaId>();
const userConversationHistory = new Map<string, ConversationMessage[]>();
const userLastTurnProvenance = new Map<string, Provenance[]>();
const MAX_HISTORY_MESSAGES = 10;
const MAX_HISTORY_CONTENT_LENGTH = 1500;

function truncateForHistory(content: string): string {
  if (content.length <= MAX_HISTORY_CONTENT_LENGTH) return content;
  return `${content.slice(0, MAX_HISTORY_CONTENT_LENGTH)}… [truncated]`;
}

const SUGGESTED_PROMPTS: Record<PersonaId, string[]> = {
  group: [
    "Why is ASEAN retail below plan MTD?",
    "What is it caused by?",
    "How do we solve it?",
  ],
  personal_banking: [
    "Why is SG CASA behind plan?",
    "What is causing the deposits miss?",
    "How do we solve the SG deposits gap?",
  ],
  private_banking: [
    "How is the privilege segment performing?",
    "What's the wealth product revenue vs plan?",
    "Show me affluent and privilege segment trends",
  ],
  marketing: [
    "Why is MY cards revenue ahead of plan but mass churn elevated?",
    "What is causing East Malaysia churn risk?",
    "How do we solve the MY mass churn gap?",
  ],
  operations: [
    "What's our cost-to-income vs plan by country?",
    "How is digital vs branch transaction share shifting?",
    "Which market has the best productivity index?",
  ],
  credit: [
    "Why is TH mortgage pipeline behind plan?",
    "What is causing the TH mortgage miss?",
    "How do we solve the TH mortgage gap?",
  ],
};

export type SendReply = (text: string) => Promise<void>;

function describeTechnicalScope(entry: Provenance): string {
  const scope = entry.scope;
  const labels: string[] = [];
  if (scope.countryCode) labels.push(`country=${scope.countryCode}`);
  if (scope.segment) labels.push(`segment=${scope.segment}`);
  if (scope.periodKey) labels.push(`period=${scope.periodKey}`);
  if (scope.periodType) labels.push(`periodType=${scope.periodType}`);
  if (scope.scenario) labels.push(`scenario=${scope.scenario}`);
  return labels.length ? labels.join(", ") : "global";
}

function formatSourcesTechnicalMessage(entries: Provenance[]): string {
  if (!entries.length) {
    return "No prior turn provenance yet. Ask a question first, then run /sources to see data lineage.";
  }
  const blocks = entries.slice(0, 8).map((entry, index) => {
    const metricKeys =
      entry.metricKeys.length > 8
        ? `${entry.metricKeys.slice(0, 8).join(", ")} (+${entry.metricKeys.length - 8} more)`
        : entry.metricKeys.join(", ");
    return [
      `${index + 1}. ${entry.toolName}`,
      `   source: ${entry.source}`,
      `   scope: ${describeTechnicalScope(entry)}`,
      `   as-of: ${entry.asOf} | freshness: ${entry.freshness}`,
      `   metrics: ${metricKeys || "n/a"}`,
    ].join("\n");
  });
  return `Sources for your last answer:\n\n${blocks.join("\n\n")}`;
}

async function recordAuditEvent(params: {
  chatId: string;
  userMessage: string;
  persona: PersonaLens;
  assistantSummary?: string;
  toolCalls: ToolCallAudit[];
  provenance: Provenance[];
  timestamp: number;
}): Promise<void> {
  const convex = getConvexClient();
  if (!convex) return;
  await convex.mutation(api.audit.recordAuditEvent, params);
}

function formatSuggestedPrompts(personaId: PersonaId): string {
  return SUGGESTED_PROMPTS[personaId].map((prompt) => `• ${prompt}`).join("\n");
}

function resolvePersonaForUser(
  userId: string,
  defaultPersonaId: PersonaId,
  override?: PersonaId,
): PersonaId {
  if (override) return override;
  return userPersonaOverrides.get(userId) ?? defaultPersonaId;
}

export interface HandleBeatMessageInput {
  userId: string;
  text: string;
  defaultPersonaId: PersonaId;
  sendReply: SendReply;
  personaOverride?: PersonaId;
}

export async function handleBeatMessage(
  input: HandleBeatMessageInput,
): Promise<void> {
  const { userId, sendReply, defaultPersonaId } = input;
  const text = input.text.trim();

  if (!text) return;

  if (input.personaOverride) {
    userPersonaOverrides.set(userId, input.personaOverride);
  }

  const personaCommand = parsePersonaCommand(text);
  if (personaCommand) {
    userPersonaOverrides.set(userId, personaCommand.personaId);
    const persona = PERSONAS[personaCommand.personaId];
    const personaSwitchReply = `Switched to ${persona.name} (${persona.title}) view.\n\nTry:\n${formatSuggestedPrompts(personaCommand.personaId)}`;
    await sendReply(personaSwitchReply);
    logBotReply(userId, personaCommand.personaId, personaSwitchReply);
    await recordAuditEvent({
      chatId: userId,
      userMessage: text,
      persona: personaCommand.personaId,
      assistantSummary: `Persona switched to ${persona.name}.`,
      toolCalls: [],
      provenance: [],
      timestamp: Date.now(),
    });
    return;
  }

  const personaId = resolvePersonaForUser(
    userId,
    defaultPersonaId,
    userPersonaOverrides.get(userId),
  );

  if (text.toLowerCase() === "/start") {
    const persona = PERSONAS[personaId];

    const welcomeReply = `Welcome to BEAT, ${persona.name} - your Banking Executive Assistant on Telegram.`;
    await sendReply(welcomeReply);
    logBotReply(userId, personaId, welcomeReply);
    await recordAuditEvent({
      chatId: userId,
      userMessage: text,
      persona: personaId,
      assistantSummary: `/start onboarding shown for ${persona.name}.`,
      toolCalls: [],
      provenance: [],
      timestamp: Date.now(),
    });
    return;
  }

  const normalizedText = text.toLowerCase();
  if (normalizedText === "/sources" || normalizedText === "/sources technical") {
    const sources = userLastTurnProvenance.get(userId) ?? [];
    const isTechnical = normalizedText === "/sources technical";
    const sourcesReply = isTechnical
      ? formatSourcesTechnicalMessage(sources)
      : formatSourcesForExecutive(sources);
    await sendReply(sourcesReply);
    logBotReply(userId, personaId, sourcesReply);
    await recordAuditEvent({
      chatId: userId,
      userMessage: text,
      persona: personaId,
      assistantSummary: "Displayed /sources lineage for latest turn.",
      toolCalls: [],
      provenance: sources,
      timestamp: Date.now(),
    });
    return;
  }

  try {
    const history = userConversationHistory.get(userId) ?? [];
    const result = await runBeatAgent({
      message: text,
      personaId,
      conversationHistory: history,
    });

    const summary = result.text;
    const dashboardNote = result.dashboardUrl
      ? `\n\n📊 View dashboard:\n${result.dashboardUrl}`
      : "";

    const updatedHistory = [
      ...history,
      { role: "user" as const, content: text },
      {
        role: "assistant" as const,
        content: truncateForHistory(
          dashboardNote ? `${summary}${dashboardNote}` : summary,
        ),
      },
    ].slice(-MAX_HISTORY_MESSAGES) satisfies ConversationMessage[];
    userConversationHistory.set(userId, updatedHistory);
    userLastTurnProvenance.set(userId, result.provenance);

    await sendReply(summary);
    logBotReply(userId, personaId, summary);
    if (result.dashboardUrl) {
      const dashboardReply = `📊 View dashboard:\n${result.dashboardUrl}`;
      await sendReply(dashboardReply);
      logBotReply(userId, personaId, dashboardReply);
    }
    await recordAuditEvent({
      chatId: userId,
      userMessage: text,
      persona: personaId,
      assistantSummary: summary,
      toolCalls: result.toolCalls,
      provenance: result.provenance,
      timestamp: Date.now(),
    });
  } catch (error) {
    const message =
      error instanceof BeatAgentError
        ? error.message
        : error instanceof Error
          ? `Sorry, something went wrong: ${error.message}`
          : "Sorry, something went wrong. Please try again.";

    await sendReply(message);
    logBotReply(userId, personaId, message);
    await recordAuditEvent({
      chatId: userId,
      userMessage: text,
      persona: personaId,
      assistantSummary: message,
      toolCalls: [],
      provenance: [],
      timestamp: Date.now(),
    });
  }
}

export function getUserPersonaOverride(userId: string): PersonaId | undefined {
  return userPersonaOverrides.get(userId);
}

export function setUserPersonaOverride(
  userId: string,
  personaId: PersonaId,
): void {
  userPersonaOverrides.set(userId, personaId);
}
