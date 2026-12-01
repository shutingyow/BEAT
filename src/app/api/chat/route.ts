import { NextResponse } from "next/server";
import type { PersonaId } from "@/config/personas";
import { runPulseAgent, PulseAgentError } from "@/lib/agent/run";

export const maxDuration = 60;

interface ChatRequestBody {
  message?: string;
  personaId?: PersonaId;
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as ChatRequestBody;

    if (!body.message?.trim()) {
      return NextResponse.json(
        { error: "message is required" },
        { status: 400 },
      );
    }

    const personaId: PersonaId = body.personaId ?? "group";

    const result = await runPulseAgent({
      message: body.message.trim(),
      personaId,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PulseAgentError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message =
      error instanceof Error ? error.message : "Internal server error";
    console.error("Chat API error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
