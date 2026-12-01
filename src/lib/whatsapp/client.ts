const GRAPH_API_VERSION = "v21.0";

function getWhatsAppConfig(): { token: string; phoneNumberId: string } {
  const token = process.env.META_WHATSAPP_TOKEN;
  const phoneNumberId = process.env.META_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    throw new Error(
      "WhatsApp is not configured: META_WHATSAPP_TOKEN and META_PHONE_NUMBER_ID are required.",
    );
  }

  return { token, phoneNumberId };
}

export async function sendWhatsAppMessage(
  to: string,
  text: string,
): Promise<void> {
  const { token, phoneNumberId } = getWhatsAppConfig();

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text },
      }),
    },
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `WhatsApp API error (${response.status}): ${body || response.statusText}`,
    );
  }
}
