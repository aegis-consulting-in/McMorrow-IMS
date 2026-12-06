import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCallbackClient } from "@/components/auth/auth-callback-client";

export const metadata: Metadata = { title: "Signing in" };

export default function AuthCallbackPage() {
  return (
    <div className="mx-auto flex min-h-[40vh] max-w-md items-center justify-center px-4">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Signing you in…</p>
        }
      >
        <AuthCallbackClient />
      </Suspense>
    </div>
  );
}