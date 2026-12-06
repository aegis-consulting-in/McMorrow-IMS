import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmployeeForm } from "@/components/employees/employee-form";
import { PageHeader, Section } from "@/components/shared/page-header";
import { requireUser, requirePagePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { listProfilesForEmployeeLink } from "@/lib/data/admin";
import { getEmployee } from "@/lib/data/employees";
import { getDepartments, getEmployeeOptions, getJobTitles } from "@/lib/data/master";

export const metadata: Metadata = { title: "Edit employee" };

export default async function EditEmployeePage({ params }: PageProps<"/employees/[id]/edit">) {
  const user = await requireUser();
  await requirePagePermission(PERMISSIONS.employee.edit);
  const { id } = await params;
  const canLinkLogin = user.can(PERMISSIONS.admin.users) || user.can(PERMISSIONS.employee.edit);
  const employee = await getEmployee(id);
  if (!employee) notFound();
  const [departments, jobTitles, employees, loginProfiles] = await Promise.all([
    getDepartments(),
    getJobTitles(),
    getEmployeeOptions(),
    canLinkLogin ? listProfilesForEmployeeLink(employee.user_id) : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={`Edit ${employee.first_name} ${employee.last_name}`}
        crumbs={[
          { label: "Employees", href: "/employees" },
          { label: `${employee.first_name} ${employee.last_name}`, href: `/employees/${employee.id}` },
          { label: "Edit" },
        ]}
      />
      <Section>
        <EmployeeForm
          employee={employee}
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
