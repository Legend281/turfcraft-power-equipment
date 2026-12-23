import "server-only";
import type { RenderedEmail } from "./templates";

export interface SendEmailResult {
  sent: boolean;
  messageId?: string;
  reason?: string;
}

/**
 * Transactional email delivery via Resend REST API.
 * Never claims an email was sent unless Resend returns HTTP 2xx with a confirmed message ID.
 */
export async function sendTransactionalEmail(params: {
  to: string | string[];
  email: RenderedEmail;
  replyTo?: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "TurfCraft Power Equipment <orders@turfcraftpowerequipment.store>";

  if (!apiKey || apiKey.includes("your-resend")) {
    return {
      sent: false,
      reason: "RESEND_API_KEY not configured",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.email.subject,
        html: params.email.html,
        text: params.email.text,
        ...(params.replyTo ? { reply_to: params.replyTo } : {}),
      }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      id?: string;
      message?: string;
    };

    if (!response.ok || !data.id) {
      return {
        sent: false,
        reason: data.message ?? `Resend HTTP ${response.status}`,
      };
    }

    return {
      sent: true,
      messageId: data.id,
    };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "Network error sending email",
    };
  }
}
