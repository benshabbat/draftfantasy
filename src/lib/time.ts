/** יחידות זמן במילישניות, וסדר לפי זמן. לשרת ולדפדפן. */
export const SEC = 1000;
export const MINUTE = 60 * SEC;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** החדש ראשון, ומה שאין לו זמן בסוף */
export const newestFirst = (a: { at: string | null }, b: { at: string | null }) => (b.at ?? "").localeCompare(a.at ?? "");
