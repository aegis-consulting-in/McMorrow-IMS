import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/shared/page-header";
import { SITE_DIARY_UI_ENABLED } from "@/lib/features";
import { SiteDiaryBatchForm } from "@/components/site-diary/diary-form";
import { redirect } from "next/navigation";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listGanttProjects } from "@/lib/data/projects";
import { getSites, getSupplierOptions } from "@/lib/data/master";
import { getEmployeesForSiteDiaryPicker, getSiteDiaryScope } from "@/lib/site-diary/access";

export const metadata: Metadata = { title: "New Daily Site Diary entry" };

export default async function NewSiteDiaryPage() {
  if (!SITE_DIARY_UI_ENABLED) notFound();
  const user = await requirePagePermission(PERMISSIONS.siteDiary.create);
  const scope = getSiteDiaryScope(user);
  if (scope === "self" && !user.employee) redirect("/unauthorized");
  const [employees, suppliers, sites, projects] = await Promise.all([
    getEmployeesForSiteDiaryPicker(user),
    getSupplierOptions(),
    getSites(true),
    listGanttProjects({ q: "", dir: "asc" }),
  ]);

  const projectOpts = projects.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
    site_id: p.site_id,
    milestones: (p.milestones ?? []).map((m) => ({ id: m.id, name: m.name })),
  }));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="New daily entry"
        description="Choose employee or contractor, set the date, then add one or more lines for the day."
        crumbs={[{ label: "Daily Site Diary", href: "/site-diary" }, { label: "New" }]}
      />
      <Section>
        <SiteDiaryBatchForm
          employees={employees}
          suppliers={suppliers}
          projects={projectOpts}
          sites={sites}
          scope={scope}
        />
      </Section>
    </div>
  );
}