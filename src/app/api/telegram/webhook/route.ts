import { NextResponse } from "next/server";
import {
  processTelegramUpdate,
  type TelegramUpdate,
} from "@/lib/telegram/process-update";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  try {
    const update = (await request.json()) as TelegramUpdate;
    await processTelegramUpdate(update);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Telegram webhook error:", error);
    return NextResponse.json({ ok: true });
  }
}
