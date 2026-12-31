import type { Fixture } from "@/lib/types";

const ORDER: Record<Fixture["phase"], number> = { live: 0, pre: 1, done: 2 };

/** מה שמשחק עכשיו קודם, אחריו מה שעוד יבוא, ובסוף מה שהסתיים. בתוך כל קבוצה לפי הסדר המקורי. */
export const byRelevance = (list: Fixture[]): Fixture[] => list.toSorted((a, b) => ORDER[a.phase] - ORDER[b.phase]);
