"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

export function SiteDiaryFilters({
  employees,
  suppliers,
  projects,
  showEmployeeFilter = true,
  showSupplierFilter = true,
}: {
  employees: { id: string; employee_code: string; first_name: string; last_name: string }[];
  suppliers: { id: string; code: string; name: string }[];
  projects: { id: string; code: string | null; name: string }[];
  showEmployeeFilter?: boolean;
  showSupplierFilter?: boolean;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const apply = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const q = new URLSearchParams();
    const employeeId = String(form.get("employeeId") ?? "");
    const supplierId = String(form.get("supplierId") ?? "");
    const projectId = String(form.get("projectId") ?? "");
    const from = String(form.get("from") ?? "");
    const to = String(form.get("to") ?? "");
    if (employeeId) q.set("employeeId", employeeId);
    if (supplierId) q.set("supplierId", supplierId);
    if (projectId) q.set("projectId", projectId);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    router.push(`/site-diary?${q}`);
  };

  return (
    <form onSubmit={apply} className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end">
      {showEmployeeFilter ? (
        <label className="flex flex-col gap-1 text-xs">
          Employee
          <NativeSelect name="employeeId" defaultValue={sp.get("employeeId") ?? ""} className="sm:w-48">
            <option value="">All</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.first_name} {e.last_name}
              </option>
            ))}
          </NativeSelect>
        </label>
      ) : null}
      {showSupplierFilter ? (
        <label className="flex flex-col gap-1 text-xs">
          Contractor (supplier)
          <NativeSelect name="supplierId" defaultValue={sp.get("supplierId") ?? ""} className="sm:w-48">
            <option value="">All</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </NativeSelect>
        </label>
      ) : null}
      <label className="flex flex-col gap-1 text-xs">
        Project
        <NativeSelect name="projectId" defaultValue={sp.get("projectId") ?? ""} className="sm:w-48">
          <option value="">All</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.code ? `${p.code} · ` : ""}
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </label>
      <label className="flex flex-col gap-1 text-xs">
        From
        <Input name="from" type="date" defaultValue={sp.get("from") ?? ""} className="sm:w-40" />
      </label>
      <label className="flex flex-col gap-1 text-xs">
        To
        <Input name="to" type="date" defaultValue={sp.get("to") ?? ""} className="sm:w-40" />
      </label>
      <Button type="submit" variant="secondary" size="sm">
        Filter
      </Button>
    </form>
  );
}