import "server-only";

import { differenceInCalendarDays, parseISO, startOfToday } from "date-fns";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/client";
import {
  equipmentReminderEmail,
  supplierReminderEmail,
  trainingReminderEmail,
  type ReminderLine,
} from "@/lib/email/templates";
import { publicEnv } from "@/lib/env";
import { loadReminderSettings, type ReminderSettings } from "@/lib/reminders/settings";

type ReminderKind = "training" | "equipment" | "supplier";

type PendingDispatch = {
  kind: ReminderKind;
  entityId: string;
  dueDate: string;
  leadDays: number;
};

type ReminderItem = {
  line: ReminderLine;
  dispatch: PendingDispatch;
};

export type RunRemindersResult = {
  sent: number;
  skipped: number;
  errors: string[];
};

function daysUntilDue(dueDate: string, today: Date): number | null {
  const due = parseISO(dueDate.slice(0, 10));
  if (Number.isNaN(due.getTime())) return null;
  return differenceInCalendarDays(due, today);
}

function matchesLeadDay(daysLeft: number, leadDays: number[]): number | null {
  if (!leadDays.includes(daysLeft)) return null;
  return daysLeft;
}

function dispatchKey(p: PendingDispatch): string {
  return `${p.kind}:${p.entityId}:${p.dueDate}:${p.leadDays}`;
}

async function filterAlreadySent(
  admin: ReturnType<typeof createAdminClient>,
  pending: PendingDispatch[],
): Promise<Set<string>> {
  if (pending.length === 0) return new Set();

  const allowed = new Set(pending.map(dispatchKey));
  const kinds = [...new Set(pending.map((p) => p.kind))];

  for (const kind of kinds) {
    const batch = pending.filter((p) => p.kind === kind);
    const entityIds = [...new Set(batch.map((p) => p.entityId))];
    const { data } = await admin
      .from("reminder_dispatches")
      .select("entity_id, due_date, lead_days")
      .eq("kind", kind)
      .in("entity_id", entityIds);

    for (const r of data ?? []) {
      allowed.delete(`${kind}:${r.entity_id}:${r.due_date}:${r.lead_days}`);
    }
  }

  return allowed;
}

async function markSent(admin: ReturnType<typeof createAdminClient>, rows: PendingDispatch[]) {
  if (rows.length === 0) return;
  const { error } = await admin.from("reminder_dispatches").upsert(
    rows.map((r) => ({
      kind: r.kind,
      entity_id: r.entityId,
      due_date: r.dueDate,
      lead_days: r.leadDays,
    })),
    { onConflict: "kind,entity_id,due_date,lead_days" },
  );
  if (error) throw error;
}

export async function runReminders(): Promise<RunRemindersResult> {
  const settings = await loadReminderSettings();
  if (settings.leadDays.length === 0) {
    return { sent: 0, skipped: 0, errors: ["No reminder lead days configured."] };
  }

  const admin = createAdminClient();
  const today = startOfToday();
  const result: RunRemindersResult = { sent: 0, skipped: 0, errors: [] };
  const allPending: PendingDispatch[] = [];

  const trainingByEmail = new Map<string, ReminderItem[]>();
  const equipmentItems: ReminderItem[] = [];
  const supplierItems: ReminderItem[] = [];

  const { data: assignments, error: assignError } = await admin
    .from("training_assignments")
    .select("id, due_date, status, training:trainings(name, code), employee:employees(email, first_name, last_name)")
    .not("due_date", "is", null)
    .in("status", ["assigned", "in_progress", "overdue"]);
  if (assignError) throw assignError;

  for (const row of assignments ?? []) {
    if (!row.due_date) continue;
    const dueKey = row.due_date.slice(0, 10);
    const left = daysUntilDue(dueKey, today);
    if (left === null) continue;
    const lead = matchesLeadDay(left, settings.leadDays);
    if (lead === null) continue;

    const employee = row.employee as { email: string } | null;
    const email = employee?.email?.trim();
    if (!email) {
      result.skipped += 1;
      continue;
    }

    const training = row.training as { name: string; code: string | null } | null;
    const label = training?.code ? `${training.code} · ${training.name}` : training?.name ?? "Training";
    const dispatch: PendingDispatch = { kind: "training", entityId: row.id, dueDate: dueKey, leadDays: lead };
    const item: ReminderItem = {
      dispatch,
      line: { label, dueDate: dueKey, daysUntilDue: left, href: `${publicEnv.siteUrl}/training` },
    };

    allPending.push(dispatch);
    const bucket = trainingByEmail.get(email) ?? [];
    bucket.push(item);
    trainingByEmail.set(email, bucket);
  }

  const { data: records, error: maintError } = await admin
    .from("maintenance_records")
    .select("id, title, due_date, status, asset:maintenance_assets(asset_code, name)")
    .is("deleted_at", null)
    .not("due_date", "is", null)
    .in("status", ["scheduled", "due", "in_progress", "overdue"]);
  if (maintError) throw maintError;

  for (const row of records ?? []) {
    if (!row.due_date) continue;
    const dueKey = row.due_date.slice(0, 10);
    const left = daysUntilDue(dueKey, today);
    if (left === null) continue;
    const lead = matchesLeadDay(left, settings.leadDays);
    if (lead === null) continue;

    const asset = row.asset as { asset_code: string; name: string } | null;
    const label = asset ? `${asset.asset_code} · ${row.title}` : row.title;
    const dispatch: PendingDispatch = { kind: "equipment", entityId: row.id, dueDate: dueKey, leadDays: lead };
    equipmentItems.push({
      dispatch,
      line: { label, dueDate: dueKey, daysUntilDue: left, href: `${publicEnv.siteUrl}/maintenance/${row.id}` },
    });
    allPending.push(dispatch);
  }

  const { data: suppliers, error: suppError } = await admin
    .from("suppliers")
    .select("id, name, code, review_due_date, status")
    .is("deleted_at", null)
    .not("review_due_date", "is", null)
    .in("status", ["active", "probationary"]);
  if (suppError) throw suppError;

  for (const row of suppliers ?? []) {
    if (!row.review_due_date) continue;
    const dueKey = row.review_due_date.slice(0, 10);
    const left = daysUntilDue(dueKey, today);
    if (left === null) continue;
    const lead = matchesLeadDay(left, settings.leadDays);
    if (lead === null) continue;

    const label = row.code ? `${row.code} · ${row.name}` : row.name;
    const dispatch: PendingDispatch = { kind: "supplier", entityId: row.id, dueDate: dueKey, leadDays: lead };
    supplierItems.push({
      dispatch,
      line: { label, dueDate: dueKey, daysUntilDue: left, href: `${publicEnv.siteUrl}/suppliers/${row.id}` },
    });
    allPending.push(dispatch);
  }

  const allowed = await filterAlreadySent(admin, allPending);
  result.skipped += allPending.length - allowed.size;

  for (const [to, items] of trainingByEmail) {
    const active = items.filter((i) => allowed.has(dispatchKey(i.dispatch)));
    if (active.length === 0) continue;

    const tpl = trainingReminderEmail(active.map((i) => i.line));
    const send = await sendEmail({ from: settings.fromEmail, to, subject: tpl.subject, html: tpl.html });
    if (!send.ok) {
      result.errors.push(`Training → ${to}: ${send.error}`);
      continue;
    }
    await markSent(admin, active.map((i) => i.dispatch));
    result.sent += 1;
  }

  const equipmentActive = equipmentItems.filter((i) => allowed.has(dispatchKey(i.dispatch)));
  if (equipmentActive.length > 0) {
    const tpl = equipmentReminderEmail(equipmentActive.map((i) => i.line));
    const send = await sendEmail({
      from: settings.fromEmail,
      to: settings.equipmentEmail,
      subject: tpl.subject,
      html: tpl.html,
    });
    if (!send.ok) result.errors.push(`Equipment: ${send.error}`);
    else {
      await markSent(admin, equipmentActive.map((i) => i.dispatch));
      result.sent += 1;
    }
  }

  const supplierActive = supplierItems.filter((i) => allowed.has(dispatchKey(i.dispatch)));
  if (supplierActive.length > 0) {
    const tpl = supplierReminderEmail(supplierActive.map((i) => i.line));
    const send = await sendEmail({
      from: settings.fromEmail,
      to: settings.supplierEmail,
      subject: tpl.subject,
      html: tpl.html,
    });
    if (!send.ok) result.errors.push(`Supplier: ${send.error}`);
    else {
      await markSent(admin, supplierActive.map((i) => i.dispatch));
      result.sent += 1;
    }
  }

  return result;
}