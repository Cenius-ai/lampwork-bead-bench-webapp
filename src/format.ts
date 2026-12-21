/** Human-readable formatting for dates and numbers shown in the UI. */

import { daysUntil, isRealDate } from "./util.ts";

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(value: string): string {
  if (!isRealDate(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  return DATE_FORMAT.format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Humanised distance from today. Never renders a negative "-3 days ago" string:
 * a past date reads as overdue.
 */
export function dueLabel(value: string, clock: Date = new Date()): string {
  if (!isRealDate(value)) return "no due date";
  const days = daysUntil(value, clock);
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  if (days === -1) return "1 day overdue";
  if (days < 0) return `${Math.abs(days)} days overdue`;
  return `in ${days} days`;
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return "\u2014";
  return value.toLocaleString("en-GB", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Millimetres with one decimal place, e.g. "3.2 mm". */
export function formatMm(value: number): string {
  return `${formatNumber(value, 1)} mm`;
}

export function formatSchedule(batch: {
  rampRateCPerHour: number;
  holdTempC: number;
  holdMinutes: number;
  coolRateCPerHour: number;
}): string {
  const ramp = batch.rampRateCPerHour > 0
    ? `ramp ${formatNumber(batch.rampRateCPerHour)} \u00b0C/h`
    : "ramp not set";
  const hold = `hold ${formatNumber(batch.holdTempC)} \u00b0C for ${
    formatNumber(batch.holdMinutes)
  } min`;
  const cool = batch.coolRateCPerHour > 0
    ? `cool ${formatNumber(batch.coolRateCPerHour)} \u00b0C/h`
    : "cool not set";
  return `${ramp}, ${hold}, ${cool}`;
}
