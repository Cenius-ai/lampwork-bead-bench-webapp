/** Small shared helpers: ids, ISO timestamps and calendar dates. */

export function newId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function isoFromNow(offsetMs: number): string {
  return new Date(Date.now() + offsetMs).toISOString();
}

/** Today in the studio's local calendar, as YYYY-MM-DD. */
export function todayIso(clock: Date = new Date()): string {
  const year = clock.getFullYear();
  const month = `${clock.getMonth() + 1}`.padStart(2, "0");
  const day = `${clock.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** A calendar date `days` from today, as YYYY-MM-DD. Used so seeded due dates stay current. */
export function dateOffset(days: number, clock: Date = new Date()): string {
  const shifted = new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + days);
  return todayIso(shifted);
}

export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day;
}

/** Whole days from today to a YYYY-MM-DD date; negative when the date has passed. */
export function daysUntil(date: string, clock: Date = new Date()): number {
  const [year, month, day] = date.split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const start = Date.UTC(clock.getFullYear(), clock.getMonth(), clock.getDate());
  return Math.round((target - start) / 86_400_000);
}
