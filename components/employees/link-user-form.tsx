"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FormError, FormField } from "@/components/ui/form-field";
import { linkEmployeeUserAction } from "@/lib/actions/employees";
import { useAction } from "@/lib/hooks/use-action";

export function LinkUserForm({
  employeeId,
  currentUserId,
  profiles,
}: {
  employeeId: string;
  currentUserId: string | null;
  profiles: { id: string; email: string; full_name: string | null }[];
}) {
  const router = useRouter();
  const [userId, setUserId] = useState(currentUserId ?? "");
  const { run, isPending, error } = useAction(linkEmployeeUserAction, {
    successMessage: userId ? "Login linked." : "Login unlinked.",
    onSuccess: () => router.refresh(),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run({ employeeId, userId });
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <FormField label="Login account" htmlFor="userId">
        <NativeSelect id="userId" value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="">— No login linked —</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name ?? p.email} ({p.email})
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? <Loader2Icon className="animate-spin" /> : null}
        Save link
      </Button>
    </form>
  );
}