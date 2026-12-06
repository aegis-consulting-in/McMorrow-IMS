import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/client";
import { assignmentNotificationEmail } from "@/lib/email/templates";
import { loadReminderSettings } from "@/lib/reminders/settings";

export type AssignmentNotificationKind = "training" | "project" | "project_task" | "maintenance";

/**
 * Sends an immediate assignment email to the employee's address. Failures are
 * logged but never block the assigning action.
 */
export async function notifyEmployeeAssignment(input: {
  employeeId: string;
  kind: AssignmentNotificationKind;
  title: string;
  detail: string;
  href: string;
}): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: employee } = await admin
      .from("employees")
      .select("id, email, first_name, last_name, is_active")
      .eq("id", input.employeeId)
      .maybeSingle();
    const to = employee?.email?.trim();
    if (!employee?.is_active || !to) return;

    const settings = await loadReminderSettings();
    const tpl = assignmentNotificationEmail({
      recipientName: employee.first_name,
      title: input.title,
      detail: input.detail,
      href: input.href,
      kind: input.kind,
    });

    const result = await sendEmail({ from: settings.fromEmail, to, subject: tpl.subject, html: tpl.html });
    if (!result.ok) {
      console.error("[assignment-notify]", input.kind, input.employeeId, result.error);
    }
  } catch (e) {
    console.error("[assignment-notify]", input.kind, input.employeeId, e);
  }
}

export function notifyEmployeeAssignmentLater(input: Parameters<typeof notifyEmployeeAssignment>[0]): void {
  void notifyEmployeeAssignment(input);
}