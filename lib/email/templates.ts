import { publicEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html><body style="font-family:system-ui,sans-serif;color:#111;line-height:1.5;max-width:560px">
<h2 style="margin:0 0 12px">${title}</h2>
${body}
<p style="margin-top:24px;color:#555;font-size:14px">McMorrow IMS · <a href="${publicEnv.siteUrl}">${publicEnv.siteUrl}</a></p>
</body></html>`;
}

export type ReminderLine = {
  label: string;
  dueDate: string;
  daysUntilDue: number;
  href?: string;
};

function reminderList(items: ReminderLine[]): string {
  const rows = items
    .map((item) => {
      const when =
        item.daysUntilDue === 0
          ? "due today"
          : item.daysUntilDue === 1
            ? "due tomorrow"
            : `due in ${item.daysUntilDue} days (${formatDate(item.dueDate)})`;
      const link = item.href ? ` — <a href="${item.href}">Open</a>` : "";
      return `<li><strong>${item.label}</strong> — ${when}${link}</li>`;
    })
    .join("");
  return `<ul style="padding-left:20px">${rows}</ul>`;
}

export function trainingReminderEmail(items: ReminderLine[]): { subject: string; html: string } {
  return {
    subject: items.length === 1 ? `Training reminder: ${items[0].label}` : `Training reminders (${items.length})`,
    html: layout("Training due soon", `<p>The following training assignments need your attention:</p>${reminderList(items)}`),
  };
}

export function equipmentReminderEmail(items: ReminderLine[]): { subject: string; html: string } {
  return {
    subject:
      items.length === 1 ? `Maintenance reminder: ${items[0].label}` : `Preventive maintenance reminders (${items.length})`,
    html: layout(
      "Maintenance due soon",
      `<p>The following maintenance jobs are approaching their due date:</p>${reminderList(items)}`,
    ),
  };
}

const assignmentKindLabel: Record<string, string> = {
  training: "Training",
  project: "Project",
  project_task: "Project task",
  maintenance: "Maintenance",
};

export function assignmentNotificationEmail(input: {
  recipientName: string;
  title: string;
  detail: string;
  href: string;
  kind: keyof typeof assignmentKindLabel;
}): { subject: string; html: string } {
  const label = assignmentKindLabel[input.kind] ?? "Assignment";
  return {
    subject: `${label} assigned: ${input.title}`,
    html: layout(
      `You've been assigned — ${label}`,
      `<p>Hi ${input.recipientName},</p>
<p>${input.detail}</p>
<p><strong>${input.title}</strong></p>
<p><a href="${input.href}">Open in McMorrow IMS</a></p>`,
    ),
  };
}

export function supplierReminderEmail(items: ReminderLine[]): { subject: string; html: string } {
  return {
    subject: items.length === 1 ? `Supplier review reminder: ${items[0].label}` : `Supplier review reminders (${items.length})`,
    html: layout(
      "Supplier reviews due soon",
      `<p>The following supplier reviews are approaching their due date:</p>${reminderList(items)}`,
    ),
  };
}