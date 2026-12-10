import "server-only";

import type { CurrentUser } from "@/lib/auth/session";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { getEmployeeOptions } from "@/lib/data/master";

export type SiteDiaryScope = "all" | "team" | "self";

export function getSiteDiaryScope(user: CurrentUser): SiteDiaryScope {
  if (user.can(PERMISSIONS.siteDiary.view)) return "all";
  if (user.can(PERMISSIONS.siteDiary.team)) return "team";
  return "self";
}

export const SITE_DIARY_PAGE_PERMISSIONS = [
  PERMISSIONS.siteDiary.view,
  PERMISSIONS.siteDiary.team,
  PERMISSIONS.siteDiary.create,
  PERMISSIONS.siteDiary.export,
] as const;

/** Employees pickable when creating or filtering diary entries. */
export async function getEmployeesForSiteDiaryPicker(user: CurrentUser) {
  const scope = getSiteDiaryScope(user);
  const all = await getEmployeeOptions();
  if (scope === "all") return all;

  const me = user.employee?.id;
  if (!me) return [];

  if (scope === "self") {
    return all.filter((e) => e.id === me);
  }

  const supabase = await createClient();
  const visible = new Set<string>([me]);
  await Promise.all(
    all.map(async (e) => {
      if (e.id === me) return;
      const { data, error } = await supabase.rpc("is_manager_of", { p_employee_id: e.id });
      if (!error && data) visible.add(e.id);
    }),
  );
  return all.filter((e) => visible.has(e.id));
}