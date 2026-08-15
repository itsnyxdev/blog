/**
 * `fa-IR` defaults to the persian calendar and extended Arabic-Indic digits, so
 * Jalali formatting needs no dependency. Dates stay ISO Gregorian in the source
 * (nextra-theme-blog validates that shape) and are converted at render only.
 */
const jalaliDate = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "long",
  // Frontmatter dates are bare `YYYY-MM-DD`, i.e. UTC midnight. Formatting in a
  // behind-UTC local zone would render the previous day.
  timeZone: "UTC",
});

const faNumber = new Intl.NumberFormat("fa-IR");

/** `2026-08-15` -> `۲۴ مرداد ۱۴۰۵` */
export function formatJalali(date: string): string {
  return jalaliDate.format(new Date(date));
}

/** `3` -> `۳`. For prose only — never for `<time dateTime>`, code or versions. */
export function formatFaNumber(value: number): string {
  return faNumber.format(value);
}
