export function formatUKDate(isoDateStr) {
  // Defensive: allow empty/undefined inputs without throwing
  if (!isoDateStr) return "";

  // Input is expected in ISO short form: "YYYY-MM-DD"
  const [y, m, d] = isoDateStr.split("-");

  // If the shape is unexpected, return the raw value so the UI still shows something
  if (!y || !m || !d) return isoDateStr;

  // Convert to UK display format "DD/MM/YYYY"
  return `${d}/${m}/${y}`;
}