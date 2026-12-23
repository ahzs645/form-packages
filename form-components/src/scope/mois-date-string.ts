/**
 * A MOIS date value as a local-calendar Date. `new Date("1928-11-17")` is
 * midnight UTC, which is still the 16th in British Columbia, so a
 * year-month-day string is read part by part, as the engine reads it (see
 * `moisGetDateString`). Every banner, age and list date in the preview uses this.
 */
export function moisLocalDate(date: unknown): Date {
  if (date instanceof Date) return date;
  if (typeof date !== "string") return new Date(date as number);
  const parts = date.trim().replace(/[./]/g, "-").split("-");
  return parts.length === 3 && parts.every((part) => /^\d+$/.test(part))
    ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
    : new Date(date);
}

/**
 * MOIS getDateString(date, separator = "."), as the engine defines it
 * (SMOIS main.a75cc6b1.chunk.js, module 27, export `o`): the LOCAL calendar
 * date, zero-padded, joined with the separator. A string is read as a
 * year-month-day date (".", "/" or "-" between the parts) on the local
 * calendar; any other value goes through `new Date`.
 *
 * The preview previously returned `toISOString()`'s UTC date and ignored the
 * separator, so a form saving `getDateString(now, "-")` in the evening got
 * tomorrow's date (found holding the rebuilt MoCA to the NH source's
 * reportedDate).
 */
export function moisGetDateString(date: unknown, separator = "."): string {
  if (!date) return "";
  const value = moisLocalDate(date);
  if (Number.isNaN(value.getTime())) return "";
  const month = value.getMonth() + 1;
  const day = value.getDate();
  return [value.getFullYear(), (month > 9 ? "" : "0") + month, (day > 9 ? "" : "0") + day].join(separator);
}
