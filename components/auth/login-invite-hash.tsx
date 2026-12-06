"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** If Supabase drops tokens on /login#… (old links), still complete invite / recovery. */
export function LoginInviteHashRecovery() {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash) return;

    const params = new URLSearchParams(hash);
    const access_token = params.get("access_token");
    const refresh_token = params.get("refresh_token");
    if (!access_token || !refresh_token) return;

    const type = params.get("type");
    const supabase = createClient();

    void (async () => {
      const { error } = await supabase.auth.setSession({ access_token, refresh_token });
      if (error) return;

      if (type === "invite" || type === "recovery") {
        router.replace("/profile/change-password?forced=1");
      } else {
        router.replace("/");
      }
    })();
  }, [router]);

  return null;
}