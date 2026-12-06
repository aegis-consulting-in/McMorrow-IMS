"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logAction } from "@/lib/audit-log";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAnyPermission, requirePermission } from "@/lib/auth/guards";
import { applyEmployeeUserLink } from "@/lib/link-employee-user";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { idSchema } from "@/lib/validation/common";
import {
  employeeSchema,
  linkEmployeeUserSchema,
  setEmployeeActiveSchema,
  updateEmployeeSchema,
  type EmployeeInput,
} from "@/lib/validation/employees";
import { runAction, type ActionResult } from "./result";

function toRow(input: EmployeeInput) {
  return {
    employee_code: input.employeeCode,
    first_name: input.firstName,
    last_name: input.lastName,
    email: input.email,
    phone: input.phone ?? null,
    department_id: input.departmentId ?? null,
    job_title_id: input.jobTitleId ?? null,
    manager_id: input.managerId ?? null,
    is_manager: input.isManager,
    joining_date: input.joiningDate ?? null,
    notes: input.notes ?? null,
  };
}

export async function createEmployeeAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction(employeeSchema, input, async (data) => {
    const user = await requirePermission(PERMISSIONS.employee.create);
    if (data.userId) await requireAnyPermission(PERMISSIONS.admin.users, PERMISSIONS.employee.edit);
    const admin = createAdminClient();
    const supabase = await createClient();
    const { data: row, error } = await supabase
      .from("employees")
      .insert({ ...toRow(data), created_by: user.id })
      .select("id")
      .single();
    if (error) throw error;
    if (data.userId) {
      await applyEmployeeUserLink(admin, data.userId, row.id);
    }
    await logAction(supabase, "employee.created", { type: "employee", id: row.id }, { code: data.employeeCode });
    revalidatePath("/employees");
    revalidatePath("/admin/users");
    return { id: row.id };
  });
}

export async function updateEmployeeAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  return runAction(updateEmployeeSchema, input, async ({ id, ...data }) => {
    await requirePermission(PERMISSIONS.employee.edit);
    if (data.managerId === id) throw new Error("An employee cannot be their own manager.");
    const admin = createAdminClient();
    const supabase = await createClient();
    const { error } = await supabase.from("employees").update(toRow(data)).eq("id", id);
    if (error) throw error;
    if (data.userId !== undefined) {
      await requireAnyPermission(PERMISSIONS.admin.users, PERMISSIONS.employee.edit);
      if (data.userId) await applyEmployeeUserLink(admin, data.userId, id);
      else {
        const { error: unlinkError } = await admin.from("employees").update({ user_id: null }).eq("id", id);
        if (unlinkError) throw unlinkError;
      }
    }
    await logAction(supabase, "employee.updated", { type: "employee", id });
    revalidatePath("/employees");
    revalidatePath(`/employees/${id}`);
    revalidatePath("/admin/users");
    return { id };
  });
}

export async function linkEmployeeUserAction(input: unknown): Promise<ActionResult> {
  return runAction(linkEmployeeUserSchema, input, async ({ employeeId, userId }) => {
    await requireAnyPermission(PERMISSIONS.admin.users, PERMISSIONS.employee.edit);
    const admin = createAdminClient();
    const profileId = userId || null;
    if (!profileId) {
      const { error } = await admin.from("employees").update({ user_id: null }).eq("id", employeeId);
      if (error) throw error;
    } else {
      await applyEmployeeUserLink(admin, profileId, employeeId);
    }
    const supabase = await createClient();
    await logAction(supabase, "employee.user_linked", { type: "employee", id: employeeId }, { user_id: profileId });
    revalidatePath("/employees");
    revalidatePath(`/employees/${employeeId}`);
    revalidatePath("/admin/users");
    if (profileId) revalidatePath(`/admin/users/${profileId}`);
    return undefined;
  });
}

export async function setEmployeeActiveAction(input: unknown): Promise<ActionResult> {
  return runAction(setEmployeeActiveSchema, input, async ({ id, isActive }) => {
    await requirePermission(PERMISSIONS.employee.edit);
    const supabase = await createClient();
    const { error } = await supabase.from("employees").update({ is_active: isActive }).eq("id", id);
    if (error) throw error;
    await logAction(supabase, isActive ? "employee.activated" : "employee.deactivated", { type: "employee", id });
    revalidatePath("/employees");
    revalidatePath(`/employees/${id}`);
    return undefined;
  });
}

export async function deleteEmployeeAction(input: unknown): Promise<ActionResult> {
  return runAction(idSchema, input, async ({ id }) => {
    await requirePermission(PERMISSIONS.employee.delete);
    const supabase = await createClient();
    const { error } = await supabase.from("employees").delete().eq("id", id);
    if (error) throw error;
    await logAction(supabase, "employee.deleted", { type: "employee", id });
    revalidatePath("/employees");
    return undefined;
  });
}
