/**
 * Centralised environment access.
 *
 * - Public values are safe to ship to the browser (Next inlines NEXT_PUBLIC_*).
 * - The service-role key is read lazily and only ever on the server. It is never
 *   imported by client components (see lib/supabase/admin.ts).
 */

export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
};

/** True when the minimum public configuration exists. Used by the /setup page. */
export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}

/** Server-only. Throws loudly rather than silently running unprivileged. */
export function getServiceRoleKey(): string {
  if (typeof window !== "undefined") {
    throw new Error("Service role key must never be accessed in the browser.");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set.");
  }
  return key;
}

/** Server-only. Used by Resend for custom application emails (reminders). */
export function getResendApiKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("Resend API key must never be accessed in the browser.");
  }
  return process.env.RESEND_API_KEY?.trim() || null;
}

/** Default From when settings or RESEND_FROM are unset. */
export function getResendDefaultFrom(): string | null {
  if (typeof window !== "undefined") return null;
  return process.env.RESEND_FROM?.trim() || null;
}

/** Protects /api/cron/reminders. */
export function getCronSecret(): string | null {
  if (typeof window !== "undefined") return null;
  return process.env.CRON_SECRET?.trim() || null;
}
