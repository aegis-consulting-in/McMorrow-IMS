import { NextResponse, type NextRequest } from "next/server";
import { getCronSecret } from "@/lib/env";
import { runReminders } from "@/lib/reminders/run";

export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest): boolean {
  const secret = getCronSecret();
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;

  const q = request.nextUrl.searchParams.get("secret");
  return q === secret;
}

/**
 * Daily reminder job. Trigger from server cron, e.g.:
 * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://ims.example.com/api/cron/reminders
 */
export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await runReminders();
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Reminder job failed.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}