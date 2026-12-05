import "server-only";

// SMS via Twilio's REST API. Only the Messages endpoint is needed, so a fetch
// call replaces the (large) Twilio SDK.

export function smsConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM &&
    process.env.NOTIFY_SMS_TO,
  );
}

export async function sendSms(body: string): Promise<string> {
  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const token = process.env.TWILIO_AUTH_TOKEN!;
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        To: process.env.NOTIFY_SMS_TO!,
        From: process.env.TWILIO_FROM!,
        Body: body,
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  const json = (await response.json().catch(() => ({}))) as {
    sid?: string;
    message?: string;
  };
  if (!response.ok || !json.sid) {
    throw new Error(
      `Twilio ${response.status}: ${json.message ?? "request failed"}`,
    );
  }
  return json.sid;
}
