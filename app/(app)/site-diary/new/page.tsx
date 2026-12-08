import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/shared/page-header";
import { SITE_DIARY_UI_ENABLED } from "@/lib/features";
import { SiteDiaryBatchForm } from "@/components/site-diary/diary-form";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listGanttProjects } from "@/lib/data/projects";
import { getEmployeeOptions, getSites, getSupplierOptions } from "@/lib/data/master";

export const metadata: Metadata = { title: "New site diary entry" };

export default async function NewSiteDiaryPage() {
  if (!SITE_DIARY_UI_ENABLED) notFound();
  await requirePagePermission(PERMISSIONS.siteDiary.create);
  const [employees, suppliers, sites, projects] = await Promise.all([
    getEmployeeOptions(),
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
        crumbs={[{ label: "Site diary", href: "/site-diary" }, { label: "New" }]}
      />
      <Section>
        <SiteDiaryBatchForm employees={employees} suppliers={suppliers} projects={projectOpts} sites={sites} />
      </Section>
    </div>
  );
}