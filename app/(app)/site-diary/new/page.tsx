import type { Metadata } from "next";
import { PageHeader, Section } from "@/components/shared/page-header";
import { SiteDiaryBatchForm } from "@/components/site-diary/diary-form";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listGanttProjects } from "@/lib/data/projects";
import { getEmployeeOptions, getSites } from "@/lib/data/master";

export const metadata: Metadata = { title: "New site diary entry" };

export default async function NewSiteDiaryPage() {
  await requirePagePermission(PERMISSIONS.siteDiary.create);
  const [employees, sites, projects] = await Promise.all([
    getEmployeeOptions(),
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
        description="Select employee and date, then add one or more lines for the day."
        crumbs={[{ label: "Site diary", href: "/site-diary" }, { label: "New" }]}
      />
      <Section>
        <SiteDiaryBatchForm employees={employees} projects={projectOpts} sites={sites} />
      </Section>
    </div>
  );
}