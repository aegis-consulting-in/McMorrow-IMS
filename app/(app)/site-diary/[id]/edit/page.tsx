import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/shared/page-header";
import { SiteDiaryEditForm } from "@/components/site-diary/diary-form";
import { requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { getSiteDiaryEntry } from "@/lib/data/site-diary";
import { listGanttProjects } from "@/lib/data/projects";
import { getEmployeeOptions, getSites } from "@/lib/data/master";

export const metadata: Metadata = { title: "Edit site diary entry" };

export default async function EditSiteDiaryPage({ params }: PageProps<"/site-diary/[id]/edit">) {
  await requirePagePermission(PERMISSIONS.siteDiary.edit);
  const { id } = await params;
  const [entry, employees, sites, projects] = await Promise.all([
    getSiteDiaryEntry(id),
    getEmployeeOptions(),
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
        crumbs={[{ label: "Site diary", href: "/site-diary" }, { label: "Edit" }]}
      />
      <Section>
        <SiteDiaryEditForm entry={entry} employees={employees} projects={projectOpts} sites={sites} />
      </Section>
    </div>
  );
}