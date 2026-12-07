import { z } from "zod";
import { optionalText, optionalUuid, requiredText, uuid } from "./common";

const timeHHMM = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Use HH:MM format.");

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

export const createSiteDiaryBatchSchema = z.object({
  employeeId: uuid,
  workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date."),
  lines: z.array(siteDiaryLineSchema).min(1, "Add at least one line."),
});

export const updateSiteDiaryEntrySchema = siteDiaryLineSchema.extend({
  id: uuid,
  employeeId: uuid,
  workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const siteDiaryListFiltersSchema = z.object({
  employeeId: optionalUuid,
  projectId: optionalUuid,
  from: z.string().optional(),
  to: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(10).max(100).default(25),
});