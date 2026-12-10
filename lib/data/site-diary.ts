import "server-only";

import { createClient } from "@/lib/supabase/server";

export const SITE_DIARY_SELECT = `
  *,
  employee:employees(id, employee_code, first_name, last_name, email),
  supplier:suppliers(id, code, name),
  project:projects(id, code, name),
  milestone:project_milestones(id, name),
  site:sites(id, name)
` as const;

export type SiteDiaryFilters = {
  page: number;
  pageSize: number;
  employeeId?: string;
  supplierId?: string;
  projectId?: string;
  from?: string;
  to?: string;
};

export async function listSiteDiaryEntries(filters: SiteDiaryFilters) {
  const supabase = await createClient();
  const from = (filters.page - 1) * filters.pageSize;
  const to = from + filters.pageSize - 1;

  let q = supabase
    .from("site_diary_entries")
    .select(SITE_DIARY_SELECT, { count: "exact" })
    .is("deleted_at", null)
    .order("work_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (filters.employeeId) q = q.eq("employee_id", filters.employeeId);
  if (filters.supplierId) q = q.eq("supplier_id", filters.supplierId);
  if (filters.projectId) q = q.eq("project_id", filters.projectId);
  if (filters.from) q = q.gte("work_date", filters.from);
  if (filters.to) q = q.lte("work_date", filters.to);

  const { data, error, count } = await q.range(from, to);
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0, pageSize: filters.pageSize };
}

export async function getSiteDiaryEntry(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("site_diary_entries")
    .select(SITE_DIARY_SELECT)
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listSiteDiaryForExport(filters: Omit<SiteDiaryFilters, "page" | "pageSize">) {
  const supabase = await createClient();
  let q = supabase
    .from("site_diary_entries")
    .select(SITE_DIARY_SELECT)
    .is("deleted_at", null)
    .order("work_date", { ascending: true })
    .order("employee_id", { ascending: true });

  if (filters.employeeId) q = q.eq("employee_id", filters.employeeId);
  if (filters.supplierId) q = q.eq("supplier_id", filters.supplierId);
  if (filters.projectId) q = q.eq("project_id", filters.projectId);
  if (filters.from) q = q.gte("work_date", filters.from);
  if (filters.to) q = q.lte("work_date", filters.to);

  const { data, error } = await q.limit(10000);
  if (error) throw error;
  return data ?? [];
}