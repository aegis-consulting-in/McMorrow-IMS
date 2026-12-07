/** Minutes worked from HH:MM (or HH:MM:SS) times and break. */
export function workedMinutes(timeIn: string, timeOut: string, breakMinutes: number): number {
  const parse = (t: string) => {
    const [h, m] = t.split(":").map((x) => Number.parseInt(x, 10));
    return (h || 0) * 60 + (m || 0);
  };
  const span = parse(timeOut) - parse(timeIn);
  return Math.max(0, span - breakMinutes);
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h ${m}m`;
}

export function breakMinutesToLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const BREAK_OPTIONS = [0, 15, 30, 45, 60, 90] as const;

export const TIME_OPTIONS = Array.from({ length: 24 * 2 }, (_, i) => {
  const h = Math.floor(i / 2);
  const m = i % 2 === 0 ? "00" : "30";
  return `${String(h).padStart(2, "0")}:${m}`;
});

export const WORK_TYPES = ["Labour", "Plant", "Supervision", "Other"] as const;