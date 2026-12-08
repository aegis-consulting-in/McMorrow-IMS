/**
 * Frontend visibility toggles. Backend routes, permissions and data stay in place.
 * Set to `true` when Daily site diary should appear on home, header and /site-diary.
 */
export const SITE_DIARY_UI_ENABLED = false;

export function permissionsVisibleInUi<T extends { module: string }>(permissions: T[]): T[] {
  if (SITE_DIARY_UI_ENABLED) return permissions;
  return permissions.filter((p) => p.module !== "site_diary");
}