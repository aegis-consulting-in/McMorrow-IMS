import type { Metadata } from "next";
import { EmployeeForm } from "@/components/employees/employee-form";
import { PageHeader, Section } from "@/components/shared/page-header";
import { requireUser, requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listUnlinkedProfiles } from "@/lib/data/admin";
import { getDepartments, getEmployeeOptions, getJobTitles } from "@/lib/data/master";

export const metadata: Metadata = { title: "New employee" };

export default async function NewEmployeePage() {
  const user = await requireUser();
  await requirePagePermission(PERMISSIONS.employee.create);
  const canLinkLogin = user.can(PERMISSIONS.admin.users) || user.can(PERMISSIONS.employee.edit);
  const [departments, jobTitles, employees, loginProfiles] = await Promise.all([
    getDepartments(),
    getJobTitles(),
    getEmployeeOptions(),
    canLinkLogin ? listUnlinkedProfiles() : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="New employee" crumbs={[{ label: "Employees", href: "/employees" }, { label: "New" }]} />
      <Section>
        <EmployeeForm
          departments={departments}
          jobTitles={jobTitles}
          managers={employees.filter((e) => e.is_manager)}
          canLinkLogin={canLinkLogin}
          loginProfiles={loginProfiles}
        />
      </Section>
    </div>
  );
}
