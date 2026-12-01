import OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import {
  PERSONAS,
  type PersonaId,
} from "@/config/personas";
import {
  inferClientGroupWithHistory,
  inferDashboardFlags,
  inferDashboardSections,
  inferDashboardScope,
  isDashboardRequest,
  stripPollLogPrefix,
} from "@/lib/agent/dashboard-intent";
import { buildSystemPrompt } from "@/lib/agent/system-prompt";
import { executeTool, TOOL_DEFINITIONS } from "@/lib/agent/tools";
import type { Provenance, ToolCallAudit } from "@/lib/data/types";

const MAX_TOOL_ITERATIONS = 5;
const MODEL = "gpt-4o-mini";

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface RunPulseAgentInput {
  message: string;
  personaId: PersonaId;
  conversationHistory?: ConversationMessage[];
}

export interface RunPulseAgentResult {
  text: string;
  dashboardUrl?: string;
  provenance: Provenance[];
  toolCalls: ToolCallAudit[];
}

export class PulseAgentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PulseAgentError";
  }
}

function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new PulseAgentError(
      "PULSE is not configured: OPENAI_API_KEY is missing. Add it to .env.local to enable the agent.",
    );
  }
  return new OpenAI({ apiKey });
}

export async function runPulseAgent(
  input: RunPulseAgentInput,
): Promise<RunPulseAgentResult> {
  const persona = PERSONAS[input.personaId];
  if (!persona) {
    throw new PulseAgentError(`Unknown persona: ${input.personaId}`);
  }

  const client = getOpenAIClient();
  const userMessage = stripPollLogPrefix(input.message);

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: buildSystemPrompt(persona) },
    ...(input.conversationHistory ?? []).map((entry) => ({
      role: entry.role,
      content: entry.content,
    })),
    { role: "user", content: userMessage },
  ];

  let dashboardUrl: string | undefined;
  const collectedProvenance: Provenance[] = [];
  const toolCallsAudit: ToolCallAudit[] = [];

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
    const response = await client.chat.completions.create({
      model: MODEL,
      messages,
      tools: TOOL_DEFINITIONS,
      tool_choice: "auto",
    });

    const choice = response.choices[0];
    if (!choice?.message) {
      throw new PulseAgentError("No response from OpenAI.");
    }

    const assistantMessage = choice.message;
    messages.push(assistantMessage);

    const toolCalls = assistantMessage.tool_calls;
    if (!toolCalls?.length) {
      const text =
        assistantMessage.content?.trim() || "I couldn't generate a response.";
      const dashboardResult = await ensureDashboardLink(
        userMessage,
        persona.id,
        input.conversationHistory,
        dashboardUrl,
      );
      collectedProvenance.push(...dashboardResult.provenance);
      if (dashboardResult.toolCall) {
        toolCallsAudit.push(dashboardResult.toolCall);
      }
      return {
        text,
        dashboardUrl: dashboardResult.dashboardUrl,
        provenance: collectedProvenance,
        toolCalls: toolCallsAudit,
      };
    }

    for (const toolCall of toolCalls) {
      if (toolCall.type !== "function") {
        continue;
      }

      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(toolCall.function.arguments || "{}") as Record<
          string,
          unknown
        >;
      } catch {
        parsedArgs = {};
      }

      const result = await executeTool(toolCall.function.name, parsedArgs, {
        lens: persona.id,
        userMessage,
        conversationHistory: input.conversationHistory,
      });

      if (result.dashboardUrl) {
        dashboardUrl = result.dashboardUrl;
      }
      toolCallsAudit.push({
        toolName: toolCall.function.name,
        argsJson: toolCall.function.arguments || "{}",
      });
      collectedProvenance.push(...result.provenance);

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: result.content,
      });
    }
  }

  const finalResponse = await client.chat.completions.create({
    model: MODEL,
    messages,
  });

  const finalText =
    finalResponse.choices[0]?.message?.content?.trim() ||
    "I reached the tool limit. Please try a more specific question.";

  const dashboardResult = await ensureDashboardLink(
    userMessage,
    persona.id,
    input.conversationHistory,
    dashboardUrl,
  );
  collectedProvenance.push(...dashboardResult.provenance);
  if (dashboardResult.toolCall) {
    toolCallsAudit.push(dashboardResult.toolCall);
  }
  return {
    text: finalText,
    dashboardUrl: dashboardResult.dashboardUrl,
    provenance: collectedProvenance,
    toolCalls: toolCallsAudit,
  };
}

async function ensureDashboardLink(
  userMessage: string,
  personaId: PersonaId,
  conversationHistory?: ConversationMessage[],
  existingUrl?: string,
): Promise<{
  dashboardUrl?: string;
  provenance: Provenance[];
  toolCall?: ToolCallAudit;
}> {
  if (existingUrl || !isDashboardRequest(userMessage)) {
    return { dashboardUrl: existingUrl, provenance: [] };
  }

  const flags = inferDashboardFlags(userMessage);
  const sectionInference = inferDashboardSections(userMessage);
  const clientGroup = inferClientGroupWithHistory({
    message: userMessage,
    conversationHistory,
  });
  const scope = inferDashboardScope({
    message: userMessage,
    lens: personaId,
    clientGroup,
    conversationHistory,
  });
  const result = await executeTool(
    "create_dashboard_link",
    {
      title: flags.title,
      include_performance: sectionInference.flags.include_performance,
      include_casa_growth: sectionInference.flags.include_casa_growth,
      include_segments: sectionInference.flags.include_segments,
      include_pricing: sectionInference.flags.include_pricing,
      include_operations: sectionInference.flags.include_operations,
      include_root_cause: sectionInference.flags.include_root_cause,
      include_business_shape: sectionInference.flags.include_business_shape,
      include_wealth_momentum: sectionInference.flags.include_wealth_momentum,
      include_deposit_nim: sectionInference.flags.include_deposit_nim,
      include_loan_nim: sectionInference.flags.include_loan_nim,
      include_credit_costs: sectionInference.flags.include_credit_costs,
      country_code: scope.countryCode,
      client_group: clientGroup,
      countries: scope.countries,
    },
    { lens: personaId, userMessage, conversationHistory },
  );

  return {
    dashboardUrl: result.dashboardUrl ?? existingUrl,
    provenance: result.provenance,
    toolCall: {
      toolName: "create_dashboard_link",
      argsJson: JSON.stringify({
        title: flags.title,
        include_performance: sectionInference.flags.include_performance,
        include_casa_growth: sectionInference.flags.include_casa_growth,
        include_segments: sectionInference.flags.include_segments,
        include_pricing: sectionInference.flags.include_pricing,
        include_operations: sectionInference.flags.include_operations,
        include_root_cause: sectionInference.flags.include_root_cause,
        include_business_shape: sectionInference.flags.include_business_shape,
        include_wealth_momentum: sectionInference.flags.include_wealth_momentum,
        include_deposit_nim: sectionInference.flags.include_deposit_nim,
        include_loan_nim: sectionInference.flags.include_loan_nim,
        include_credit_costs: sectionInference.flags.include_credit_costs,
        country_code: scope.countryCode,
        client_group: clientGroup,
        countries: scope.countries,
      }),
    },
  };
}
