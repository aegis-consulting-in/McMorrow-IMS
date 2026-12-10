import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_DIARY_UI_ENABLED } from "@/lib/features";
import { PageHeader, Section } from "@/components/shared/page-header";
import { SiteDiaryEditForm } from "@/components/site-diary/diary-form";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getSiteDiaryEntry } from "@/lib/data/site-diary";
import { listGanttProjects } from "@/lib/data/projects";
import { getSites, getSupplierOptions } from "@/lib/data/master";
import { getEmployeesForSiteDiaryPicker, getSiteDiaryScope } from "@/lib/site-diary/access";

export const metadata: Metadata = { title: "Edit Daily Site Diary entry" };

export default async function EditSiteDiaryPage({ params }: PageProps<"/site-diary/[id]/edit">) {
  if (!SITE_DIARY_UI_ENABLED) notFound();
  const user = await requirePagePermission(PERMISSIONS.siteDiary.edit);
  const scope = getSiteDiaryScope(user);
  const { id } = await params;
  const [entry, employees, suppliers, sites, projects] = await Promise.all([
    getSiteDiaryEntry(id),
    getEmployeesForSiteDiaryPicker(user),
    getSupplierOptions(),
    getSites(true),
    listGanttProjects({ q: "", dir: "asc" }),
  ]);
  if (!entry) notFound();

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
        title="Edit diary entry"
        crumbs={[{ label: "Daily Site Diary", href: "/site-diary" }, { label: "Edit" }]}
      />
      <Section>
        <SiteDiaryEditForm
          entry={entry}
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