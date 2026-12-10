import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadIcon, PlusIcon } from "lucide-react";
import { PageHeader, Section } from "@/components/shared/page-header";
import { DataTable, type Column } from "@/components/shared/data-table";
import { Button } from "@/components/ui/button";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listSiteDiaryEntries } from "@/lib/data/site-diary";
import { getEmployeesForSiteDiaryPicker, getSiteDiaryScope, SITE_DIARY_PAGE_PERMISSIONS } from "@/lib/site-diary/access";
import { listProjects } from "@/lib/data/projects";
import { getSupplierOptions } from "@/lib/data/master";
import { formatDate } from "@/lib/format";
import { formatMinutes, workedMinutes } from "@/lib/site-diary/time";
import { SiteDiaryFilters } from "@/components/site-diary/diary-filters";
import { StatusBadge } from "@/components/shared/status-badge";
import { Pagination } from "@/components/shared/pagination";
import { SITE_DIARY_UI_ENABLED } from "@/lib/features";

export const metadata: Metadata = { title: "Daily Site Diary" };

export default async function SiteDiaryPage({ searchParams }: PageProps<"/site-diary">) {
  if (!SITE_DIARY_UI_ENABLED) notFound();
  const user = await requirePagePermission(...SITE_DIARY_PAGE_PERMISSIONS);
  const scope = getSiteDiaryScope(user);
  const params = await searchParams;
  const page = Number(params.page ?? 1) || 1;
  const employeeId = typeof params.employeeId === "string" ? params.employeeId : undefined;
  const supplierId = typeof params.supplierId === "string" ? params.supplierId : undefined;
  const projectId = typeof params.projectId === "string" ? params.projectId : undefined;
  const from = typeof params.from === "string" ? params.from : undefined;
  const to = typeof params.to === "string" ? params.to : undefined;

  const [{ rows, total, pageSize }, employees, suppliers, { rows: projects }] = await Promise.all([
    listSiteDiaryEntries({ page, pageSize: 25, employeeId, supplierId, projectId, from, to }),
    getEmployeesForSiteDiaryPicker(user),
    getSupplierOptions(),
    listProjects({ page: 1, pageSize: 200, q: "", dir: "asc" }),
  ]);

  type Row = (typeof rows)[number];
  const columns: Column<Row>[] = [
    { key: "date", header: "Date", cell: (r) => formatDate(r.work_date) },
    {
      key: "worker",
      header: "Employee",
      cell: (r) => {
        if (r.worker_kind === "contractor") return "—";
        const e = r.employee as { first_name: string; last_name: string; employee_code: string } | null;
        return e ? `${e.first_name} ${e.last_name}` : "—";
      },
    },
    {
      key: "supplier",
      header: "Supplier",
      cell: (r) => {
        if (r.worker_kind !== "contractor") return "—";
        const s = r.supplier as { name: string; code: string } | null;
        return s ? (s.code ? `${s.code} · ${s.name}` : s.name) : "—";
      },
      hideBelow: "md",
    },
    {
      key: "contractorName",
      header: "Contractor name",
      cell: (r) => {
        if (r.worker_kind !== "contractor") return "—";
        return r.contractor_person_name?.trim() || "—";
      },
    },
    {
      key: "project",
      header: "Project / phase",
      cell: (r) => {
        const p = r.project as { name: string; code: string | null } | null;
        const m = r.milestone as { name: string } | null;
        if (!p) return "—";
        return `${p.code ? `${p.code} · ` : ""}${p.name}${m ? ` / ${m.name}` : ""}`;
      },
      hideBelow: "md",
    },
    { key: "type", header: "Type", cell: (r) => r.work_type, hideBelow: "sm" },
    {
      key: "time",
      header: "Hours",
      cell: (r) =>
        formatMinutes(workedMinutes(String(r.time_in).slice(0, 5), String(r.time_out).slice(0, 5), r.break_minutes)),
    },
    { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
    {
      key: "edit",
      header: "",
      cell: (r) =>
        user.can(PERMISSIONS.siteDiary.edit) ? (
          <Link href={`/site-diary/${r.id}/edit`} className="text-sm font-medium hover:underline">
            Edit
          </Link>
        ) : null,
    },
  ];

  const exportQs = new URLSearchParams();
  if (employeeId) exportQs.set("employeeId", employeeId);
  if (supplierId) exportQs.set("supplierId", supplierId);
  if (projectId) exportQs.set("projectId", projectId);
  if (from) exportQs.set("from", from);
  if (to) exportQs.set("to", to);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Daily Site Diary"
        description="Record time on site by employee, project and phase. Export to CSV for Excel."
        crumbs={[{ label: "Daily Site Diary" }]}
        actions={
          <div className="flex flex-wrap gap-2">
            {user.can(PERMISSIONS.siteDiary.export) ? (
              <Button variant="outline" size="sm" render={<Link href={`/api/site-diary/export?${exportQs}`} />}>
                <DownloadIcon className="size-4" /> Export CSV
              </Button>
            ) : null}
            {user.can(PERMISSIONS.siteDiary.create) ? (
              <Button size="sm" render={<Link href="/site-diary/new" />}>
                <PlusIcon className="size-4" /> New entry
              </Button>
            ) : null}
          </div>
        }
      />
      <Section>
        <SiteDiaryFilters
          employees={employees}
          suppliers={suppliers}
          projects={projects}
          showEmployeeFilter={scope !== "self"}
          showSupplierFilter={scope !== "self"}
        />
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          emptyTitle="No diary entries"
          emptyDescription={user.can(PERMISSIONS.siteDiary.create) ? "Create a daily entry to get started." : undefined}
        />
        <Pagination page={page} pageSize={pageSize} total={total} />
      </Section>
    </div>
  );
}