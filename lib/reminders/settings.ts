import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getResendDefaultFrom } from "@/lib/env";

export type ReminderSettings = {
  fromEmail: string;
  equipmentEmail: string;
  supplierEmail: string;
  leadDays: number[];
};

function asString(value: unknown, fallback: string): string {
  if (typeof value === "string" && value.trim()) return value.trim();
  return fallback;
}

function parseLeadDays(value: unknown): number[] {
  if (Array.isArray(value)) {
    return [...new Set(value.map(Number).filter((n) => Number.isFinite(n) && n >= 0))].sort((a, b) => b - a);
  }
  if (typeof value === "string") {
    return [
      ...new Set(
        value
          .split(/[,;\s]+/)
          .map((p) => Number.parseInt(p, 10))
          .filter((n) => Number.isFinite(n) && n >= 0),
      ),
    ].sort((a, b) => b - a);
  }
  return [14, 7];
}

export async function loadReminderSettings(): Promise<ReminderSettings> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("system_settings").select("key, value").in("key", [
    "reminders.from_email",
    "reminders.equipment_email",
    "reminders.supplier_email",
    "reminders.lead_days",
    "reminders.training_due_days",
  ]);
  if (error) throw error;

  const map: Record<string, unknown> = {};
  for (const row of data ?? []) map[row.key] = row.value;

  const envFrom = getResendDefaultFrom();
  const leadRaw = map["reminders.lead_days"] ?? map["reminders.training_due_days"];

  return {
    fromEmail: asString(map["reminders.from_email"], envFrom ?? "office@mcmorrowcontractors.ie"),
    equipmentEmail: asString(map["reminders.equipment_email"], "maintenance@example.com"),
    supplierEmail: asString(map["reminders.supplier_email"], "procurement@example.com"),
    leadDays: parseLeadDays(leadRaw),
  };
}