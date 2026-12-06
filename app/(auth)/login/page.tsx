import type { Metadata } from "next";
import { LoginInviteHashRecovery } from "@/components/auth/login-invite-hash";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const message = typeof params.message === "string" ? params.message : undefined;
  return (
    <>
      <LoginInviteHashRecovery />
      <LoginForm next={next} message={message} />
    </>
  );
}
