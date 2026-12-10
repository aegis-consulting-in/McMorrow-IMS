import { z } from "zod";
import { optionalText, optionalUuid, requiredText, uuid } from "./common";

const timeHHMM = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Use HH:MM format.");

const workerKind = z.enum(["employee", "contractor"]);

export const siteDiaryLineSchema = z.object({
  workType: requiredText("Work type", 40),
  projectId: optionalUuid,
  milestoneId: optionalUuid,
  siteId: optionalUuid,
  timeIn: timeHHMM,
  timeOut: timeHHMM,
  breakMinutes: z.coerce.number().int().min(0).max(480),
  workDescription: optionalText(4000),
  status: z.enum(["draft", "submitted"]).default("draft"),
});

function requireWorkerRef(
  data: {
    workerKind: "employee" | "contractor";
    employeeId?: string | null;
    supplierId?: string | null;
    contractorPersonName?: string | null;
  },
  ctx: z.RefinementCtx,
) {
  if (data.workerKind === "employee") {
    if (!data.employeeId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Select an employee.", path: ["employeeId"] });
    }
    return;
  }
  if (!data.supplierId) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Select a contractor.", path: ["supplierId"] });
  }
  if (!data.contractorPersonName?.trim()) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enter the contractor's name.",
      path: ["contractorPersonName"],
    });
  }
}

export const createSiteDiaryBatchSchema = z
  .object({
    workerKind,
    employeeId: optionalUuid,
    supplierId: optionalUuid,
    contractorPersonName: optionalText(200),
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
    lines: z.array(siteDiaryLineSchema).min(1, "Add at least one line."),
  })
  .superRefine(requireWorkerRef);

export const updateSiteDiaryEntrySchema = siteDiaryLineSchema
  .extend({
    id: uuid,
    workerKind,
    employeeId: optionalUuid,
    supplierId: optionalUuid,
    contractorPersonName: optionalText(200),
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .superRefine(requireWorkerRef);

export const siteDiaryListFiltersSchema = z.object({
  employeeId: optionalUuid,
  supplierId: optionalUuid,
  projectId: optionalUuid,
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(25),
});