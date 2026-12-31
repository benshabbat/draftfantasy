import type { Fixture, LiveState, PlayerLive } from "@/lib/types";
import type { MatchSide } from "./raw";

const ORDER: Record<Fixture["phase"], number> = { live: 0, pre: 1, done: 2 };

/** מה שמשחק עכשיו קודם, אחריו מה שעוד יבוא, ובסוף מה שהסתיים. בתוך כל קבוצה לפי הסדר המקורי. */
export const byRelevance = (list: Fixture[]): Fixture[] => list.toSorted((a, b) => ORDER[a.phase] - ORDER[b.phase]);

/** כל המשחקים של המחזור הסתיימו. התוצאה עוד יכולה להשתנות עד ש-FPL סוגר אותו. */
export const roundOver = (d: Pick<LiveState, "fixtures">) => d.fixtures.every((f) => f.phase === "done");
/** המשחק שלו כבר התחיל, אז יש לו ניקוד */
export const hasStarted = (p: Pick<PlayerLive, "phase">) => p.phase === "live" || p.phase === "done";
/** באיזה צד של המשחק הקבוצה שלו */
export const sideOf = (p: Pick<PlayerLive, "home">): MatchSide => (p.home ? "h" : "a");
export const clubAt = (f: Pick<Fixture, "home" | "away">, side: MatchSide) => (side === "h" ? f.home : f.away);
