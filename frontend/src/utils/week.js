export function toISODate(d) {
  // Normalises a JS Date into an ISO date string used by the API: "YYYY-MM-DD"
  return d.toISOString().slice(0, 10);
}

export function startOfWeekMonday(d = new Date()) {
  // Clone the date so  never mutate the caller's Date instance
  const date = new Date(d);

  // JS getDay(): Sun=0, Mon=1, ... Sat=6
  const day = date.getDay();

  // Shift the date backwards/forwards so it lands on Monday (treat Sunday as the end of the previous week)
  const diff = (day === 0 ? -6 : 1) - day;
  date.setDate(date.getDate() + diff);

  // Strip time so comparisons and formatting are consistent
  date.setHours(0, 0, 0, 0);

  return date;
}

export function addDays(date, days) {
  // Returns a new Date offset by N days (keeps original Date untouched)
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addWeeks(date, weeks) {
  // Weeks are represented as 7-day blocks for simple schedule arithmetic
  return addDays(date, weeks * 7);
}