/** סכום של שדה אחד ברשימה */
export const sumOf = <T,>(list: readonly T[], pick: (x: T) => number) => list.reduce((n, x) => n + pick(x), 0);
/** ממוצע של שדה אחד. רשימה ריקה: אפס. */
export const meanOf = <T,>(list: readonly T[], pick: (x: T) => number) => (list.length ? sumOf(list, pick) / list.length : 0);
/** החלק של צד אחד מתוך שניהם, 0 עד 1 */
export const shareOf = (mine: number, other: number) => mine / Math.max(1e-9, mine + other);
