"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { FormError, FormField } from "@/components/ui/form-field";
import { linkUserEmployeeAction } from "@/lib/actions/admin";
import { useAction } from "@/lib/hooks/use-action";

export function LinkEmployeeForm({
  userId,
  currentEmployeeId,
  employees,
}: {
  userId: string;
  currentEmployeeId: string | null;
  employees: { id: string; employee_code: string; first_name: string; last_name: string; user_id: string | null }[];
}) {
  const router = useRouter();
  const unlinked = employees.filter((e) => !e.user_id || e.id === currentEmployeeId);
  const [employeeId, setEmployeeId] = useState(currentEmployeeId ?? "");
  const { run, isPending, error } = useAction(linkUserEmployeeAction, {
    successMessage: employeeId ? "Employee linked." : "Employee unlinked.",
    onSuccess: () => router.refresh(),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run({ userId, employeeId });
      }}
      className="flex flex-col gap-3"
    >
      <FormError message={error} />
      <FormField label="HR employee record" htmlFor="employeeId">
        <NativeSelect id="employeeId" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
          <option value="">— No employee linked —</option>
          {unlinked.map((e) => (
            <option key={e.id} value={e.id}>
              {e.employee_code} · {e.first_name} {e.last_name}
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