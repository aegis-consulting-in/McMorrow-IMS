"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { logAction } from "@/lib/audit-log";
import { requireAnyPermission, requirePermission } from "@/lib/auth/guards";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { idSchema } from "@/lib/validation/common";
import {
  createSiteDiaryBatchSchema,
  updateSiteDiaryEntrySchema,
} from "@/lib/validation/site-diary";
import { runAction, type ActionResult } from "./result";

function normalizeTime(t: string): string {
  return t.length === 5 ? `${t}:00` : t;
}

function lineToRow(
  line: {
    workType: string;
    projectId?: string | null;
    milestoneId?: string | null;
    siteId?: string | null;
    timeIn: string;
    timeOut: string;
    breakMinutes: number;
    workDescription?: string | null;
    status: "draft" | "submitted";
  },
  worker: {
    workerKind: "employee" | "contractor";
    employeeId?: string | null;
    supplierId?: string | null;
    contractorPersonName?: string | null;
  },
  workDate: string,
  createdBy: string,
) {
  return {
    worker_kind: worker.workerKind,
    employee_id: worker.workerKind === "employee" ? worker.employeeId! : null,
    supplier_id: worker.workerKind === "contractor" ? worker.supplierId! : null,
    contractor_person_name:
      worker.workerKind === "contractor" ? (worker.contractorPersonName?.trim() ?? "") : null,
    work_date: workDate,
    site_id: line.siteId || null,
    project_id: line.projectId || null,
    milestone_id: line.milestoneId || null,
    work_type: line.workType,
    time_in: normalizeTime(line.timeIn),
    time_out: normalizeTime(line.timeOut),
    break_minutes: line.breakMinutes,
    work_description: line.workDescription?.trim() ?? "",
    status: line.status,
    created_by: createdBy,
  };
}

export async function createSiteDiaryBatchAction(input: unknown): Promise<ActionResult<{ count: number }>> {
  return runAction(createSiteDiaryBatchSchema, input, async (data) => {
    const user = await requirePermission(PERMISSIONS.siteDiary.create);
    const supabase = await createClient();
    const worker = {
      workerKind: data.workerKind,
      employeeId: data.employeeId,
      supplierId: data.supplierId,
      contractorPersonName: data.contractorPersonName,
    };
    const rows = data.lines.map((line) => lineToRow(line, worker, data.workDate, user.id));
    const { error } = await supabase.from("site_diary_entries").insert(rows);
    if (error) throw error;
    await logAction(supabase, "site_diary.batch_created", { type: "site_diary", id: null }, {
      worker_kind: data.workerKind,
      employee_id: data.employeeId ?? null,
      supplier_id: data.supplierId ?? null,
      work_date: data.workDate,
      count: rows.length,
    });
    revalidatePath("/site-diary");
    return { count: rows.length };
  });
}

export async function updateSiteDiaryEntryAction(input: unknown): Promise<ActionResult> {
  return runAction(updateSiteDiaryEntrySchema, input, async (data) => {
    await requireAnyPermission(PERMISSIONS.siteDiary.edit);
    const supabase = await createClient();
    const { error } = await supabase
      .from("site_diary_entries")
      .update({
        worker_kind: data.workerKind,
        employee_id: data.workerKind === "employee" ? data.employeeId! : null,
        supplier_id: data.workerKind === "contractor" ? data.supplierId! : null,
        contractor_person_name:
          data.workerKind === "contractor" ? (data.contractorPersonName?.trim() ?? "") : null,
        work_date: data.workDate,
        site_id: data.siteId || null,
        project_id: data.projectId || null,
        milestone_id: data.milestoneId || null,
        work_type: data.workType,
        time_in: normalizeTime(data.timeIn),
        time_out: normalizeTime(data.timeOut),
        break_minutes: data.breakMinutes,
        work_description: data.workDescription?.trim() ?? "",
        status: data.status,
      })
      .eq("id", data.id);
    if (error) throw error;
    await logAction(supabase, "site_diary.updated", { type: "site_diary", id: data.id });
    revalidatePath("/site-diary");
    revalidatePath(`/site-diary/${data.id}/edit`);
    return undefined;
  });
}

export async function deleteSiteDiaryEntryAction(input: unknown): Promise<ActionResult> {
  return runAction(idSchema, input, async ({ id }) => {
    await requireAnyPermission(PERMISSIONS.siteDiary.delete, PERMISSIONS.siteDiary.edit);
    const supabase = await createClient();
    const { error } = await supabase
      .from("site_diary_entries")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw error;
    await logAction(supabase, "site_diary.deleted", { type: "site_diary", id });
    revalidatePath("/site-diary");
    return undefined;
  });
}