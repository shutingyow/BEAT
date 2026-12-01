import { NextResponse } from "next/server";
import { processIncomingMessage } from "@/lib/whatsapp/process-message";

interface WhatsAppWebhookBody {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          from?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

function extractMessages(body: WhatsAppWebhookBody): Array<{ from: string; text: string }> {
  const messages: Array<{ from: string; text: string }> = [];

  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const message of change.value?.messages ?? []) {
        if (
          message.type === "text" &&
          message.from &&
          message.text?.body
        ) {
          messages.push({ from: message.from, text: message.text.body });
        }
      }
    }
  }

  return messages;
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  const verifyToken = process.env.META_VERIFY_TOKEN;

  if (
    mode === "subscribe" &&
    verifyToken &&
    token === verifyToken &&
    challenge
  ) {
    return new Response(challenge, { status: 200 });
  }

  return new Response("Forbidden", { status: 403 });
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as WhatsAppWebhookBody;

    if (body.object !== "whatsapp_business_account") {
      return NextResponse.json({ status: "ignored" }, { status: 200 });
    }

    const messages = extractMessages(body);

    for (const message of messages) {
      void processIncomingMessage(message).catch((error) => {
        console.error("WhatsApp message processing failed:", error);
      });
    }

    return NextResponse.json({ status: "ok" }, { status: 200 });
  } catch (error) {
    console.error("WhatsApp webhook error:", error);
    return NextResponse.json({ status: "ok" }, { status: 200 });
  }
}
