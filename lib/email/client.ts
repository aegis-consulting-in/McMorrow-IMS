import "server-only";

import { Resend } from "resend";
import { getResendApiKey } from "@/lib/env";

let client: Resend | null = null;

export function getResendClient(): Resend | null {
  const key = getResendApiKey();
  if (!key) return null;
  client ??= new Resend(key);
  return client;
}

export async function sendEmail(input: {
  from: string;
  to: string | string[];
  subject: string;
  html: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const resend = getResendClient();
  if (!resend) {
    return { ok: false, error: "RESEND_API_KEY is not configured." };
  }

  const { data, error } = await resend.emails.send({
    from: input.from,
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  if (error) return { ok: false, error: error.message };
  if (!data?.id) return { ok: false, error: "Resend did not return a message id." };
  return { ok: true, id: data.id };
}