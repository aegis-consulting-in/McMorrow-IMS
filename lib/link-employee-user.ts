import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/types/database";

/** Link one login to one HR employee (1:1). Pass null employeeId to unlink user only. */
export async function applyEmployeeUserLink(
  admin: SupabaseClient<Database>,
  userId: string,
  employeeId: string | null,
): Promise<void> {
  if (!employeeId) {
    const { error } = await admin.from("employees").update({ user_id: null }).eq("user_id", userId);
    if (error) throw error;
    return;
  }

  const { data: target, error: targetError } = await admin
    .from("employees")
    .select("id, user_id")
    .eq("id", employeeId)
    .maybeSingle();
  if (targetError) throw targetError;
  if (!target) throw new Error("Employee not found.");

  if (target.user_id && target.user_id !== userId) {
    throw new Error("That employee is already linked to another user. Unlink them first.");
  }

  const { error: clearUserError } = await admin
    .from("employees")
    .update({ user_id: null })
    .eq("user_id", userId)
    .neq("id", employeeId);
  if (clearUserError) throw clearUserError;

  const { error: linkError } = await admin.from("employees").update({ user_id: userId }).eq("id", employeeId);
  if (linkError) throw linkError;
}