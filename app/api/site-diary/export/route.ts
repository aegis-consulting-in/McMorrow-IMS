import { NextResponse, type NextRequest } from "next/server";
import { SITE_DIARY_UI_ENABLED } from "@/lib/features";
import { getCurrentUser } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listSiteDiaryForExport } from "@/lib/data/site-diary";
import { formatDate } from "@/lib/format";
import { workedMinutes } from "@/lib/site-diary/time";

export const dynamic = "force-dynamic";

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function GET(request: NextRequest) {
  if (!SITE_DIARY_UI_ENABLED) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const user = await getCurrentUser();
  if (!user?.can(PERMISSIONS.siteDiary.export)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const rows = await listSiteDiaryForExport({
    employeeId: sp.get("employeeId") || undefined,
    supplierId: sp.get("supplierId") || undefined,
    projectId: sp.get("projectId") || undefined,
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
  });

  const header = [
    "Work date",
    "Worker type",
    "Employee code",
    "Employee name",
    "Supplier code",
    "Supplier name",
    "Contractor name",
    "Site",
    "Project",
    "Phase",
    "Work type",
    "Time in",
    "Time out",
    "Break (minutes)",
    "Hours worked",
    "Description of works",
    "Status",
  ];

  const lines = [header.join(",")];
  for (const r of rows) {
    const emp = r.employee as { employee_code: string; first_name: string; last_name: string } | null;
    const sup = r.supplier as { code: string; name: string } | null;
    const workerKind = r.worker_kind === "contractor" ? "Contractor" : "McMorrow employee";
    const employeeCode = r.worker_kind === "employee" ? (emp?.employee_code ?? "") : "";
    const employeeName =
      r.worker_kind === "employee" && emp ? `${emp.first_name} ${emp.last_name}` : "";
    const supplierCode = r.worker_kind === "contractor" ? (sup?.code ?? "") : "";
    const supplierName = r.worker_kind === "contractor" ? (sup?.name ?? "") : "";
    const contractorName = r.worker_kind === "contractor" ? (r.contractor_person_name?.trim() ?? "") : "";
    const project = r.project as { code: string | null; name: string } | null;
    const milestone = r.milestone as { name: string } | null;
    const site = r.site as { name: string } | null;
    const mins = workedMinutes(String(r.time_in).slice(0, 5), String(r.time_out).slice(0, 5), r.break_minutes);
    const hours = (mins / 60).toFixed(2);
    lines.push(
      [
        r.work_date,
        workerKind,
        employeeCode,
        employeeName,
        supplierCode,
        supplierName,
        contractorName,
        site?.name ?? "",
        project ? (project.code ? `${project.code} · ${project.name}` : project.name) : "",
        milestone?.name ?? "",
        r.work_type,
        String(r.time_in).slice(0, 5),
        String(r.time_out).slice(0, 5),
        String(r.break_minutes),
        hours,
        r.work_description ?? "",
        r.status,
      ]
        .map((c) => csvEscape(String(c)))
        .join(","),
    );
  }

  const body = lines.join("\n");
  const filename = `site-diary-${formatDate(new Date().toISOString().slice(0, 10)).replace(/\s/g, "-")}.csv`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}