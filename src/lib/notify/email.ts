import "server-only";

import { Resend } from "resend";

// Email via Resend. RESEND_FROM must be a sender on a domain you've verified
// in Resend; NOTIFY_EMAIL_TO is where reminders go.

export function emailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
    process.env.RESEND_FROM &&
    process.env.NOTIFY_EMAIL_TO,
  );
}

let client: Resend | null = null;

export async function sendEmail(message: {
  subject: string;
  text: string;
  html: string;
  /** Resend drops a repeat of the same key (24h), guarding against retries. */
  idempotencyKey: string;
}): Promise<string | undefined> {
  client ??= new Resend(process.env.RESEND_API_KEY);
  const { data, error } = await client.emails.send(
    {
      from: process.env.RESEND_FROM!,
      to: process.env.NOTIFY_EMAIL_TO!,
      subject: message.subject,
      text: message.text,
      html: message.html,
    },
    { idempotencyKey: message.idempotencyKey },
  );
  if (error) throw new Error(`Resend: ${error.message}`);
  return data?.id;
}
