"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Loader2Icon } from "lucide-react";

function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return "/";
  return next;
}

const EXPIRED_MSG = "The sign-in link is invalid or has expired. Please try again.";

/**
 * Completes Supabase email flows (invite, reset, magic link).
 * Handles PKCE ?code=… and legacy hash #access_token=… (hash is never visible to Route Handlers).
 */
export function AuthCallbackClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const next = safeNext(searchParams.get("next"));

    async function finish() {
      const code = searchParams.get("code");
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (!exchangeError) {
          router.replace(next);
          return;
        }
      }

      const hash = typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "";
      if (hash) {
        const params = new URLSearchParams(hash);
        const access_token = params.get("access_token");
        const refresh_token = params.get("refresh_token");
        const type = params.get("type");

        if (access_token && refresh_token) {
          const { error: sessionError } = await supabase.auth.setSession({ access_token, refresh_token });
          if (!sessionError) {
            const destination =
              type === "invite" && next === "/" ? "/profile/change-password?forced=1" : next;
            router.replace(destination);
            return;
          }
        }
      }

      setError(EXPIRED_MSG);
      router.replace(`/login?message=${encodeURIComponent(EXPIRED_MSG)}`);
    }

    void finish();
  }, [router, searchParams]);

  if (error) return null;

  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center text-sm text-muted-foreground">
      <Loader2Icon className="size-6 animate-spin" />
      <p>Signing you in…</p>
    </div>
  );
}